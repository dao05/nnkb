const router = require('express').Router();
const ai = require('../services/ai.service');
const ProductModel = require('../models/product.model');
const { requireUser } = require('../middleware/auth');
const { canRead } = require('../middleware/book-access');

const usage = new Map();
function limit(req, res, next) {
  const now = Date.now();
  for (const [key, entry] of usage) if (entry.until < now) usage.delete(key);
  const key = req.user?.UserID ?? req.ip;
  const entry = usage.get(key) || { count: 0, until: now + 60000 };
  usage.set(key, entry);
  if (++entry.count > 25) return res.status(429).json({ success: false, message: 'Bạn gửi quá nhanh. Vui lòng thử lại sau một phút.' });
  next();
}

router.post('/correct', limit, async (req, res) => {
  const text = req.body?.text;
  if (typeof text !== 'string' || !text.trim() || text.length > 1800) {
    return res.status(400).json({ success: false, message: 'Mỗi đoạn OCR cần từ 1 đến 1.800 ký tự.' });
  }
  try {
    res.json({ success: true, corrected: await ai.correct(text.trim()) });
  } catch {
    res.status(503).json({ success: false, message: 'AI chưa sửa được đoạn này. Bản gốc vẫn được giữ nguyên.' });
  }
});

router.post('/chat', limit, async (req, res) => {
  const { message, history = [] } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 500 || !Array.isArray(history)) {
    return res.status(400).json({ success: false, message: 'Nhập câu hỏi về sách, tối đa 500 ký tự.' });
  }
  const context = history.slice(-4).filter(item => typeof item === 'string').map(item => item.slice(0, 450));
  try {
    res.json({ success: true, ...await ai.advise(message.trim(), context) });
  } catch {
    res.status(503).json({ success: false, message: 'Trợ lý sách chưa sẵn sàng. Bạn có thể thử lại sau hoặc dùng ô tìm kiếm.' });
  }
});

function parts(text) {
  const chunks = [];
  let current = '';
  for (const word of text.trim().split(/\s+/)) {
    if (current && current.length + word.length >= 650) {
      chunks.push(current);
      current = '';
    }
    current += (current ? ' ' : '') + word;
    if (current.length >= 320 && /[.!?…][”"]?$/.test(word)) {
      chunks.push(current);
      current = '';
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

router.get('/speech/:id/:chapter/:part', requireUser, limit, async (req, res) => {
  const { id, chapter, part } = req.params;
  try {
    if (!await canRead(req.user, id)) return res.sendStatus(402);
    const book = await ProductModel.getById(id);
    const ch = book?.Chapters?.[Number(chapter) - 1];
    const chunks = parts(ch?.content || ch?.Content || '');
    if (!Number.isInteger(Number(part)) || !chunks[Number(part)]) return res.sendStatus(404);
    const response = await fetch((process.env.VOICE_URL || 'http://localhost:8000') + '/speech', {
      method: 'POST', body: chunks[Number(part)], signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) throw new Error();
    const audio = Buffer.from(await response.arrayBuffer());
    if (audio.length <= 44 || audio.toString('ascii', 0, 4) !== 'RIFF') throw new Error();
    res.set('X-Audio-Parts', String(chunks.length)).type('audio/wav').send(audio);
  } catch {
    res.status(503).json({ success: false, message: 'Giọng đọc chưa sẵn sàng.' });
  }
});
module.exports = router;
