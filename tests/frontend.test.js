const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');

async function testWindow(t) {
  const { window } = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), {
    url: 'http://localhost:3000', runScripts: 'outside-only'
  });
  t.after(() => window.close());
  window.scrollTo = () => {};
  window.fetch = async () => ({ json: async () => ({ success: true, data: [] }) });
  window.eval(fs.readFileSync('public/js/app.js', 'utf8'));
  window.eval(fs.readFileSync('public/js/payments.js', 'utf8'));
  window.eval(fs.readFileSync('public/js/ai.js', 'utf8'));
  await new Promise(resolve => window.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  await window.authReady;
  return window;
}

test('catalog and editor share all genres, including empty and newly populated ones', async t => {
  const w = await testWindow(t);
  const { catalogCategories, normalizeCategory } = require('../src/config/categories');
  const categories = catalogCategories([]);
  assert.equal(categories.length, 24);
  assert.ok(!categories.includes('Truyện Tranh'));
  assert.equal(normalizeCategory('Truyện Tranh & Dân Gian'), 'Truyện Thiếu Nhi');
  const books = [{ ProductID: 'A', ProductName: 'Dế Mèn', ProductType: 'Truyện Thiếu Nhi' }];
  w.fetch = async () => ({ json: async () => ({ success: true, data: books, categories }) });
  await w.loadCatalogBooks();
  const el = id => w.document.getElementById(id);
  assert.deepEqual([...el('admin-book-category').options].map(o => o.value), categories);
  el('category-more').value = 'Ngoại Ngữ';
  el('category-more').onchange();
  assert.match(el('books-grid').textContent, /Không tìm thấy/);
  books.push({ ProductID: 'B', ProductName: 'Tiếng Anh', ProductType: 'Ngoại Ngữ' });
  await w.loadCatalogBooks();
  assert.match(el('books-grid').textContent, /Tiếng Anh/);
  assert.doesNotMatch(el('books-grid').textContent, /Dế Mèn/);
  w.document.querySelector('.cat-pill[value="Truyện Thiếu Nhi"]').click();
  assert.match(el('books-grid').textContent, /Dế Mèn/);
});

test('AI corrections require approval, are reversible, and cannot overwrite new OCR', async t => {
  const w = await testWindow(t);
  const el = id => w.document.getElementById(id);
  const text = el('ocr-result-text');
  const result = { ok: true, json: async () => ({ success: true, corrected: 'đọc sách' }) };
  w.fetch = async () => result;
  text.value = 'đoc sach';
  await el('ai-correct').onclick();
  assert.equal(el('ai-corrected').value, 'đọc sách');
  assert.equal(text.value, 'đoc sach');
  el('ai-apply').click();
  assert.equal(text.value, 'đọc sách');
  el('ai-undo').click();
  assert.equal(text.value, 'đoc sach');
  let finish;
  w.fetch = async () => new Promise(resolve => { finish = resolve; });
  const pending = el('ai-correct').onclick();
  w.resetOcr();
  finish(result);
  await pending;
  assert.equal(text.value, '');
  assert.equal(el('ai-corrected').value, '');
  assert.ok(el('ai-preview').classList.contains('hidden'));
});

