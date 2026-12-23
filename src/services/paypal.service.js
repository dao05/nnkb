const BASES = { sandbox: 'https://api-m.sandbox.paypal.com', live: 'https://api-m.paypal.com' };
function config() {
  const rate = Number(process.env.PAYPAL_VND_PER_USD || 25800);
  const base = BASES[process.env.PAYPAL_MODE || 'sandbox'];
  if (!base || !process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET || !Number.isFinite(rate) || rate <= 0) throw new Error('Chưa cấu hình PayPal hợp lệ.');
  const amountUSD = (129000 / rate).toFixed(2);
  if (Number(amountUSD) <= 0) throw new Error('Tỷ giá PayPal không hợp lệ.');
  return { base, rate, amountUSD, mode: process.env.PAYPAL_MODE || 'sandbox' };
}
async function request(path, method = 'GET', body, requestId) {
  const { base } = config();
  const auth = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials', signal: AbortSignal.timeout(15000)
  });
  if (!auth.ok) throw new Error('Không thể kết nối tài khoản PayPal.');
  const token = await auth.json();
  const response = await fetch(`${base}${path}`, {
    method, headers: { Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(requestId ? { 'PayPal-Request-Id': requestId } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(25000)
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error('PayPal chưa thể xử lý giao dịch. Vui lòng thử lại.');
    error.alreadyCaptured = data.details?.some(d => d.issue === 'ORDER_ALREADY_CAPTURED');
    throw error;
  }
  return data;
}
function completedCapture(order, payment) {
  const unit = order.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  if (order.id !== payment.PayPalOrderID || unit?.reference_id !== payment.ID || unit?.custom_id !== payment.ID ||
      !capture || capture.amount?.currency_code !== 'USD' || Number(capture.amount.value) !== Number(payment.AmountUSD)) {
    throw new Error('Thông tin giao dịch PayPal không khớp đơn hàng.');
  }
  return capture;
}
module.exports = { config, request, completedCapture };
