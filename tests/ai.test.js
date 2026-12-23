const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/config/db');
const ai = require('../src/services/ai.service');

function model(t, result, intent) {
  let first = true;
  return t.mock.method(global, 'fetch', async () => ({
    ok: true,
    json: async () => {
      const data = first && intent ? { intent, answer: '' } : result;
      first = false;
      return { message: { content: JSON.stringify(data) } };
    }
  }));
}

test('moderation queues uncertain comments even if the model is unreachable', async t => {
  const mock = model(t, { label: 'spam' });
  assert.equal(await ai.moderate('Mua ngay', 'Reader'), 'Quảng cáo hoặc spam');
  mock.mock.mockImplementation(async () => { throw new Error('offline'); });
  assert.equal(await ai.moderate('Some review', 'Reader'), 'AI tạm thời chưa phản hồi');
});

test('advisor only links to catalog books and deduplicates recommendations', async t => {
  t.mock.method(db, 'query', async () => ({ rows: [
    { id: 'A', title: 'Đắc Nhân Tâm', author: 'Dale Carnegie', summary: 'Giao tiếp', chapters: 3 }
  ] }));
  const api = model(t, { answer: 'Đọc Đắc Nhân Tâm.', ids: ['A', 'X', 'A'] }, 'find');
  const result = await ai.advise('Giao tiếp', ['Tắt đèn của ai?', 'Ngô Tất Tố']);
  const request = JSON.parse(api.mock.calls[1].arguments[1].body);
  assert.deepEqual(JSON.parse(request.messages[1].content).conversation, []);
  assert.deepEqual(result.books, [{ id: 'A', title: 'Đắc Nhân Tâm', author: 'Dale Carnegie', chapters: 3 }]);
});

test('title lookup covers the entire catalog, including short titles without chapters', async t => {
  const rows = Array.from({ length: 35 }, (_, i) => ({ title: 'Sách ' + i, id: String(i), chapters: 3 }));
  rows.push({ id: 'BK0001', title: 'Toán', chapters: 0 });
  t.mock.method(db, 'query', async () => ({ rows }));
  const api = t.mock.method(global, 'fetch', async () => { throw new Error('AI offline'); });
  for (const q of ['có sách nào tên Toán không', 'có sách Toán không?', 'toan', 'Có cuốn “TOÁN” ko?', 'Toán có đọc được chưa?']) {
    const result = await ai.advise(q);
    assert.equal(result.books[0].id, 'BK0001');
    assert.match(result.answer, /chưa có chương/);
  }
  const ready = await ai.advise('Sách 7');
  assert.match(ready.answer, /3 chương/);
  assert.equal(api.mock.callCount(), 0);
});

test('OCR rejects model output that drops most of the scan', async t => {
  t.mock.method(db, 'query', async () => ({ rows: [] }));
  model(t, { corrected: 'ok' });
  await assert.rejects(ai.correct('Đây là một đoạn văn bản bị lỗi.'), /Unreliable/);
});

test('advisor finds an exact title in its reply when the model omits IDs', async t => {
  t.mock.method(db, 'query', async () => ({ rows: [
    { id: 'A', title: 'Đắc Nhân Tâm (How to Win Friends)', author: 'Dale Carnegie' }
  ] }));
  model(t, { answer: 'Bạn nên đọc Đắc Nhân Tâm.', ids: [] }, 'find');
  assert.equal((await ai.advise('Giao tiếp', [])).books[0].id, 'A');
});

test('a capability question after a recommendation never fetches or links books', async t => {
  const sql = t.mock.method(db, 'query', async () => { throw new Error('Unexpected catalog lookup'); });
  const api = model(t, { intent: 'chat', answer: 'Mình hiểu về lập trình.', ids: ['BK-KN01'] });
  const response = await ai.advise('m biết viết code k', ['Gợi ý sách', 'Đọc Đắc Nhân Tâm.']);
  assert.deepEqual(response, { answer: 'Mình hiểu về lập trình.', books: [] });
  assert.equal(sql.mock.callCount(), 0);
  const payload = JSON.parse(api.mock.calls[0].arguments[1].body);
  const input = JSON.parse(payload.messages[1].content);
  assert.deepEqual(input.conversation.map(m => m.role), ['user', 'assistant']);
  assert.equal(input.catalog, undefined);
});

test('discussion answers do not add unsolicited book cards', async t => {
  t.mock.method(db, 'query', async () => ({ rows: [{ id: 'A', title: 'Tắt Đèn', author: 'Ngô Tất Tố' }] }));
  model(t, { answer: 'Tắt Đèn của Ngô Tất Tố.', ids: ['A'] });
  const result = await ai.advise('Tắt Đèn của ai?');
  assert.match(result.answer, /Ngô Tất Tố/);
  assert.deepEqual(result.books, []);
});