test('advisor renders plain text, links to the selected book and clears chat', async t => {
  const w = await testWindow(t);
  const el = id => w.document.getElementById(id);
  w.fetch = async () => ({ ok: true, json: async () => ({
    success: true, answer: '<b>Gợi ý</b>', books: [{ id: 'A', title: 'Số Đỏ', author: 'Vũ Trọng Phụng' }]
  }) });
  let selected;
  w.openBookDetailPage = id => { selected = id; };
  el('advisor-open').click();
  el('advisor-input').value = 'Văn học';
  el('advisor-form').dispatchEvent(new w.Event('submit', { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(el('advisor-log').querySelector('b'), null);
  assert.match(el('advisor-log').textContent, /Số Đỏ/);
  el('advisor-log').lastElementChild.querySelector('button').click();
  assert.equal(selected, 'A');
  el('advisor-clear').click();
  assert.doesNotMatch(el('advisor-log').textContent, /Số Đỏ/);
});

test('chapter drafts stay in their book, including when editing requests arrive out of order', async t => {
  const w = await testWindow(t);
  const content = w.document.getElementById('admin-ch-content');
  const book = id => ({ ok: true, json: async () => ({ success: true, data: {
    ProductID: id, PathImage: '/cover.jpg', Chapters: [{ title: 'One', content: id + '1' }, { title: 'Two', content: id + '2' }]
  } }) });
  let saved;
  w.loadAdminDashboard = w.loadCatalogBooks = () => {};
  w.fetch = async (url, options) => {
    if (options?.method === 'PUT') saved = JSON.parse(options.body);
    return book(url.split('/').pop());
  };
  await w.openBookModalForEdit('A');
  assert.equal(content.value, 'A1');
  content.value = '';
  await w.handleAdminSaveBook({ preventDefault() {} });
  assert.equal(saved, undefined, 'an empty chapter 1 must not move chapter 2 into its place');
  assert.equal(w.AppState.adminCurrentEditChapter, 1);
  content.value = 'abcádăl';
  w.addNewAdminChapterTab();
  assert.equal(content.value, '');
  content.value = 'A3';
  w.switchAdminChapterEditTab(1);
  assert.equal(content.value, 'abcádăl');
  await w.handleAdminSaveBook({ preventDefault() {} });
  assert.deepEqual(saved.Chapters.map(ch => ch.content), ['abcádăl', 'A2', 'A3']);
  let finish;
  w.fetch = url => url.endsWith('/A') ? new Promise(resolve => { finish = resolve; }) : book('B');
  const pending = w.openBookModalForEdit('A');
  await w.openBookModalForEdit('B');
  finish(book('A'));
  await pending;
  assert.equal(content.value, 'B1');
  assert.equal(w.AppState.adminCurrentEditId, 'B');
  w.openBookModalForCreate();
  assert.equal(content.value, '');
});

test('OCR reset clears selection, file, results and stats even during scan or translation', async t => {
  const w = await testWindow(t);
  const el = id => w.document.getElementById('ocr-' + id);
  let finish;
  w.fetch = (url, options) => new Promise(resolve => {
    if (url.endsWith('/scan')) assert.equal(options.body.get('language'), 'eng');
    finish = () => resolve({ json: async () => ({ success: true, data: { text: 'old' }, translated: 'old' }) });
  });
  w.AppState.currentOcrFile = new w.File(['test'], 'example.png');
  el('preview-img').src = 'data:image/png;base64,AA==';
  el('preview-img').classList.remove('hidden');
  el('lang-select').value = 'eng';
  const pending = w.executeOcrScan();
  w.AppState.ocrCropBox = { width: 50, height: 30 };
  el('stat-words').textContent = '99';
  w.resetOcr();
  finish();
  await pending;
  assert.equal(el('result-text').value, '');
  assert.equal(el('stat-words').textContent, '0');
  assert.equal(el('run-btn').disabled, false);
  assert.equal(el('preview-img').hasAttribute('src'), false);
  assert.equal(w.AppState.currentOcrFile, null);
  assert.equal(w.AppState.ocrCropBox, null);
  el('result-text').value = 'translate';
  const translation = w.translateOcrTextToVietnamese();
  w.resetOcr();
  finish();
  await translation;
  assert.equal(el('translated-text').value, '');
  assert.equal(el('status-badge').textContent, 'Sẵn sàng');
});

test('review moderation treats comments as text and asks before deleting', async t => {
  const w = await testWindow(t);
  w.AppState.currentUser = { role: 'admin' };
  const reviews = [{ ReviewID: 7, FullName: 'A', ProductName: 'B', Comment: '<b>test</b>', Rating: 5 }];
  w.fetch = async (url, options) => {
    if (options?.method === 'DELETE' && url === '/api/admin/reviews/7') reviews.pop();
    return { ok: true, json: async () => ({ success: true, data: reviews }) };
  };
  await w.openAdminReviews();
  assert.doesNotMatch(w.document.getElementById('payment-panel-body').textContent, /Invalid Date/);
  assert.equal(w.reviewDate({}), '');
  assert.match(w.reviewDate('2026-11-04T06:43:37.572Z'), /2026/);
  assert.equal(w.document.querySelector('#payment-panel-body article p').textContent, '<b>test</b>');
  const button = w.document.querySelector('#payment-panel-body article button');
  w.confirm = () => false;
  await button.onclick();
  assert.equal(reviews.length, 1);
  w.confirm = () => true;
  await button.onclick();
  assert.equal(reviews.length, 0);
  assert.match(w.document.getElementById('payment-panel-body').textContent, /Chưa có đánh giá/);
});

test('search ignores stale replies and supports Vietnamese without accents offline', async t => {
  const w = await testWindow(t);
  const list = w.document.getElementById('search-results-list');
  const badge = w.document.getElementById('search-latency-badge');
  w.AppState.allBooks = [{ ProductID: 'A', ProductName: 'Số Đỏ', Author: 'Vũ Trọng Phụng' }];
  let run, finish;
  w.setTimeout = fn => { run = fn; };
  w.fetch = () => new Promise(resolve => { finish = resolve; });
  w.handleGlobalSearch('tat');
  const old = run();
  w.fetch = async () => ({ ok: true, json: async () => ({
    engine: 'meilisearch', hits: w.AppState.allBooks, processingTimeMs: 0
  }) });
  w.handleGlobalSearch('so do');
  await run();
  finish({ ok: true, json: async () => ({ hits: [] }) });
  await old;
  assert.match(list.textContent, /Số Đỏ/);
  assert.equal(badge.textContent, 'Meilisearch · 0 ms');
  w.fetch = async () => { throw new Error('offline'); };
  w.handleGlobalSearch('vu trong phung');
  await run();
  assert.match(list.textContent, /Số Đỏ/);
  assert.match(badge.textContent, /đã tải/);
});
test('frontend initializes once, blocks unpaid reading, and renders checkout and revenue', async () => {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => { if (error.type !== 'not-implemented') errors.push(error.message); });
  const dom = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), { url: 'http://localhost:3000', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole });
  const window = dom.window;
  window.scrollTo = () => {}; window.lucide = { createIcons() {} };
  window.HTMLCanvasElement.prototype.getContext = () => ({ clearRect() {} });
  window.fetch = async path => {
    let status = 200, data = { success: true, data: [] };
    if (path === '/api/auth/me') data = { success: true, user: { id: 1, username: 'reader', fullName: 'Reader', email: 'reader@test.com', role: 'user' } };
    if (path === '/api/products/BOOK1/read') { status = 402; data = { success: false }; }
    if (path === '/api/products/BOOK1') data = { success: true, data: { ProductID: 'BOOK1', ProductName: '<Book>', Chapters: [{ title: 'Chapter' }] } };
    if (path === '/api/payments/config') data = { success: true, priceVND: 129000, amountUSD: '5.00', exchangeRate: 25800, mode: 'sandbox' };
    if (path.startsWith('/api/payments/revenue')) data = { success: true, summary: { totalVND: 129000, todayVND: 129000, totalUSD: 5, sales: 1 }, data: [{ BuyerName: '<script>buyer</script>', BuyerEmail: 'reader@test.com', BookTitle: '<Book>', AmountVND: 129000, AmountUSD: '5.00', Status: 'COMPLETED', CreatedAt: new Date().toISOString(), PayPalOrderID: 'ORDER1' }], total: 1, page: 1 };
    return { ok: status < 400, status, json: async () => data };
  };
  window.eval(fs.readFileSync('public/js/app.js', 'utf8'));
  window.eval(fs.readFileSync('public/js/payments.js', 'utf8'));
  await new Promise(resolve => window.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  await window.authReady;
  assert.equal(window.AppState.currentUser.username, 'reader');
  assert.equal(window.document.querySelectorAll('script[src*="/js/app.js"]').length, 1);
  await window.loadBookIntoReader('BOOK1', 1);
  assert.equal(window.AppState.currentReadingBook, null);
  assert.match(window.document.getElementById('payment-panel-body').textContent, /5.00 USD/);
  assert.ok(window.document.getElementById('paypal-checkout'));
  assert.ok(!window.document.querySelector('#payment-panel-body book'));
  window.AppState.currentUser.role = 'admin';
  await window.openRevenue();
  assert.match(window.document.getElementById('revenue-rows').textContent, /reader@test.com/);
  assert.ok(!window.document.querySelector('#revenue-rows script'));
  assert.equal(window.document.getElementById('revenue-next').disabled, true);
  assert.deepEqual(errors, []);
  dom.window.close();
});

test('PayPal return automatically confirms payment and opens the purchased book', async () => {
  const dom = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), {
    url: 'http://localhost:3000/?payment=return&token=PAYPAL123', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const window = dom.window;
  const requests = [];
  window.scrollTo = () => {}; window.lucide = { createIcons() {} };
  window.HTMLCanvasElement.prototype.getContext = () => ({ clearRect() {} });
  let opened;
  const bookOpened = new Promise(resolve => { opened = resolve; });
  window.fetch = async (path, options) => {
    requests.push({ path, method: options?.method || 'GET' });
    let data = { success: true, data: [] };
    if (path === '/api/auth/me') data = { success: true, user: { id: 1, username: 'reader', role: 'user' } };
    if (path === '/api/payments/orders/PAYPAL123/capture') data = { success: true, productId: 'BOOK1' };
    if (path === '/api/products/BOOK1/read') {
      data = { success: true, data: { ProductID: 'BOOK1', ProductName: 'Paid book', Chapters: [{ title: 'Chapter 1', content: 'Purchased content' }] } };
      opened();
    }
    return { ok: true, status: 200, json: async () => data };
  };
  try {
    window.eval(fs.readFileSync('public/js/app.js', 'utf8'));
    window.eval(fs.readFileSync('public/js/payments.js', 'utf8'));
    await bookOpened;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requests.filter(r => r.path.endsWith('/capture') && r.method === 'POST').length, 1);
    assert.equal(window.document.getElementById('payment-panel'), null);
    assert.equal(window.location.search, '');
    assert.equal(window.AppState.currentView, 'reader');
    assert.match(window.document.getElementById('reader-body-text').textContent, /Purchased content/);
  } finally { dom.window.close(); }
});

