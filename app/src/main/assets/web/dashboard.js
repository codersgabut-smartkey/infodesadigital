
window.onerror = function(message, source, lineno, colno, error) {
  console.error("Dashboard Error:", message, lineno ? "at line " + lineno : "", error || '');
  if (typeof toast === 'function') {
    toast("Terjadi gangguan kecil di dashboard: " + message);
  }
  return false;
};

const menuGroups = [
  {
    title: 'Data Utama',
    items: [
      { name: 'Lokasi Wilayah', icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7' },
      { name: 'Identitas Desa', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
      { name: 'Keuangan APBDesa', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.407 2.67 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.407-2.67-1M12 16c-1.657 0-3-.895-3-2s1.343-2 3-2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.407-2.67-1M12 16V15' }
    ]
  },
  {
    title: 'Informasi Publik',
    items: [
      { name: 'Pengumuman', icon: 'M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z' },
      { name: 'Broadcast Masjid', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
      { name: 'Berita & Kegiatan', icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1M19 20a2 2 0 002-2V8a2 2 0 00-2-2h-5M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1' },
      { name: 'Program Unggulan', icon: 'M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z M20.488 9H15V1.512A9.025 9.025 0 0120.488 9z' },
      { name: 'Potensi Desa', icon: 'M13 10V3L4 14h7v7l9-11h-7z' },
      { name: 'Layanan Desa', icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' }
    ]
  },
  {
    title: 'Kontak & Layar',
    items: [
      { name: 'Kontak Kami', icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z' },
      { name: 'Teks Berjalan', icon: 'M4 6h16M4 12h16m-7 6h7' },
      { name: 'Pesan & Foto Aparatur', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' }
    ]
  },
  {
    title: 'Informasi Alam',
    items: [
      { name: 'Cuaca & Gempa', icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
      { name: 'Sistem, Keamanan & Update', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' }
    ]
  }
];
const menus = menuGroups.flatMap(group => group.items.map(i => i.name));
const menuMeta = {
  'Lokasi Wilayah': 'Pilih lokasi mulai dari provinsi hingga desa agar data cuaca dan gempa otomatis sesuai daerah Anda.',
  'Identitas Desa': 'Atur nama desa, slogan, logo, dan profil pimpinan yang akan muncul di layar utama.',
  'Keuangan APBDesa': 'Masukkan data pendapatan dan pengeluaran desa. Grafik persentase akan dihitung otomatis oleh sistem.',
  'Pengumuman': 'Tulis informasi penting untuk warga. Pesan ini akan muncul bergantian di layar informasi.',
  'Broadcast Masjid': 'Kirim pesan atau pengumuman khusus untuk ditampilkan di TV masjid (JWS).',
  'Berita & Kegiatan': 'Bagikan kabar terbaru atau dokumentasi kegiatan desa lengkap dengan foto lokal.',
  'Program Unggulan': 'Tampilkan program-program prioritas desa yang sedang atau akan dijalankan.',
  'Potensi Desa': 'Tampilkan sektor dan komoditas unggulan wilayah (pertanian, wisata, UMKM, dll.).',
  'Layanan Desa': 'Daftar jenis pelayanan yang tersedia di kantor desa/kelurahan untuk masyarakat.',
  'Kontak Kami': 'Cantumkan nomor telepon, email, dan sosial media desa serta atur isi kode QR.',
  'Teks Berjalan': 'Atur tulisan yang berjalan di bagian bawah layar informasi beserta kecepatannya.',
  'Pesan & Foto Aparatur': 'Tampilkan pesan pimpinan wilayah dan perkenalkan daftar aparatur desa melalui foto.',
  'Cuaca & Gempa': 'Pantau informasi cuaca terkini dan peringatan dini gempa bumi langsung dari data BMKG.',
  'Sistem, Keamanan & Update': 'Atur PIN admin, durasi tampilan layar, tema warna, cadangan data (backup), dan update aplikasi TV.'
};
let state = null;
let activeMenu = menus[0];
let adminToken = sessionStorage.getItem('desa_admin_token') || '';
let dashboardDirty = false;
const rupiah = new Intl.NumberFormat('id-ID');
const MAX_PROGRAM_ROWS = 4;
const MAX_POTENSI_ROWS = 4;
const MAX_SERVICE_ROWS = 6;
const MAX_OFFICIAL_ROWS = 12;
const DEFAULT_RUNNING_TEXT_ROWS = 1;

function isPinLocked() {
  return state?.system?.mustChangePin === true;
}
function ensurePinUnlockMenu() {
  if (isPinLocked() && activeMenu !== 'Sistem, Keamanan & Update') activeMenu = 'Sistem, Keamanan & Update';
}
function validatePinUnlockBeforeSave() {
  if (!isPinLocked()) return;
  const pin = val('adminPin').trim();
  if (!/^\d{6,}$/.test(pin) || pin === '1234') {
    throw new Error('PIN default masih aktif. Isi PIN baru minimal 6 digit angka di menu Sistem, Keamanan & Update sebelum mengubah data lain.');
  }
}

/* Generic dashboard helpers moved to dashboard-core.js. */
const monthMap = {
  'JAN': '01', 'JANUARI': '01', 'FEB': '02', 'FEBRUARI': '02', 'MAR': '03', 'MARET': '03',
  'APR': '04', 'APRIL': '04', 'MEI': '05', 'JUN': '06', 'JUNI': '06', 'JUL': '07', 'JULI': '07',
  'AGU': '08', 'AGUSTUS': '08', 'SEP': '09', 'SEPTEMBER': '09', 'OKT': '10', 'OKTOBER': '10',
  'NOV': '11', 'NOVEMBER': '11', 'DES': '12', 'DESEMBER': '12'
};

function todayIso() {
  const timezone = state?.clock?.timezone || 'Asia/Jakarta';
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch (_) {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
}

function currentYear() {
  return Number(todayIso().slice(0, 4)) || new Date().getFullYear();
}

function yearOptions(selected) {
  const base = currentYear();
  const years = new Set([Number(selected) || base, base - 1, base, base + 1, base + 2]);
  return [...years].sort((a, b) => a - b).map(year => [String(year), String(year)]);
}
function apbYearField(id, value) {
  const safeYear = String(value || currentYear()).replace(/[^0-9]/g, '').slice(0, 4) || String(currentYear());
  return `<div class="field"><label for="${id}">Tahun APBDesa</label><input id="${id}" type="number" inputmode="numeric" step="1" placeholder="Contoh: 2029" value="${esc(safeYear)}"><p class="help">Bisa diisi tahun berapa saja sesuai data APBDesa.</p></div>`;
}

function isoFromParts(day, month, year) {
  const y = String(year || '').trim();
  const m = monthMap[String(month || '').trim().toUpperCase()];
  const d = Number(String(day || '').replace(/[^0-9]/g, ''));
  if (!/^\d{4}$/.test(y) || !m || !d) return '';
  return `${y}-${m}-${pad2(d)}`;
}

function isoFromIndonesianDate(text) {
  const parts = String(text || '').trim().split(/\s+/);
  if (parts.length < 3) return '';
  return isoFromParts(parts[0], parts[1], parts[2]);
}

function formatDateParts(iso) {
  const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? iso : todayIso();
  const [year, month, day] = safeIso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const monthLong = new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'UTC' }).format(date);
  return {
    dateIso: safeIso,
    day: pad2(day),
    month: monthLong.toUpperCase(),
    year: String(year),
    display: new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
  };
}

function normalizeAnnouncement(item = {}) {
  const parts = formatDateParts(item.dateIso || isoFromParts(item.day, item.month, item.year) || todayIso());
  return { ...item, dateIso: parts.dateIso, day: parts.day, month: parts.month, year: parts.year };
}

function normalizeNews(item = {}) {
  const parts = formatDateParts(item.dateIso || isoFromIndonesianDate(item.date) || todayIso());
  return { ...item, dateIso: parts.dateIso, date: parts.display };
}

function toast(text) {
  const node = $('toast');
  node.textContent = text;
  node.classList.add('show');
  setTimeout(() => node.classList.remove('show'), 2600);
}

function setDashboardDirty(value) {
  dashboardDirty = Boolean(value);
  const badge = $('dirtyBadge');
  if (!badge) return;
  badge.textContent = dashboardDirty ? 'Belum Disimpan' : 'Tersimpan';
  badge.classList.toggle('dirty', dashboardDirty);
  badge.classList.toggle('clean', !dashboardDirty);
}

function bindDirtyTracking() {
  const content = $('content');
  if (!content || content.dataset.dirtyBound === 'true') return;
  content.dataset.dirtyBound = 'true';
  content.addEventListener('input', event => {
    if (event.target?.matches?.('input, textarea, select')) setDashboardDirty(true);
  });
  content.addEventListener('change', event => {
    if (event.target?.matches?.('input, textarea, select')) setDashboardDirty(true);
  });
}

function authHeaders(extra = {}) {
  return { ...extra, 'Authorization': `Bearer ${adminToken}`, 'X-Admin-Token': adminToken };
}

async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      cache: 'no-store',
      headers: authHeaders(options.headers || {})
    });
  } catch (_error) {
    throw new Error('Gagal terhubung ke server lokal. Jika terjadi saat upload foto, kompres foto lalu coba lagi.');
  }
  const json = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) {
    adminToken = '';
    sessionStorage.removeItem('desa_admin_token');
    showLogin('Sesi admin habis. Login ulang.');
    throw new Error(json.error || 'Akses ditolak');
  }
  if (!response.ok || json.ok === false) throw new Error(json.error || json.message || 'Request gagal');
  return json;
}

function showLogin(message = '') {
  $('loginScreen').classList.remove('hidden');
  $('sidebar').classList.add('locked');
  $('mainApp').classList.add('locked');
  $('loginMessage').textContent = message;
  setTimeout(() => $('pinInput')?.focus(), 50);
}

function hideLogin() {
  $('loginScreen').classList.add('hidden');
  $('sidebar').classList.remove('locked');
  $('mainApp').classList.remove('locked');
  $('loginMessage').textContent = '';
}

async function login(pin) {
  const response = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin })
  });
  const json = await response.json();
  if (!response.ok || !json.ok) throw new Error(json.error || 'Login gagal');
  adminToken = json.token;
  sessionStorage.setItem('desa_admin_token', adminToken);
  hideLogin();
  await loadInitial();
  if (json.mustChangePin) {
    activeMenu = 'Sistem, Keamanan & Update';
    renderMenus();
    renderContent();
    toast('PIN default masih aktif. Ganti PIN minimal 6 digit angka.');
  }
}

