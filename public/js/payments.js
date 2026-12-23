// Checkout uses a PayPal hosted approval page; only the server creates/captures orders.
const moneyVND = amount => Number(amount || 0).toLocaleString('vi-VN') + 'đ';
const paymentLabel = { CREATED: 'Chờ thanh toán', APPROVED: 'Đã duyệt, chờ thu tiền', PENDING: 'PayPal đang xử lý', COMPLETED: 'Thành công', FAILED: 'Không thành công' };
function paymentText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
async function paymentAPI(path, options) {
  const response = await fetch('/api' + path, options);
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || 'Không thể xử lý yêu cầu.');
  return data;
}
function paymentPost(path, body = {}) {
  return paymentAPI(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
function closePaymentPanel() { document.getElementById('payment-panel')?.remove(); }
function paymentPanel(title) {
  closePaymentPanel();
  const panel = document.createElement('div');
  panel.id = 'payment-panel';
  panel.className = 'fixed inset-0 z-[100] bg-black/70 overflow-y-auto p-4 sm:p-8';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', title);
  panel.innerHTML = `<div class="max-w-7xl mx-auto p-5 sm:p-8 rounded-xl bg-white dark:bg-[#0b0f17] text-neutral-900 dark:text-neutral-100 shadow-xl"><div class="flex items-center justify-between gap-4 mb-6"><h1 class="text-2xl font-bold">${paymentText(title)}</h1><button class="px-4 py-2 rounded-lg border" onclick="closePaymentPanel()" aria-label="Đóng">Đóng</button></div><div id="payment-panel-body" aria-live="polite">Đang tải...</div></div>`;
  document.body.append(panel);
  panel.querySelector('button').focus();
  return panel.querySelector('#payment-panel-body');
}
async function updatePurchaseInfo(book) {
  let element = document.getElementById('book-purchase-info');
  if (!element) {
    element = document.createElement('div'); element.id = 'book-purchase-info';
    element.className = 'mt-4 p-4 rounded-lg border border-amber-300 dark:border-amber-800 text-sm';
    document.getElementById('detail-book-description')?.after(element);
  }
  const id = book.ProductID || book.id;
  if (!(book.Chapters || book.chapters)?.length) {
    element.textContent = 'Sách đang được cập nhật nội dung, chưa mở bán.';
    return;
  }
  element.textContent = '129.000đ / sách · Mua một lần để đọc toàn bộ chương.';
  if (AppState.currentUser?.role === 'admin') { element.textContent = 'Quản trị viên có quyền xem toàn bộ nội dung sách.'; return; }
  const button = document.createElement('button');
  button.className = 'block mt-3 px-4 py-2 rounded-lg bg-amber-400 text-black font-bold';
  button.textContent = 'Mua quyền đọc · 129.000đ'; button.onclick = () => openPurchase(id); element.append(button);
  if (AppState.currentUser) {
    try {
      const purchases = await paymentAPI('/payments/mine');
      if (AppState.currentDetailBook !== book) return;
      if (purchases.data.some(p => p.ProductID === id && p.Status === 'COMPLETED')) {
        element.firstChild.textContent = 'Đã mua · Đọc toàn bộ sách bất cứ lúc nào.';
        button.textContent = 'Đọc sách'; button.onclick = () => startReadingChapter(id, 1);
      }
    } catch { /* The checkout reports session or network errors when opened. */ }
  }
}
async function openPurchase(productId) {
  if (!AppState.currentUser) { openAuthModal('login'); return; }
  const body = paymentPanel('Mua quyền đọc sách');
  try {
    const [config, purchases, result] = await Promise.all([
      paymentAPI('/payments/config'), paymentAPI('/payments/mine'), paymentAPI(`/products/${encodeURIComponent(productId)}`)
    ]);
    if (!(result.data.Chapters || result.data.chapters)?.length) {
      body.textContent = 'Sách đang được cập nhật nội dung, chưa mở bán.';
      return;
    }
    if (purchases.data.some(p => p.ProductID === productId && p.Status === 'COMPLETED')) {
      closePaymentPanel(); await loadBookIntoReader(productId, 1); return;
    }
    const pending = purchases.data.find(p => p.ProductID === productId && ['CREATED', 'APPROVED', 'PENDING'].includes(p.Status));
    if (pending) { config.amountUSD = pending.AmountUSD; config.exchangeRate = pending.ExchangeRate; }
    body.innerHTML = `<h2 class="font-bold text-xl mb-4">${paymentText(result.data.ProductName)}</h2><p class="text-3xl font-bold mb-3">129.000đ</p><p>Mua một lần, mở toàn bộ chương cho tài khoản ${paymentText(AppState.currentUser.email)}.</p><p class="mt-3">Thanh toán qua PayPal: <strong>${paymentText(config.amountUSD)} USD</strong></p><p class="text-sm text-neutral-500 mt-2">Tỷ giá cấu hình: 1 USD = ${moneyVND(config.exchangeRate)}. PayPal có thể áp dụng tỷ giá/phí khi đổi tiền từ nguồn thanh toán của bạn.</p><p id="checkout-error" class="text-red-500 mt-3" role="alert"></p><button id="paypal-checkout" class="mt-5 bg-[#ffc439] text-black px-6 py-3 rounded-lg font-bold">Thanh toán bằng PayPal</button>`;
    body.querySelector('#paypal-checkout').onclick = async event => {
      event.target.disabled = true; event.target.textContent = 'Đang chuyển đến PayPal...';
      try {
        const order = await paymentPost('/payments/orders', { productId });
        window.location.assign(order.approvalUrl);
      } catch (err) {
        body.querySelector('#checkout-error').textContent = err.message;
        event.target.disabled = false; event.target.textContent = 'Thanh toán bằng PayPal';
      }
    };
  } catch (err) { body.textContent = err.message; }
}
async function checkPayment(orderId) {
  try {
    const data = await paymentPost(`/payments/orders/${encodeURIComponent(orderId)}/capture`);
    showToast('Thanh toán thành công! Sách đã được mở khóa.', 'success');
    return data;
  } catch (err) { showToast(err.message, 'error'); throw err; }
}
async function openMyPurchases() {
  if (!AppState.currentUser) { openAuthModal('login'); return; }
  const body = paymentPanel('Sách đã mua & giao dịch PayPal');
  try {
    const { data } = await paymentAPI('/payments/mine');
    body.textContent = '';
    if (!data.length) { body.textContent = 'Chưa có giao dịch. Chọn sách trong thư viện để mua quyền đọc với giá 129.000đ/sách.'; return; }
    data.forEach(payment => {
      const row = document.createElement('div'); row.className = 'border rounded-lg p-4 mb-3 flex flex-wrap justify-between gap-4';
      row.innerHTML = `<div><h2 class="font-bold">${paymentText(payment.BookTitle)}</h2><p>${moneyVND(payment.AmountVND)} · ${paymentText(payment.AmountUSD)} USD · ${paymentText(paymentLabel[payment.Status] || payment.Status)}</p><p class="text-xs text-neutral-500">${paymentText(payment.PayPalOrderID || 'Đang tạo đơn')} · ${new Date(payment.PaidAt || payment.CreatedAt).toLocaleString('vi-VN')}</p></div>`;
      const button = document.createElement('button'); button.className = 'border rounded-lg px-4 py-2 font-bold';
      if (payment.Status === 'COMPLETED' && payment.ProductID) {
        button.textContent = 'Đọc sách'; button.onclick = () => { closePaymentPanel(); startReadingChapter(payment.ProductID, 1); };
      } else if (payment.PayPalOrderID && payment.Status !== 'FAILED') {
        button.textContent = 'Kiểm tra giao dịch'; button.onclick = async () => {
          button.disabled = true;
          try { await checkPayment(payment.PayPalOrderID); await openMyPurchases(); } catch {} finally { button.disabled = false; }
        };
      } else if (payment.ProductID) {
        button.textContent = 'Mua lại / Tiếp tục'; button.onclick = () => openPurchase(payment.ProductID);
      } else { button.textContent = 'Sách không còn trong thư viện'; button.disabled = true; }
      row.append(button); body.append(row);
    });
  } catch (err) { body.textContent = err.message; }
}
let revenuePage = 1;
async function openRevenue() {
  if (AppState.currentUser?.role !== 'admin') return;
  const body = paymentPanel('Doanh thu & lịch sử thanh toán');
  body.innerHTML = `<div id="revenue-summary" class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"></div><p class="text-sm text-neutral-500 mb-4">Doanh số gộp từ giao dịch thành công, chưa trừ phí PayPal. VND là giá niêm yết; USD là số tiền đã thu qua PayPal. Ngày tính theo giờ Việt Nam.</p><div class="flex flex-wrap gap-3 mb-4"><input id="revenue-search" aria-label="Tìm giao dịch" placeholder="Tên, email, sách, mã PayPal" class="border rounded-lg p-2 bg-transparent"><select id="revenue-status" aria-label="Trạng thái" class="border rounded-lg p-2 bg-white dark:bg-neutral-900"><option value="">Tất cả trạng thái</option>${Object.entries(paymentLabel).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select><button onclick="revenuePage=1;loadRevenue()" class="border rounded-lg px-4 py-2">Lọc / Làm mới</button></div><div class="overflow-x-auto"><table class="w-full text-sm text-left"><thead><tr class="border-b"><th class="p-3">Độc giả</th><th class="p-3">Sách</th><th class="p-3">Số tiền</th><th class="p-3">Trạng thái</th><th class="p-3">Thời gian</th><th class="p-3">Mã PayPal / Capture</th></tr></thead><tbody id="revenue-rows"></tbody></table></div><div class="flex gap-4 items-center mt-4"><button id="revenue-prev" onclick="revenuePage--;loadRevenue()" class="border rounded-lg px-3 py-2">Trước</button><span id="revenue-page"></span><button id="revenue-next" onclick="revenuePage++;loadRevenue()" class="border rounded-lg px-3 py-2">Sau</button></div>`;
  revenuePage = 1; await loadRevenue();
}
async function loadRevenue() {
  const rows = document.getElementById('revenue-rows'); if (!rows) return;
  rows.innerHTML = '<tr><td colspan="6" class="p-4">Đang tải...</td></tr>';
  try {
    const params = new URLSearchParams({ page: revenuePage, search: document.getElementById('revenue-search').value, status: document.getElementById('revenue-status').value });
    const data = await paymentAPI('/payments/revenue?' + params);
    document.getElementById('revenue-summary').innerHTML = [
      ['Tổng doanh số', moneyVND(data.summary.totalVND)], ['Hôm nay', moneyVND(data.summary.todayVND)],
      ['Đã thu PayPal', Number(data.summary.totalUSD).toFixed(2) + ' USD'], ['Sách bán thành công', data.summary.sales]
    ].map(([label, value]) => `<div class="border rounded-lg p-4"><p class="text-sm text-neutral-500">${label}</p><p class="font-bold text-2xl mt-2">${paymentText(value)}</p></div>`).join('');
    rows.innerHTML = data.data.map(p => `<tr class="border-b align-top"><td class="p-3"><strong>${paymentText(p.BuyerName)}</strong><br>${paymentText(p.BuyerEmail)}<br><small>ID: ${paymentText(p.UserID || 'Đã xóa')}</small></td><td class="p-3">${paymentText(p.BookTitle)}</td><td class="p-3 whitespace-nowrap">${moneyVND(p.AmountVND)}<br>${paymentText(p.AmountUSD)} USD</td><td class="p-3 ${p.Status === 'COMPLETED' ? 'text-green-600' : 'text-amber-600'}">${paymentText(paymentLabel[p.Status] || p.Status)}</td><td class="p-3">${new Date(p.PaidAt || p.CreatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td><td class="p-3 text-xs font-mono">${paymentText(p.PayPalOrderID || '—')}<br>${paymentText(p.CaptureID || '—')}</td></tr>`).join('') || '<tr><td colspan="6" class="p-6 text-center">Không có giao dịch phù hợp.</td></tr>';
    document.getElementById('revenue-page').textContent = `Trang ${data.page} · ${data.total} giao dịch`;
    document.getElementById('revenue-prev').disabled = data.page <= 1;
    document.getElementById('revenue-next').disabled = data.page * 25 >= data.total;
  } catch (err) { rows.innerHTML = `<tr><td colspan="6" class="p-4 text-red-500">${paymentText(err.message)}</td></tr>`; }
}
document.addEventListener('DOMContentLoaded', async () => {
  const adminHeader = document.querySelector('#view-admin h1')?.parentElement?.parentElement;
  const revenueButton = document.createElement('button');
  revenueButton.textContent = 'Doanh thu & Thanh toán'; revenueButton.className = 'mt-3 px-4 py-2 rounded-lg bg-amber-400 text-black text-sm font-bold';
  revenueButton.onclick = openRevenue; adminHeader?.append(revenueButton);
  const purchasesButton = document.createElement('button'); purchasesButton.textContent = 'Sách đã mua / Thanh toán';
  purchasesButton.className = 'block w-full text-left px-4 py-3 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800';
  purchasesButton.onclick = openMyPurchases;
  (document.getElementById('user-dropdown-panel') || document.getElementById('user-dropdown-card'))?.append(purchasesButton);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closePaymentPanel(); });
  await window.authReady;
  const params = new URLSearchParams(location.search);
  if (!params.has('payment')) return;
  const action = params.get('payment'), orderId = params.get('token');
  if (action === 'cancel') {
    showToast('Đã hủy thao tác thanh toán. Sách chưa được mở khóa.', 'info');
    history.replaceState({}, '', location.pathname);
  } else if (action === 'return' && orderId) {
    if (!AppState.currentUser) { showToast('Đăng nhập lại rồi vào Sách đã mua để kiểm tra giao dịch.', 'info'); openAuthModal('login'); return; }
    const body = paymentPanel('Xác nhận thanh toán PayPal');
    body.textContent = 'Đang xác nhận với PayPal. Vui lòng chờ...';
    try {
      const result = await checkPayment(orderId);
      history.replaceState({}, '', location.pathname);
      closePaymentPanel();
      if (result.productId) await startReadingChapter(result.productId, 1);
    } catch (err) { body.textContent = err.message + ' Bạn có thể kiểm tra lại trong Sách đã mua / Thanh toán.'; }
  }
});
