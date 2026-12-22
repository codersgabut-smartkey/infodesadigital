
const menuGroups = [
  { title: 'Data Utama', items: ['Profil Desa / Kelurahan', 'Statistik Wilayah', 'APBDesa'] },
  { title: 'Informasi Publik', items: ['Pengumuman', 'Broadcast JWS Masjid', 'Berita Desa', 'Program Unggulan', 'Layanan Desa'] },
  { title: 'Kontak & Layar', items: ['Kontak Kami', 'Running Text / Footer', 'Popup Pimpinan', 'Popup Aparatur/Pegawai'] },
  { title: 'BMKG & Sistem', items: ['BMKG Cuaca & Gempa', 'Kesehatan Sistem', 'Sistem'] }
];
const menus = menuGroups.flatMap(group => group.items);
const menuMeta = {
  'Profil Desa / Kelurahan': 'Identitas wilayah, pemerintahan, pimpinan, dan tampilan.',
  'Statistik Wilayah': 'Sumber tunggal data wilayah yang tampil di layar.',
  'APBDesa': 'Pendapatan, belanja, dan persentase otomatis.',
  'Pengumuman': 'Informasi singkat untuk warga.',
  'Broadcast JWS Masjid': 'Kirim pengumuman fullscreen ke TV JWS masjid lewat Apps Script.',
  'Berita Desa': 'Berita dengan foto lokal.',
  'Program Unggulan': 'Program prioritas desa.',
  'Layanan Desa': 'Daftar layanan utama.',
  'Kontak Kami': 'Kontak, alamat, dan QR.',
  'Running Text / Footer': 'Teks berjalan bawah.',
  'Popup Pimpinan': 'Foto dan pesan pimpinan wilayah.',
  'Popup Aparatur/Pegawai': 'Foto dan pesan aparatur atau pegawai wilayah.',
  'BMKG Cuaca & Gempa': 'Cuaca dan gempa BMKG.',
  'Kesehatan Sistem': 'Status server lokal, aset, backup, BMKG, dan tes cepat.',
  'Sistem': 'Tema, keamanan, backup, dan reset.'
};
let state = null;
let activeMenu = menus[0];
let adminToken = sessionStorage.getItem('desa_admin_token') || '';
let dashboardDirty = false;
const rupiah = new Intl.NumberFormat('id-ID');
const MAX_PROGRAM_ROWS = 4;
const MAX_SERVICE_ROWS = 6;
const MAX_OFFICIAL_ROWS = 12;
const DEFAULT_RUNNING_TEXT_ROWS = 1;

function isPinLocked() {
  return state?.system?.mustChangePin === true;
}
function ensurePinUnlockMenu() {
  if (isPinLocked() && activeMenu !== 'Sistem') activeMenu = 'Sistem';
}
function validatePinUnlockBeforeSave() {
  if (!isPinLocked()) return;
  const pin = val('adminPin').trim();
  if (!/^\d{6,}$/.test(pin) || pin === '1234') {
    throw new Error('PIN default masih aktif. Isi PIN baru minimal 6 digit angka di menu Sistem sebelum mengubah data lain.');
  }
}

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
    const errText = String(json.error || '');
    if (response.status === 403 && /PIN default/i.test(errText)) {
      if (state && typeof ensurePinUnlockMenu === 'function') {
        activeMenu = 'Sistem';
        renderMenus();
        renderContent();
      }
      throw new Error(errText || 'Ganti PIN default terlebih dahulu di menu Sistem.');
    }
    adminToken = '';
    sessionStorage.removeItem('desa_admin_token');
    showLogin('Sesi admin habis. Login ulang.');
    throw new Error(errText || 'Akses ditolak');
  }
  if (!response.ok || json.ok === false) throw new Error(json.error || json.message || 'Request gagal');
  return json;
}