$('loginForm').addEventListener('submit', event => {
  event.preventDefault();
  const pin = val('pinInput').trim();
  if (!pin) return $('loginMessage').textContent = 'PIN wajib diisi.';
  login(pin).catch(error => $('loginMessage').textContent = error.message || 'Login gagal');
});

function renderMenus() {
  ensurePinUnlockMenu();
  const locked = isPinLocked();
  const groupsHtml = menuGroups.map(group => `
    <div class="menu-section">
      <div class="menu-section-title">${esc(group.title)}</div>
      ${group.items.map(item => {
        const disabled = locked && item.name !== 'Sistem, Keamanan & Update';
        const isActive = item.name === activeMenu;
        let labelName = item.name;
        if (item.name === 'Potensi Desa') {
          const type = state?.identity?.regionType || 'Desa';
          labelName = 'Potensi ' + type;
        }
        return `
          <button class="menu-btn ${isActive ? 'active' : ''} ${disabled ? 'disabled' : ''}"
                  data-menu="${esc(item.name)}"
                  ${disabled ? 'disabled title="Ganti PIN default dulu"' : ''}>
            <svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="${item.icon}"></path>
            </svg>
            <span>${esc(labelName)}</span>
          </button>`;
      }).join('')}
    </div>
  `).join('');

  const footerHtml = `
    <div class="sidebar-footer">
      &copy; 2026 Info Desa Digital<br>
      <span>v1.0.1</span>
    </div>
  `;

  $('menuList').innerHTML = groupsHtml + footerHtml;
  document.querySelectorAll('.menu-btn').forEach(btn => btn.onclick = () => {
    if (btn.disabled) {
      toast('Ganti PIN default di menu Sistem sebelum mengedit menu lain.');
      return;
    }
    collectCurrentMenu();
    syncRelatedState();
    activeMenu = btn.dataset.menu;
    renderMenus();
    renderContent();
  });
}

