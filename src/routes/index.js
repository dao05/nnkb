const express = require('express');
const router = express.Router();

const productRoutes = require('./product.routes');
const searchRoutes = require('./search.routes');
const orderRoutes = require('./order.routes');
const ocrRoutes = require('./ocr.routes');
const exportRoutes = require('./export.routes');
const db = require('../config/db');
const { authenticate, createSession, requireAdmin, requireUser } = require('../middleware/auth');
router.use(authenticate);
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.use('/payments', require('./payment.routes'));
router.use('/admin', requireAdmin);
const ProductController = require('../controllers/product.controller');
router.get('/admin/reviews', ProductController.listReviews);
router.post('/admin/reviews/:id/approve', ProductController.approveReview);
router.delete('/admin/reviews/:id', ProductController.deleteReview);

router.use('/products', productRoutes);
router.use('/search', searchRoutes);
router.use('/orders', requireAdmin, orderRoutes);
router.use('/ocr', ocrRoutes);
router.use('/ai', require('./ai.routes'));
router.use('/export', requireAdmin, exportRoutes);

router.get('/auth/me', requireUser, (req, res) => res.json({ success: true, user: {
  id: req.user.UserID, username: req.user.Username, fullName: req.user.FullName,
  email: req.user.Email, role: req.user.Role, avatar: req.user.Avatar
} }));
router.post('/auth/logout', async (req, res) => {
  try {
    if (req.sessionHash) await db.query('DELETE FROM "Sessions" WHERE "TokenHash"=$1', [req.sessionHash]);
    res.clearCookie('bv_session', { path: '/' });
    res.json({ success: true });
  } catch { res.status(500).json({ success: false, message: 'Không thể đăng xuất.' }); }
});

// Auth Route (Form Đăng nhập & Đăng ký với phân quyền Admin / Độc giả)
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, username } = req.body;
    const accountKey = (email || username || '').trim();
    if (!accountKey || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập Email / Tên tài khoản và Mật khẩu.' });
    }
    const result = await db.query(
      'SELECT "UserID", "Username", "Email", "FullName", "Role", "Avatar" FROM "Users" WHERE (LOWER("Email") = LOWER($1) OR LOWER("Username") = LOWER($1)) AND "Password" = $2',
      [accountKey, password]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Tài khoản hoặc mật khẩu không chính xác.' });
    }
    const user = result.rows[0];
    await createSession(res, user.UserID);
    return res.status(200).json({
      success: true,
      message: `Đăng nhập thành công! Chào mừng ${user.FullName}`,
      user: {
        id: user.UserID,
        username: user.Username,
        email: user.Email,
        fullName: user.FullName,
        role: user.Role === 'admin' ? 'admin' : 'user',
        avatar: user.Avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi đăng nhập.', error: err.message });
  }
});

router.post('/auth/register', async (req, res) => {
  try {
    const { username, email, password, fullName } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ tên đăng nhập, email và mật khẩu.' });
    }
    const check = await db.query('SELECT "UserID" FROM "Users" WHERE LOWER("Email") = LOWER($1) OR LOWER("Username") = LOWER($2)', [email, username]);
    if (check.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Tên người dùng hoặc Email này đã tồn tại.' });
    }
    const insertRes = await db.query(
      'INSERT INTO "Users" ("Username", "Email", "Password", "FullName", "Role", "Avatar") VALUES ($1, $2, $3, $4, $5, $6) RETURNING "UserID", "Username", "Email", "FullName", "Role", "Avatar"',
      [username.trim(), email.trim(), password, fullName || username.trim(), 'user', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80']
    );
    const user = insertRes.rows[0];
    await createSession(res, user.UserID);
    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản độc giả thành công!',
      user: {
        id: user.UserID,
        username: user.Username,
        email: user.Email,
        fullName: user.FullName,
        role: 'user',
        avatar: user.Avatar,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi đăng ký tài khoản.', error: err.message });
  }
});

// Chỉ cho phép truy cập tủ sách và lịch sử của phiên đăng nhập hiện tại.
router.use(['/history', '/bookmarks'], requireUser);
function requireOwner(req, res, next) {
  const id = req.params.userId ?? req.body.userId;
  if (String(req.user.UserID) !== String(id)) {
    return res.status(403).json({ success: false, message: 'Bạn chỉ có thể truy cập dữ liệu của mình.' });
  }
  next();
}

// Bookmarks / Tủ sách yêu thích
router.get('/bookmarks/:userId', requireOwner, async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await db.query(
      `SELECT b."BookmarkID", b."CreatedAt", p."ProductID", p."ProductName", p."PathImage", p."ProductType", p."Author", p."Rating", p."Reads", jsonb_array_length(p."Chapters") as chapters_count
       FROM "Bookmarks" b
       JOIN "Products" p ON b."ProductID" = p."ProductID"
       WHERE b."UserID" = $1
       ORDER BY b."CreatedAt" DESC`,
      [userId]
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi lấy tủ sách yêu thích.', error: err.message });
  }
});

