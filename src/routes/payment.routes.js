const router = require('express').Router();
const { randomUUID } = require('crypto');
const db = require('../config/db');
const paypal = require('../services/paypal.service');
const { requireUser, requireAdmin } = require('../middleware/auth');
const wrap = fn => async (req, res) => { try { await fn(req, res); } catch (err) { res.status(502).json({ success: false, message: err.message }); } };
// Serialize checkout/capture for one buyer, including retries in multiple tabs.
const checkout = fn => wrap(async (req, res) => {
  const client = await db.pool.connect();
  let locked = false;
  try {
    locked = (await client.query('SELECT pg_try_advisory_lock(129000, $1) AS locked', [req.user.UserID])).rows[0].locked;
    if (!locked) return res.status(409).json({ success: false, message: 'Giao dịch đang xử lý. Vui lòng thử lại sau vài giây.' });
    await fn(req, res);
  } finally {
    try { if (locked) await client.query('SELECT pg_advisory_unlock(129000, $1)', [req.user.UserID]); }
    finally { client.release(); }
  }
});
router.get('/config', requireUser, wrap(async (req, res) => {
  const c = paypal.config();
  res.json({ success: true, priceVND: 129000, amountUSD: c.amountUSD, exchangeRate: c.rate, mode: c.mode });
}));
router.get('/mine', requireUser, wrap(async (req, res) => {
  const result = await db.query('SELECT * FROM "BookPayments" WHERE "UserID"=$1 ORDER BY "CreatedAt" DESC LIMIT 200', [req.user.UserID]);
  res.json({ success: true, data: result.rows });
}));
router.post('/orders', requireUser, checkout(async (req, res) => {
  const c = paypal.config();
  const product = (await db.query('SELECT "ProductID", "ProductName", jsonb_array_length("Chapters") AS chapter_count FROM "Products" WHERE "ProductID"=$1', [req.body.productId])).rows[0];
  if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sách.' });
  if (!product.chapter_count) return res.status(409).json({ success: false, message: 'Sách chưa có chương, chưa mở bán.' });
  const owned = await db.query('SELECT 1 FROM "BookPayments" WHERE "UserID"=$1 AND "ProductID"=$2 AND "Status"=\'COMPLETED\'', [req.user.UserID, product.ProductID]);
  if (owned.rowCount) return res.status(409).json({ success: false, message: 'Bạn đã mua sách này.' });
  const existing = await db.query('SELECT * FROM "BookPayments" WHERE "UserID"=$1 AND "ProductID"=$2 AND "Status" IN (\'CREATED\',\'APPROVED\',\'PENDING\')', [req.user.UserID, product.ProductID]);
  const inserted = existing.rowCount ? existing : await db.query(`INSERT INTO "BookPayments" ("ID", "UserID", "ProductID", "BuyerName", "BuyerEmail", "BookTitle", "AmountUSD", "ExchangeRate")
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
  [randomUUID(), req.user.UserID, product.ProductID, req.user.FullName, req.user.Email, product.ProductName, c.amountUSD, c.rate]);
  const payment = inserted.rows[0];
  if (['APPROVED', 'PENDING'].includes(payment.Status)) return res.status(409).json({ success: false, message: 'Giao dịch đang xử lý. Hãy kiểm tra lại trong Sách đã mua.' });
  const origin = new URL(process.env.APP_URL || 'http://localhost:3000').origin;
  let order;
  if (payment.PayPalOrderID) {
    order = await paypal.request(`/v2/checkout/orders/${payment.PayPalOrderID}`);
  } else {
    order = await paypal.request('/v2/checkout/orders', 'POST', {
      intent: 'CAPTURE', purchase_units: [{ reference_id: payment.ID, custom_id: payment.ID,
        description: `BookVerse: ${product.ProductName}`.slice(0, 127), amount: { currency_code: 'USD', value: Number(payment.AmountUSD).toFixed(2) } }],
      payment_source: { paypal: { experience_context: { shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW',
        return_url: `${origin}/?payment=return`, cancel_url: `${origin}/?payment=cancel` } } }
    }, payment.ID);
    await db.query('UPDATE "BookPayments" SET "PayPalOrderID"=$1 WHERE "ID"=$2', [order.id, payment.ID]);
  }
  const approvalUrl = order.links?.find(l => ['payer-action', 'approve'].includes(l.rel))?.href;
  if (!approvalUrl) {
    if (['VOIDED', 'EXPIRED'].includes(order.status)) await db.query('UPDATE "BookPayments" SET "Status"=\'FAILED\' WHERE "ID"=$1', [payment.ID]);
    return res.status(409).json({ success: false, message: 'Đơn đã được duyệt hoặc hết hạn. Kiểm tra lại trong Sách đã mua, hoặc thử mua lại nếu đơn hết hạn.' });
  }
  res.json({ success: true, orderId: order.id, approvalUrl, amountUSD: payment.AmountUSD });
}));
router.post('/orders/:orderId/capture', requireUser, checkout(async (req, res) => {
  if (!/^[A-Z0-9]{5,40}$/.test(req.params.orderId)) return res.status(400).json({ success: false, message: 'Mã PayPal không hợp lệ.' });
  const payment = (await db.query('SELECT * FROM "BookPayments" WHERE "PayPalOrderID"=$1 AND "UserID"=$2', [req.params.orderId, req.user.UserID])).rows[0];
  if (!payment) return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch của bạn.' });
  if (payment.Status === 'COMPLETED') return res.json({ success: true, productId: payment.ProductID });
  let order = await paypal.request(`/v2/checkout/orders/${payment.PayPalOrderID}`);
  if (order.status === 'APPROVED') {
    // Persist approval first so another request cannot start a second purchase.
    await db.query('UPDATE "BookPayments" SET "Status"=\'APPROVED\' WHERE "ID"=$1 AND "Status"=\'CREATED\'', [payment.ID]);
    try { await paypal.request(`/v2/checkout/orders/${payment.PayPalOrderID}/capture`, 'POST', {}, `capture-${payment.ID}`); }
    catch (err) { if (!err.alreadyCaptured) throw err; }
    // Capture can omit custom_id/reference_id even after taking payment.
    // Read the canonical order before validating; never relax ownership or amount checks.
    order = await paypal.request(`/v2/checkout/orders/${payment.PayPalOrderID}`);
  }
  if (!order.purchase_units?.[0]?.payments?.captures?.length) return res.status(409).json({ success: false, message: 'Chưa thanh toán. Hãy tiếp tục qua nút PayPal của sách.' });
  const capture = paypal.completedCapture(order, payment);
  if (order.status === 'COMPLETED' && capture.status === 'COMPLETED') {
    await db.query('UPDATE "BookPayments" SET "Status"=\'COMPLETED\', "CaptureID"=$1, "PaidAt"=COALESCE("PaidAt",$2::timestamptz) WHERE "ID"=$3', [capture.id, capture.create_time || new Date(), payment.ID]);
    return res.json({ success: true, productId: payment.ProductID });
  }
  await db.query('UPDATE "BookPayments" SET "Status"=$1 WHERE "ID"=$2 AND "Status"<>\'COMPLETED\'', [capture.status === 'PENDING' ? 'PENDING' : 'FAILED', payment.ID]);
  res.status(409).json({ success: false, message: 'PayPal chưa xác nhận thu tiền. Bạn có thể kiểm tra lại giao dịch sau.' });
}));
router.get('/revenue', requireAdmin, wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const status = ['COMPLETED','CREATED','APPROVED','PENDING','FAILED'].includes(req.query.status) ? req.query.status : '';
  const search = String(req.query.search || '').slice(0, 200);
  const vietnamDate = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const todayStart = new Date(`${vietnamDate}T00:00:00+07:00`);
  const tomorrowStart = new Date(todayStart.getTime() + 86400000);
  const filter = `WHERE ($1='' OR "Status"=$1) AND ($2='' OR "BuyerName" ILIKE '%'||$2||'%' OR "BuyerEmail" ILIKE '%'||$2||'%' OR "BookTitle" ILIKE '%'||$2||'%' OR "PayPalOrderID" ILIKE '%'||$2||'%')`;
  const [summary, rows, count] = await Promise.all([
    db.query(`SELECT COUNT(*)::int AS sales, COALESCE(SUM("AmountVND"),0) AS "totalVND", COALESCE(SUM("AmountUSD"),0) AS "totalUSD", COALESCE(SUM(CASE WHEN "PaidAt">=$1 AND "PaidAt"<$2 THEN "AmountVND" ELSE 0 END),0) AS "todayVND" FROM "BookPayments" WHERE "Status"='COMPLETED'`, [todayStart, tomorrowStart]),
    db.query(`SELECT * FROM "BookPayments" ${filter} ORDER BY COALESCE("PaidAt", "CreatedAt") DESC LIMIT 25 OFFSET $3`, [status,search,(page-1)*25]),
    db.query(`SELECT COUNT(*)::int AS total FROM "BookPayments" ${filter}`, [status,search])
  ]);
  res.json({ success: true, summary: summary.rows[0], data: rows.rows, page, total: count.rows[0].total });
}));
module.exports = router;