async function loadInitial() {
  try {
    await refreshStatus();
    const json = await api('/api/admin-state');
    state = json || {};
    syncRelatedState();
    renderMenus();
    renderContent();
    bindDirtyTracking();
    setDashboardDirty(false);
  } catch (error) {
    console.error('Failed to load initial state:', error);
    alert('Gagal memuat dashboard: ' + error.message);
  }
}

function formatDeviceTimeStatus(status) {
  const serverMs = Number(status?.deviceEpochMs || 0);
  if (!serverMs) return 'Waktu perangkat: belum terbaca';
  const correctionMs = Number(state?.clock?.timeCorrectionMs || 0);
  const safeCorrectionMs = Number.isFinite(correctionMs) ? correctionMs : 0;
  const correctedMs = serverMs + safeCorrectionMs;
  const diffMs = Math.abs(Date.now() - correctedMs);
  const diffSec = Math.round(diffMs / 1000);
  const label = diffMs <= 5000 ? 'Sinkron setelah koreksi' : `Selisih ${diffSec} detik setelah koreksi`;
  const timeText = new Intl.DateTimeFormat('id-ID', {
    timeZone: state?.clock?.timezone || status?.timezone || 'Asia/Jakarta',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    day: '2-digit', month: 'short', year: 'numeric'
  }).format(new Date(correctedMs));
  return `Waktu perangkat: ${label} · ${timeText} · Koreksi ${formatTimeCorrection(safeCorrectionMs)}`;
}