router.post('/bookmarks', requireOwner, async (req, res) => {
  try {
    const { userId, productId } = req.body;
    if (!userId || !productId) {
      return res.status(400).json({ success: false, message: 'Thiếu userId hoặc productId.' });
    }
    const check = await db.query('SELECT "BookmarkID" FROM "Bookmarks" WHERE "UserID" = $1 AND "ProductID" = $2', [userId, productId]);
    if (check.rows.length > 0) {
      await db.query('DELETE FROM "Bookmarks" WHERE "UserID" = $1 AND "ProductID" = $2', [userId, productId]);
      return res.status(200).json({ success: true, isBookmarked: false, message: 'Đã xóa khỏi Tủ sách yêu thích.' });
    } else {
      await db.query('INSERT INTO "Bookmarks" ("UserID", "ProductID") VALUES ($1, $2)', [userId, productId]);
      return res.status(200).json({ success: true, isBookmarked: true, message: 'Đã thêm vào Tủ sách yêu thích!' });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật yêu thích.', error: err.message });
  }
});

// Reading History / Lịch sử đọc sách
router.get('/history/:userId', requireOwner, async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await db.query(
      `SELECT h."HistoryID", h."CurrentChapter", h."ProgressPercent", h."UpdatedAt", 
              p."ProductID", p."ProductName", p."PathImage", p."ProductType", p."Author", jsonb_array_length(p."Chapters") as chapters_count
       FROM "ReadingHistory" h
       JOIN "Products" p ON h."ProductID" = p."ProductID"
       WHERE h."UserID" = $1
       ORDER BY h."UpdatedAt" DESC`,
      [userId]
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi lấy lịch sử đọc.', error: err.message });
  }
});

router.post('/history', requireOwner, async (req, res) => {
  try {
    const { userId, productId, chapter = 1, progress = 0 } = req.body;
    if (!userId || !productId) {
      return res.status(400).json({ success: false, message: 'Thiếu userId hoặc productId.' });
    }
    await db.query(
      `INSERT INTO "ReadingHistory" ("UserID", "ProductID", "CurrentChapter", "ProgressPercent", "UpdatedAt")
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT ("UserID", "ProductID")
       DO UPDATE SET "CurrentChapter" = EXCLUDED."CurrentChapter", "ProgressPercent" = EXCLUDED."ProgressPercent", "UpdatedAt" = CURRENT_TIMESTAMP`,
      [userId, productId, chapter, progress]
    );
    // Tăng số lượt đọc của sách
    if (req.body.openedBook !== false) await db.query('UPDATE "Products" SET "Reads" = COALESCE("Reads", 0) + 1 WHERE "ProductID" = $1', [productId]);
    return res.status(200).json({ success: true, message: 'Đã lưu tiến độ đọc.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật tiến độ đọc.', error: err.message });
  }
});

// Admin Dashboard Stats
router.get('/admin/stats', async (req, res) => {
  try {
    const booksCount = await db.query('SELECT COUNT(*) as count, SUM("Reads") as total_reads FROM "Products"');
    const categories = await require('../models/product.model').getCategories();
    const usersCount = await db.query('SELECT COUNT(*) as count FROM "Users"');
    const ocrCount = await db.query('SELECT COUNT(*) as count FROM "OcrLogs"');

    const topBooks = await db.query('SELECT "ProductID", "ProductName", "Author", "ProductType", "Reads", "Rating" FROM "Products" ORDER BY "Reads" DESC LIMIT 5');
    const categoryStats = await db.query('SELECT "ProductType" as category, COUNT(*) as count FROM "Products" GROUP BY "ProductType"');

    return res.status(200).json({
      success: true,
      stats: {
        totalBooks: parseInt(booksCount.rows[0].count, 10),
        totalReads: parseInt(booksCount.rows[0].total_reads || 0, 10),
        totalCategories: categories.length,
        totalUsers: parseInt(usersCount.rows[0].count, 10),
        totalOcrScans: parseInt(ocrCount.rows[0].count, 10),
        topBooks: topBooks.rows,
        categoryStats: categoryStats.rows,
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi lấy thống kê quản trị.', error: err.message });
  }
});

// Contact Route (Form Liên hệ)
router.post('/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập Họ tên, Email và Nội dung tin nhắn.' });
    }
    await db.query(
      'INSERT INTO "Contacts" ("FullName", "Email", "Phone", "Subject", "Message") VALUES ($1, $2, $3, $4, $5)',
      [name, email, phone || '', subject || 'Góp ý', message]
    );
    return res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi liên hệ! Đội ngũ BookVerse sẽ phản hồi sớm nhất.',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi gửi liên hệ.', error: err.message });
  }
});

// Health check route
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'BookVerse Express MVC API',
  });
});

module.exports = router;