function showLogin(message = '') {
  $('loginScreen').classList.remove('hidden');
  $('sidebar').classList.add('locked');
  $('mainApp').classList.add('locked');
  $('loginMessage').textContent = message;
  if ($('pinInput')) $('pinInput').value = '';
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
  if ($('pinInput')) $('pinInput').value = '';
  hideLogin();
  await loadInitial();
  if (json.mustChangePin) {
    activeMenu = 'Sistem';
    renderMenus();
    renderContent();
    toast('PIN default masih aktif. Ganti PIN minimal 6 digit angka.');
  }
}

async function logoutAdmin() {
  try {
    if (adminToken) {
      await fetch('/api/logout', { method: 'POST', headers: authHeaders() });
    }
  } catch (_) {}
  adminToken = '';
  sessionStorage.removeItem('desa_admin_token');
  setDashboardDirty(false);
  showLogin('Anda telah keluar.');
}

$('logoutBtn')?.addEventListener('click', logoutAdmin);

$('loginForm').addEventListener('submit', event => {
  event.preventDefault();
  const pin = val('pinInput').trim();
  if (!pin) return $('loginMessage').textContent = 'PIN wajib diisi.';
  login(pin).catch(error => $('loginMessage').textContent = error.message || 'Login gagal');
});

function renderMenus() {
  ensurePinUnlockMenu();
  const locked = isPinLocked();
  $('menuList').innerHTML = menuGroups.map(group => `
    <div class="menu-section">
      <div class="menu-section-title">${esc(group.title)}</div>
      ${group.items.map(item => {
        const disabled = locked && item !== 'Sistem';
        return `<button class="menu-btn ${item === activeMenu ? 'active' : ''} ${disabled ? 'disabled' : ''}" data-menu="${esc(item)}" ${disabled ? 'disabled title="Ganti PIN default dulu"' : ''}>${esc(item)}</button>`;
      }).join('')}
    </div>
  `).join('');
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
  await refreshStatus();
  const json = await api('/api/admin-state');
  state = json;
  syncRelatedState();
  renderMenus();
  renderContent();
  bindDirtyTracking();
  setDashboardDirty(false);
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


function renderContent() {
  ensurePinUnlockMenu();
  if (!menus.includes(activeMenu)) activeMenu = menus[0];
  if ($('topbarDescription')) $('topbarDescription').textContent = menuMeta[activeMenu] || 'Semua data disimpan lokal.';
  const rendererMap = {
    'Profil Desa / Kelurahan': renderIdentity,
    'Statistik Wilayah': renderProfile,
    'APBDesa': renderApb,
    'Pengumuman': renderAnnouncements,
    'Broadcast JWS Masjid': renderJwsBroadcast,
    'Berita Desa': renderNews,
    'Program Unggulan': renderPrograms,
    'Layanan Desa': renderServices,
    'Kontak Kami': renderContact,
    'Running Text / Footer': renderFooter,
    'Popup Pimpinan': renderLeaderPopupAdmin,
    'Popup Aparatur/Pegawai': renderOfficialPopupAdmin,
    'BMKG Cuaca & Gempa': renderBmkg,
    'Kesehatan Sistem': renderHealthSystem,
    'Sistem': renderSystem
  };
  const renderer = rendererMap[activeMenu] || renderIdentity;
  try {
    $('content').innerHTML = renderer();
    bindDynamicButtons();
    bindDirtyTracking();
    if (activeMenu === 'Sistem' || activeMenu === 'Kesehatan Sistem') refreshStatus();
    if (activeMenu === 'Sistem' && typeof refreshUpdateInfo === 'function') refreshUpdateInfo();
    if (typeof applyMenuEnhancements === 'function') applyMenuEnhancements(activeMenu);
  } catch (error) {
    console.error('Dashboard menu render error:', activeMenu, error);
    $('content').innerHTML = panel('Menu gagal dibuka', 'Ada data atau komponen menu yang belum valid.', `
      <div class="warning-note">${esc(error?.message || 'Terjadi kesalahan saat membuka menu.')}</div>
      <div class="actions"><button class="secondary" data-action="refresh-dashboard">Muat Ulang Dashboard</button></div>
    `);
    bindDynamicButtons();
  }
}