function updateHealthSystemStatus(status) {
  const health = status?.health || {};
  const assets = health.userAssets || {};
  const backups = health.backups || {};
  const storage = health.storage || {};
  const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  set('healthServerStatus', status?.server || '-');
  set('healthDashboardUrl', status?.dashboardUrl || '-');
  set('healthAssetStatus', `${assets.count ?? '-'} file / ${formatBytesShort(assets.bytes)}`);
  set('healthBackupStatus', `${backups.count ?? '-'} file / ${formatBytesShort(backups.bytes)}`);
  set('healthStorageStatus', formatBytesShort(storage.usableBytes));
  set('healthWebpStatus', health.webp?.enabled ? 'Aktif' : '-');
  set('healthCacheStatus', health.cache?.jsCssAutoRefresh ? `Auto-refresh · v${status?.assetVersion || '-'}` : '-');
  set('healthUnusedAssetStatus', `${assets.unusedManagedCount ?? 0} file / ${formatBytesShort(assets.unusedManagedBytes)}`);
  set('healthBmkgCacheStatus', health.cache?.bmkgLastDataRetained ? 'Disimpan sebagai data terakhir' : '-');
  const raw = $('healthRawStatus');
  if (raw) raw.textContent = JSON.stringify(status, null, 2);
}

async function refreshStatus() {
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    const status = await response.json();
    window.__lastHealthStatus = status;
    updateHealthSystemStatus(status);
    $('statusBadge').textContent = (status.dataMode || 'Menggunakan Cache') + ' · ' + (status.dashboardUrl || 'Local Server');
    $('serverUrl').textContent = status.dashboardUrl || 'Local Server';
    const networkStatus = $('networkStatus');
    if (networkStatus) networkStatus.textContent = status.networkStatus || status.dashboardUrl || 'IP lokal belum terbaca';
    const deviceTimeStatus = $('deviceTimeStatus');
    if (deviceTimeStatus) deviceTimeStatus.textContent = formatDeviceTimeStatus(status);
    const fontLocalStatus = $('fontLocalStatus');
    if (fontLocalStatus) fontLocalStatus.textContent = status.fontManropeStatus || 'Status font lokal belum terbaca';
    const bmkgSchedulerStatus = $('bmkgSchedulerStatus');
    if (bmkgSchedulerStatus) bmkgSchedulerStatus.textContent = status.bmkgScheduler || 'Scheduler BMKG mengikuti interval menu BMKG.';
  } catch (_) {
    $('statusBadge').textContent = 'Offline / Menggunakan Cache';
    const deviceTimeStatus = $('deviceTimeStatus');
    const networkStatus = $('networkStatus');
    if (networkStatus) networkStatus.textContent = 'IP lokal belum bisa dibaca. Pastikan Wi-Fi/LAN aktif dan coba muat ulang dashboard.';
    if (deviceTimeStatus) deviceTimeStatus.textContent = 'Waktu perangkat: status belum bisa dibaca';
    const fontLocalStatus = $('fontLocalStatus');
    if (fontLocalStatus) fontLocalStatus.textContent = 'Status font lokal belum bisa dibaca';
  }
}

