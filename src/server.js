const dns = require('dns');
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

process.on('uncaughtException', (err) => {
  console.warn('[Safe Server Warning] Uncaught exception caught:', err.message);
  console.error('[Safe Server Warning] Uncaught exception caught:', err.stack || err);
});

process.on('unhandledRejection', (reason) => {
  console.warn('[Safe Server Warning] Unhandled rejection caught:', reason);
});

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const routes = require('./routes');
const MeiliSyncService = require('./services/meili-sync.service');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware cơ bản
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Phục vụ tài nguyên tĩnh Frontend (TẦNG VIEW)
app.use(express.static(path.join(__dirname, '../public')));

// Gắn toàn bộ API Routes
app.use('/api', routes);

// SPA Fallback: Mọi route không phải API đều trả về index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Khởi chạy server
async function start() {
  const fs = require('fs');
  await db.query(fs.readFileSync(path.join(__dirname, '../migrations/001-payments.sql'), 'utf8'));
  await db.query(fs.readFileSync(path.join(__dirname, '../migrations/002-remove-legacy-covers.sql'), 'utf8'));
  await db.query(fs.readFileSync(path.join(__dirname, '../migrations/003-reviews.sql'), 'utf8'));
  await db.query(fs.readFileSync(path.join(__dirname, '../migrations/004-review-moderation.sql'), 'utf8'));
  await db.query(fs.readFileSync(path.join(__dirname, '../migrations/005-categories.sql'), 'utf8'));
  await db.query(fs.readFileSync(path.join(__dirname, '../migrations/006-review-guard.sql'), 'utf8'));
  return app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`  🚀 BookVerse Server MVC đang chạy tại cổng : ${PORT}`);
  console.log(`  🌐 Frontend View: http://localhost:${PORT}`);
  console.log(`  🔍 Meilisearch Engine: ${process.env.MEILI_HOST || 'http://localhost:7700'}`);
  console.log(`  🐘 PostgreSQL DB: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
  console.log(`=======================================================`);

  // Tự động kiểm tra và khởi tạo Meilisearch & đồng bộ dữ liệu
  setTimeout(async () => {
    try {
      console.log('[System] Bắt đầu khởi tạo chỉ mục Meilisearch và đồng bộ dữ liệu ban đầu...');
      const initOk = await MeiliSyncService.initMeiliIndex();
      if (initOk) {
        await MeiliSyncService.syncAllProducts();
      }
    } catch (err) {
      console.warn('[System Warning] Đồng bộ Meilisearch lúc khởi động gặp sự cố:', err.message);
    }
  }, 3000);
  });
}

if (require.main === module) start().catch(err => {
  console.error('[Startup] Không thể khởi tạo cơ sở dữ liệu:', err.message);
  process.exit(1);
});

module.exports = app;
module.exports.start = start;
