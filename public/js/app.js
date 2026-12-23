/**
 * BookVerse Frontend Application Core (app.js)
 * Clean, robust, single-file bundle with zero syntax errors.
 */

// =========================================================================
// 1. GLOBAL STATE
// =========================================================================
var AppState = {
  currentUser: null,
  currentTheme: 'dark',
  currentView: 'home', // 'home' | 'ocr' | 'reader' | 'history' | 'admin' | 'book-detail'
  allBooks: [],
  currentCategory: 'all',
  currentReadingBook: null,
  currentReadingChapter: 1,
  currentDetailBook: null,
  userBookmarks: new Set(),
  readerTheme: 'dark',
  readerFontSize: 18,
  
  // OCR State
  ocrCropBox: null,
  isCropping: false,
  cropStartX: 0,
  cropStartY: 0,
  currentOcrFile: null,
  ocrVersion: 0,
  
  // Admin Book Editing State
  adminBooks: [],
  adminCurrentEditId: null,
  editorVersion: 0,
  originalChapterCount: 0,
  adminCurrentEditChapter: 1,
  adminChapterContents: {
    1: { title: 'Chương 1', content: '' },
    2: { title: 'Chương 2', content: '' },
    3: { title: 'Chương 3', content: '' }
  }
};

// =========================================================================
// 2. THEME MANAGER
// 2. THEME MANAGER (SÁNG / TỐI - CHỈ DUY NHẤT 1 ICON)
// =========================================================================
function initTheme() {
  const saved = localStorage.getItem('bv_theme') || 'dark';
  setTheme(saved);
}

function toggleTheme() {
  const next = AppState.currentTheme === 'dark' ? 'light' : 'dark';
  setTheme(next);
}

function setTheme(theme) {
  AppState.currentTheme = theme;
  localStorage.setItem('bv_theme', theme);
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle-btn');
  const iconSpan = document.getElementById('theme-icon-container');

  if (theme === 'dark') {
    root.classList.add('dark');
    if (btn) btn.title = 'Chuyển sang chế độ Sáng';
    if (iconSpan) {
      iconSpan.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
    }
  } else {
    root.classList.remove('dark');
    if (btn) btn.title = 'Chuyển sang chế độ Tối';
    if (iconSpan) {
      iconSpan.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    }
  }

  if (btn) {
    Array.from(btn.children).forEach(el => {
      if (el.id !== 'theme-icon-container') el.remove();
    });
  }
}

async function initAuth() {
  try {
    const data = await (await fetch('/api/auth/me')).json();
    AppState.currentUser = data.success ? data.user : null;
    if (AppState.currentUser) loadUserBookmarksSet();
  } catch { AppState.currentUser = null; }
  localStorage.removeItem('bv_user');
  updateAuthUI();
}