/* Form helpers & normalizers moved to dashboard-forms.js. */
function renderContent() {
  ensurePinUnlockMenu();
  if (!menus.includes(activeMenu)) activeMenu = menus[0];
  if ($('topbarDescription')) $('topbarDescription').textContent = 'Manajemen data tampilan papan informasi digital.';
  const rendererMap = {
    'Lokasi Wilayah': renderAdministrativeArea,
    'Identitas Desa': renderIdentity,
    'Keuangan APBDesa': renderApb,
    'Pengumuman': renderAnnouncements,
    'Broadcast Masjid': renderJwsBroadcast,
    'Berita & Kegiatan': renderNews,
    'Program Unggulan': renderPrograms,
    'Potensi Desa': renderPotensi,
    'Layanan Desa': renderServices,
    'Kontak Kami': renderContact,
    'Teks Berjalan': renderFooter,
    'Pesan & Foto Aparatur': renderPopupAdmin,
    'Cuaca & Gempa': renderBmkg,
    'Sistem, Keamanan & Update': renderSystem
  };
  const renderer = rendererMap[activeMenu];
  if (!renderer) {
    $('content').innerHTML = panel('Menu Tidak Ditemukan', 'Menu yang Anda pilih tidak tersedia atau sedang dikembangkan.', `
      <div class="actions"><button class="secondary" data-action="refresh-dashboard">Muat Ulang Dashboard</button></div>
    `);
    bindDynamicButtons();
    return;
  }
  try {
    $('content').innerHTML = renderer();
    bindDynamicButtons();
    bindDirtyTracking();
    if (activeMenu === 'Sistem, Keamanan & Update') {
      refreshStatus();
      if (typeof refreshUpdateInfo === 'function') refreshUpdateInfo();
    }
  } catch (error) {
    console.error('Dashboard menu render error:', activeMenu, error);
    $('content').innerHTML = panel('Menu gagal dibuka', 'Ada data atau komponen menu yang belum valid.', `
      <div class="warning-note">${esc(error?.message || 'Terjadi kesalahan saat membuka menu.')}</div>
      <div class="actions"><button class="secondary" data-action="refresh-dashboard">Muat Ulang Dashboard</button></div>
    `);
    bindDynamicButtons();
  }
}

/* Content renderers moved to dashboard-render-sections.js. */
/* List editor & collectCurrentMenu moved to dashboard-list-editor.js. */
function initMobileNavigation() {
  const toggleBtn = $('mobileMenuToggle');
  const closeBtn = $('closeMobileSidebar');
  const sidebar = $('sidebar');
  const overlay = $('sidebarOverlay');

  function openMobileSidebar() {
    sidebar?.classList.add('mobile-open');
    overlay?.classList.add('mobile-open');
  }

  function closeMobileSidebar() {
    sidebar?.classList.remove('mobile-open');
    overlay?.classList.remove('mobile-open');
  }

  toggleBtn?.addEventListener('click', openMobileSidebar);
  closeBtn?.addEventListener('click', closeMobileSidebar);
  overlay?.addEventListener('click', closeMobileSidebar);

  document.addEventListener('click', event => {
    const target = event.target;
    if (window.innerWidth <= 768 && target && target.closest('#menuList .menu-btn')) {
      closeMobileSidebar();
    }
  });
}

$('saveAllBtn').onclick = () => saveAll().then(() => setDashboardDirty(false)).catch(error => toast(error.message || 'Gagal menyimpan.'));
if ($('logoutBtn')) {
  $('logoutBtn').onclick = () => {
    if (dashboardDirty && !confirm('Ada perubahan yang belum disimpan. Tetap keluar dari dashboard?')) return;
    adminToken = '';
    sessionStorage.removeItem('desa_admin_token');
    setDashboardDirty(false);
    if ($('pinInput')) $('pinInput').value = '';
    showLogin('Anda telah keluar dari sesi admin.');
  };
}
if ($('togglePinBtn') && $('pinInput')) {
  $('togglePinBtn').onclick = () => {
    const input = $('pinInput');
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    $('togglePinBtn').textContent = isHidden ? 'Sembunyi' : 'Lihat';
  };
}
window.addEventListener('beforeunload', event => {
  if (!dashboardDirty) return;
  event.preventDefault();
  event.returnValue = '';
});
initMobileNavigation();
setInterval(refreshStatus, 5000);
refreshStatus();
if (adminToken) {
  hideLogin();
  loadInitial().catch(() => showLogin('Login ulang diperlukan.'));
} else {
  showLogin();
}

