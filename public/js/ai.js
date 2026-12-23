(() => {
  const el = id => document.getElementById(id);
  const show = (id, visible) => el(id).classList.toggle('hidden', !visible);
  const original = el('ocr-result-text');
  let correction, before, undo;

  async function request(path, data, signal) {
    const response = await fetch('/api/ai/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'AI chưa sẵn sàng.');
    return result;
  }

  function resetCorrection() {
    correction?.abort();
    correction = before = undo = null;
    el('ai-ocr-status').textContent = '';
    el('ai-corrected').value = '';
    delete el('ai-correct').dataset.busy;
    el('ai-correct-label').textContent = 'AI sửa OCR';
    show('ai-preview', false);
    show('ai-undo', false);
  }

  function replaceText(text) {
    AppState.ocrVersion++;
    original.value = text;
    el('ocr-translated-text').value = '';
    el('ocr-stat-words').textContent = text.trim().split(/\s+/).filter(Boolean).length;
    el('ocr-stat-chars').textContent = text.length;
    switchOcrViewTab('original');
  }

  original.addEventListener('input', resetCorrection);
  el('ai-correct').onclick = async () => {
    if (correction && el('ai-correct').dataset.busy) {
      resetCorrection();
      return;
    }
    if (el('ocr-run-btn').disabled || !original.value.trim()) {
      return showToast('Hãy quét ảnh hoặc nhập văn bản trước.', 'info');
    }
    switchOcrViewTab('original');
    show('ai-preview', false);
    before = original.value;
    const job = correction = new AbortController();
    const status = el('ai-ocr-status');
    el('ai-correct').dataset.busy = 'true';
    el('ai-correct-label').textContent = 'Hủy sửa';
    try {
      const chunks = [];
      let remaining = before.trim();
      while (remaining.length > 1500) {
        const sample = remaining.slice(0, 1500);
        let end = sample.lastIndexOf('\n');
        if (end < 650) end = sample.lastIndexOf('. ') + 1;
        if (end < 650) end = sample.lastIndexOf(' ');
        if (end < 1) end = 1500;
        chunks.push(remaining.slice(0, end));
        remaining = remaining.slice(end);
      }
      chunks.push(remaining);
      let output = '';
      for (const [i, text] of chunks.entries()) {
        status.textContent = 'Đang sửa đoạn ' + (i + 1) + '/' + chunks.length + '…';
        const data = await request('correct', { text }, job.signal);
        if (job !== correction || original.value !== before) return;
        output += text.match(/^\s*/)[0] + data.corrected + text.match(/\s*$/)[0];
      }
      if (output === before.trim()) {
        status.textContent = 'AI không đề xuất thay đổi.';
        return;
      }
      el('ai-corrected').value = output;
      status.textContent = 'Bản gốc vẫn ở phía trên. Bạn có thể chỉnh lại bản đề xuất.';
      show('ai-preview', true);
    } catch (error) {
      if (!job.signal.aborted) status.textContent = error.message;
    } finally {
      if (job === correction) {
        delete el('ai-correct').dataset.busy;
        el('ai-correct-label').textContent = 'AI sửa OCR';
      }
    }
  };
  el('ai-discard').onclick = () => {
    show('ai-preview', false);
    el('ai-ocr-status').textContent = '';
  };
  el('ai-apply').onclick = () => {
    if (before !== original.value || !el('ai-corrected').value.trim()) return;
    undo = before;
    replaceText(el('ai-corrected').value);
    show('ai-preview', false);
    show('ai-undo', true);
    el('ai-ocr-status').textContent = 'Đã áp dụng bản sửa.';
  };
  el('ai-undo').onclick = () => {
    if (undo != null) replaceText(undo);
    resetCorrection();
  };

  // Mỗi lần chuyển chương hoặc rời trình đọc đều hủy cả âm thanh đang tải.
  let voice, player, audioURL;
  const play = el('voice-play');
  const playLabel = play.querySelector('span');
  const voiceStatus = el('voice-status');
  function releaseAudio() {
    if (player) {
      player.onended = player.onerror = null;
      player.pause();
      player.removeAttribute('src');
      player = null;
    }
    if (audioURL) URL.revokeObjectURL(audioURL);
    audioURL = null;
  }
  function stopVoice(message = 'Giọng AI tiếng Việt') {
    voice?.abort();
    voice = null;
    releaseAudio();
    play.disabled = false;
    playLabel.textContent = 'Nghe chương';
    show('voice-stop', false);
    voiceStatus.textContent = message;
  }
  async function loadAudio(job, path, index) {
    const response = await fetch(path + index, { signal: job.signal });
    if (!response.ok) throw new Error();
    return { total: Number(response.headers.get('X-Audio-Parts')), blob: await response.blob() };
  }
  async function readPart(job, path, index, buffered) {
    releaseAudio();
    play.disabled = true;
    playLabel.textContent = 'Đang tải…';
    voiceStatus.textContent = 'Đang tạo giọng đọc cho đoạn ' + (index + 1);
    try {
      const { total, blob } = (await buffered) || await loadAudio(job, path, index);
      if (voice !== job) return;
      audioURL = URL.createObjectURL(blob);
      player = new Audio(audioURL);
      player.playbackRate = Number(el('voice-rate').value);
      // Chuẩn bị trước một đoạn để giảm khoảng lặng giữa hai phần.
      const next = index + 1 < total ? loadAudio(job, path, index + 1).catch(() => null) : null;
      player.onended = () => {
        if (voice !== job) return;
        if (next) readPart(job, path, index + 1, next);
        else stopVoice('Đã đọc hết chương');
      };
      player.onerror = () => stopVoice('Không phát được âm thanh.');
      voiceStatus.textContent = 'Đoạn ' + (index + 1) + '/' + total;
      try { await player.play(); }
      catch (error) { if (error.name !== 'NotAllowedError') throw error; }
      if (voice !== job) return;
      play.disabled = false;
      playLabel.textContent = player.paused ? 'Tiếp tục' : 'Tạm dừng';
    } catch {
      if (voice === job) stopVoice('Không tạo được giọng đọc. Hãy thử lại.');
    }
  }
  play.onclick = async () => {
    if (player) {
      const current = player;
      try {
        if (current.paused) await current.play();
        else current.pause();
        if (player === current) playLabel.textContent = current.paused ? 'Tiếp tục' : 'Tạm dừng';
      } catch { if (player === current) stopVoice('Không phát được âm thanh.'); }
      return;
    }
    const book = AppState.currentReadingBook;
    if (!book) return;
    voice = new AbortController();
    show('voice-stop', true);
    const path = '/api/ai/speech/' + encodeURIComponent(book.ProductID || book.id) + '/' + AppState.currentReadingChapter + '/';
    await readPart(voice, path, 0);
  };
  el('voice-stop').onclick = () => stopVoice();
  el('voice-rate').onchange = event => {
    if (player) player.playbackRate = Number(event.target.value);
  };

  const log = el('advisor-log');
  const input = el('advisor-input');
  const send = el('advisor-form').querySelector('button');
  const history = [];
  let chat;
  function toggle(open) {
    show('advisor', open);
    show('advisor-open', !open && ['home', 'book-detail'].includes(AppState.currentView));
    el('advisor-open').setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  }
  function clearChat() {
    chat?.abort();
    chat = null;
    history.length = 0;
    input.value = '';
    send.disabled = false;
    while (log.children.length > 2) log.lastElementChild.remove();
    show('advisor-suggestions', true);
  }
  function bubble(text, mine = false) {
    const node = document.createElement('div');
    node.className = 'rounded-xl p-3 whitespace-pre-wrap break-words ' + (mine
      ? 'ml-8 bg-black text-white dark:bg-white dark:text-black'
      : 'mr-3 bg-neutral-100 dark:bg-neutral-800');
    node.textContent = text;
    log.append(node);
    log.scrollTop = log.scrollHeight;
    return node;
  }
  async function ask(message) {
    if (!message || send.disabled) return;
    const job = chat = new AbortController();
    send.disabled = true;
    input.value = '';
    show('advisor-suggestions', false);
    bubble(message, true);
    const reply = bubble('Đang trả lời…');
    try {
      const data = await request('chat', { message, history }, job.signal);
      if (job !== chat) return;
      reply.textContent = data.answer;
      history.push(message, data.answer);
      if (history.length > 4) history.splice(0, 2);
      for (const book of data.books) {
        const button = document.createElement('button');
        button.className = 'block mt-2 w-full p-2 rounded-lg bg-white dark:bg-neutral-900 text-left text-xs font-semibold hover:underline';
        const detail = book.chapters === 0 ? 'Chưa có chương' : book.author;
        button.textContent = book.title + (detail ? ' · ' + detail : '') + ' →';
        button.onclick = () => { toggle(false); openBookDetailPage(book.id); };
        reply.append(button);
      }
    } catch (error) {
      if (job !== chat) return;
      reply.textContent = error.message;
      if (!input.value) input.value = message;
    } finally {
      if (job === chat) {
        send.disabled = false;
        log.scrollTop = log.scrollHeight;
      }
    }
  }
  el('advisor-form').onsubmit = event => { event.preventDefault(); ask(input.value.trim()); };
  el('advisor-suggestions').onclick = event => {
    if (event.target.tagName === 'BUTTON') ask(event.target.textContent);
  };
  el('advisor-open').onclick = () => toggle(true);
  el('advisor-close').onclick = () => toggle(false);
  el('advisor-clear').onclick = clearChat;
  el('advisor').onkeydown = event => { if (event.key === 'Escape') toggle(false); };
  window.bookAI = {
    resetCorrection, stopVoice,
    resetSession() { clearChat(); toggle(false); stopVoice(); resetCorrection(); },
    navigate(view) {
      if (view !== 'reader') stopVoice();
      show('advisor', false);
      show('advisor-open', ['home', 'book-detail'].includes(view));
      el('advisor-open').setAttribute('aria-expanded', 'false');
    }
  };
})();