async function loadUserBookmarksSet() {
  if (!AppState.currentUser) return;
  try {
    const res = await fetch(`/api/bookmarks/${AppState.currentUser.id}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.data)) {
      AppState.userBookmarks = new Set(data.data.map(b => b.ProductID || b.id));
      renderCatalogGrid();
      updateDetailBookmarkButton();
    }
  } catch (err) {
    console.error('Lỗi nạp bookmarks:', err);
  }
}

function updateAuthUI() {
  const loginBtn = document.getElementById('login-btn-header');
  const profileMenu = document.getElementById('user-profile-menu');
  const displayName = document.getElementById('user-display-name');
  const dropdownFullname = document.getElementById('user-dropdown-fullname');
  const dropdownEmail = document.getElementById('user-dropdown-email');
  const userAvatar = document.getElementById('user-avatar-img');
  const adminNav = document.getElementById('nav-admin-link');
  const adminDropdownOpt = document.getElementById('dropdown-admin-opt');
  const roleBadge = document.getElementById('user-role-badge');

  if (AppState.currentUser) {
    let nameStr = AppState.currentUser.fullName || AppState.currentUser.username || 'Độc giả';
    if (nameStr.includes('?') || AppState.currentUser.username === 'admin') {
      nameStr = (AppState.currentUser.role === 'admin' || AppState.currentUser.username === 'admin')
        ? 'Quản Trị Viên'
        : 'Nguyễn Văn Độc Giả';
      AppState.currentUser.fullName = nameStr;
      try {
        localStorage.setItem('bv_user', JSON.stringify(AppState.currentUser));
      } catch (e) {}
    }
    const emailStr = AppState.currentUser.email || `${AppState.currentUser.username || 'user'}@bookverse.vn`;

    if (loginBtn) loginBtn.classList.add('hidden');
    if (profileMenu) profileMenu.classList.remove('hidden');
    if (displayName) displayName.textContent = nameStr;
    if (dropdownFullname) dropdownFullname.textContent = nameStr;
    if (dropdownEmail) dropdownEmail.textContent = emailStr;
    if (dropdownFullname) dropdownFullname.textContent = nameStr;
    if (dropdownEmail) dropdownEmail.textContent = emailStr;
    if (userAvatar && AppState.currentUser.avatar) userAvatar.src = AppState.currentUser.avatar;

    const isAdmin = AppState.currentUser.role === 'admin';
    if (adminNav) {
      if (isAdmin) adminNav.classList.remove('hidden');
      else adminNav.classList.add('hidden');
    }
    if (adminDropdownOpt) {
      if (isAdmin) adminDropdownOpt.classList.remove('hidden');
      else adminDropdownOpt.classList.add('hidden');
    }
    if (roleBadge) {
      if (isAdmin) roleBadge.classList.remove('hidden');
      else roleBadge.classList.add('hidden');
    }
  } else {
    if (loginBtn) loginBtn.classList.remove('hidden');
    if (profileMenu) profileMenu.classList.add('hidden');
    if (adminNav) adminNav.classList.add('hidden');
    if (adminDropdownOpt) adminDropdownOpt.classList.add('hidden');
    if (roleBadge) roleBadge.classList.add('hidden');
  }
}

function toggleUserDropdown() {
  const dd = document.getElementById('user-dropdown-panel') || document.getElementById('user-dropdown-card');
  if (dd) dd.classList.toggle('hidden');
}

function openAuthModal(mode) {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  setAuthMode(mode || 'login');
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) modal.classList.add('hidden');
}

let currentAuthMode = 'login';
function setAuthMode(mode) {
  currentAuthMode = mode;
  const title = document.getElementById('auth-modal-title');
  const fnField = document.getElementById('auth-fullname-field');
  const submitBtn = document.getElementById('auth-submit-btn');
  const prompt = document.getElementById('auth-switch-prompt');
  const switchBtn = document.getElementById('auth-switch-btn');

  if (mode === 'register') {
    if (title) title.textContent = 'Đăng Ký Tài Khoản Độc Giả';
    if (fnField) fnField.classList.remove('hidden');
    if (submitBtn) submitBtn.textContent = 'Tạo Tài Khoản Mới';
    if (prompt) prompt.textContent = 'Đã có tài khoản?';
    if (switchBtn) switchBtn.textContent = 'Đăng nhập ngay';
  } else {
    if (title) title.textContent = 'Đăng Nhập Tài Khoản';
    if (fnField) fnField.classList.add('hidden');
    if (submitBtn) submitBtn.textContent = 'Đăng Nhập';
    if (prompt) prompt.textContent = 'Chưa có tài khoản độc giả?';
    if (switchBtn) switchBtn.textContent = 'Đăng ký ngay';
  }
}

function toggleAuthFormMode() {
  setAuthMode(currentAuthMode === 'login' ? 'register' : 'login');
}

function fillDemoAccount(role) {
  const accInput = document.getElementById('auth-account-input');
  const passInput = document.getElementById('auth-password-input');
  if (role === 'admin') {
    if (accInput) accInput.value = 'admin';
    if (passInput) passInput.value = 'admin123';
  } else {
    if (accInput) accInput.value = 'docgia';
    if (passInput) passInput.value = '123456';
  }
  setAuthMode('login');
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const accInput = document.getElementById('auth-account-input');
  const passInput = document.getElementById('auth-password-input');
  const fnInput = document.getElementById('auth-fullname-input');

  const account = accInput ? accInput.value.trim() : '';
  const password = passInput ? passInput.value : '';
  const fullName = fnInput ? fnInput.value.trim() : '';

  if (!account || !password) {
    showToast('Vui lòng điền đầy đủ tài khoản và mật khẩu!', 'error');
    return;
  }

  const endpoint = currentAuthMode === 'register' ? '/api/auth/register' : '/api/auth/login';
  const payload = currentAuthMode === 'register'
    ? { username: account, email: account.includes('@') ? account : `${account}@bookverse.vn`, password, fullName }
    : { username: account, password };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success && data.user) {
      // Fix Vietnamese FullName if needed
      if (data.user.username === 'admin') data.user.fullName = 'Quản Trị Viên Hệ Thống';
      else if (data.user.fullName && data.user.fullName.includes('?')) data.user.fullName = 'Nguyễn Văn Độc Giả';

      AppState.currentUser = data.user;
      localStorage.setItem('bv_user', JSON.stringify(data.user));
      updateAuthUI();
      loadUserBookmarksSet();
      closeAuthModal();
      showToast(data.message || 'Đăng nhập thành công!', 'success');
      if (data.user.role === 'admin' && AppState.currentView === 'admin') {
        loadAdminDashboard();
      }
    } else {
      showToast(data.message || 'Xác thực thất bại!', 'error');
    }
  } catch (err) {
    showToast('Lỗi kết nối máy chủ.', 'error');
  }
}

async function handleLogout() {
  try {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) throw new Error();
  } catch { showToast('Không thể đăng xuất. Vui lòng thử lại.', 'error'); return; }
  AppState.currentReadingBook = null;
  window.bookAI?.resetSession();
  AppState.allBooks = [];
  AppState.adminBooks = [];
  AppState.currentDetailBook = null;
  document.getElementById('reader-body-text')?.replaceChildren();
  document.getElementById('reader-comic-images')?.replaceChildren();
  closePaymentPanel();
  AppState.currentUser = null;
  AppState.userBookmarks.clear();
  localStorage.removeItem('bv_user');
  updateAuthUI();
  const dd = document.getElementById('user-dropdown-panel') || document.getElementById('user-dropdown-card');
  if (dd) dd.classList.add('hidden');
  if (['admin', 'history', 'reader', 'revenue'].includes(AppState.currentView)) {
    navigateTo('home');
  }
  showToast('Đã đăng xuất tài khoản.', 'info');
}

function navigateTo(viewName) {
  window.bookAI?.navigate(viewName);
  const views = ['home', 'ocr', 'reader', 'history', 'admin', 'book-detail'];
  AppState.currentView = viewName;

  // Đóng các dropdowns
  const dd = document.getElementById('user-dropdown-panel') || document.getElementById('user-dropdown-card');
  if (dd) dd.classList.add('hidden');
  const searchDd = document.getElementById('search-dropdown');
  if (searchDd) searchDd.classList.add('hidden');

  // Kiểm tra quyền vào Quản Trị
  if (viewName === 'admin') {
    if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
      showToast('Vui lòng đăng nhập với tài khoản Quản Trị (admin / admin123) để vào Quản Trị!', 'info');
      fillDemoAccount('admin');
      openAuthModal('login');
      return;
    }
  }

  AppState.currentView = viewName;

  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) {
      if (v === viewName) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Lifecycle per view
  if (viewName === 'home') {
    if (AppState.allBooks.length === 0) {
      loadCatalogBooks();
    } else {
      renderCatalogGrid();
    }
  } else if (viewName === 'history') {
    loadUserHistoryAndBookmarks();
  } else if (viewName === 'admin') {
    if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
      showToast('Khu vực này yêu cầu tài khoản Quản Trị Viên (Admin)!', 'error');
      openAuthModal('login');
      navigateTo('home');
      return;
    }
    loadAdminDashboard();
  } else if (viewName === 'ocr') {
    initCropTool();
  }

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

// =========================================================================
// 5. CATALOG & BOOKS GRID (TRANG CHỦ THƯ VIỆN)
// =========================================================================
async function loadCatalogBooks() {
  const grid = document.getElementById('books-grid');
  if (grid) {
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center text-sm text-neutral-400">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-neutral-300 dark:border-neutral-700 border-t-black dark:border-t-white mb-2"></div>
        <p>Đang tải danh mục sách...</p>
      </div>
    `;
  }

  try {
    const res = await fetch('/api/products/all');
    const data = await res.json();
    if (data.success && Array.isArray(data.data)) {
      AppState.allBooks = data.data;
      document.getElementById('stat-total-books-hero').textContent = data.data.length;
      const categories = data.categories || [...new Set(data.data.map(book => book.ProductType || book.category).filter(Boolean))];
      document.getElementById('stat-total-categories-hero').textContent = categories.length;
      renderCategoryControls(categories);
    } else {
      if (grid) grid.innerHTML = `<div class="col-span-full py-12 text-center text-sm text-red-500">Không tải được dữ liệu sách.</div>`;
    }
  } catch (err) {
    console.error('Lỗi load catalog:', err);
    if (grid) grid.innerHTML = `<div class="col-span-full py-12 text-center text-sm text-red-500">Lỗi kết nối tới máy chủ.</div>`;
  }
}

function renderCategoryControls(categories) {
  const select = document.getElementById('admin-book-category');
  const previous = select.value;
  select.replaceChildren(...categories.map(name => new Option(name, name)));
  if (categories.includes(previous)) select.value = previous;

  const counts = new Map();
  for (const book of AppState.allBooks) {
    const name = book.ProductType || book.category;
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const container = document.getElementById('category-filter-buttons');
  container.replaceChildren();
  const visible = categories.filter(name => counts.has(name)).slice(0, 7);
  const rest = categories.filter(name => !visible.includes(name));
  for (const name of ['all', ...visible]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cat-pill px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:border-black dark:hover:border-white transition';
    button.value = name;
    button.textContent = name === 'all' ? 'Tất cả' : name;
    button.onclick = () => filterCategory(name);
    container.append(button);
  }
  if (rest.length) {
    const more = document.createElement('select');
    more.id = 'category-more';
    more.setAttribute('aria-label', 'Thêm thể loại');
    more.className = 'max-w-full px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900';
    more.add(new Option('Thêm thể loại', 'all'));
    for (const name of rest) more.add(new Option(name + ' (' + (counts.get(name) || 0) + ')', name));
    more.onchange = () => filterCategory(more.value);
    container.append(more);
  }
  filterCategory(categories.includes(AppState.currentCategory) ? AppState.currentCategory : 'all');
}

function filterCategory(category) {
  AppState.currentCategory = category;
  for (const pill of document.querySelectorAll('.cat-pill')) {
    const active = pill.value === category;
    pill.setAttribute('aria-pressed', String(active));
    for (const style of ['active', 'bg-black', 'text-white', 'dark:bg-white', 'dark:text-black']) {
      pill.classList.toggle(style, active);
    }
  }
  const more = document.getElementById('category-more');
  if (more) more.value = [...more.options].some(option => option.value === category) ? category : 'all';
  renderCatalogGrid();
}

function renderCatalogGrid() {
  const grid = document.getElementById('books-grid');
  if (!grid) return;

  let filtered = AppState.allBooks;
  if (AppState.currentCategory && AppState.currentCategory !== 'all') {
    filtered = filtered.filter(b => (b.ProductType || b.category) === AppState.currentCategory);
  }
  const sort = document.getElementById('catalog-sort-select').value;
  if (sort === 'reads' || sort === 'rating') {
    const key = sort === 'reads' ? 'Reads' : 'Rating';
    filtered = [...filtered].sort((a, b) => Number(b[key] || 0) - Number(a[key] || 0));
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center text-neutral-400">
        <p class="text-sm font-medium">Không tìm thấy tác phẩm nào trong thể loại này.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(book => {
    const id = book.ProductID || book.id;
    const title = book.ProductName || book.title || 'Tác phẩm';
    const author = (typeof book.Author === 'string') ? book.Author : (book.author || 'Tác giả BookVerse');
    const cat = book.ProductType || book.category || 'Văn học';
    const cover = book.PathImage || book.cover || '/images/book-placeholder.svg';
    const rating = Number(book.Rating ?? book.rating) > 0 ? (book.Rating ?? book.rating) : 'Chưa đánh giá';
    const reads = (book.Reads ?? book.reads ?? 0).toLocaleString('vi-VN');
    const isBookmarked = AppState.userBookmarks.has(id);

    return `
      <div class="group flex flex-col bg-white dark:bg-[#111827] border border-neutral-200 dark:border-[#1e293b] rounded-xl overflow-hidden hover:border-black dark:hover:border-white transition-all duration-200 shadow-sm hover:shadow-md">
        <!-- Bìa Sách (Click xem chi tiết đầy đủ) -->
        <div class="relative aspect-[2/3] overflow-hidden bg-neutral-100 dark:bg-neutral-800 cursor-pointer" onclick="openBookDetailPage('${id}')">
          <img src="${cover}" alt="${title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
          
          <!-- Nút Bookmark / Yêu thích trên bìa sách -->
          <button 
            type="button"
            onclick="event.stopPropagation(); toggleBookmarkFromCard('${id}')" 
            class="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 backdrop-blur text-white flex items-center justify-center hover:bg-black transition shadow" 
            title="${isBookmarked ? 'Xóa khỏi tủ sách' : 'Thêm vào tủ sách'}"
          >
            <i data-lucide="bookmark" class="w-4 h-4 ${isBookmarked ? 'fill-current text-white' : ''}"></i>
          </button>
          
          <div class="absolute bottom-2 left-2">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-black/70 backdrop-blur text-white font-mono">
              ${cat}
            </span>
          </div>
        </div>

        <!-- Thông Tin Sách -->
        <div class="p-3.5 flex flex-col flex-1 justify-between gap-3">
          <div class="cursor-pointer" onclick="openBookDetailPage('${id}')">
            <h3 class="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 line-clamp-2 group-hover:underline leading-tight" title="${title}">
              ${title}
            </h3>
            <p class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
              ${author}
            </p>
          </div>

          <div class="pt-2 border-t border-neutral-100 dark:border-[#1e293b] flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
            <span class="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1">⭐ ${rating}</span>
            <span>${reads} lượt đọc</span>
          </div>

          <!-- Nút Đọc Sách Ngay -->
          <div class="grid grid-cols-2 gap-2 pt-1">
            <button 
              type="button"
              onclick="openBookDetailPage('${id}')" 
              class="py-1.5 px-2 rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-semibold text-center transition"
            >
              Chi Tiết
            </button>
            ${(book.Chapters || book.chapters || []).length ? `<button 
              type="button"
              onclick="startReadingChapter('${id}', 1)" 
              class="py-1.5 px-2 rounded-md bg-black text-white dark:bg-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 text-[11px] font-semibold text-center transition shadow-sm"
            >
              Đọc Ngay
            </button>` : '<span class="self-center text-center text-[11px] text-neutral-500 dark:text-neutral-400">Chưa có chương</span>'}
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

// =========================================================================
// 6. GLOBAL SEARCH (MEILISEARCH / LOCAL FALLBACK)
// =========================================================================
let searchTimer = null;
let searchVersion = 0;

function localSearch(query) {
  const normalize = value => String(value || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const words = normalize(query).split(/\s+/);
  return AppState.allBooks.filter(book => {
    const text = normalize([book.ProductName, book.Author, book.ProductType, book.ProductID,
      book.Description, book.AiSummary].join(' '));
    return words.every(word => text.includes(word));
  });
}

function handleGlobalSearch(query) {
  clearTimeout(searchTimer);
  const version = ++searchVersion;
  const badge = document.getElementById('search-latency-badge');
  badge.textContent = '';
  const dd = document.getElementById('search-dropdown');
  const list = document.getElementById('search-results-list');
  const q = (query || '').trim();

  if (!q) {
    if (dd) dd.classList.add('hidden');
    return;
  }

  if (dd) dd.classList.remove('hidden');
  if (list) {
    list.innerHTML = `<div class="p-4 text-center text-xs text-neutral-400">Đang tìm kiếm...</div>`;
  }

  searchTimer = setTimeout(async () => {
    try {
      let results;
      try {
        const res = await fetch('/api/search?q=' + encodeURIComponent(q));
        const data = await res.json();
        if (version !== searchVersion) return;
        if (!res.ok || !Array.isArray(data.hits)) throw new Error();
        results = data.hits;
        const engine = data.engine === 'meilisearch' ? 'Meilisearch' : 'PostgreSQL';
        badge.textContent = engine + ' · ' + data.processingTimeMs + ' ms';
      } catch {
        if (version !== searchVersion) return;
        if (!AppState.allBooks.length) throw new Error();
        results = localSearch(q);
        badge.textContent = 'Tìm trong danh sách đã tải';
      }

      if (results.length === 0) {
        if (list) list.innerHTML = `<div class="p-4 text-center text-xs text-neutral-400">Không tìm thấy tác phẩm phù hợp.</div>`;
        return;
      }

      if (list) {
        list.innerHTML = results.slice(0, 6).map(b => {
          const id = b.ProductID || b.id;
          const title = b.ProductName || b.title;
          const author = (typeof b.Author === 'string') ? b.Author : (b.author || 'Tác giả');
          const cover = b.PathImage || b.cover || '/images/book-placeholder.svg';
          const cat = b.ProductType || b.category;
          return `
            <div data-book-id="${paymentText(id)}" onclick="selectSearchResult(this.dataset.bookId)" class="p-3 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-3 cursor-pointer transition">
              <img src="${paymentText(cover)}" class="w-10 h-14 object-cover rounded shadow-sm shrink-0" alt="cover">
              <div class="flex-1 min-w-0">
                <span class="text-[10px] uppercase font-bold text-neutral-500 font-mono">${paymentText(cat)}</span>
                <h4 class="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">${paymentText(title)}</h4>
                <p class="text-[11px] text-neutral-400 truncate">${paymentText(author)}</p>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (e) {
      if (list) list.innerHTML = `<div class="p-4 text-center text-xs text-neutral-400">Lỗi khi tìm kiếm.</div>`;
    }
  }, 250);
}

function selectSearchResult(bookId) {
  const dd = document.getElementById('search-dropdown');
  if (dd) dd.classList.add('hidden');
  openBookDetailPage(bookId);
}

function showSearchDropdown() {
  const input = document.getElementById('global-search-input');
  if (input && input.value.trim()) {
    const dd = document.getElementById('search-dropdown');
    if (dd) dd.classList.remove('hidden');
  }
}

// =========================================================================
// 7. BOOK DETAIL VIEW (TRANG CHI TIẾT SÁCH TOÀN TRANG, KHÔNG POPUP)
// =========================================================================
function renderDetailChapterItem(bookId, ch, num) {
  const chNum = ch.ChapterNumber || ch.chapterNumber || num;
  const chTitle = ch.Title || ch.title || `Chương ${chNum}`;
  return `
    <div onclick="startReadingChapter('${bookId}', ${chNum})" class="p-3 bg-neutral-50 dark:bg-[#0b0f17] border border-neutral-200 dark:border-[#1e293b] hover:border-black dark:hover:border-white rounded-lg flex items-center justify-between cursor-pointer transition">
      <div class="flex items-center gap-3">
        <span class="w-7 h-7 rounded-full bg-black text-white dark:bg-white dark:text-black font-bold text-xs flex items-center justify-center">${chNum}</span>
        <div>
          <h4 class="text-xs font-bold text-neutral-900 dark:text-neutral-100">${chTitle}</h4>
          <p class="text-[11px] text-neutral-400">Bấm để đọc nội dung chương</p>
        </div>
      </div>
      <span class="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1">
        Đọc ngay <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
      </span>
    </div>
  `;
}

function toggleExpandChapters() {
  const box = document.getElementById('detail-extra-chapters-box');
  const text = document.getElementById('detail-toggle-chapters-text');
  const icon = document.getElementById('detail-toggle-chapters-icon');
  if (!box) return;
  const isHidden = box.classList.contains('hidden');
  if (isHidden) {
    box.classList.remove('hidden');
    if (text) text.textContent = 'Thu gọn danh sách chương';
    if (icon) icon.style.transform = 'rotate(180deg)';
  } else {
    box.classList.add('hidden');
    const count = box.children.length;
    if (text) text.textContent = `Mở rộng xem thêm ${count} chương`;
    if (icon) icon.style.transform = 'rotate(0deg)';
  }
}

async function openBookDetailPage(bookId) {
  let book = AppState.allBooks.find(b => (b.ProductID || b.id) == bookId);

  // Fetch full book data from backend if needed
  try {
    const res = await fetch(`/api/products/${bookId}`);
    const data = await res.json();
    if (data.success && data.data) {
      book = data.data;
    }
  } catch (e) {
    console.warn('Lấy chi tiết sách từ cache...');
  }

  if (!book) {
    showToast('Không tìm thấy thông tin tác phẩm!', 'error');
    return;
  }

  AppState.currentDetailBook = book;
  updatePurchaseInfo(book);

  // Metadata
  const id = book.ProductID || book.id;
  const title = book.ProductName || book.title || 'Tên Tác Phẩm';
  const author = (typeof book.Author === 'string') ? book.Author : (book.author || 'Tác giả BookVerse');
  const cat = book.ProductType || book.category || 'Văn Học';
  const cover = book.PathImage || book.cover || '/images/book-placeholder.svg';
  const rating = Number(book.Rating ?? book.rating) > 0 ? (book.Rating ?? book.rating) : 'Chưa đánh giá';
  const reads = (book.Reads ?? book.reads ?? 0).toLocaleString('vi-VN');
  const composeYear = book.ComposeYear || book.compose_year || book.composeYear || '1936';
  const publishYear = book.PublishYear || book.publish_year || book.publishYear || '1938';
  const publisher = book.Publisher || book.publisher || 'Nhà xuất bản Văn Học';
  const desc = book.AiSummary || book.description || book.Description || 'Tác phẩm văn học kinh điển được bạn đọc đón nhận qua nhiều thế hệ.';

  // Render elements
  const elCover = document.getElementById('detail-book-cover');
  const elTitle = document.getElementById('detail-book-title');
  const elAuthor = document.getElementById('detail-book-author');
  const elCategory = document.getElementById('detail-book-category');
  const elGenre = document.getElementById('detail-book-genre');
  const elRating = document.getElementById('detail-book-rating');
  const elReads = document.getElementById('detail-book-reads');
  const elComposeYear = document.getElementById('detail-book-compose-year');
  const elPublishYear = document.getElementById('detail-book-publish-year');
  const elPublisher = document.getElementById('detail-book-publisher');
  const elDesc = document.getElementById('detail-book-description');

  if (elCover) elCover.src = cover;
  if (elTitle) elTitle.textContent = title;
  if (elAuthor) elAuthor.textContent = author;
  if (elCategory) elCategory.textContent = cat;
  if (elGenre) elGenre.textContent = cat;
  if (elRating) elRating.textContent = rating;
  if (elReads) elReads.textContent = reads;
  if (elComposeYear) elComposeYear.textContent = composeYear;
  if (elPublishYear) elPublishYear.textContent = publishYear;
  if (elPublisher) elPublisher.textContent = publisher;
  if (elDesc) elDesc.textContent = desc;

  // Render 3 Chapters
  const chapters = book.Chapters || book.chapters || [];
  document.getElementById('detail-read-btn').classList.toggle('hidden', !chapters.length);
  document.getElementById('detail-chapter-count').textContent = chapters.length + ' chương';
  const chContainer = document.getElementById('detail-chapters-list');
  if (chContainer) {
    if (chapters.length === 0) {
      chContainer.innerHTML = `<div class="p-4 text-center text-xs text-neutral-400">Tác phẩm này đang được cập nhật nội dung chương.</div>`;
    } else {
      const showLimit = 3;
      const initialChapters = chapters.slice(0, showLimit);
      const remainingChapters = chapters.slice(showLimit);

      let html = initialChapters.map((ch, idx) => renderDetailChapterItem(id, ch, idx + 1)).join('');

      if (remainingChapters.length > 0) {
        html += `<div id="detail-extra-chapters-box" class="hidden space-y-2 mt-2">`;
        html += remainingChapters.map((ch, idx) => renderDetailChapterItem(id, ch, showLimit + idx + 1)).join('');
        html += `</div>`;
        html += `
          <button type="button" id="detail-toggle-chapters-btn" onclick="toggleExpandChapters()" class="w-full py-2.5 mt-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-850 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center justify-center gap-1.5 transition">
            <span id="detail-toggle-chapters-text">Mở rộng xem thêm ${remainingChapters.length} chương</span>
            <i data-lucide="chevron-down" id="detail-toggle-chapters-icon" class="w-4 h-4 transition-transform duration-200"></i>
          </button>
        `;
      }
      chContainer.innerHTML = html;
      if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    }
  }

  // Update Bookmark button
  updateDetailBookmarkButton();

  // Load Reviews & Related books
  document.getElementById('review-feedback').textContent = '';
  loadBookReviews(id);
  renderRelatedBooks(id, cat);

  // Switch to book-detail view
  navigateTo('book-detail');
}

function updateDetailBookmarkButton() {
  const btn = document.getElementById('detail-bookmark-btn');
  const icon = document.getElementById('detail-bookmark-icon');
  const text = document.getElementById('detail-bookmark-text');
  if (!btn || !AppState.currentDetailBook) return;

  const id = AppState.currentDetailBook.ProductID || AppState.currentDetailBook.id;
  const isBookmarked = AppState.userBookmarks.has(id);

  if (isBookmarked) {
    if (text) text.textContent = 'Xóa khỏi tủ sách';
    if (icon) {
      icon.classList.add('fill-current', 'text-white');
    }
  } else {
    if (text) text.textContent = 'Thêm vào tủ sách';
    if (icon) {
      icon.classList.remove('fill-current', 'text-white');
    }
  }
}

async function toggleBookmarkFromDetailPage() {
  if (!AppState.currentUser) {
    showToast('Vui lòng đăng nhập để lưu vào tủ sách!', 'info');
    openAuthModal('login');
    return;
  }
  if (!AppState.currentDetailBook) return;
  const id = AppState.currentDetailBook.ProductID || AppState.currentDetailBook.id;

  try {
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: AppState.currentUser.id, productId: id })
    });
    const data = await res.json();
    if (data.success) {
      if (data.isBookmarked) {
        AppState.userBookmarks.add(id);
        showToast('Đã thêm vào tủ sách cá nhân!', 'success');
      } else {
        AppState.userBookmarks.delete(id);
        showToast('Đã xóa khỏi tủ sách cá nhân.', 'info');
      }
      updateDetailBookmarkButton();
      renderCatalogGrid();
    }
  } catch (err) {
    showToast('Lỗi cập nhật tủ sách.', 'error');
  }
}

