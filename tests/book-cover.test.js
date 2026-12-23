const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const path = require('path');
const express = require('express');
const { directory } = require('../src/middleware/book-cover-upload');
let server, base;
const files = [];
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64');
before(async () => {
  const app = express();
  app.use((req, res, next) => { if (req.get('x-test-role')) req.user = { Role: req.get('x-test-role') }; next(); });
  app.use('/api/products', require('../src/routes/product.routes'));
  app.use(express.static(path.join(__dirname, '../public')));
  server = app.listen(0); await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server?.close();
  for (const filename of files) await fs.unlink(path.join(directory, filename));
});
async function upload(data, role = 'admin', name = 'cover.png', type = 'image/png') {
  const body = new FormData();
  body.append('cover', new Blob([data], { type }), name);
  return fetch(base + '/api/products/cover', { method: 'POST', headers: role ? { 'x-test-role': role } : {}, body });
}
test('only administrators can upload covers', async () => {
  assert.equal((await upload(png, '')).status, 401);
  assert.equal((await upload(png, 'user')).status, 403);
});
test('uploaded cover is stored under a generated name and can be viewed', async () => {
  const response = await upload(png, 'admin', '../../unsafe.html');
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.match(result.path, /^\/uploads\/book-covers\/[a-f0-9-]+\.png$/);
  files.push(path.basename(result.path));
  const image = await fetch(base + result.path);
  assert.equal(image.status, 200);
  assert.match(image.headers.get('content-type'), /image\/png/);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
});
test('rejects disguised HTML, missing images, and files over 5 MB', async () => {
  assert.equal((await upload('<script>alert(1)</script>')).status, 400);
  assert.equal((await upload(Buffer.alloc(5 * 1024 * 1024 + 1))).status, 400);
  const empty = await fetch(base + '/api/products/cover', { method: 'POST', headers: { 'x-test-role': 'admin' }, body: new FormData() });
  assert.equal(empty.status, 400);
});