test('admin chooses a cover file, uploads on save, and keeps the cover when editing without a new file', async () => {
  const dom = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), { url: 'http://localhost:3000', runScripts: 'outside-only', pretendToBeVisual: true });
  const window = dom.window;
  window.scrollTo = () => {}; window.lucide = { createIcons() {} };
  window.HTMLCanvasElement.prototype.getContext = () => ({ clearRect() {} });
  window.URL.createObjectURL = () => 'blob:cover-preview'; window.URL.revokeObjectURL = () => {};
  const saved = []; let uploads = 0;
  window.fetch = async (url, options) => {
    let data = { success: true, data: [] };
    if (url === '/api/products/cover') {
      assert.ok(options.body.get('cover'));
      uploads++; data = { success: true, path: '/uploads/book-covers/saved.png' };
    } else if (url === '/api/products' && options?.method === 'POST' || url === '/api/products/BOOK1' && options?.method === 'PUT') {
      saved.push(JSON.parse(options.body));
    } else if (url === '/api/products/BOOK1') {
      data.data = { ProductID: 'BOOK1', ProductName: 'Book', Author: 'Author', PathImage: '/uploads/book-covers/saved.png', Chapters: [] };
    }
    return { ok: true, status: 200, json: async () => data };
  };
  try {
    window.eval(fs.readFileSync('public/js/app.js', 'utf8'));
    await new Promise(resolve => window.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    await window.authReady;
    window.loadAdminDashboard = () => {}; window.loadCatalogBooks = () => {};
    window.openBookModalForCreate();
    const input = window.document.getElementById('admin-book-image');
    assert.equal(input.type, 'file'); assert.equal(input.required, true);
    assert.ok(!window.document.body.textContent.includes('Link ảnh bìa:'));
    const file = new window.File(['image'], 'cover.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    window.previewAdminBookCover(input);
    assert.equal(window.document.getElementById('admin-book-image-preview').src, 'blob:cover-preview');
    await window.handleAdminSaveBook({ preventDefault() {} });
    assert.equal(uploads, 1); assert.equal(saved[0].PathImage, '/uploads/book-covers/saved.png');
    Object.defineProperty(input, 'files', { configurable: true, value: [] });
    await window.openBookModalForEdit('BOOK1');
    assert.equal(input.required, false);
    await window.handleAdminSaveBook({ preventDefault() {} });
    assert.equal(uploads, 1); assert.equal(saved[1].PathImage, '/uploads/book-covers/saved.png');
  } finally { dom.window.close(); }
});
