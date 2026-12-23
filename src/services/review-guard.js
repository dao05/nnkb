const db = require('../config/db');
const ai = require('./ai.service');
const ProductModel = require('../models/product.model');
const { hasProfanity } = require('./review-language');
const inFlight = new Set();

function clean(text) {
  return text.normalize('NFKC').replace(/[\p{Cf}\u034f\ufe00-\ufe0f]/gu, '').trim();
}

function fingerprint(text) {
  return clean(text).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]/gu, '');
}

function isNoise(text) {
  const raw = clean(text);
  const key = fingerprint(raw);
  if (!key) return true;
  if (/^\d+$/.test(key)) return !/^(?:[1-5]\s*\/\s*5|(?:10|[1-9])\s*\/\s*10)$/.test(raw);
  if (/(.)\1{5,}/u.test(key) || /(\p{Extended_Pictographic})\1{5,}/u.test(raw)) return true;
  if (key.length >= 8 && /^(.{2,80}?)\1{2,}$/u.test(key)) return true;
  if (key.length >= 10 && !/\s/.test(raw) && (key + key).indexOf(key, 1) < key.length) return true;
  if (/(.{2,20}?)\1{4,}/u.test(key)) return true;
  if (/^(?:qwerty|asdfgh|zxcvbn|abcdefg|12345678)/.test(key)) return true;

  // Catch keyboard mashing even when a Vietnamese input method adds tone marks.
  for (const token of raw.match(/[\p{L}\p{N}]+/gu) || []) {
    const word = fingerprint(token);
    if (word.length < 8 || !/^[a-z0-9]+$/.test(word)) continue;
    const switches = token.match(/\p{Ll}\p{Lu}|\p{Lu}\p{Ll}/gu)?.length || 0;
    if (switches >= 4 || /[bcdfghjklmnpqrstvwxz]{6}/.test(word)) return true;
    if (word.length >= 12 && (token.match(/[^\x00-\x7f]/gu)?.length || 0) >= 3) return true;
  }
  return false;
}

const rejection = (status, message, retry = 0) => ({ status, message, retry });

async function checkFrequency(query, userId, productId, key) {
  const now = Date.now();
  const { rows } = await query(`
    SELECT "ProductID", "Comment", "CreatedAt" FROM "Reviews"
    WHERE "UserID" = $1 AND "CreatedAt" >= $2 ORDER BY "CreatedAt" DESC
  `, [userId, new Date(now - 86400000)]);
  const sameBook = rows.filter(r => r.ProductID === productId);
  if (sameBook.some(r => fingerprint(r.Comment) === key)) {
    return rejection(409, 'Bạn đã gửi nội dung này cho sách trong 24 giờ qua.');
  }
  if (key.length >= 15 && rows.some(r => fingerprint(r.Comment) === key && now - r.CreatedAt < 300000)) {
    return rejection(409, 'Bạn vừa gửi nội dung giống hệt cho sách khác. Hãy viết nhận xét riêng cho từng cuốn.');
  }
  const wait = Math.max(
    sameBook.length ? +sameBook[0].CreatedAt + 30000 - now : 0,
    rows.length >= 5 ? +rows[4].CreatedAt + 300000 - now : 0
  );
  if (wait > 0) {
    const seconds = Math.ceil(wait / 1000);
    return rejection(429, 'Bạn gửi quá nhanh. Vui lòng đợi ' + seconds + ' giây trước khi gửi tiếp.', seconds);
  }
}

async function submit(userId, productId, review) {
  const { fullName, comment } = review;
  if (hasProfanity(comment)) return rejection(422, 'Đánh giá chứa từ ngữ tục tĩu hoặc xúc phạm. Vui lòng sửa nội dung trước khi gửi.');
  if (hasProfanity(fullName)) return rejection(422, 'Tên hiển thị chứa từ ngữ không phù hợp. Vui lòng đổi tên.');
  if (isNoise(comment)) return rejection(422, 'Nội dung có dấu hiệu spam. Hãy viết cảm nhận về sách thay cho chuỗi ký tự lặp hoặc ngẫu nhiên.');
  if (isNoise(fullName)) return rejection(422, 'Tên hiển thị không hợp lệ. Vui lòng kiểm tra lại tên.');
  if (inFlight.has(userId)) return rejection(429, 'Đánh giá trước của bạn đang được xử lý.', 2);
  inFlight.add(userId);
  try {
    const key = fingerprint(comment);
    const blocked = await checkFrequency(db.query, userId, productId, key);
    if (blocked) return blocked;
    const reason = await ai.moderate(comment, fullName);
    // Keep model inference outside the transaction. Recheck after taking the
    // account lock so concurrent requests from other servers cannot slip in.
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT "UserID" FROM "Users" WHERE "UserID" = $1 FOR UPDATE', [userId]);
      const conflict = await checkFrequency(client.query.bind(client), userId, productId, key);
      if (conflict) {
        await client.query('ROLLBACK');
        return conflict;
      }
      const data = await ProductModel.addReview(productId, { ...review, reason, userId }, client);
      await client.query('COMMIT');
      return { data, pending: Boolean(reason) };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } finally {
    inFlight.delete(userId);
  }
}

module.exports = { submit, isNoise, fingerprint };
