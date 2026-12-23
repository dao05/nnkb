const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { newDb, DataType } = require('pg-mem');
test('legacy cover cleanup removes external URLs, preserves uploaded covers and books, and can run again', () => {
  const database = newDb();
  database.public.registerFunction({ name: 'trim', args: [DataType.text], returns: DataType.text, implementation: value => value.trim() });
  database.public.none(`CREATE TABLE "Products" ("ProductID" TEXT PRIMARY KEY, "ProductName" TEXT, "PathImage" TEXT NOT NULL);
    INSERT INTO "Products" VALUES ('old1','Book 1','https://images.example.com/old.jpg'), ('old2','Book 2','HTTP://example.com/cover.png'),
      ('old3','Book 3','//example.com/cover.jpg'), ('uploaded','Uploaded book','/uploads/book-covers/abc.png'), ('local','Local book','/images/local.png');`);
  const migration = fs.readFileSync('migrations/002-remove-legacy-covers.sql', 'utf8');
  database.public.none(migration);
  database.public.none(migration);
  const books = database.public.many('SELECT * FROM "Products" ORDER BY "ProductID"');
  assert.equal(books.length, 5);
  assert.equal(books.find(b => b.ProductID === 'uploaded').PathImage, '/uploads/book-covers/abc.png');
  assert.equal(books.find(b => b.ProductID === 'local').PathImage, '/images/local.png');
  assert.equal(books.filter(b => b.PathImage === '/images/book-placeholder.svg').length, 3);
  assert.equal(books.find(b => b.ProductID === 'old1').ProductName, 'Book 1');
});
