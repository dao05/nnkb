const crypto = require('crypto');
const db = require('../config/db');
const hash = token => crypto.createHash('sha256').update(token).digest('hex');
const cookieOptions = () => ({ httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === 'true', path: '/', maxAge: 7 * 86400000 });
async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO "Sessions" VALUES ($1, $2, NOW() + INTERVAL \'7 days\')', [hash(token), userId]);
  res.cookie('bv_session', token, cookieOptions());
}
async function authenticate(req, res, next) {
  try {
    const token = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('bv_session='))?.slice(11);
    if (token && /^[a-f0-9]{64}$/.test(token)) {
      const result = await db.query('SELECT u.* FROM "Sessions" s JOIN "Users" u ON u."UserID"=s."UserID" WHERE s."TokenHash"=$1 AND s."ExpiresAt">NOW()', [hash(token)]);
      req.user = result.rows[0];
      req.sessionHash = hash(token);
    }
    // Prevent cross-origin mutations using cookie authentication.
    const origin = req.get('origin');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin) {
      if (new URL(origin).host !== req.get('host')) return res.status(403).json({ success: false, message: 'Nguồn yêu cầu không hợp lệ.' });
    }
    next();
  } catch { res.status(503).json({ success: false, message: 'Không thể xác thực phiên đăng nhập.' }); }
}
function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập lại.' });
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập lại.' });
  if (req.user.Role !== 'admin') return res.status(403).json({ success: false, message: 'Chỉ quản trị viên được truy cập.' });
  next();
}
module.exports = { authenticate, createSession, requireUser, requireAdmin };