async function toggleBookmarkFromCard(bookId) {
  if (!AppState.currentUser) {
    showToast('Vui lòng đăng nhập để lưu vào tủ sách!', 'info');
    openAuthModal('login');
    return;
  }

  try {
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: AppState.currentUser.id, productId: bookId })
    });
    const data = await res.json();
    if (data.success) {
      if (data.isBookmarked) {
        AppState.userBookmarks.add(bookId);
        showToast('Đã thêm vào tủ sách!', 'success');
      } else {
        AppState.userBookmarks.delete(bookId);
        showToast('Đã xóa khỏi tủ sách.', 'info');
      }
      renderCatalogGrid();
      if (AppState.currentDetailBook && (AppState.currentDetailBook.ProductID || AppState.currentDetailBook.id) == bookId) {
        updateDetailBookmarkButton();
      }
    }
  } catch (err) {
    showToast('Lỗi cập nhật tủ sách.', 'error');
  }
}

function readFromDetailFirstChapter() {
  if (!AppState.currentDetailBook) return;
  const id = AppState.currentDetailBook.ProductID || AppState.currentDetailBook.id;
  startReadingChapter(id, 1);
}

// =========================================================================
// 8. REVIEWS & COMMENTS (ĐÁNH GIÁ ĐỘC GIẢ)
// =========================================================================
function reviewDate(value, withTime = false) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const options = { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' };
  if (withTime) Object.assign(options, { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleString('vi-VN', options);
}

async function openAdminReviews(page = 1) {
  if (AppState.currentUser?.role !== 'admin') return;
  const body = paymentPanel('Quản lý đánh giá');
  try {
    const { data, hasNext } = await paymentAPI('/admin/reviews?page=' + page);
    if (!body.isConnected) return;
    if (!data.length && page > 1) return openAdminReviews(page - 1);
    body.textContent = data.length ? '' : 'Chưa có đánh giá nào.';
    for (const review of data) {
      const date = reviewDate(review.CreatedAt, true);
      const row = document.createElement('article');
      row.className = 'border-b dark:border-neutral-700 py-4 text-sm break-words';
      row.innerHTML = `<button class="float-right ml-3 border rounded px-3 py-1 text-red-600 dark:text-red-400">Xóa</button>
        <h2 class="font-bold">${paymentText(review.ProductName || review.ProductID)}</h2>
        <div class="my-1 text-xs">${paymentText(review.FullName)} · ${paymentText(review.Phone)} ·
        ${paymentText(review.Rating)}/5 ★${date ? ' · ' + date : ''}</div>
        <p class="whitespace-pre-wrap">${paymentText(review.Comment)}</p>`;
      const button = row.querySelector('button');
      if (review.ModerationReason) {
        const status = document.createElement('div');
        status.className = 'flex flex-wrap items-center gap-3 mt-3 text-xs font-medium text-amber-700 dark:text-amber-300';
        status.textContent = 'Chờ duyệt · ' + review.ModerationReason;
        const approve = document.createElement('button');
        approve.className = 'border rounded px-3 py-1 text-green-700 dark:text-green-400';
        approve.textContent = 'Duyệt và đăng';
        approve.onclick = async () => {
          approve.disabled = button.disabled = true;
          try {
            await paymentAPI('/admin/reviews/' + review.ReviewID + '/approve', { method: 'POST' });
            if (body.isConnected) await openAdminReviews(page);
          } catch (err) {
            approve.disabled = button.disabled = false;
            showToast(err.message, 'error');
          }
        };
        status.append(approve);
        row.append(status);
      }
      button.onclick = async () => {
        if (!confirm('Xóa đánh giá của ' + review.FullName + ' cho sách “' + review.ProductName + '”?')) return;
        button.disabled = true;
        try {
          await paymentAPI('/admin/reviews/' + review.ReviewID, { method: 'DELETE' });
          if (body.isConnected) await openAdminReviews(page);
        } catch (err) {
          button.disabled = false;
          showToast(err.message, 'error');
        }
      };
      body.append(row);
    }
    if (page > 1 || hasNext) {
      const nav = document.createElement('div');
      nav.className = 'flex items-center gap-4 mt-4';
      nav.innerHTML = `<button class="border rounded px-3 py-1 disabled:opacity-50" ${page === 1 ? 'disabled' : ''}>Trước</button>
        Trang ${page}<button class="border rounded px-3 py-1 disabled:opacity-50" ${hasNext ? '' : 'disabled'}>Sau</button>`;
      nav.firstElementChild.onclick = () => openAdminReviews(page - 1);
      nav.lastElementChild.onclick = () => openAdminReviews(page + 1);
      body.append(nav);
    }
  } catch (err) { body.textContent = err.message; }
}

async function loadBookReviews(bookId) {
  const container = document.getElementById('detail-reviews-list');
  const countBadge = document.getElementById('detail-reviews-count');

  if (container) {
    container.innerHTML = `<div class="py-4 text-center text-xs text-neutral-400">Đang tải đánh giá...</div>`;
  }

  try {
    const res = await fetch(`/api/products/${encodeURIComponent(bookId)}/reviews`);
    const data = await res.json();
    if ((AppState.currentDetailBook?.ProductID ?? AppState.currentDetailBook?.id) != bookId) return;

    if (data.success && Array.isArray(data.data) && data.data.length > 0) {
      if (countBadge) countBadge.textContent = `${data.data.length} nhận xét`;
      if (container) {
        container.innerHTML = data.data.map(rev => {
          const stars = '⭐'.repeat(Math.max(0, Math.min(5, rev.Rating || rev.rating || 5)));
          const nameStr = rev.FullName || rev.fullName || rev.ReviewerName || 'Độc giả';
          const commentStr = rev.Comment || rev.comment || '';
          const dateStr = reviewDate(rev.CreatedAt);
          return `
            <div class="p-3.5 bg-neutral-50 dark:bg-[#0b0f17] border border-neutral-200 dark:border-[#1e293b] rounded-lg space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                  <i data-lucide="user" class="w-3.5 h-3.5"></i> ${paymentText(nameStr)}
                </span>
                <span class="text-neutral-400 text-[11px]">${dateStr}</span>
              </div>
              <div class="text-[11px] text-amber-500 font-bold">${stars}</div>
              <p class="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed break-words whitespace-pre-wrap">${paymentText(commentStr)}</p>
            </div>
          `;
        }).join('');
      }
    } else {
      if (countBadge) countBadge.textContent = '0 nhận xét';
      if (container) {
        container.innerHTML = `<div class="py-4 text-center text-xs text-neutral-400">Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ cảm nhận!</div>`;
      }
    }
  } catch (err) {
    if (container) container.innerHTML = `<div class="py-2 text-xs text-neutral-400">Không thể tải đánh giá.</div>`;
  }
}

async function handleReviewSubmit(e) {
  e.preventDefault();
  if (!AppState.currentUser) return openAuthModal('login');
  if (!AppState.currentDetailBook) return;

  const nameInput = document.getElementById('review-name-input');
  const phoneInput = document.getElementById('review-phone-input');
  const ratingSelect = document.getElementById('review-rating-select');
  const commentInput = document.getElementById('review-comment-input');

  const reviewerName = nameInput ? nameInput.value.trim() : '';
  const reviewerPhone = phoneInput ? phoneInput.value.trim() : '';
  const rating = ratingSelect ? parseInt(ratingSelect.value, 10) : 5;
  const comment = commentInput ? commentInput.value.trim() : '';

  if (!reviewerName || !reviewerPhone || !comment) {
    showToast('Vui lòng nhập đầy đủ Tên, Số điện thoại và Đánh giá.', 'error');
    return;
  }

  const bookId = AppState.currentDetailBook.ProductID || AppState.currentDetailBook.id;
  const submit = document.getElementById('review-submit-btn');
  if (submit.disabled) return;
  const feedback = document.getElementById('review-feedback');
  feedback.textContent = '';
  submit.disabled = true;
  const previous = submit.innerHTML;
  submit.textContent = 'AI đang kiểm tra…';
  try {
    const res = await fetch(`/api/products/${encodeURIComponent(bookId)}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: reviewerName,
        phone: reviewerPhone,
        reviewerName,
        reviewerPhone,
        rating,
        comment
      })
    });
    const data = await res.json();
    if ((AppState.currentDetailBook?.ProductID ?? AppState.currentDetailBook?.id) !== bookId) return;
    feedback.textContent = data.message || '';
    feedback.className = 'text-xs font-medium ' + (!data.success ? 'text-red-600 dark:text-red-400' :
      data.pending ? 'text-amber-700 dark:text-amber-400' : 'text-green-700 dark:text-green-400');
    if (data.success) {
      showToast(data.message, data.pending ? 'info' : 'success');
      if (commentInput.value.trim() === comment) commentInput.value = '';
      if (!data.pending) loadBookReviews(bookId);
    } else {
      showToast(data.message || 'Lỗi gửi đánh giá.', 'error');
    }
  } catch (err) {
    showToast('Lỗi máy chủ khi gửi đánh giá.', 'error');
  } finally {
    submit.disabled = false;
    submit.innerHTML = previous;
  }
}

function renderRelatedBooks(currentId, category) {
  const container = document.getElementById('detail-related-books');
  if (!container) return;

  const related = AppState.allBooks
    .filter(b => (b.ProductID || b.id) != currentId && (b.ProductType || b.category) === category)
    .slice(0, 4);

  const fallback = related.length > 0 ? related : AppState.allBooks.filter(b => (b.ProductID || b.id) != currentId).slice(0, 4);

  if (fallback.length === 0) {
    container.innerHTML = `<div class="col-span-full text-xs text-neutral-400">Không có gợi ý tương tự.</div>`;
    return;
  }

  container.innerHTML = fallback.map(b => {
    const id = b.ProductID || b.id;
    const title = b.ProductName || b.title;
    const author = (typeof b.Author === 'string') ? b.Author : (b.author || 'Tác giả');
    const cover = b.PathImage || b.cover || '/images/book-placeholder.svg';
    return `
      <div onclick="openBookDetailPage('${id}')" class="group cursor-pointer p-2 bg-neutral-50 dark:bg-[#0b0f17] border border-neutral-200 dark:border-[#1e293b] rounded-lg hover:border-black dark:hover:border-white transition shadow-sm">
        <img src="${cover}" alt="${title}" class="w-full aspect-[2/3] object-cover rounded mb-2 group-hover:scale-105 transition duration-200">
        <h4 class="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate group-hover:underline">${title}</h4>
        <p class="text-[10px] text-neutral-400 truncate">${author}</p>
      </div>
    `;
  }).join('');
}

// =========================================================================
// 9. READER MODE (TRÌNH ĐỌC SÁCH 3 CHƯƠNG)
// 9. READER MODE (TRÌNH ĐỌC SÁCH 3 CHƯƠNG ĐẦY ĐỦ)
// =========================================================================
function startReadingChapter(bookId, chapterNum) {
  return loadBookIntoReader(bookId, chapterNum || 1);
}

async function loadBookIntoReader(bookId, chapterNum) {
  let book;
  try {
    const res = await fetch(`/api/products/${encodeURIComponent(bookId)}/read`);
    const data = await res.json();
    if (res.status === 401) { openAuthModal('login'); return; }
    if (res.status === 402) { await openPurchase(bookId); return; }
    if (!res.ok || !data.success) throw new Error(data.message || 'Không thể tải sách.');
    book = data.data;
  } catch (e) {
    showToast(e.message || 'Không thể tải sách.', 'error');
    return;
  }

  if (!book) {
    showToast('Không thể mở sách để đọc!', 'error');
    return;
  }

  AppState.currentReadingBook = book;
  const count = (book.Chapters || book.chapters || []).length;
  if (!count) {
    AppState.currentReadingBook = null;
    showToast('Sách đang được cập nhật nội dung.', 'info');
    return;
  }
  AppState.currentReadingChapter = Math.min(count, Math.max(1, parseInt(chapterNum, 10) || 1));

  const titleEl = document.getElementById('reader-book-title');
  const authorEl = document.getElementById('reader-book-author');
  const catEl = document.getElementById('reader-book-category');
  const progressBadge = document.getElementById('reader-progress-badge');

  const chapters = Array.isArray(book.Chapters) ? book.Chapters : (Array.isArray(book.chapters) ? book.chapters : []);
  const totalChapters = chapters.length || 1;

  if (titleEl) titleEl.textContent = book.ProductName || book.title || 'Đang đọc';
  if (authorEl) authorEl.textContent = (typeof book.Author === 'string') ? book.Author : (book.author || 'Tác giả BookVerse');
  if (catEl) catEl.textContent = book.ProductType || book.category || 'Văn học';
  if (progressBadge) progressBadge.textContent = `Chương ${AppState.currentReadingChapter}/${totalChapters}`;

  // Render chapters dropdown
  const selector = document.getElementById('reader-chapter-select');
  if (selector) {
    selector.replaceChildren(...chapters.map((ch, idx) => {
      const num = idx + 1;
      return new Option(ch.Title || ch.title || 'Chương ' + num, num);
    }));
  }

  renderReaderContent();

  // Đặt theme cho trang đọc sách
  setReaderTheme(AppState.readerTheme || (AppState.currentTheme === 'dark' ? 'dark' : 'white'));

  // Cập nhật trạng thái nút tủ sách
  updateReaderBookmarkButton();

  navigateTo('reader');

  saveReadingProgress(true);
}

let historyQueue = Promise.resolve();
function saveReadingProgress(openedBook = false) {
  const book = AppState.currentReadingBook;
  const user = AppState.currentUser;
  if (!user || !book) return;
  const chapter = AppState.currentReadingChapter;
  const total = (book.Chapters || book.chapters).length;
  const body = JSON.stringify({
    userId: user.id, productId: book.ProductID || book.id, chapter,
    progress: Math.round(chapter / total * 100), openedBook
  });
  historyQueue = historyQueue.then(() => {
    if (user === AppState.currentUser) {
      return fetch('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    }
  }).catch(() => showToast('Không lưu được tiến độ đọc.', 'error'));
}

function renderReaderContent() {
  window.bookAI?.stopVoice();
  const book = AppState.currentReadingBook;
  if (!book) return;

  const chNum = AppState.currentReadingChapter;
  let chData = null;

  const chapters = Array.isArray(book.Chapters) ? book.Chapters : (Array.isArray(book.chapters) ? book.chapters : []);
  const totalChapters = chapters.length || 1;
  if (chapters.length >= chNum) {
    chData = chapters[chNum - 1];
  }

  const chTitle = chData ? (chData.title || chData.Title || `Chương ${chNum}: Tiến trình tác phẩm`) : `Chương ${chNum}: Nội dung tác phẩm`;
  const chContent = chData ? (chData.content || chData.Content || `Đang cập nhật nội dung cho Chương ${chNum}.`) : `Nội dung chi tiết của Chương ${chNum} tác phẩm "${book.ProductName || 'Sách'}".`;

  const hTitle = document.getElementById('reader-chapter-title');
  const pContent = document.getElementById('reader-body-text') || document.getElementById('reader-chapter-content');
  const progressBadge = document.getElementById('reader-progress-badge');
  const badge = document.getElementById('reader-chapter-badge');

  if (hTitle) hTitle.textContent = chTitle;
  if (progressBadge) progressBadge.textContent = `Chương ${chNum}/${totalChapters}`;
  if (badge) badge.textContent = `Chương ${chNum}/${totalChapters}`;
  if (pContent) {
    const formatted = chContent.split('\n\n').map(p => `<p class="leading-relaxed mb-4">${p.replace(/\n/g, '<br>')}</p>`).join('');
    pContent.innerHTML = formatted;
  }

  // Update selector
  const selector = document.getElementById('reader-chapter-select');
  if (selector) selector.value = chNum;

  // Áp dụng màu giao diện đọc sách chuẩn xác (Đặc biệt là chế độ Tối)
  setReaderTheme(AppState.readerTheme || (AppState.currentTheme === 'dark' ? 'dark' : 'white'));

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchReaderChapter(newNum) {
  AppState.currentReadingChapter = parseInt(newNum, 10);
  renderReaderContent();
  saveReadingProgress();
}

function prevChapter() {
  if (AppState.currentReadingChapter > 1) {
    switchReaderChapter(AppState.currentReadingChapter - 1);
  } else {
    showToast('Đây là chương đầu tiên!', 'info');
  }
}

function nextChapter() {
  const book = AppState.currentReadingBook;
  const chapters = book ? (book.Chapters || book.chapters || []) : [];
  const maxCh = chapters.length || 1;
  if (AppState.currentReadingChapter < maxCh) {
    switchReaderChapter(AppState.currentReadingChapter + 1);
  } else {
    showToast('Bạn đã đọc đến chương cuối cùng của sách!', 'success');
  }
}

function returnFromReader() {
  if (AppState.currentDetailBook) {
    navigateTo('book-detail');
  } else {
    navigateTo('home');
  }
}

function setReaderTheme(theme) {
  AppState.readerTheme = theme;
  const container = document.getElementById('reader-content-box') || document.getElementById('reader-text-container');
  const bodyText = document.getElementById('reader-body-text') || document.getElementById('reader-chapter-content');
  const hTitle = document.getElementById('reader-chapter-title');
  const badge = document.getElementById('reader-chapter-badge');
  if (!container) return;

  container.classList.remove('reader-theme-white', 'reader-theme-sepia', 'reader-theme-dark');
  container.classList.add(`reader-theme-${theme}`);

  if (theme === 'dark') {
    container.style.backgroundColor = '#0b0f17';
    container.style.borderColor = '#1e293b';
    container.style.color = '#f3f4f6';
    if (bodyText) {
      bodyText.style.color = '#f3f4f6';
      bodyText.classList.remove('text-neutral-800', 'text-slate-800');
      bodyText.classList.add('text-neutral-100');
    }
    if (hTitle) hTitle.style.color = '#ffffff';
    if (badge) badge.style.color = '#9ca3af';
  } else if (theme === 'sepia') {
    container.style.backgroundColor = '#FAF6EB';
    container.style.borderColor = '#E3D6BE';
    container.style.color = '#382D1D';
    if (bodyText) {
      bodyText.style.color = '#382D1D';
      bodyText.classList.remove('text-neutral-100');
      bodyText.classList.add('text-neutral-800');
    }
    if (hTitle) hTitle.style.color = '#2c2214';
    if (badge) badge.style.color = '#786242';
  } else {
    container.style.backgroundColor = '#ffffff';
    container.style.borderColor = '#e5e7eb';
    container.style.color = '#111827';
    if (bodyText) {
      bodyText.style.color = '#111827';
      bodyText.classList.remove('text-neutral-100');
      bodyText.classList.add('text-neutral-800');
    }
    if (hTitle) hTitle.style.color = '#111827';
    if (badge) badge.style.color = '#6b7280';
  }
}

function changeReaderFontSize(delta) {
  AppState.readerFontSize = Math.max(14, Math.min(28, AppState.readerFontSize + delta));
  const textEl = document.getElementById('reader-body-text') || document.getElementById('reader-chapter-content');
  if (textEl) {
    textEl.style.fontSize = `${AppState.readerFontSize}px`;
  }
}

function updateReaderBookmarkButton() {
  const btn = document.getElementById('reader-bookmark-btn');
  if (!btn || !AppState.currentReadingBook) return;
  const id = AppState.currentReadingBook.ProductID || AppState.currentReadingBook.id;
  const isBookmarked = AppState.userBookmarks.has(id);
  btn.innerHTML = `<i data-lucide="bookmark" class="w-4 h-4 ${isBookmarked ? 'fill-current' : ''}"></i> <span>${isBookmarked ? 'Xóa khỏi tủ sách' : 'Lưu vào tủ sách'}</span>`;
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

async function toggleBookmarkCurrentBook() {
  if (!AppState.currentUser) {
    showToast('Vui lòng đăng nhập để lưu vào tủ sách!', 'info');
    openAuthModal('login');
    return;
  }
  if (!AppState.currentReadingBook) return;
  const id = AppState.currentReadingBook.ProductID || AppState.currentReadingBook.id;
  try {
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: AppState.currentUser.id, productId: id })
    });
    const data = await res.json();
    if (data.success) {
      if (data.isBookmarked) {
        AppState.userBookmarks.add(id);
        showToast('Đã thêm vào tủ sách cá nhân!', 'success');
      } else {
        AppState.userBookmarks.delete(id);
        showToast('Đã xóa khỏi tủ sách cá nhân.', 'info');
      }
      updateReaderBookmarkButton();
      updateDetailBookmarkButton();
      renderCatalogGrid();
    }
  } catch (err) {
    showToast('Lỗi cập nhật tủ sách.', 'error');
  }
}

// =========================================================================
// 10. OCR STUDIO (QUÉT CHỮ, KÉO CHUỘT CHỌN VÙNG, KHÔNG MẪU, KHÔNG MANGA)
// =========================================================================
function handleImageFileUpload(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  resetOcr(false);
  const version = AppState.ocrVersion;
  AppState.currentOcrFile = file;
  const preview = document.getElementById('ocr-preview-img');
  const placeholder = document.getElementById('ocr-empty-placeholder');
  const info = document.getElementById('ocr-image-info');

  const reader = new FileReader();
  reader.onload = (event) => {
    if (version !== AppState.ocrVersion) return;
    if (preview) {
      preview.src = event.target.result;
      preview.classList.remove('hidden');
    }
    if (placeholder) placeholder.classList.add('hidden');
    if (info) info.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
    resetCropSelection();
  };
  reader.readAsDataURL(file);
}

function resetOcr(clearInput = true) {
  AppState.ocrVersion++;
  AppState.currentOcrFile = null;
  AppState.isCropping = false;
  const el = id => document.getElementById('ocr-' + id);
  if (clearInput) {
    el('file-input').value = '';
    el('lang-select').value = 'vie';
  }
  el('preview-img').removeAttribute('src');
  el('preview-img').classList.add('hidden');
  el('empty-placeholder').classList.remove('hidden');
  el('image-info').textContent = 'Chưa chọn ảnh';
  resetCropSelection();
  clearOcrResults();
  restoreOcrButton();
}

function clearOcrResults() {
  window.bookAI?.resetCorrection();
  document.getElementById('ocr-result-text').value = '';
  document.getElementById('ocr-translated-text').value = '';
  switchOcrViewTab('original');
  document.getElementById('ocr-status-badge').textContent = 'Sẵn sàng';
  for (const [key, value] of Object.entries({conf: '--', words: '0', chars: '0', time: '~0ms'})) {
    document.getElementById('ocr-stat-' + key).textContent = value;
  }
}

function resetCropSelection() {
  AppState.ocrCropBox = null;
  const overlay = document.getElementById('ocr-crop-overlay');
  if (overlay) {
    overlay.classList.add('hidden');
    overlay.style.width = '0px';
    overlay.style.height = '0px';
  }
  const label = document.getElementById('ocr-run-label');
  if (label) label.textContent = 'Quét Toàn Bộ Trang Sách';
}

function initCropTool() {
  const container = document.getElementById('ocr-canvas-container');
  const overlay = document.getElementById('ocr-crop-overlay');
  const preview = document.getElementById('ocr-preview-img');
  if (!container || !overlay) return;

  container.style.touchAction = 'none';
  container.ondragstart = (e) => e.preventDefault();
  if (preview) {
    preview.style.touchAction = 'none';
    preview.ondragstart = (e) => e.preventDefault();
  }

  const startDrag = (clientX, clientY, pointerId = null) => {
    const p = document.getElementById('ocr-preview-img');
    if (!p || p.classList.contains('hidden') || !p.src) return;

    AppState.isCropping = true;

    const rect = container.getBoundingClientRect();
    AppState.cropStartX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    AppState.cropStartY = Math.max(0, Math.min(rect.height, clientY - rect.top));

    overlay.style.left = `${AppState.cropStartX}px`;
    overlay.style.top = `${AppState.cropStartY}px`;
    overlay.style.width = '0px';
    overlay.style.height = '0px';
    overlay.classList.remove('hidden');

    const onMove = (moveX, moveY) => {
      if (!AppState.isCropping) return;
      const r = container.getBoundingClientRect();
      const currentX = Math.max(0, Math.min(r.width, moveX - r.left));
      const currentY = Math.max(0, Math.min(r.height, moveY - r.top));

      const left = Math.min(AppState.cropStartX, currentX);
      const top = Math.min(AppState.cropStartY, currentY);
      const width = Math.abs(currentX - AppState.cropStartX);
      const height = Math.abs(currentY - AppState.cropStartY);

      overlay.style.left = `${left}px`;
      overlay.style.top = `${top}px`;
      overlay.style.width = `${width}px`;
      overlay.style.height = `${height}px`;

      AppState.ocrCropBox = { left, top, width, height };
    };

    const onEnd = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseEnd);

      if (!AppState.isCropping) return;
      AppState.isCropping = false;

      const label = document.getElementById('ocr-run-label');
      if (AppState.ocrCropBox && AppState.ocrCropBox.width > 8 && AppState.ocrCropBox.height > 8) {
        if (label) label.textContent = 'Quét Vùng Đã Chọn';
      } else {
        resetCropSelection();
      }
    };

    const onPointerMove = (e) => { e.preventDefault(); onMove(e.clientX, e.clientY); };
    const onPointerEnd = () => { onEnd(); };
    const onMouseMove = (e) => { e.preventDefault(); onMove(e.clientX, e.clientY); };
    const onMouseEnd = () => { onEnd(); };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseEnd);
  };

  container.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try { container.setPointerCapture(e.pointerId); } catch (_) {}
    startDrag(e.clientX, e.clientY, e.pointerId);
  };

  container.onmousedown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    startDrag(e.clientX, e.clientY);
  };
}

async function executeOcrScan() {
  const preview = document.getElementById('ocr-preview-img');
  if (!preview || preview.classList.contains('hidden') || !preview.src) {
    showToast('Vui lòng tải ảnh lên trước khi quét!', 'error');
    return;
  }

  const version = ++AppState.ocrVersion;
  clearOcrResults();
  const runBtn = document.getElementById('ocr-run-btn');
  const resultBox = document.getElementById('ocr-result-text');
  const langSelect = document.getElementById('ocr-lang-select');
  const statusBadge = document.getElementById('ocr-status-badge');
  const lang = langSelect ? langSelect.value : 'vie';

  if (runBtn) {
    runBtn.disabled = true;
    runBtn.innerHTML = `<div class="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div> Đang nhận diện văn bản OCR...`;
  }
  if (resultBox) {
    resultBox.value = 'Hệ thống AI đang phân tích và nhận diện chữ...';
  }
  if (statusBadge) {
    statusBadge.textContent = 'Đang quét...';
  }

  try {
    const formData = new FormData();
    formData.append('language', lang);

    if (AppState.ocrCropBox && AppState.ocrCropBox.width > 8 && AppState.ocrCropBox.height > 8) {
      const canvas = document.createElement('canvas');
      const img = preview;
      const scaleX = img.naturalWidth / img.clientWidth;
      const scaleY = img.naturalHeight / img.clientHeight;

      const imgRect = img.getBoundingClientRect();
      const containerRect = document.getElementById('ocr-canvas-container').getBoundingClientRect();
      const imgOffsetX = imgRect.left - containerRect.left;
      const imgOffsetY = imgRect.top - containerRect.top;

      const cropX = Math.max(0, (AppState.ocrCropBox.left - imgOffsetX) * scaleX);
      const cropY = Math.max(0, (AppState.ocrCropBox.top - imgOffsetY) * scaleY);
      const cropW = Math.min(img.naturalWidth - cropX, AppState.ocrCropBox.width * scaleX);
      const cropH = Math.min(img.naturalHeight - cropY, AppState.ocrCropBox.height * scaleY);

      if (cropW > 5 && cropH > 5) {
        canvas.width = cropW;
        canvas.height = cropH;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
        formData.append('image', blob, 'cropped.jpg');
      } else {
        if (AppState.currentOcrFile) {
          formData.append('image', AppState.currentOcrFile);
        } else {
          const blob = await (await fetch(preview.src)).blob();
          formData.append('image', blob, 'page.jpg');
        }
      }
    } else if (AppState.currentOcrFile) {
      formData.append('image', AppState.currentOcrFile);
    } else {
      const blob = await (await fetch(preview.src)).blob();
      formData.append('image', blob, 'page.jpg');
    }

    if (version !== AppState.ocrVersion) return;
    const res = await fetch('/api/ocr/scan', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (version !== AppState.ocrVersion) return;
    const text = (data.data && data.data.text) ? data.data.text : (data.text || '');

    if (data.success && text) {
      if (resultBox) {
        resultBox.value = text;
      }
      const confEl = document.getElementById('ocr-stat-conf');
      const wordsEl = document.getElementById('ocr-stat-words');
      const charsEl = document.getElementById('ocr-stat-chars');
      const timeEl = document.getElementById('ocr-stat-time');

      if (confEl) confEl.textContent = `${data.data?.confidence ?? 0}%`;
      if (wordsEl) wordsEl.textContent = `${(data.data && data.data.wordsCount) || text.split(/\s+/).filter(Boolean).length}`;
      if (charsEl) charsEl.textContent = `${(data.data && data.data.charsCount) || text.length}`;
      if (timeEl) timeEl.textContent = `~${data.data?.processingTimeMs ?? 0}ms`;

      if (statusBadge) statusBadge.textContent = 'Hoàn tất';

      const trBox = document.getElementById('ocr-translated-text');
      if (trBox) trBox.value = '';
      showToast('Đã trích xuất văn bản thành công!', 'success');
    } else {
      if (resultBox) resultBox.value = data.message || 'Không nhận diện được ký tự nào.';
      if (statusBadge) statusBadge.textContent = 'Hoàn tất';
    }
  } catch (err) {
    if (version !== AppState.ocrVersion) return;
    if (resultBox) resultBox.value = 'Lỗi kết nối máy chủ nhận diện OCR.';
    if (statusBadge) statusBadge.textContent = 'Lỗi';
  } finally {
    if (version === AppState.ocrVersion) restoreOcrButton();
  }
}

function restoreOcrButton() {
  const runBtn = document.getElementById('ocr-run-btn');
  runBtn.disabled = false;
  runBtn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i> <span id="ocr-run-label">${AppState.ocrCropBox ? 'Quét Vùng Đã Chọn' : 'Quét Toàn Bộ Trang Sách'}</span>`;
  window.lucide?.createIcons();
}

function switchOcrViewTab(tab) {
  const origBox = document.getElementById('ocr-result-text');
  const transBox = document.getElementById('ocr-translated-text');
  const tabOrig = document.getElementById('ocr-tab-original');
  const tabTrans = document.getElementById('ocr-tab-translated');

  if (tab === 'translated') {
    if (origBox) origBox.classList.add('hidden');
    if (transBox) transBox.classList.remove('hidden');
    if (tabTrans) {
      tabTrans.classList.add('bg-black', 'text-white', 'dark:bg-white', 'dark:text-black');
      tabTrans.classList.remove('text-slate-500', 'dark:text-slate-400');
    }
    if (tabOrig) {
      tabOrig.classList.remove('bg-black', 'text-white', 'dark:bg-white', 'dark:text-black');
      tabOrig.classList.add('text-slate-500', 'dark:text-slate-400');
    }
  } else {
    if (origBox) origBox.classList.remove('hidden');
    if (transBox) transBox.classList.add('hidden');
    if (tabOrig) {
      tabOrig.classList.add('bg-black', 'text-white', 'dark:bg-white', 'dark:text-black');
      tabOrig.classList.remove('text-slate-500', 'dark:text-slate-400');
    }
    if (tabTrans) {
      tabTrans.classList.remove('bg-black', 'text-white', 'dark:bg-white', 'dark:text-black');
      tabTrans.classList.add('text-slate-500', 'dark:text-slate-400');
    }
  }
}

async function translateOcrTextToVietnamese() {
  const origBox = document.getElementById('ocr-result-text');
  const transBox = document.getElementById('ocr-translated-text');
  const rawText = origBox ? origBox.value.trim() : '';

  if (!rawText) {
    showToast('Chưa có nội dung văn bản để dịch!', 'error');
    return;
  }

  if (document.getElementById('ocr-run-btn').disabled) return;
  const version = ++AppState.ocrVersion;
  if (transBox) transBox.value = 'Đang dịch thuật văn bản sang Tiếng Việt...';
  switchOcrViewTab('translated');

  try {
    const res = await fetch('/api/ocr/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: rawText, targetLang: 'vi' })
    });
    const data = await res.json();
    if (version !== AppState.ocrVersion) return;
    if (data.success && (data.translated || data.translatedText)) {
      if (transBox) transBox.value = data.translated || data.translatedText;
      showToast('Đã dịch thuật hoàn tất!', 'success');
    } else {
      if (transBox) transBox.value = data.message || 'Không thể dịch văn bản.';
    }
  } catch (err) {
    if (version === AppState.ocrVersion && transBox) transBox.value = 'Lỗi kết nối máy chủ dịch thuật.';
  }
}

function copyOcrText() {
  const origBox = document.getElementById('ocr-result-text');
  const transBox = document.getElementById('ocr-translated-text');
  const text = (transBox && !transBox.classList.contains('hidden')) ? transBox.value : (origBox ? origBox.value : '');
  if (!text) {
    showToast('Chưa có văn bản để sao chép!', 'info');
    return;
  }
  navigator.clipboard.writeText(text).then(() => {
    showToast('Đã sao chép văn bản vào bộ nhớ tạm!', 'success');
  }).catch(() => {
    showToast('Không thể sao chép văn bản.', 'error');
  });
}

function downloadOcrText() {
  const origBox = document.getElementById('ocr-result-text');
  const transBox = document.getElementById('ocr-translated-text');
  const text = (transBox && !transBox.classList.contains('hidden')) ? transBox.value : (origBox ? origBox.value : '');
  if (!text) {
    showToast('Chưa có văn bản để tải xuống!', 'info');
    return;
  }
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BookVerse_OCR_${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Đang tải tệp văn bản...', 'success');
}// =========================================================================
// 11. TỦ SÁCH CÁ NHÂN (BOOKMARKS & READING HISTORY - BỐ CỤC NẰM NGANG)
// =========================================================================
async function loadUserHistoryAndBookmarks() {
  if (!AppState.currentUser) {
    showToast('Vui lòng đăng nhập để xem Tủ sách của bạn!', 'info');
    openAuthModal('login');
    return;
  }

  const userId = AppState.currentUser.id;
  const historyList = document.getElementById('history-books-list');
  const bookmarkList = document.getElementById('bookmarks-books-list');

  await historyQueue;
  // 1. Lịch sử đọc gần đây
  try {
    const hRes = await fetch(`/api/history/${userId}`);
    const hData = await hRes.json();
    if (historyList) {
      if (hData.success && Array.isArray(hData.data) && hData.data.length > 0) {
        historyList.innerHTML = hData.data.map(item => `
          <div onclick="startReadingChapter('${item.ProductID}', ${item.CurrentChapter || 1})" class="p-3 bg-white dark:bg-[#111827] border border-neutral-200 dark:border-[#1e293b] hover:border-black dark:hover:border-white rounded-xl flex items-center gap-3.5 cursor-pointer transition shadow-sm">
            <img src="${item.PathImage}" alt="cover" class="w-12 h-16 object-cover rounded shadow-sm shrink-0">
            <div class="flex-1 min-w-0">
              <span class="text-[10px] uppercase font-bold text-neutral-500 font-mono">${item.ProductType}</span>
              <h4 class="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">${item.ProductName}</h4>
              <p class="text-[11px] text-neutral-400 mt-0.5">Đang đọc: Chương ${item.CurrentChapter || 1}</p>
              <div class="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-1.5 mt-2">
                <div class="bg-black dark:bg-white h-1.5 rounded-full" style="width: ${item.ProgressPercent || 33}%"></div>
              </div>
            </div>
          </div>
        `).join('');
      } else {
        historyList.innerHTML = `<div class="col-span-full py-6 text-center text-xs text-neutral-400">Bạn chưa đọc tác phẩm nào gần đây.</div>`;
      }
    }
  } catch (e) {}

  // 2. Sách đã đánh dấu trong tủ sách (BỐ CỤC NẰM NGANG CHUẨN XÁC)
  try {
    const bRes = await fetch(`/api/bookmarks/${userId}`);
    const bData = await bRes.json();
    if (bookmarkList) {
      if (bData.success && Array.isArray(bData.data) && bData.data.length > 0) {
        AppState.userBookmarks = new Set(bData.data.map(b => b.ProductID));
        bookmarkList.innerHTML = bData.data.map(item => `
          <div class="p-3.5 bg-white dark:bg-[#111827] border border-neutral-200 dark:border-[#1e293b] rounded-xl flex flex-row items-center gap-4 transition shadow-sm hover:border-black dark:hover:border-white">
            <img src="${item.PathImage}" alt="cover" onclick="openBookDetailPage('${item.ProductID}')" class="w-20 h-28 object-cover rounded-md shadow-sm cursor-pointer shrink-0">
            <div class="flex-1 min-w-0 flex flex-col justify-between h-28">
              <div>
                <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 font-mono">${item.ProductType}</span>
                <h4 onclick="openBookDetailPage('${item.ProductID}')" class="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate mt-1 cursor-pointer hover:underline">${item.ProductName}</h4>
                <p class="text-[11px] text-neutral-400 truncate">Tác giả: ${item.Author}</p>
                <p class="text-[11px] text-neutral-400 truncate">Tác giả: ${(typeof item.Author === 'string') ? item.Author : 'Tác giả BookVerse'}</p>
              </div>
              <div class="flex items-center gap-2 pt-1">
                ${item.chapters_count > 0 ? `<button onclick="startReadingChapter('${item.ProductID}', 1)" class="px-3 py-1.5 rounded-md bg-black text-white dark:bg-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 text-xs font-semibold transition shadow-sm">
                  Đọc Ngay
                </button>` : '<span class="text-xs">Chưa có chương</span>'}
                <button onclick="removeBookmarkFromList('${item.ProductID}')" class="px-2.5 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 text-xs font-medium flex items-center gap-1 transition">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Xóa khỏi tủ sách
                </button>
              </div>
            </div>
          </div>
        `).join('');
      } else {
        bookmarkList.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-neutral-400">Tủ sách đang trống. Hãy thêm các cuốn sách yêu thích từ Thư Viện nhé!</div>`;
      }
    }
  } catch (e) {}

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

async function removeBookmarkFromList(productId) {
  if (!AppState.currentUser) return;
  try {
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: AppState.currentUser.id, productId })
    });
    const data = await res.json();
    if (data.success) {
      AppState.userBookmarks.delete(productId);
      showToast('Đã xóa khỏi tủ sách cá nhân.', 'info');
      loadUserHistoryAndBookmarks();
      renderCatalogGrid();
    }
  } catch (err) {
    showToast('Lỗi cập nhật tủ sách.', 'error');
  }
}

