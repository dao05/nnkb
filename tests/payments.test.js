const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const express = require('express');
const { newDb, DataType } = require('pg-mem');
const memory = newDb();
memory.public.registerFunction({ name: 'pg_try_advisory_lock', args: [DataType.integer, DataType.integer], returns: DataType.bool, implementation: () => true });
memory.public.registerFunction({ name: 'pg_advisory_unlock', args: [DataType.integer, DataType.integer], returns: DataType.bool, implementation: () => true });
memory.public.registerFunction({ name: 'jsonb_array_length', args: [DataType.jsonb], returns: DataType.integer, implementation: value => value.length });
memory.public.none(fs.readFileSync('init.sql', 'utf8').split('-- SEED DATA 1')[0]);
memory.public.none(fs.readFileSync('migrations/001-payments.sql', 'utf8'));
memory.public.none(fs.readFileSync('migrations/003-reviews.sql', 'utf8'));
memory.public.none(fs.readFileSync('migrations/004-review-moderation.sql', 'utf8'));
memory.public.none(fs.readFileSync('migrations/006-review-guard.sql', 'utf8'));
const { Pool } = memory.adapters.createPg();
const pool = new Pool();
require.cache[require.resolve('../src/config/db')] = { exports: { pool, query: (sql, args) => pool.query(sql, args) } };
process.env.PAYPAL_MODE = 'sandbox'; process.env.PAYPAL_CLIENT_ID = 'test'; process.env.PAYPAL_CLIENT_SECRET = 'test';
process.env.PAYPAL_VND_PER_USD = '25800';
const paypal = require('../src/services/paypal.service');
const orders = new Map();
let captures = 0;
let mismatch = false;
paypal.request = async (path, method, body) => {
  if (path === '/v2/checkout/orders') {
    const id = 'PAYPAL' + (orders.size + 1);
    const order = { id, status: 'CREATED', purchase_units: body.purchase_units, links: [{ rel: 'payer-action', href: `https://www.sandbox.paypal.com/checkoutnow?token=${id}` }] };
    orders.set(id, order); return order;
  }
  const id = path.split('/')[4]; const order = orders.get(id);
  if (!order) throw new Error('Missing mocked order');
  if (method === 'POST') {
    captures++;
    order.status = 'COMPLETED';
    order.purchase_units[0].payments = { captures: [{ id: 'CAPTURE' + id, status: 'COMPLETED', amount: { currency_code: 'USD', value: mismatch ? '0.01' : order.purchase_units[0].amount.value }, create_time: new Date().toISOString() }] };
    // Capture responses may omit purchase-unit metadata that GET returns.
    const response = structuredClone(order);
    delete response.purchase_units[0].custom_id;
    return response;
  }
  return order;
};
let server, base;
async function api(path, { cookie, body, method = body ? 'POST' : 'GET' } = {}) {
  const response = await fetch(base + '/api' + path, { method, headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
let reader, other, admin;
before(async () => {
  await pool.query(`INSERT INTO "Users" ("Username","Email","Password","FullName","Role") VALUES ('reader','reader@test.com','pass','Reader One','user'),('other','other@test.com','pass','Reader Two','user'),('admin','admin@test.com','pass','Admin','admin')`);
  for (const id of ['BOOK1','BOOK2']) await pool.query('INSERT INTO "Products" ("ProductID","ProductName","PathImage","ProductType","Author","Chapters") VALUES ($1,$2,\'cover\',\'Fiction\',\'Author\',$3)', [id, id, JSON.stringify([{ title: 'Chapter', content: 'PAID_SECRET', Content: 'PAID_SECRET', images: ['private-image'] }])]);
  const app = express(); app.use(express.json()); app.use('/api', require('../src/routes'));
  server = app.listen(0); await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  reader = (await api('/auth/login', { body: { username: 'reader', password: 'pass' } })).cookie;
  other = (await api('/auth/login', { body: { username: 'other', password: 'pass' } })).cookie;
  admin = (await api('/auth/login', { body: { username: 'admin', password: 'pass' } })).cookie;
  assert.ok(reader && other && admin);
});
after(async () => { server?.close(); await pool.end(); });
test('a book with no chapters cannot start checkout', async () => {
  await pool.query(`INSERT INTO "Products" ("ProductID","ProductName","PathImage","ProductType","Author","Chapters")
    VALUES ('EMPTY','Draft','cover','Fiction','Author','[]')`);
  const result = await api('/payments/orders', { cookie: reader, body: { productId: 'EMPTY' } });
  assert.equal(result.status, 409);
  assert.match(result.data.message, /chưa có chương/);
});
test('history and bookmarks are scoped to the signed-in user', async () => {
  const id = (await api('/auth/me', { cookie: reader })).data.user.id;
  for (const name of ['history', 'bookmarks']) {
    const path = '/' + name + '/' + id;
    assert.equal((await api(path)).status, 401);
    assert.equal((await api(path, { cookie: other })).status, 403);
    assert.equal((await api(path, { cookie: reader })).status, 200);
  }
});
test('readers can post reviews, only admins can list contact details and delete', async t => {
  t.mock.method(require('../src/services/ai.service'), 'moderate', async () => null);
  const path = '/products/BOOK1/reviews';
  const body = { fullName: 'Reader', phone: '0123456789', comment: 'Hay', rating: 4 };
  assert.equal((await api(path, { body })).status, 401);
  assert.equal((await api(path, { cookie: reader, body: { ...body, rating: 6 } })).status, 400);
  const result = await api(path, { cookie: reader, body });
  assert.equal(result.status, 201);
  const item = '/admin/reviews/' + result.data.data.ReviewID;
  const reviews = (await api(path)).data.data;
  assert.equal(reviews[0].Comment, body.comment);
  assert.ok(Number.isFinite(Date.parse(reviews[0].CreatedAt)));
  assert.equal(reviews[0].Phone, undefined);
  assert.equal((await api('/admin/reviews', { cookie: reader })).status, 403);
  assert.equal((await api('/admin/reviews', { cookie: admin })).data.data[0].Phone, body.phone);
  assert.equal((await api(item, { method: 'DELETE', cookie: reader })).status, 403);
  assert.equal((await api(item, { method: 'DELETE', cookie: admin })).status, 200);
  assert.equal((await api(item, { method: 'DELETE', cookie: admin })).status, 404);
  assert.deepEqual((await api(path)).data.data, []);
});
test('flagged reviews stay private until admin approval', async t => {
  t.mock.method(require('../src/services/ai.service'), 'moderate', async () => 'Spam');
  const path = '/products/BOOK1/reviews';
  const result = await api(path, { cookie: reader, body: { fullName: 'Reader', phone: '01234', comment: 'Test' } });
  assert.equal(result.data.pending, true);
  assert.equal((await api(path)).data.data.length, 0);
  const item = '/admin/reviews/' + result.data.data.ReviewID;
  assert.equal((await api(item + '/approve', { cookie: reader, body: {} })).status, 403);
  assert.equal((await api(item + '/approve', { cookie: admin, body: {} })).status, 200);
  assert.equal((await api(path)).data.data.length, 1);
  await api(item, { cookie: admin, method: 'DELETE' });
});
test('junk never reaches the model, storage, or moderation queue', async t => {
  const model = t.mock.method(require('../src/services/ai.service'), 'moderate', async () => null);
  const path = '/products/BOOK1/reviews';
  for (const comment of ['c'.repeat(19), 'gsEgịnáẸIKfgAHJNfjnắéuaếa', 'c . c C c c c c', 'abc'.repeat(5),
    '123456789', 'x\u200bx\u200bx\u200bx\u200bx\u200bx', '🔥'.repeat(10), 'qwertyuiop', 'hay hay hay hay hay']) {
    const result = await api(path, { cookie: reader, body: { fullName: 'An', phone: '01234', comment } });
    assert.equal(result.status, 422, comment);
  }
  assert.equal(model.mock.callCount(), 0);
  assert.deepEqual((await api('/admin/reviews', { cookie: admin })).data.data, []);
});
test('reject profanity before AI and storage, including disguised spellings and names', async t => {
  const model = t.mock.method(require('../src/services/ai.service'), 'moderate', async () => null);
  const send = (comment, fullName = 'An') => api('/products/BOOK1/reviews', {
    cookie: reader, body: { fullName, phone: '01234', comment }
  });
  for (const comment of ['nhu cc', 'Sách NHƯ C.C!', 'như c c', 'n.h.u.c.c', 'nhucc', 'nhuuu cccc',
    'như c\u200bc', 'jhay vcl', 'truyen cho cho doc', 'Truyện dành cho chó đọc!', 'sach cho ch0 d0c',
    'cho c.h.ó đọc', 'chỉ có đứa ngu mới thích cuốn này', 'ai đọc sách này là chó', 'tác giả là thằng ngu', 'đ.m', 'địt mẹ', 'd1t m3', 'đồ ngu', 'óc chó', 'như l0n',
    'như cặc', 'l*n', 'f.u.c.k', 'sh1t', 'đéo hay', 'ĐỊT'.normalize('NFD')]) {
    assert.equal((await send(comment)).status, 422, comment);
  }
  assert.equal((await send('Sách hay', 'ĐMM')).status, 422);
  assert.equal(model.mock.callCount(), 0);
  assert.deepEqual((await api('/admin/reviews', { cookie: admin })).data.data, []);
});

test('allow criticism, acronyms and Vietnamese words with ambiguous spellings', () => {
  const { hasProfanity } = require('../src/services/review-language');
  for (const text of ['Giấy phép CC BY', 'Còn các phần khác thì sao?', 'Cũng như các bạn khác',
    'Cái lớn nhất', 'Buổi sáng', 'Đồ ngủ', 'Bộ máy', 'Còn điểm trừ', 'Sách rất dở, phí tiền!',
    'Tác giả viết về những đứa trẻ lớn lên', 'Các câu chuyện về con chó', '10/10', 'Học lập trình C++',
    'Truyện kể về chú chó', 'Sách cho con đọc', 'Truyện cho bé đọc trước khi ngủ',
    'Cho chỗ đọc thoải mái', 'Chú chó đọc sách', 'Cho bố đọc thử', 'Truyện cho con chó nhỏ của em']) {
    assert.equal(hasProfanity(text), false, text);
  }
});

test('same account cannot race, repost or flood even after changing name and phone', async t => {
  const model = t.mock.method(require('../src/services/ai.service'), 'moderate', async () => null);
  const path = '/products/BOOK1/reviews';
  const body = { fullName: 'Reader', phone: '01234', comment: 'Cuốn này rất hay, đáng đọc!' };
  const concurrent = await Promise.all(Array.from({ length: 4 }, () => api(path, { cookie: reader, body })));
  assert.equal(concurrent.filter(r => r.status === 201).length, 1);
  const changed = { fullName: 'Other Name', phone: '55555', comment: 'CUON NAY rat hay... dang doc' };
  assert.equal((await api(path, { cookie: reader, body: changed })).status, 409);
  assert.equal((await api('/products/BOOK2/reviews', { cookie: reader, body: changed })).status, 409);
  assert.equal((await api(path, { cookie: reader, body: { ...changed, comment: 'Đoạn kết khá hay' } })).status, 429);
  assert.equal(model.mock.callCount(), 1);
  assert.equal((await api(path, { cookie: other, body })).status, 201);
  assert.equal((await api(path)).data.data.length, 2);
});
test('speech enforces paid access and validates chapter and part', async () => {
  const path = base + '/api/ai/speech/BOOK1/1/0';
  assert.equal((await fetch(path)).status, 401);
  assert.equal((await fetch(path, { headers: { cookie: reader } })).status, 402);
  assert.equal((await fetch(path + '9', { headers: { cookie: admin } })).status, 404);
});
test('AI text endpoints reject blank or oversized input', async () => {
  assert.equal((await api('/ai/chat', { body: { message: ' ' } })).status, 400);
  assert.equal((await api('/ai/correct', { body: { text: 'x'.repeat(1801) } })).status, 400);
});
test('catalog hides every content alias, images, and lists price 129000', async () => {
  for (const path of ['/products/all', '/products/BOOK1', '/products']) {
    const result = await api(path);
    assert.equal(result.status, 200); assert.ok(!JSON.stringify(result.data).includes('PAID_SECRET'));
    assert.ok(!JSON.stringify(result.data).includes('private-image'));
  }
  const result = await api('/products/BOOK1'); assert.equal(result.data.data.price, 129000);
});
test('server enforces login, paid access, and admin privileges', async () => {
  assert.equal((await api('/products/BOOK1/read')).status, 401);
  assert.equal((await api('/products/BOOK1/read', { cookie: reader })).status, 402);
  assert.equal((await api('/payments/revenue', { cookie: reader })).status, 403);
  assert.equal((await api('/products/BOOK1', { cookie: reader, method: 'DELETE' })).status, 403);
  assert.equal((await api('/export/json')).status, 401);
  assert.equal((await api('/products/BOOK1/read', { cookie: admin })).data.data.Chapters[0].content, 'PAID_SECRET');
});
test('order price is set on server; retry reuses same order; capture is owned and idempotent', async () => {
  const first = await api('/payments/orders', { cookie: reader, body: { productId: 'BOOK1', amount: '0.01', userId: 2 } });
  assert.equal(first.status, 200, JSON.stringify(first.data));
  assert.equal(Number(first.data.amountUSD), 5);
  const repeat = await api('/payments/orders', { cookie: reader, body: { productId: 'BOOK1' } });
  assert.equal(repeat.data.orderId, first.data.orderId);
  const path = `/payments/orders/${first.data.orderId}/capture`;
  assert.equal((await api(path, { cookie: other, body: {} })).status, 404);
  assert.equal((await api(path, { cookie: reader, body: {} })).status, 409);
  orders.get(first.data.orderId).status = 'APPROVED';
  const success = await api(path, { cookie: reader, body: {} }); assert.equal(success.status, 200, JSON.stringify(success.data));
  assert.equal((await api(path, { cookie: reader, body: {} })).status, 200);
  assert.equal(captures, 1);
  assert.equal((await api('/products/BOOK1/read', { cookie: reader })).data.data.Chapters[0].content, 'PAID_SECRET');
  assert.equal((await api('/products/BOOK1/read', { cookie: other })).status, 402);
  assert.equal((await api('/payments/orders', { cookie: reader, body: { productId: 'BOOK1' } })).status, 409);
  const mine = await api('/payments/mine', { cookie: reader });
  assert.equal(mine.data.data.filter(p => p.Status === 'COMPLETED').length, 1);
});
test('mismatched capture amount cannot unlock a book', async () => {
  const created = await api('/payments/orders', { cookie: reader, body: { productId: 'BOOK2' } });
  assert.equal(created.status, 200, JSON.stringify(created.data));
  orders.get(created.data.orderId).status = 'APPROVED'; mismatch = true;
  assert.equal((await api(`/payments/orders/${created.data.orderId}/capture`, { cookie: reader, body: {} })).status, 502);
  assert.equal((await api('/products/BOOK2/read', { cookie: reader })).status, 402);
});
test('logout invalidates server session', async () => {
  assert.equal((await api('/auth/me', { cookie: other })).status, 200);
  assert.equal((await api('/auth/logout', { cookie: other, body: {} })).status, 200);
  assert.equal((await api('/auth/me', { cookie: other })).status, 401);
});
test('admin revenue lists buyers, books, amounts and only counts successful payments', async () => {
  const result = await api('/payments/revenue', { cookie: admin });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  assert.equal(Number(result.data.summary.totalVND), 129000);
  assert.equal(Number(result.data.summary.totalUSD), 5);
  assert.equal(Number(result.data.summary.todayVND), 129000);
  assert.equal(result.data.summary.sales, 1);
  assert.ok(result.data.data.some(p => p.BuyerEmail === 'reader@test.com' && p.BookTitle === 'BOOK1' && p.CaptureID));
  const filtered = await api('/payments/revenue?status=COMPLETED&search=BOOK1', { cookie: admin });
  assert.equal(filtered.data.total, 1);
});
