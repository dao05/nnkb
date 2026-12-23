// Run with docker compose exec -T bookverse_app node scripts/add-five-books.js
const fs = require('node:fs');
const path = require('node:path');
const db = require('../src/config/db');
const sync = require('../src/services/meili-sync.service');
const { catalogCategories } = require('../src/config/categories');
const books = require('./books-2026.json');

async function addBooks() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    for (const book of books) {
      const cover = '/images/books/' + book.id + '.svg';
      fs.accessSync(path.join(__dirname, '../public', cover));
      if (!catalogCategories([]).includes(book.category)) throw Error(book.category);
      const chapters = book.chapters.map(({ title, content }, i) => ({
        id: i + 1, chapterNumber: i + 1, ChapterNumber: i + 1, type: 'text',
        title, Title: title, content, Content: content
      }));
      const result = await client.query(`
        INSERT INTO "Products" ("ProductID", "ProductName", "ProductType", "PathImage",
          "Author", "Description", "AiSummary", "Price", "Pages", "Rating", "Reads",
          "Chapters", "ComposeYear", "PublishYear", "Publisher")
        VALUES ($1, $2, $3, $4, 'BookVerse · AI biên soạn', $5, $5, 129000, $6, 0, 0,
                $7::jsonb, '2026', '2026', 'BookVerse')
        ON CONFLICT ("ProductID") DO NOTHING
      `, [book.id, book.title, book.category, cover, book.description, chapters.length, JSON.stringify(chapters)]);
      if (!result.rowCount) {
        const existing = await client.query('SELECT "ProductName" FROM "Products" WHERE "ProductID"=$1', [book.id]);
        if (existing.rows[0]?.ProductName !== book.title) throw Error('Mã sách đã dùng: ' + book.id);
      }
      console.log(book.title, result.rowCount ? 'đã thêm' : 'đã có');
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  const result = await sync.syncAllProducts();
  if (result.status !== 'success') throw Error('Đã lưu vào PostgreSQL nhưng chưa đồng bộ tìm kiếm.');
}

addBooks().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => db.pool.end());