// =========================================================================
// 12. ADMIN DASHBOARD & BOOK MANAGEMENT (SỬA SÁCH, THÊM SÁCH)
// =========================================================================
async function loadAdminDashboard() {
  try {
    const statsRes = await fetch('/api/admin/stats');
    const statsData = await statsRes.json();
    if (statsData.success && statsData.stats) {
      const s = statsData.stats;
      const countEl = document.getElementById('admin-stat-books');
      const readsEl = document.getElementById('admin-stat-reads');
      const ocrEl = document.getElementById('admin-stat-ocr');
      document.getElementById('admin-stat-cats').textContent = s.totalCategories || 0;
      if (countEl) countEl.textContent = s.totalBooks || 0;
      if (readsEl) readsEl.textContent = (s.totalReads || 0).toLocaleString('vi-VN');
      if (ocrEl) ocrEl.textContent = s.totalOcrScans || 0;
    }

    const booksRes = await fetch('/api/products/all');
    const booksData = await booksRes.json();
    if (booksData.success && Array.isArray(booksData.data)) {
      AppState.adminBooks = booksData.data;
      renderAdminBooksTable(booksData.data);
    }
  } catch (err) {
    console.error('Lỗi load admin:', err);
  }
}

function renderAdminBooksTable(books) {
  const tbody = document.getElementById('admin-books-table-body');
  if (!tbody) return;

  if (books.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-xs text-neutral-400">Không có tác phẩm nào trong cơ sở dữ liệu.</td></tr>`;
    return;
  }

  tbody.innerHTML = books.map(book => {
    const id = book.ProductID || book.id;
    const title = book.ProductName || book.title;
    const author = (typeof book.Author === 'string') ? book.Author : (book.author || 'Tác giả');
    const cat = book.ProductType || book.category;
    const reads = (book.Reads || 0).toLocaleString('vi-VN');
    return `
      <tr class="border-b border-neutral-100 dark:border-[#1e293b] hover:bg-neutral-50 dark:hover:bg-[#111827] text-xs">
        <td class="px-4 py-3 font-mono text-[11px] text-neutral-400">${id}</td>
        <td class="px-4 py-3 font-bold text-neutral-900 dark:text-neutral-100">${title}</td>
        <td class="px-4 py-3 text-neutral-600 dark:text-neutral-400">${author}</td>
        <td class="px-4 py-3 font-mono text-[11px]">${cat}</td>
        <td class="px-4 py-3 text-neutral-400">${(book.Chapters || book.chapters || []).length} chương</td>
        <td class="px-4 py-3 text-neutral-400">${reads}</td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-2">
            <button onclick="openBookDetailPage('${id}')" class="px-2 py-1 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 text-neutral-800 dark:text-neutral-200 text-[11px]">Xem</button>
            <button onclick="openBookModalForEdit('${id}')" class="px-2 py-1 rounded bg-black text-white dark:bg-white dark:text-black hover:bg-neutral-800 text-[11px] font-semibold">Sửa</button>
            <button onclick="deleteBookAdmin('${id}')" class="px-2 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 text-[11px]">Xóa</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterAdminBooks(query) {
  const q = (query || '').toLowerCase().trim();
  const filtered = AppState.adminBooks.filter(b => 
    (b.ProductName || '').toLowerCase().includes(q) ||
    (b.ProductID || '').toLowerCase().includes(q) ||
    (String(b.Author || '')).toLowerCase().includes(q)
  );
  renderAdminBooksTable(filtered);
}

function saveCurrentAdminChapterState() {
  const chNum = AppState.adminCurrentEditChapter || 1;
  const titleInput = document.getElementById('admin-ch-title');
  const contentInput = document.getElementById('admin-ch-content');
  if (titleInput && contentInput) {
    if (!AppState.adminChapterContents) AppState.adminChapterContents = {};
    AppState.adminChapterContents[chNum] = {
      title: titleInput.value.trim() || `Chương ${chNum}`,
      content: contentInput.value.trim()
    };
  }
}

function renderAdminChapterTabs() {
  const container = document.getElementById('admin-chapter-tabs');
  if (!container) return;
  if (!AppState.adminChapterContents || Object.keys(AppState.adminChapterContents).length === 0) {
    AppState.adminChapterContents = { 1: { title: 'Chương 1', content: '' } };
  }
  const keys = Object.keys(AppState.adminChapterContents).map(Number).sort((a,b) => a - b);
  const cur = AppState.adminCurrentEditChapter || keys[0] || 1;

  container.innerHTML = keys.map(num => `
    <button type="button" onclick="switchAdminChapterEditTab(${num})" id="admin-tab-ch${num}" class="px-2.5 py-1 rounded text-[11px] ${num === cur ? 'font-bold bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'font-medium bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700'}">
      Chương ${num}
    </button>
  `).join('') + `
    <button type="button" onclick="addNewAdminChapterTab()" class="px-2 py-1 rounded text-[11px] font-bold border border-dashed border-neutral-400 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition" title="Thêm chương mới">+ Thêm</button>
  `;
}

function addNewAdminChapterTab() {
  saveCurrentAdminChapterState();
  const keys = Object.keys(AppState.adminChapterContents).map(Number);
  const nextNum = (keys.length > 0 ? Math.max(...keys) : 0) + 1;
  AppState.adminChapterContents[nextNum] = { title: `Chương ${nextNum}`, content: '' };
  displayAdminChapter(nextNum);
}

function switchAdminChapterEditTab(chNum) {
  saveCurrentAdminChapterState();
  displayAdminChapter(chNum);
}

function displayAdminChapter(chNum) {
  AppState.adminCurrentEditChapter = chNum;
  renderAdminChapterTabs();
  const label = document.getElementById('admin-current-edit-ch-num');
  if (label) label.textContent = chNum;

  const data = (AppState.adminChapterContents && AppState.adminChapterContents[chNum]) || { title: `Chương ${chNum}`, content: '' };
  const titleInput = document.getElementById('admin-ch-title');
  const contentInput = document.getElementById('admin-ch-content');
  if (titleInput) titleInput.value = data.title || `Chương ${chNum}`;
  if (contentInput) contentInput.value = data.content || '';
}

function resetAdminBookCover(existingPath = '') {
  if (AppState.adminCoverPreviewURL) URL.revokeObjectURL(AppState.adminCoverPreviewURL);
  AppState.adminCoverPreviewURL = null;
  AppState.adminCoverPath = existingPath;
  const input = document.getElementById('admin-book-image');
  if (input) { input.value = ''; input.required = !existingPath; }
  const preview = document.getElementById('admin-book-image-preview');
  if (preview) {
    if (existingPath) preview.src = existingPath;
    else preview.removeAttribute('src');
    preview.classList.toggle('hidden', !existingPath);
  }
}

function previewAdminBookCover(input) {
  const file = input.files?.[0];
  if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) {
    showToast('Chọn ảnh JPG, PNG hoặc WebP, tối đa 5 MB.', 'error');
    resetAdminBookCover(AppState.adminCoverPath || '');
    return;
  }
  if (!file) { resetAdminBookCover(AppState.adminCoverPath || ''); return; }
  if (AppState.adminCoverPreviewURL) URL.revokeObjectURL(AppState.adminCoverPreviewURL);
  AppState.adminCoverPreviewURL = URL.createObjectURL(file);
  const preview = document.getElementById('admin-book-image-preview');
  if (preview) { preview.src = AppState.adminCoverPreviewURL; preview.classList.remove('hidden'); }
}

function openBookModalForCreate() {
  AppState.editorVersion++;
  AppState.adminCurrentEditId = null;
  AppState.originalChapterCount = 0;
  const modal = document.getElementById('admin-book-modal');
  const title = document.getElementById('admin-book-modal-title');
  const form = document.getElementById('admin-book-form');

  if (title) title.textContent = 'Thêm Tác Phẩm Sách Mới';
  if (form) form.reset();
  resetAdminBookCover();

  AppState.adminChapterContents = { 1: { title: '', content: '' } };
  displayAdminChapter(1);

  if (modal) modal.classList.remove('hidden');
}

async function openBookModalForEdit(bookId) {
  const version = ++AppState.editorVersion;
  let book;
  try {
    const res = await fetch('/api/products/' + encodeURIComponent(bookId));
    const data = await res.json();
    if (version !== AppState.editorVersion) return;
    book = data.data;
    const chapters = book?.Chapters ?? book?.chapters;
    if (!res.ok || !data.success || !Array.isArray(chapters) ||
        chapters.some(ch => typeof (ch.content ?? ch.Content) !== 'string')) {
      throw new Error();
    }
  } catch {
    if (version === AppState.editorVersion) showToast('Không tải được đầy đủ nội dung sách. Vui lòng thử lại.', 'error');
    return;
  }

  AppState.adminCurrentEditId = book.ProductID || book.id;

  const modal = document.getElementById('admin-book-modal');
  const titleEl = document.getElementById('admin-book-modal-title');
  if (titleEl) titleEl.textContent = `Chỉnh Sửa Tác Phẩm: ${book.ProductName || ''}`;

  const nameEl = document.getElementById('admin-book-name');
  const authorEl = document.getElementById('admin-book-author');
  const catEl = document.getElementById('admin-book-category') || document.getElementById('admin-book-cat');
  const pagesEl = document.getElementById('admin-book-pages');
  const descEl = document.getElementById('admin-book-desc');
  const compYearEl = document.getElementById('admin-book-compose') || document.getElementById('admin-book-compose-year');
  const pubYearEl = document.getElementById('admin-book-publish') || document.getElementById('admin-book-publish-year');
  const publisherEl = document.getElementById('admin-book-publisher');

  if (nameEl) nameEl.value = book.ProductName || '';
  if (authorEl) authorEl.value = (typeof book.Author === 'string') ? book.Author : (book.author || '');
  if (catEl) {
    const category = book.ProductType || book.category || 'Văn Học Việt Nam';
    if (![...catEl.options].some(option => option.value === category)) catEl.add(new Option(category, category));
    catEl.value = category;
  }
  resetAdminBookCover(book.PathImage || book.cover || '');
  if (pagesEl) pagesEl.value = book.Pages || 200;
  if (descEl) descEl.value = book.AiSummary || book.Description || '';
  if (compYearEl) compYearEl.value = book.ComposeYear || '';
  if (pubYearEl) pubYearEl.value = book.PublishYear || '';
  if (publisherEl) publisherEl.value = book.Publisher || '';

  const chapters = Array.isArray(book.Chapters) ? book.Chapters : (Array.isArray(book.chapters) ? book.chapters : []);
  AppState.originalChapterCount = chapters.length;
  AppState.adminChapterContents = {};
  if (chapters.length > 0) {
    chapters.forEach((ch, idx) => {
      AppState.adminChapterContents[idx + 1] = {
        title: ch.title || ch.Title || `Chương ${idx + 1}`,
        content: ch.content || ch.Content || ''
      };
    });
  } else {
    AppState.adminChapterContents = {
      1: { title: 'Chương 1', content: '' },
      2: { title: 'Chương 2', content: '' },
      3: { title: 'Chương 3', content: '' }
    };
    AppState.adminChapterContents[1] = { title: 'Chương 1', content: '' };
  }

  displayAdminChapter(1);
  if (modal) modal.classList.remove('hidden');
}

function closeAdminBookModal() {
  AppState.editorVersion++;
  const modal = document.getElementById('admin-book-modal');
  if (modal) modal.classList.add('hidden');
  resetAdminBookCover();
}

async function handleAdminSaveBook(e) {
  e.preventDefault();
  if (AppState.adminSavingBook) return;
  saveCurrentAdminChapterState();

  const nameEl = document.getElementById('admin-book-name');
  const authorEl = document.getElementById('admin-book-author');
  const catEl = document.getElementById('admin-book-category') || document.getElementById('admin-book-cat');
  const coverEl = document.getElementById('admin-book-image') || document.getElementById('admin-book-cover');
  const pagesEl = document.getElementById('admin-book-pages');
  const descEl = document.getElementById('admin-book-desc');
  const compYearEl = document.getElementById('admin-book-compose') || document.getElementById('admin-book-compose-year');
  const pubYearEl = document.getElementById('admin-book-publish') || document.getElementById('admin-book-publish-year');
  const publisherEl = document.getElementById('admin-book-publisher');

  const drafts = Object.values(AppState.adminChapterContents);
  // Chỉ bỏ các tab trống ở cuối, không dồn chương sau lên thay chương trước.
  while (drafts.length && !drafts.at(-1).content.trim()) drafts.pop();
  const gap = drafts.findIndex(ch => !ch.content.trim());
  if (gap !== -1) {
    displayAdminChapter(gap + 1);
    showToast('Vui lòng nhập nội dung chương ' + (gap + 1) + ' trước khi lưu.', 'error');
    return;
  }
  if (drafts.length < AppState.originalChapterCount &&
      !confirm('Bạn đã xóa nội dung chương ở cuối sách. Xác nhận bỏ các chương này?')) return;
  const chapters = drafts
    .map((ch, index) => ({ id: index+1, chapterNumber: index+1, ChapterNumber: index+1,
      title: ch.title || `Chương ${index+1}`, Title: ch.title || `Chương ${index+1}`,
      content: ch.content.trim(), Content: ch.content.trim(), type: 'text' }));
  const payload = {
    ProductName: nameEl?.value.trim(), Author: authorEl?.value.trim(),
    ProductType: catEl?.value.trim() || 'Văn Học Việt Nam',
    PathImage: AppState.adminCoverPath || '',
    Pages: pagesEl ? parseInt(pagesEl.value, 10) : undefined,
    Price: 129000,
    Description: descEl?.value.trim() || '', AiSummary: descEl?.value.trim() || '',
    ComposeYear: compYearEl?.value.trim() || '', PublishYear: pubYearEl?.value.trim() || '',
    Publisher: publisherEl?.value.trim() || '', Chapters: chapters
  };
  const editing = AppState.adminCurrentEditId;
  const version = AppState.editorVersion;
  const file = coverEl?.files?.[0];
  if (!file && !payload.PathImage) { showToast('Vui lòng chọn ảnh bìa sách.', 'error'); return; }
  const saveButton = document.getElementById('admin-save-btn');
  AppState.adminSavingBook = true;
  if (saveButton) { saveButton.disabled = true; saveButton.textContent = 'Đang lưu...'; }
  try {
    if (file) {
      const formData = new FormData();
      formData.append('cover', file);
      const uploadResponse = await fetch('/api/products/cover', { method: 'POST', body: formData });
      const uploaded = await uploadResponse.json();
      if (!uploadResponse.ok || !uploaded.success) throw new Error(uploaded.message || 'Không thể tải ảnh bìa.');
      payload.PathImage = uploaded.path;
      if (version === AppState.editorVersion) resetAdminBookCover(uploaded.path);
    }
    const response = await fetch(editing ? `/api/products/${encodeURIComponent(editing)}` : '/api/products', {
      method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'Không thể lưu sách.');
    if (version === AppState.editorVersion) closeAdminBookModal();
    showToast('Đã lưu tác phẩm.', 'success');
    loadAdminDashboard(); loadCatalogBooks();
  } catch (err) { showToast(err.message, 'error'); }
  finally {
    AppState.adminSavingBook = false;
    if (saveButton) { saveButton.disabled = false; saveButton.textContent = 'Lưu Thay Đổi'; }
  }
}

async function deleteBookAdmin(bookId) {
  if (!confirm(`Xóa tác phẩm ${bookId}?`)) return;
  try {
    const data = await (await fetch(`/api/products/${encodeURIComponent(bookId)}`, { method: 'DELETE' })).json();
    if (!data.success) throw new Error(data.message || 'Không thể xóa sách.');
    showToast('Đã xóa tác phẩm.', 'success'); loadAdminDashboard(); loadCatalogBooks();
  } catch (err) { showToast(err.message, 'error'); }
}
async function triggerMeiliReindex() {
  try {
    const data = await (await fetch('/api/search/reindex', { method: 'POST' })).json();
    if (!data.success) throw new Error(data.message || 'Không thể đồng bộ tìm kiếm.');
    showToast('Đã đồng bộ ' + data.result.count + ' sách vào Meilisearch.', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
function showToast(message, type) {
  const container = document.getElementById('toast-container'); if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'p-3 rounded-lg shadow-xl text-sm pointer-events-auto ' + (type === 'error' ? 'bg-red-600 text-white' : 'bg-neutral-900 text-white dark:bg-white dark:text-black');
  toast.textContent = message; container.append(toast);
  setTimeout(() => toast.remove(), 5000);
}
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('global-search-input').addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      document.getElementById('search-dropdown').classList.add('hidden');
      event.target.blur();
    }
  });
  initTheme(); window.authReady = initAuth(); loadCatalogBooks(); initCropTool();
  document.addEventListener('click', event => {
    const search = document.getElementById('global-search-container');
    if (search && !search.contains(event.target)) document.getElementById('search-dropdown')?.classList.add('hidden');
    const menu = document.getElementById('user-profile-menu');
    if (menu && !menu.contains(event.target)) document.getElementById('user-dropdown-panel')?.classList.add('hidden');
  });
  window.lucide?.createIcons();
});


