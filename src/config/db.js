const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  user: process.env.DB_USER || 'bookverse_admin',
  password: process.env.DB_PASSWORD || 'bookverse_pass',
  database: process.env.DB_NAME || 'bookverse_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('connect', () => {
  console.log('[PostgreSQL] Đã kết nối cơ sở dữ liệu PostgreSQL thành công.');
});

pool.on('error', (err) => {
  console.error('[PostgreSQL Error] Lỗi kết nối PostgreSQL không mong muốn:', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
