
window.onerror = function(message, source, lineno, colno, error) {
  alert("Dashboard Error: " + message + (lineno ? " at line " + lineno : ""));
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
      { name: 'Sistem & Keamanan', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' }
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
  'Sistem & Keamanan': 'Atur kata sandi (PIN) admin, durasi tampilan layar, tema warna, dan cadangan data (backup).'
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
  if (isPinLocked() && activeMenu !== 'Sistem & Keamanan') activeMenu = 'Sistem & Keamanan';
}
function validatePinUnlockBeforeSave() {
  if (!isPinLocked()) return;
  const pin = val('adminPin').trim();
  if (!/^\d{6,}$/.test(pin) || pin === '1234') {
    throw new Error('PIN default masih aktif. Isi PIN baru minimal 6 digit angka di menu Sistem & Keamanan sebelum mengubah data lain.');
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
    activeMenu = 'Sistem & Keamanan';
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
        const disabled = locked && item.name !== 'Sistem & Keamanan';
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

function panel(title, subtitle, body) {
  const meta = menuMeta[title] || subtitle || '';
  return `
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(title)}</h2>
          <div class="menu-function-box mt-12">${esc(meta)}</div>
        </div>
      </div>
      <div class="panel-body">${body}</div>
    </section>`;
}
function inputPlaceholder(id, label) {
  const key = String(id || label || '').toLowerCase();
  const map = {
    villageName: 'Contoh: Nama Desa',
    villageManual: 'Contoh: Nama Desa',
    district: 'Contoh: Nama Kecamatan',
    districtManual: 'Contoh: Nama Kecamatan',
    regency: 'Contoh: Nama Kabupaten/Kota',
    regencyManual: 'Contoh: Nama Kabupaten/Kota',
    province: 'Pilih provinsi',
    officeAddress: 'Contoh: Jl. Raya Desa No. 1, Kecamatan ...',
    areaSize: 'Contoh: 4,2 km² atau 420 Ha',
    population: 'Contoh: 8520',
    families: 'Contoh: 2350',
    leaderNameIdentity: 'Contoh: Ahmad Nurdin, S.Kom.',
    leaderTitleIdentity: 'Pilih jabatan pimpinan',
    logoText: 'Contoh: DESA',
    subtitle: 'Contoh: Informasi wilayah untuk masyarakat',
    slogan: 'Contoh: Maju, Mandiri, dan Berdaya',
    apbSourceInput: 'Contoh: Perdes APBDesa Tahun 2026',
    leaderMessage: 'Contoh: Informasi layanan publik ditampilkan secara berkala.',
    jwsBroadcastTitle: 'Contoh: PENGUMUMAN DESA',
    jwsBroadcastTargets: 'Contoh: ALL atau ID perangkat',
    footerTitleInput: 'Contoh: INFORMASI',
    deviceName: 'Contoh: Papan Informasi Desa'
  };
  if (map[id]) return map[id];
  if (key.includes('email')) return 'Contoh: info@desa.id';
  if (key.includes('website')) return 'Contoh: www.desa.id';
  if (key.includes('sosial')) return 'Contoh: @desaku';
  if (key.includes('telepon') || key.includes('whatsapp')) return 'Contoh: 0812 3456 7890';
  return `Isi ${label}`;
}
function field(id, label, value, type = 'text', placeholder = '') {
  const ph = placeholder || inputPlaceholder(id, label);
  return `<div class="field"><label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" placeholder="${esc(ph)}" value="${esc(value)}"></div>`;
}

function readonlyField(id, label, value, help = '') {
  const note = help ? `<small class="field-help">${esc(help)}</small>` : '';
  return `<div class="field field-readonly"><label for="${id}">${esc(label)}</label><input id="${id}" type="text" value="${esc(value || '')}" readonly>${note}</div>`;
}
function hiddenField(id, value) {
  return `<input id="${id}" type="hidden" value="${esc(value || '')}">`;
}
function msToSecondsValue(valueMs, fallbackMs) {
  const ms = Number(valueMs || fallbackMs || 0);
  const seconds = ms / 1000;
  if (!Number.isFinite(seconds)) return '';
  return Number.isInteger(seconds) ? String(seconds) : String(Math.round(seconds * 10) / 10);
}
function durationSecondsField(id, label, valueMs, fallbackMs) {
  return `<div class="field"><label for="${id}">${esc(label)} (detik)</label><input id="${id}" type="number" min="0" step="0.5" value="${esc(msToSecondsValue(valueMs, fallbackMs))}"></div>`;
}
function secondsValToMs(id, fallbackMs, minMs = 0) {
  const raw = String(val(id)).trim().replace(',', '.');
  if (raw === '0') return 0;
  const seconds = Number(raw);
  const ms = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : fallbackMs;
  return Math.max(minMs, ms || fallbackMs || 0);
}
function normalizeDurationMs(valueMs, fallbackMs, minMs = 0) {
  const raw = Number(valueMs);
  if (Number.isFinite(raw) && raw === 0) return 0;
  const ms = Number(valueMs || fallbackMs || 0);
  return Math.max(minMs, Number.isFinite(ms) && ms > 0 ? Math.round(ms) : (fallbackMs || minMs || 0));
}

function clockSettings() {
  if (!state.clock || typeof state.clock !== 'object') state.clock = {};
  state.clock.timezone = state.clock.timezone || 'Asia/Jakarta';
  state.clock.dateLocale = state.clock.dateLocale || 'id-ID';
  const raw = Number(state.clock.timeCorrectionMs || 0);
  state.clock.timeCorrectionMs = Number.isFinite(raw) ? Math.max(-86400000, Math.min(86400000, Math.round(raw))) : 0;
  return state.clock;
}

function timeCorrectionSecondsValue(valueMs) {
  const ms = Number(valueMs || 0);
  if (!Number.isFinite(ms) || Math.abs(ms) < 500) return '0';
  return String(Math.round(ms / 1000));
}

function formatTimeCorrection(valueMs) {
  const seconds = Math.round(Number(valueMs || 0) / 1000);
  if (!Number.isFinite(seconds) || seconds === 0) return 'tanpa koreksi';
  const sign = seconds > 0 ? '+' : '-';
  const abs = Math.abs(seconds);
  const minutes = Math.floor(abs / 60);
  const rest = abs % 60;
  return minutes ? `${sign}${minutes} menit ${rest} detik` : `${sign}${rest} detik`;
}

function collectTimeCorrectionInput() {
  if (!$('timeCorrectionSeconds')) return;
  const clock = clockSettings();
  const seconds = Number(String(val('timeCorrectionSeconds')).trim().replace(',', '.'));
  clock.timeCorrectionMs = Number.isFinite(seconds) ? Math.max(-86400000, Math.min(86400000, Math.round(seconds * 1000))) : 0;
  if (clock.timeCorrectionMs === 0) clock.timeCorrectionSource = 'none';
}

function runningTextBatchSizeValue(value) {
  const n = Number(value || 8);
  return Math.max(1, Math.min(20, Number.isFinite(n) ? Math.round(n) : 8));
}

function runningTextSpeedSecondsValue(value) {
  const n = Number(value || 30);
  return Math.max(15, Math.min(120, Number.isFinite(n) ? Math.round(n) : 30));
}
function textarea(id, label, value, placeholder = '') {
  const ph = placeholder || inputPlaceholder(id, label);
  return `<div class="field"><label for="${id}">${esc(label)}</label><textarea id="${id}" class="dashboard-textarea" placeholder="${esc(ph)}">${esc(value)}</textarea></div>`;
}

function footerRunningTexts(footer = {}) {
  const arr = Array.isArray(footer.runningTexts) ? footer.runningTexts : [];
  let values = arr.length ? arr.map(x => String(x ?? '')) : [];
  if (!values.length && String(footer.runningText || '').trim()) {
    values = String(footer.runningText || '').split('•').map(x => x.trim()).filter(Boolean);
  }
  while (values.length < DEFAULT_RUNNING_TEXT_ROWS) values.push('');
  return values.map(text => ({ text }));
}
function collectFooterRunningTexts(keepEmpty = false) {
  const rows = collectRows('runningTextRows')
    .map(item => keepEmpty ? String(item.text || '') : String(item.text || '').trim());
  return keepEmpty ? rows : rows.filter(Boolean);
}

function normalizeProfileLabelKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/[\s._-]+/g, ' ')
    .trim();
}

const FIXED_PROFILE_STAT_ROWS = [
  { label: 'Luas Wilayah', suffix: 'Ha', placeholder: 'Contoh: 420' },
  { label: 'Jumlah Penduduk', suffix: 'Jiwa', placeholder: 'Contoh: 8520' },
  { label: 'Kepala Keluarga', suffix: 'KK', placeholder: 'Contoh: 2350' },
  { label: 'Laki-laki', suffix: 'Jiwa', placeholder: 'Contoh: 4300' },
  { label: 'Perempuan', suffix: 'Jiwa', placeholder: 'Contoh: 4220' },
  { label: 'Dusun/Lingkungan', suffix: 'Dusun/Lingkungan', placeholder: 'Contoh: 5' },
  { label: 'RW', suffix: 'RW', placeholder: 'Contoh: 12' },
  { label: 'RT', suffix: 'RT', placeholder: 'Contoh: 45' },
  { label: 'Lembaga Desa', suffix: 'Lembaga', placeholder: 'Contoh: 7' }
];

function normalizeProfileRows(rows) {
  return (Array.isArray(rows) ? rows : []).map(row => ({
    label: String(row?.label || '').trim(),
    value: String(row?.value || '').trim(),
    suffix: String(row?.suffix || '').trim()
  })).filter(row => row.label && row.value);
}

function defaultProfileRowsFromIdentity(identity = {}) {
  const identityValues = {
    'Luas Wilayah': identity.areaSize || '',
    'Jumlah Penduduk': identity.population || '',
    'Kepala Keluarga': identity.families || '',
    'Laki-laki': identity.malePopulation || '',
    'Perempuan': identity.femalePopulation || '',
    'Dusun/Lingkungan': identity.hamlets || '',
    'RW': identity.rwCount || '',
    'RT': identity.rtCount || '',
    'Lembaga Desa': identity.institutions || ''
  };
  return FIXED_PROFILE_STAT_ROWS.map(row => ({
    label: row.label,
    value: String(identityValues[row.label] || ''),
    suffix: row.suffix
  }));
}

function profileRowsForEditor() {
  const rawRows = Array.isArray(state.profileStats) ? state.profileStats : (Array.isArray(state.profile) ? state.profile : []);
  const valueMap = new Map();
  (Array.isArray(rawRows) ? rawRows : []).forEach(row => {
    const key = normalizeProfileLabelKey(row?.label || '');
    if (!key) return;
    valueMap.set(key, String(row?.value || ''));
  });

  const aliases = {
    [normalizeProfileLabelKey('Dusun / Lingkungan')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Jumlah Dusun')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Dusun')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Lingkungan')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Lembaga')]: normalizeProfileLabelKey('Lembaga Desa')
  };
  Object.entries(aliases).forEach(([from, to]) => {
    if (!valueMap.has(to) && valueMap.has(from)) valueMap.set(to, valueMap.get(from));
  });

  const identityFallback = defaultProfileRowsFromIdentity(state.identity || {});
  const fallbackMap = new Map(identityFallback.map(row => [normalizeProfileLabelKey(row.label), row.value]));
  return FIXED_PROFILE_STAT_ROWS.map(row => {
    const key = normalizeProfileLabelKey(row.label);
    return {
      label: row.label,
      value: valueMap.has(key) ? valueMap.get(key) : (fallbackMap.get(key) || ''),
      suffix: row.suffix,
      placeholder: row.placeholder || ''
    };
  });
}

function preserveCurrentListDraftRows() {
  return preserveRunningTextDraftRows() || preserveOfficialPopupDraftRows();
}

function preserveRunningTextDraftRows() {
  if (activeMenu !== 'Teks Berjalan') return false;
  const display = ensureDisplaySettings();
  if ($('runningTextBatchSize')) {
    display.runningTextBatchSize = runningTextBatchSizeValue(val('runningTextBatchSize') || display.runningTextBatchSize || 8);
  }
  if ($('runningTextSpeedSeconds')) {
    display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(val('runningTextSpeedSeconds') || display.runningTextSpeedSeconds || 45);
  }
  const rawRows = collectFooterRunningTexts(true);
  const cleanRows = rawRows.map(text => String(text || '').trim()).filter(Boolean);
  state.footer = {
    title: val('footerTitleInput') || 'INFORMASI',
    runningText: cleanRows.join(' • '),
    runningTexts: rawRows
  };
  return true;
}
function rowControl(label, controlHtml, extraClass = '') {
  const cls = extraClass ? ` row-field ${esc(extraClass)}` : ' row-field';
  return `<div class="${cls.trim()}"><label class="row-field-label">${esc(label)}</label>${controlHtml}</div>`;
}
function selectBool(id, label, active) {
  return `<div class="field"><label>${esc(label)}</label><select id="${id}"><option value="true" ${active ? 'selected' : ''}>Aktif</option><option value="false" ${!active ? 'selected' : ''}>Nonaktif</option></select></div>`;
}
function selectField(id, label, options, selected) {
  return `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}">${options.map(([value, text]) => `<option value="${esc(value)}" ${String(selected) === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;
}
function ensureDisplaySettings() {
  if (!state.display) state.display = {};
  state.display.refreshIntervalMs = Number(state.display.refreshIntervalMs || 3000);
  state.display.slideIntervalMs = Math.max(2500, Number(state.display.slideIntervalMs || 6500));
  state.display.motionMode = state.display.motionMode || 'normal';
  state.display.runningTextBatchSize = runningTextBatchSizeValue(state.display.runningTextBatchSize || 8);
  state.display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(state.display.runningTextSpeedSeconds || 45);
  return state.display;
}
function collectSlideIntervalIfVisible() {
  const input = $('slideIntervalMs');
  if (!input) return;
  const display = ensureDisplaySettings();
  display.slideIntervalMs = secondsValToMs('slideIntervalMs', 6500, 2500);
}
function leaderPositionValue(value) {
  const allowed = ['left', 'right', 'top-right', 'top-left', 'center'];
  return allowed.includes(String(value || '').trim()) ? String(value || '').trim() : 'left';
}

function ensureOfficialPopupSettings() {
  if (!state.officialPopup || typeof state.officialPopup !== 'object') state.officialPopup = {};
  const cfg = state.officialPopup;
  const regionType = state?.identity?.regionType || 'Desa';
  cfg.enabled = cfg.enabled === true;
  if (!cfg.title || isDefaultOrGenericOfficialTitle(cfg.title)) {
    cfg.title = defaultOfficialPopupTitle(regionType);
  }
  cfg.showMs = normalizeDurationMs(cfg.showMs, 0, 0);
  cfg.intervalMs = normalizeDurationMs(cfg.intervalMs, 0, 0);
  cfg.cyclePauseMs = normalizeDurationMs(cfg.cyclePauseMs, 0, 0);
  cfg.position = leaderPositionValue(cfg.position || 'right');
  if (!Array.isArray(cfg.items)) cfg.items = [];
  // Jangan filter baris kosong di editor. Kalau difilter saat render, tombol Tambah selalu kembali mentok di 1 baris.
  cfg.items = cfg.items.map(item => normalizeOfficialItem(item));
  return cfg;
}

function normalizeOfficialItem(item = {}) {
  return {
    enabled: item.enabled !== false,
    name: String(item.name || '').trim(),
    title: String(item.title || '').trim(),
    message: String(item.message || '').trim(),
    photoUrl: safeLocalImageUrl(item.photoUrl || '')
  };
}

function officialRowsForEditor() {
  const cfg = ensureOfficialPopupSettings();
  return cfg.items.length ? cfg.items : [{ enabled: true, name: '', title: '', message: '', photoUrl: '' }];
}

function collectOfficialRowsForEditor() {
  return collectRows('officialRows').map(item => normalizeOfficialItem({
    ...item,
    enabled: String(item.enabled || 'true') === 'true'
  })).slice(0, MAX_OFFICIAL_ROWS);
}

function preserveOfficialPopupDraftRows() {
  if (activeMenu !== 'Pesan & Foto Aparatur') return false;
  const current = state.officialPopup || {};
  const regionType = state?.identity?.regionType || '';
  const showMs = $('officialShowMs') ? secondsValToMs('officialShowMs', current.showMs || 0, 0) : normalizeDurationMs(current.showMs, 0, 0);
  const intervalMs = $('officialIntervalMs')
    ? secondsValToMs('officialIntervalMs', current.intervalMs || 0, 0)
    : normalizeDurationMs(current.intervalMs, 0, 0);
  const cyclePauseMs = $('officialCyclePauseMs')
    ? secondsValToMs('officialCyclePauseMs', current.cyclePauseMs || 0, 0)
    : normalizeDurationMs(current.cyclePauseMs, 0, 0);
  state.officialPopup = {
    ...current,
    enabled: $('officialPopupEnabled') ? val('officialPopupEnabled') === 'true' : current.enabled === true,
    title: $('officialPopupTitle') ? (val('officialPopupTitle') || defaultOfficialPopupTitle(regionType)) : (current.title || defaultOfficialPopupTitle(regionType)),
    showMs,
    intervalMs,
    cyclePauseMs,
    position: leaderPositionValue($('officialPosition') ? val('officialPosition') : (current.position || 'right')),
    items: collectOfficialRowsForEditor()
  };
  return true;
}

function regionTypeOptions(selected) {
  const options = ['', 'Desa', 'Kelurahan', 'Nagari', 'Gampong', 'Kampung', 'Pekon', 'Lembang'];
  const current = String(selected || '').trim();
  if (current && !options.includes(current)) options.push(current);
  return options.map(value => [value, value || 'Pilih Jenis Wilayah']);
}

function defaultLeaderTitle(regionType) {
  const type = String(regionType || '').trim().toLowerCase();
  if (type === 'kelurahan') return 'Lurah';
  if (type === 'nagari') return 'Wali Nagari';
  if (type === 'gampong') return 'Keuchik';
  if (type === 'kampung') return 'Kepala Kampung';
  if (type === 'pekon') return 'Kepala Pekon';
  if (type === 'lembang') return 'Kepala Lembang';
  return 'Kepala Desa';
}

function isDefaultOrGenericOfficialTitle(title) {
  const text = String(title || '').replace(/\s+/g, ' ').trim().toUpperCase();
  if (!text) return true;
  const genericTitles = [
    'APARATUR DESA',
    'APARATUR KELURAHAN',
    'APARATUR NAGARI',
    'APARATUR GAMPONG',
    'APARATUR KAMPUNG',
    'APARATUR PEKON',
    'APARATUR LEMBANG',
    'APARATUR / PETUGAS',
    'PERANGKAT DESA', 'PERANGKAT KELURAHAN', 'PERANGKAT NAGARI', 'PERANGKAT GAMPONG', 'PERANGKAT KAMPUNG', 'PERANGKAT PEKON', 'PERANGKAT LEMBANG',
    'PEMERINTAH DESA', 'PEMERINTAH KELURAHAN', 'PEMERINTAH NAGARI', 'PEMERINTAH GAMPONG', 'PEMERINTAH KAMPUNG', 'PEMERINTAH PEKON', 'PEMERINTAH LEMBANG',
    'STAF DESA', 'STAF KELURAHAN', 'STAF NAGARI', 'STAF GAMPONG', 'STAF KAMPUNG', 'STAF PEKON', 'STAF LEMBANG',
    'PELAYANAN DESA', 'PELAYANAN KELURAHAN', 'PELAYANAN NAGARI', 'PELAYANAN GAMPONG', 'PELAYANAN KAMPUNG', 'PELAYANAN PEKON', 'PELAYANAN LEMBANG'
  ];
  return genericTitles.includes(text);
}

function defaultOfficialPopupTitle(regionType) {
  const type = String(regionType || '').trim().toLowerCase();
  if (type === 'kelurahan') return 'APARATUR KELURAHAN';
  if (type === 'nagari') return 'APARATUR NAGARI';
  if (type === 'gampong') return 'APARATUR GAMPONG';
  if (type === 'kampung') return 'APARATUR KAMPUNG';
  if (type === 'pekon') return 'APARATUR PEKON';
  if (type === 'lembang') return 'APARATUR LEMBANG';
  return 'APARATUR DESA';
}

function officialPopupTitleOptions(selected, regionType) {
  const type = String(regionType || 'Desa').trim() || 'Desa';
  const upperType = type.toUpperCase();
  const defaults = [
    defaultOfficialPopupTitle(type),
    `PERANGKAT ${upperType}`,
    `PEMERINTAH ${upperType}`,
    `STAF ${upperType}`,
    `PELAYANAN ${upperType}`
  ];
  if (String(type).trim().toLowerCase() === 'kelurahan') {
    defaults.splice(1, 0, 'PEGAWAI KELURAHAN');
  }
  const current = String(selected || '').trim();
  const options = [];
  const seen = new Set();
  defaults.forEach(value => {
    const clean = String(value || '').replace(/\s+/g, ' ').trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    options.push(clean);
  });
  if (current && !seen.has(current)) options.unshift(current);
  return options.map(value => [value, value]);
}


function defaultOfficialJobTitle(regionType) {
  const type = String(regionType || '').trim().toLowerCase();
  if (type === 'kelurahan') return 'Aparatur Kelurahan';
  if (type === 'nagari') return 'Aparatur Nagari';
  if (type === 'gampong') return 'Aparatur Gampong';
  if (type === 'kampung') return 'Aparatur Kampung';
  if (type === 'pekon') return 'Aparatur Pekon';
  if (type === 'lembang') return 'Aparatur Lembang';
  return 'Aparatur Desa';
}

function isGenericOfficialJobTitle(title) {
  const clean = String(title || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!clean) return true;
  const generics = [
    'aparatur desa', 'aparatur kelurahan', 'aparatur nagari', 'aparatur gampong',
    'aparatur kampung', 'aparatur pekon', 'aparatur lembang',
    'staf desa', 'staf kelurahan', 'staf nagari', 'staf gampong',
    'staf kampung', 'staf pekon', 'staf lembang', 'staf', 'pegawai', 'petugas'
  ];
  return generics.includes(clean);
}

function officialJobTitleOptions(selected, regionType) {
  const type = String(regionType || 'Desa').trim().toLowerCase();
  const desaOptions = [
    '',
    'Sekretaris Desa',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun',
    'Aparatur Desa',
    'Operator Desa',
    'Ketua BPD',
    'Anggota BPD',
    'Ketua TP PKK',
    'Kader Posyandu',
    'Ketua Karang Taruna',
    'Linmas'
  ];
  const kelurahanOptions = [
    '',
    'Sekretaris Lurah',
    'Kasi Pemerintahan',
    'Kasi Ekonomi dan Pembangunan',
    'Kasi Kesejahteraan Rakyat',
    'Kasi Pelayanan Umum',
    'Aparatur Kelurahan',
    'Operator Kelurahan',
    'Ketua RT',
    'Ketua RW',
    'Linmas'
  ];
  const nagariOptions = [
    '',
    'Sekretaris Nagari',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Jorong',
    'Aparatur Nagari',
    'Operator Nagari',
    'Bamus Nagari'
  ];
  const gampongOptions = [
    '',
    'Sekretaris Gampong',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun',
    'Aparatur Gampong',
    'Operator Gampong',
    'Tuha Peut'
  ];
  const kampungOptions = [
    '',
    'Sekretaris Kampung',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun',
    'Aparatur Kampung',
    'Operator Kampung',
    'Bamuskam'
  ];
  const pekonOptions = [
    '',
    'Sekretaris Pekon',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun / Pekon',
    'Aparatur Pekon',
    'Operator Pekon',
    'BHP Pekon'
  ];
  const lembangOptions = [
    '',
    'Sekretaris Lembang',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun / Lembang',
    'Aparatur Lembang',
    'Operator Lembang',
    'BPL Lembang'
  ];

  let base = desaOptions;
  if (type === 'kelurahan') base = kelurahanOptions;
  else if (type === 'nagari') base = nagariOptions;
  else if (type === 'gampong') base = gampongOptions;
  else if (type === 'kampung') base = kampungOptions;
  else if (type === 'pekon') base = pekonOptions;
  else if (type === 'lembang') base = lembangOptions;

  const current = String(selected || '').trim();
  const options = [];
  const seen = new Set();
  base.forEach(value => {
    const clean = String(value || '').replace(/\s+/g, ' ').trim();
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    options.push(clean);
  });
  if (current && !seen.has(current.toLowerCase())) options.splice(1, 0, current);
  return options.map(value => [value, value || 'Pilih Jabatan']);
}

function leaderTitleOptions(selected, regionType) {
  const options = [
    '', defaultLeaderTitle(regionType), 'Kepala Desa', 'Lurah', 'Wali Nagari', 'Keuchik', 'Kepala Kampung', 'Kepala Pekon', 'Kepala Lembang', 'Pj. Kepala Desa', 'Pj. Lurah'
  ].filter((value, index, arr) => arr.indexOf(value) === index);
  const current = String(selected || '').trim();
  if (current && !options.includes(current)) options.push(current);
  return options.map(value => [value, value === '' ? 'Pilih Jabatan' : value]);
}


const REGION_DATA_BASE = '/assets/regions';
const regionCache = new Map();

function regionCurrentOption(code, name, placeholder) {
  const safeCode = String(code || '').trim();
  const safeName = String(name || '').trim();
  return [[safeCode, safeName || placeholder]];
}

function normalizeRegionLabel(name) {
  return String(name || '')
    .trim()
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, ch => ch.toUpperCase())
    .replace(/\bDki\b/g, 'DKI')
    .replace(/\bDi\b/g, 'DI')
    .replace(/\bDaerah Istimewa\b/g, 'Daerah Istimewa');
}

function regionItemName(item) {
  return normalizeRegionLabel(item?.name || item?.nama || item?.label || '');
}

function regionItemCode(item) {
  return String(item?.code || item?.id || item?.kode || item?.value || '').trim();
}

function inferRegionTypeFromName(name, fallback = 'Desa') {
  const text = String(name || '').trim().toLowerCase();
  if (text.startsWith('kelurahan ') || text.startsWith('kel. ')) return 'Kelurahan';
  if (text.startsWith('nagari ')) return 'Nagari';
  if (text.startsWith('gampong ')) return 'Gampong';
  if (text.startsWith('kampung ')) return 'Kampung';
  if (text.startsWith('pekon ')) return 'Pekon';
  if (text.startsWith('lembang ')) return 'Lembang';
  return fallback || 'Desa';
}

function selectedRegionOption(id) {
  const select = $(id);
  if (!select || !select.value) return { code: '', name: '' };
  const opt = select.options[select.selectedIndex];
  return { code: select.value, name: opt ? opt.textContent.trim() : '' };
}

async function loadRegionList(path, fallback = []) {
  if (regionCache.has(path)) return regionCache.get(path);
  try {
    const response = await fetch(`${REGION_DATA_BASE}/${path}`, { cache: 'no-store' });
    if (!response.ok) throw new Error('not-found');
    const data = await response.json();
    const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
    regionCache.set(path, list);
    return list;
  } catch (_) {
    regionCache.set(path, fallback);
    return fallback;
  }
}

function setRegionSelectOptions(id, items, selectedCode, placeholder, currentName = '') {
  const select = $(id);
  if (!select) return;
  const current = String(selectedCode || '').trim();
  const options = [`<option value="">${esc(placeholder)}</option>`];
  let found = !current;
  items.forEach(item => {
    const code = regionItemCode(item);
    const name = regionItemName(item);
    if (!code || !name) return;
    if (code === current) found = true;
    options.push(`<option value="${esc(code)}" ${code === current ? 'selected' : ''}>${esc(name)}</option>`);
  });
  if (current && !found) options.push(`<option value="${esc(current)}" selected>${esc(currentName || current)}</option>`);
  select.innerHTML = options.join('');
}

function setManualRegionVisibility() {
  const hasRegencyList = $('regencyCode') && $('regencyCode').options.length > 1;
  const hasDistrictList = $('districtCode') && $('districtCode').options.length > 1;
  const hasVillageList = $('villageCode') && $('villageCode').options.length > 1;
  const regencyManual = $('regencyManual')?.closest('.field');
  const districtManual = $('districtManual')?.closest('.field');
  const villageManual = $('villageManual')?.closest('.field');
  if (regencyManual) regencyManual.classList.toggle('is-compact-manual', hasRegencyList);
  if (districtManual) districtManual.classList.toggle('is-compact-manual', hasDistrictList);
  if (villageManual) villageManual.classList.toggle('is-compact-manual', hasVillageList);
}

async function initRegionSelector() {
  if (activeMenu !== 'Identitas Desa' && activeMenu !== 'Lokasi Wilayah') return;
  const identity = state.identity || {};
  if ($('provinceManualLabel')) $('provinceManualLabel').readOnly = true;
  const provinces = await loadRegionList('provinces.json', []);
  setRegionSelectOptions('provinceCode', provinces, identity.provinceCode || '', 'Pilih Provinsi', identity.province || '');
  await refreshRegencies(false);
  $('provinceCode')?.addEventListener('change', async () => {
    if ($('regencyCode')) $('regencyCode').innerHTML = '<option value="">Pilih Kabupaten / Kota</option>';
    if ($('districtCode')) $('districtCode').innerHTML = '<option value="">Pilih Kecamatan</option>';
    if ($('villageCode')) $('villageCode').innerHTML = '<option value="">Pilih Desa / Kelurahan</option>';
    if ($('regencyManual')) $('regencyManual').value = '';
    if ($('districtManual')) $('districtManual').value = '';
    if ($('villageManual')) $('villageManual').value = '';
    await refreshRegencies(true);
  });
  $('regencyCode')?.addEventListener('change', async () => {
    if ($('districtCode')) $('districtCode').innerHTML = '<option value="">Pilih Kecamatan</option>';
    if ($('villageCode')) $('villageCode').innerHTML = '<option value="">Pilih Desa / Kelurahan</option>';
    if ($('districtManual')) $('districtManual').value = '';
    if ($('villageManual')) $('villageManual').value = '';
    await refreshDistricts(true);
  });
  $('districtCode')?.addEventListener('change', async () => {
    if ($('villageCode')) $('villageCode').innerHTML = '<option value="">Pilih Desa / Kelurahan</option>';
    if ($('villageManual')) $('villageManual').value = '';
    await refreshVillages(true);
  });
  $('villageCode')?.addEventListener('change', () => {
    const village = selectedRegionOption('villageCode');
    if (village.name) {
      if ($('villageManual')) $('villageManual').value = village.name;
      if ($('regionCodePreview')) $('regionCodePreview').textContent = village.code || '-';
      const regionType = inferRegionTypeFromName(village.name, val('regionType') || 'Desa');
      if ($('regionType') && !val('regionType')) $('regionType').value = regionType;
    }
  });
}

async function refreshRegencies(clearCurrent) {
  const identity = state.identity || {};
  const province = selectedRegionOption('provinceCode');
  if (province.name) {
    if ($('provinceManualLabel')) $('provinceManualLabel').value = province.name;
  }
  const code = province.code || identity.provinceCode || '';
  const list = code ? await loadRegionList(`regencies/${code}.json`, []) : [];
  setRegionSelectOptions('regencyCode', list, clearCurrent ? '' : identity.regencyCode || '', 'Pilih Kabupaten / Kota', identity.regency || identity.city || '');
  await refreshDistricts(clearCurrent);
  setManualRegionVisibility();
}

async function refreshDistricts(clearCurrent) {
  const identity = state.identity || {};
  const regency = selectedRegionOption('regencyCode');
  if (regency.name && $('regencyManual')) $('regencyManual').value = regency.name;
  const code = regency.code || (!clearCurrent ? identity.regencyCode || '' : '');
  const list = code ? await loadRegionList(`districts/${code}.json`, []) : [];
  setRegionSelectOptions('districtCode', list, clearCurrent ? '' : identity.districtCode || '', 'Pilih Kecamatan', identity.district || '');
  await refreshVillages(clearCurrent);
  setManualRegionVisibility();
}

async function refreshVillages(clearCurrent) {
  const identity = state.identity || {};
  const district = selectedRegionOption('districtCode');
  if (district.name && $('districtManual')) $('districtManual').value = district.name;
  const code = district.code || (!clearCurrent ? identity.districtCode || '' : '');
  const list = code ? await loadRegionList(`villages/${code}.json`, []) : [];
  setRegionSelectOptions('villageCode', list, clearCurrent ? '' : identity.villageCode || identity.regionCode || '', 'Pilih Desa / Kelurahan', identity.villageName || identity.regionName || '');
  setManualRegionVisibility();
}


function getIdentityAdm4Code() {
  const identity = state?.identity || {};
  return normalizeAdm4Input(identity.villageCode || identity.regionCode || '0');
}

function contactAutoQrValue(contact) {
  const x = contact || {};
  const social = x.socialMedia || x.social || x.instagram || x.facebook || '';
  return String(x.website || x.mobile || x.phone || x.email || social || '').trim();
}


function normalizeLeaderText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function isGenericLeaderName(value) {
  const text = normalizeLeaderText(value).toLowerCase();
  return !text || text === 'nama pimpinan' || text === 'contoh nama pimpinan' || text === 'ahmad nurdin, s.kom.';
}

function isGenericLeaderTitle(value) {
  const text = normalizeLeaderText(value).toLowerCase();
  if (!text) return true;
  const standardDefaults = [
    'lurah',
    'kepala desa',
    'wali nagari',
    'keuchik',
    'kepala kampung',
    'kepala pekon',
    'kepala lembang',
    'pimpinan wilayah',
    'jabatan pimpinan',
    'contoh jabatan pimpinan',
    'pilih jabatan'
  ];
  return standardDefaults.includes(text);
}

function leaderNameFromProfile() {
  const identity = state?.identity || {};
  return normalizeLeaderText(identity.leaderName);
}

function leaderTitleFromProfile() {
  const identity = state?.identity || {};
  const popup = state?.leaderPopup || {};
  const regionType = normalizeLeaderText(identity.regionType) || 'Desa';
  const identityTitle = normalizeLeaderText(identity.leaderTitle);
  if (identityTitle) return identityTitle;
  const legacyTitle = normalizeLeaderText(popup.title);
  return legacyTitle || defaultLeaderTitle(regionType) || 'Pimpinan Wilayah';
}

function syncRelatedState() {
  if (!state) return;
  state.system = state.system || {};
  state.display = state.display || {};

  if (!Array.isArray(state.profileStats)) {
    state.profileStats = Array.isArray(state.profile) ? normalizeProfileRows(state.profile) : [];
  }
  if (Array.isArray(state.profile)) delete state.profile;
  const identity = state.identity || (state.identity = {});
  const leaderPopup = state.leaderPopup || (state.leaderPopup = {});

  const regionType = normalizeLeaderText(identity.regionType) || 'Desa';
  const identityNameRaw = identity.leaderName;
  const identityTitleRaw = identity.leaderTitle;

  const legacyPopupName = normalizeLeaderText(leaderPopup.name);
  const legacyPopupTitle = normalizeLeaderText(leaderPopup.title);

  // Sumber utama nama/jabatan pimpinan adalah Profil Desa / Kelurahan.
  // Data lama dari leaderPopup hanya dipakai sekali sebagai migrasi jika Profil masih kosong.
  if (identityNameRaw === undefined && legacyPopupName && !isGenericLeaderName(legacyPopupName)) {
    identity.leaderName = legacyPopupName;
  }
  if (identityTitleRaw === undefined && legacyPopupTitle && !isGenericLeaderTitle(legacyPopupTitle)) {
    identity.leaderTitle = legacyPopupTitle;
  }

  // Set default title matching the current regionType if empty or if set to a standard default title of another region type.
  if (!identity.leaderTitle || isGenericLeaderTitle(identity.leaderTitle)) {
    identity.leaderTitle = defaultLeaderTitle(regionType);
  }

  const effectiveLeaderName = normalizeLeaderText(identity.leaderName);
  const effectiveLeaderTitle = normalizeLeaderText(identity.leaderTitle) || defaultLeaderTitle(regionType);

  leaderPopup.name = effectiveLeaderName;
  leaderPopup.title = effectiveLeaderTitle;

  leaderPopup.photoUrl = safeLocalImageUrl(leaderPopup.photoUrl || identity.leaderPhotoUrl || '') || '/assets/kades-default.webp';
  identity.leaderPhotoUrl = leaderPopup.photoUrl;

  const adm4 = getIdentityAdm4Code();
  state.bmkg = state.bmkg || {};
  if (isFilledAdm4(adm4)) state.bmkg.adm4 = adm4;
  else state.bmkg.adm4 = normalizeAdm4Input(state.bmkg.adm4 || '0');

  state.contact = state.contact || {};
  if (!String(state.contact.qrValue || '').trim()) state.contact.qrValue = '';

  const officialPopup = state.officialPopup || (state.officialPopup = {});
  if (!officialPopup.title || isDefaultOrGenericOfficialTitle(officialPopup.title)) {
    officialPopup.title = defaultOfficialPopupTitle(regionType);
  }

  ensureOfficialPopupSettings();
}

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
    'Sistem & Keamanan': renderSystem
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
    if (activeMenu === 'Sistem & Keamanan') {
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

function renderAdministrativeArea() {
  const x = state.identity || {};
  return panel('Lokasi Wilayah', 'Atur hierarki wilayah dari provinsi hingga desa/kelurahan untuk sinkronisasi otomatis cuaca & data BMKG.', `
    <!-- Card 1: Pilihan Hirarki Wilayah -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🗺️</span> Pilihan Hirarki Wilayah (Otomatis BMKG)
      </div>
      <div class="grid four compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(4, 1fr);">
        ${selectField('provinceCode', 'Provinsi', regionCurrentOption(x.provinceCode || '', x.province || '', 'Pilih Provinsi'), x.provinceCode || '')}
        ${selectField('regencyCode', 'Kabupaten / Kota', regionCurrentOption(x.regencyCode || '', x.regency || x.city || '', 'Pilih Kabupaten / Kota'), x.regencyCode || '')}
        ${selectField('districtCode', 'Kecamatan', regionCurrentOption(x.districtCode || '', x.district || '', 'Pilih Kecamatan'), x.districtCode || '')}
        ${selectField('villageCode', 'Desa / Kelurahan', regionCurrentOption(x.villageCode || x.regionCode || '', x.villageName || x.regionName || '', 'Pilih Desa / Kelurahan'), x.villageCode || x.regionCode || '')}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 6px;">
        💡 Pilihlah secara berurutan agar data wilayah terhubung tepat dengan database BMKG Indonesia.
      </div>
    </div>

    <!-- Card 2: Konfirmasi Ejaan Nama Wilayah -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">✏️</span> Konfirmasi Ejaan Nama Wilayah (Layar TV)
      </div>
      <div class="grid four compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(4, 1fr);">
        ${field('provinceManualLabel', 'Provinsi', x.province || '', 'text', 'Terisi otomatis')}
        ${field('regencyManual', 'Kabupaten / Kota', x.regency || x.city || '', 'text', 'cth: BANDUNG BARAT')}
        ${field('districtManual', 'Kecamatan', x.district || '', 'text', 'cth: LEMBANG')}
        ${field('villageManual', 'Nama Desa / Kelurahan', x.villageName || x.regionName || '', 'text', 'cth: SUKAJAYA')}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 6px;">
        ℹ️ Nama di atas digunakan untuk teks header dan laporan statistik pada layar TV utama.
      </div>
    </div>
  `);
}

function renderIdentity() {
  const x = state.identity || {};
  const logoSrc = x.logoImage || '/assets/logo-default.svg';
  const regionType = x.regionType || '';
  const leaderName = x.leaderName || '';
  const leaderTitle = x.leaderTitle || '';
  const rows = profileRowsForEditor();

  return panel('Identitas Desa', 'Identitas wilayah, pimpinan, logo, dan data statistik yang tampil di layar utama TV.', `
    <div style="display: grid; grid-template-columns: 1fr 320px; gap: 12px; margin-bottom: 12px;" class="identity-top-grid">
      <!-- Card 1: Identitas & Slogan Wilayah -->
      <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 10px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 14px;">🏛️</span> Profil & Identitas Tampilan Wilayah
        </div>
        <div class="grid two compact-grid" style="gap: 8px;">
          ${selectField('regionType', 'Jenis Wilayah', regionTypeOptions(regionType), regionType)}
          ${field('logoText', 'Nama Singkat / Teks Logo', x.logoText || '', 'text', 'cth: DESA SUKAJAYA')}
        </div>
        <div class="field" style="margin: 0;">
          <label for="subtitle" style="font-size: 11px; font-weight: 600;">Subjudul Tampilan</label>
          <input id="subtitle" type="text" value="${esc(x.subtitle || '')}" placeholder="cth: KECAMATAN LEMBANG - KABUPATEN BANDUNG BARAT" style="height: 34px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="slogan" style="font-size: 11px; font-weight: 600;">Slogan / Tagline Wilayah</label>
          <input id="slogan" type="text" value="${esc(x.slogan || '')}" placeholder="cth: Maju, Sejahtera, dan Berkelanjutan" style="height: 34px; font-size: 12px;">
        </div>
      </div>

      <!-- Card 2: Logo Wilayah & Upload -->
      <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 14px;">🖼️</span> Logo Desa / Kelurahan
        </div>
        <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
          <div class="logo-preview-box" style="width: 72px; height: 72px; padding: 4px; border-radius: 6px; border: 1px solid var(--border-color, #e5e7eb); background: var(--bg-secondary, #f9fafb); flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
            <img id="logoPreview" src="${esc(logoSrc)}" alt="Logo" style="max-width: 100%; max-height: 100%; object-fit: contain;">
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-bottom: 6px;">Format PNG/JPG/WEBP (Maks 1.5 MB).</div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <input id="logoUpload" type="file" accept="image/png,image/jpeg,image/webp" class="hidden">
              <button class="primary small" data-action="trigger-logo-upload" style="height: 30px; font-size: 11px; font-weight: 600; width: 100%;">📤 Upload Logo</button>
              <button class="secondary small" data-action="reset-logo" style="height: 26px; font-size: 10px; width: 100%;">🔄 Reset Default</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Card 3: Pimpinan Wilayah -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">👤</span> Pimpinan Wilayah
      </div>
      <div class="grid two compact-grid" style="gap: 8px;">
        ${field('leaderNameIdentity', 'Nama Pimpinan', leaderName, 'text', 'cth: Ahmad Nurdin, S.Kom.')}
        ${selectField('leaderTitleIdentity', 'Jabatan Pimpinan', leaderTitleOptions(leaderTitle, regionType), leaderTitle)}
      </div>
    </div>

    <!-- Card 4: Data Statistik Wilayah (3-Column Compact Grid) -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 14px;">📊</span> Data Statistik & Profil Wilayah (9 Parameter)
        </div>
        <span style="font-size: 11px; color: var(--text-muted, #6b7280);">Tampil pada card "Profil Wilayah" TV</span>
      </div>
      ${fixedProfileStatsEditor(rows)}
    </div>
  `);
}

function fixedProfileStatsEditor(rows) {
  const list = Array.isArray(rows) ? rows : profileRowsForEditor();
  return `
    <div class="fixed-profile-stats-container" data-list="profileRows">
      <div class="rows fixed-profile-stats" id="profileRows" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
        ${list.map((row, index) => {
          const suffix = String(row.suffix || '').trim();
          return `
            <div class="row fixed-stat-row" data-row="${index}" style="display: flex; flex-direction: column; gap: 2px; background: var(--bg-secondary, #f9fafb); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; padding: 6px 8px; margin: 0;">
              <input type="hidden" data-key="label" value="${esc(row.label)}">
              <input type="hidden" data-key="suffix" value="${esc(suffix)}">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <label style="font-size: 11px; font-weight: 600; color: var(--text-main, #374151); margin: 0; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${esc(row.label)}</label>
                ${suffix ? `<span style="font-size: 10px; font-weight: 700; color: var(--text-muted, #6b7280); background: #e5e7eb; padding: 1px 5px; border-radius: 3px;">${esc(suffix)}</span>` : ''}
              </div>
              <input data-key="value" placeholder="${esc(row.placeholder || row.label)}" value="${esc(row.value || '')}" style="height: 32px; font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderApb() {
  const apb = state.apbdesa || {};
  const calc = calculateApb(apb);
  return panel('Keuangan APBDesa', 'Kelola data laporan realisasi APBDesa/Kelurahan. Pendapatan, belanja, dan persentase realisasi dihitung secara otomatis.', `
    <!-- Card 1: Periode & Sumber Data -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📅</span> Periode Anggaran & Sumber Data
      </div>
      <div class="grid two compact-grid" style="gap: 10px;">
        ${apbYearField('apbYearInput', apb.year || currentYear())}
        ${field('apbSourceInput', 'Sumber Data / Keterangan', apb.source || '', 'text', 'cth: Laporan Realisasi APBDesa Resmi Tahun ' + (apb.year || currentYear()))}
      </div>
    </div>

    <!-- Card 2: Metrics Ringkasan APBDesa -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🧮</span> Kalkulasi Otomatis Anggaran & Realisasi
      </div>
      <div class="calc-box" style="margin: 0;">
        <div class="metric"><span>Total Pendapatan</span><strong id="apbCalcIncome">${formatRp(calc.totalIncome)}</strong></div>
        <div class="metric"><span>Total Belanja</span><strong id="apbCalcExpense">${formatRp(calc.totalExpense)}</strong></div>
        <div class="metric"><span>Surplus / Defisit</span><strong id="apbCalcSurplus">${formatRp(calc.surplusDeficit)}</strong></div>
        <div class="metric"><span>Persentase Realisasi</span><strong id="apbCalcPercent">${calc.percentTotal}%</strong></div>
      </div>
    </div>

    <!-- Card 3 & 4: Pendapatan & Belanja -->
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;" class="apb-tables-grid">
      <div>
        ${listEditor('incomeRows', apb.incomes || [], [['label', 'Nama Pendapatan'], ['amount', 'Nominal']], 'two', '💰 Daftar Pendapatan')}
      </div>
      <div>
        ${listEditor('expenseRows', apb.expenses || [], [['category', 'Kategori Belanja'], ['amount', 'Nominal'], ['percent', 'Persen']], 'three', '💸 Daftar Belanja')}
      </div>
    </div>
  `);
}

function renderAnnouncements() {
  return panel('Pengumuman Warga', 'Kelola informasi & pengumuman penting desa. Tampil bergantian di layar utama TV.', listEditor('announcementRows', (state.announcements || []).map(normalizeAnnouncement), [
    ['dateIso', 'Tanggal'], ['title', 'Judul Pengumuman'], ['text', 'Isi Pengumuman']
  ], 'announcement-row', '📣 Daftar Pengumuman Resmi'));
}


function cleanVillageDisplayName(value) {
  const raw = String(value || '').replace(/\s+/g, ' ').trim();
  if (!raw) return '';
  return raw;
}

function broadcastFooterFromProfile() {
  const identity = state?.identity || {};
  const type = String(identity.regionType || '').replace(/\s+/g, ' ').trim() || 'Desa';
  const name = cleanVillageDisplayName(identity.villageName || identity.regionName || identity.villageManual || '');
  if (!name) return `Pemerintah ${type}`;
  const lower = name.toLowerCase();
  if (lower.startsWith(type.toLowerCase() + ' ')) return `Pemerintah ${name}`;
  return `Pemerintah ${type} ${name}`;
}

function normalizeBroadcastTargetsInput(value) {
  const text = String(value || '').trim();
  return text || 'ALL';
}

function jwsBroadcastSettings() {
  if (!state.jwsBroadcast || typeof state.jwsBroadcast !== 'object') state.jwsBroadcast = {};
  const x = state.jwsBroadcast;
  // URL Apps Script /exec dan Token Kirim sengaja dibiarkan kosong secara default.
  if (typeof x.endpointUrl === 'undefined' || x.endpointUrl === null) x.endpointUrl = '';
  if (typeof x.writeToken === 'undefined' || x.writeToken === null) x.writeToken = '';
  x.footer = broadcastFooterFromProfile();
  if (!String(x.level || '').trim()) x.level = 'important';
  if (!String(x.targets || '').trim()) x.targets = 'ALL';
  if (typeof x.imageUrl === 'undefined') x.imageUrl = '';
  if (!Number.isFinite(Number(x.durationSeconds))) x.durationSeconds = 45;
  if (!Number.isFinite(Number(x.popupDelay))) x.popupDelay = 60;
  if (!Array.isArray(x.timeRanges)) {
    x.timeRanges = [
      { startTime: '04:30', endTime: '06:00' },
      { startTime: '11:30', endTime: '13:00' }
    ];
  }
  if (!Array.isArray(x.devices)) {
    const targetsInit = String(x.targets || 'masjid_sukajaya').split(/[,;|\n]+/).map(s => s.trim()).filter(Boolean);
    x.devices = targetsInit.length > 0 && targetsInit[0] !== 'ALL' ? targetsInit.map(id => ({ masjidId: id, statusText: 'Belum Dicek', connected: false })) : [{ masjidId: 'masjid_sukajaya', statusText: 'Belum Dicek', connected: false }];
  }
  return x;
}

function dateTimeLocalToIso(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString();
}

function isoToDateTimeLocal(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}


function normalizeJwsBroadcastImageUrl(value) {
  const url = String(value || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) return '';
  return url;
}



function absoluteLocalUrl(pathValue) {
  const raw = String(pathValue || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (!raw.startsWith('/')) return '';
  try {
    return window.location.origin + raw;
  } catch (_err) {
    return raw;
  }
}

function jwsBroadcastLeaderPhotoUrl() {
  const identity = state?.identity || {};
  const popup = state?.leaderPopup || {};
  const raw = popup.photoUrl || identity.leaderPhotoUrl || '';
  const safe = safeLocalImageUrl(raw);
  if (!safe || /kades-default\.webp$/i.test(safe)) return '';
  return absoluteLocalUrl(safe);
}

function jwsBroadcastEffectiveImageUrl() {
  const manual = normalizeJwsBroadcastImageUrl(val('jwsBroadcastImageUrl'));
  if (manual) return manual;
  return normalizeJwsBroadcastImageUrl(jwsBroadcastLeaderPhotoUrl());
}

function broadcastLeaderFromProfile() {
  const identity = state?.identity || {};
  const popup = state?.leaderPopup || {};
  const name = String(identity.leaderName || popup.name || '').replace(/\s+/g, ' ').trim();
  const title = String(identity.leaderTitle || popup.title || '').replace(/\s+/g, ' ').trim();
  return { name, title };
}

function buildJwsBroadcastPayload(active = true) {
  const title = val('jwsBroadcastTitle') || 'PENGUMUMAN DESA';
  const message = val('jwsBroadcastMessage');
  const targetsText = normalizeBroadcastTargetsInput(val('jwsBroadcastTargets'));
  const targets = targetsText.toUpperCase() === 'ALL'
    ? ['ALL']
    : targetsText.split(/[;,\n]+/).map(x => x.trim()).filter(Boolean);
  const duration = Math.max(10, Math.min(300, intVal('jwsBroadcastDurationSeconds') || 45));
  const expiresAt = dateTimeLocalToIso(val('jwsBroadcastExpiresAt')) || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  return {
    url: val('jwsBroadcastUrl'),
    token: val('jwsBroadcastToken'),
    active: active === true,
    id: active ? `desa-${Date.now()}` : `off-${Date.now()}`,
    title,
    message: active ? message : '',
    footer: broadcastFooterFromProfile(),
    leaderName: broadcastLeaderFromProfile().name,
    leaderTitle: broadcastLeaderFromProfile().title,
    kepalaDesa: broadcastLeaderFromProfile().name,
    namaKades: broadcastLeaderFromProfile().name,
    pimpinan: broadcastLeaderFromProfile().name,
    jabatanPimpinan: broadcastLeaderFromProfile().title,
    level: ['info', 'important', 'urgent'].includes(val('jwsBroadcastLevel')) ? val('jwsBroadcastLevel') : 'important',
    targets,
    startsAt: dateTimeLocalToIso(val('jwsBroadcastStartsAt')),
    expiresAt,
    durationSeconds: duration,
    imageUrl: active ? jwsBroadcastEffectiveImageUrl() : ''
  };
}

function updateJwsYtPreview() {
  const url = val('jwsYouTubeUrlInput')?.trim() || '';
  const ytId = extractYouTubeVideoId(url);
  const container = $('jwsYtPreviewBox');
  if (!container) return;
  if (ytId) {
    container.innerHTML = `
      <div style="margin-top: 10px; padding: 10px 12px; background: #0f172a; border-radius: 8px; color: #fff; display: flex; align-items: center; gap: 12px; border: 1px solid #1e293b;">
        <img src="https://img.youtube.com/vi/${ytId}/mqdefault.jpg" style="width: 100px; height: 56px; object-fit: cover; border-radius: 6px; border: 1px solid #334155; flex-shrink: 0;" alt="YouTube Preview" onerror="this.style.display='none'">
        <div style="flex: 1; min-width: 0;">
          <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #ef4444; display: flex; align-items: center; gap: 4px;">
            <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #ef4444;"></span> Live Preview YouTube
          </div>
          <div style="font-size: 12px; font-weight: 600; color: #f8fafc; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 2px;">ID Video: <code style="background: #1e293b; padding: 2px 6px; border-radius: 4px; color: #38bdf8;">${esc(ytId)}</code></div>
          <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener" style="font-size: 11px; color: #60a5fa; text-decoration: none; display: inline-block; margin-top: 2px;">Buka Video di YouTube ↗</a>
        </div>
      </div>
    `;
  } else if (url) {
    container.innerHTML = `<div style="margin-top: 8px; font-size: 12px; color: #dc2626; background: #fef2f2; padding: 6px 10px; border-radius: 6px; border: 1px solid #fecaca; display: flex; align-items: center; gap: 6px;"><span>⚠️</span> Format link YouTube kurang sesuai (contoh: https://www.youtube.com/watch?v=XXXXXXXXXXX)</div>`;
  } else {
    container.innerHTML = '';
  }
}

function renderJwsBroadcast() {
  const x = state.jwsBroadcast || {};
  if (!x.mode) x.mode = 'single';
  if (x.mode === 'single' && x.targets === 'ALL') x.targets = '';
  if (x.mode === 'all') x.targets = 'ALL';
  if (!x.youtubeUrl) x.youtubeUrl = '';
  if (!Number.isFinite(Number(x.popupDelay))) x.popupDelay = 60;
  if (!Array.isArray(x.timeRanges)) {
    x.timeRanges = [
      { startTime: '04:30', endTime: '06:00' },
      { startTime: '11:30', endTime: '13:00' }
    ];
  }
  if (!Array.isArray(x.devices)) {
    x.devices = [{ masjidId: 'masjid_sukajaya', statusText: 'Belum Dicek', connected: false }];
  }

  const ytId = extractYouTubeVideoId(x.youtubeUrl);
  const ytPreviewHtml = ytId ? `
    <div style="margin-top: 10px; padding: 10px 12px; background: #0f172a; border-radius: 8px; color: #fff; display: flex; align-items: center; gap: 12px; border: 1px solid #1e293b;">
      <img src="https://img.youtube.com/vi/${ytId}/mqdefault.jpg" style="width: 100px; height: 56px; object-fit: cover; border-radius: 6px; border: 1px solid #334155; flex-shrink: 0;" alt="YouTube Preview" onerror="this.style.display='none'">
      <div style="flex: 1; min-width: 0;">
        <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #ef4444; display: flex; align-items: center; gap: 4px;">
          <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #ef4444;"></span> Live Preview YouTube
        </div>
        <div style="font-size: 12px; font-weight: 600; color: #f8fafc; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 2px;">ID Video: <code style="background: #1e293b; padding: 2px 6px; border-radius: 4px; color: #38bdf8;">${esc(ytId)}</code></div>
        <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener" style="font-size: 11px; color: #60a5fa; text-decoration: none; display: inline-block; margin-top: 2px;">Buka Video di YouTube ↗</a>
      </div>
    </div>
  ` : (x.youtubeUrl ? `<div style="margin-top: 8px; font-size: 12px; color: #dc2626; background: #fef2f2; padding: 6px 10px; border-radius: 6px; border: 1px solid #fecaca; display: flex; align-items: center; gap: 6px;"><span>⚠️</span> Format link YouTube kurang sesuai (contoh: https://www.youtube.com/watch?v=XXXXXXXXXXX)</div>` : '');

  const devicesHtml = x.devices.map((dev, idx) => {
    let statusBg = '#f3f4f6';
    let statusColor = '#4b5563';
    let statusDot = '⚪';
    if (dev.statusText === 'Memeriksa...') {
      statusBg = '#dbeafe';
      statusColor = '#1d4ed8';
      statusDot = '⏳';
    } else if (dev.connected) {
      statusBg = '#d1fae5';
      statusColor = '#047857';
      statusDot = '🟢';
    } else if (dev.statusText.includes('Tidak') || dev.statusText.includes('Offline') || dev.statusText.includes('Gagal')) {
      statusBg = '#fee2e2';
      statusColor = '#b91c1c';
      statusDot = '🔴';
    }

    return `
      <div class="jws-device-row" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; margin-bottom: 6px;" data-index="${idx}">
        <span style="font-weight: 700; font-size: 12px; color: var(--text-muted, #6b7280); min-width: 22px; text-align: center;">#${idx + 1}</span>
        <div style="flex: 1; min-width: 0;">
          <input type="text" class="jws-device-id" value="${esc(dev.masjidId || '')}" placeholder="cth: masjid_sukajaya" oninput="syncJwsBroadcastFromUI()" style="width: 100%; height: 34px; font-size: 12px; font-weight: 600; font-family: monospace; padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
        </div>
        <span style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 12px; background: ${statusBg}; color: ${statusColor}; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px;">
          ${statusDot} ${esc(dev.statusText || 'Belum Dicek')}
        </span>
        <button type="button" class="secondary" onclick="checkJwsDeviceConnection(${idx})" style="height: 34px; padding: 0 10px; font-size: 11px; font-weight: 600; border-radius: 4px; white-space: nowrap;" title="Cek status koneksi">Cek</button>
        <button type="button" class="secondary" onclick="removeJwsDevice(${idx})" style="height: 34px; padding: 0 8px; font-size: 11px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Perangkat">✕</button>
      </div>
    `;
  }).join('');

  const timeRangesHtml = x.timeRanges.map((tr, idx) => `
    <div class="jws-timerange-row" style="display: flex; align-items: center; gap: 6px; padding: 6px 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px;" data-index="${idx}">
      <span style="font-weight: 600; font-size: 11px; color: var(--text-muted, #6b7280); min-width: 42px;">Sesi ${idx + 1}</span>
      <div style="display: flex; align-items: center; gap: 4px; flex: 1;">
        <input type="text" class="jws-start-time" value="${esc(tr.startTime || '')}" placeholder="04:30" oninput="syncJwsBroadcastFromUI()" style="width: 68px; text-align: center; height: 34px; font-size: 12px; font-weight: 600; padding: 2px 4px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
        <span style="font-size: 11px; color: var(--text-muted, #9ca3af); font-weight: 700;">s/d</span>
        <input type="text" class="jws-end-time" value="${esc(tr.endTime || '')}" placeholder="06:00" oninput="syncJwsBroadcastFromUI()" style="width: 68px; text-align: center; height: 34px; font-size: 12px; font-weight: 600; padding: 2px 4px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
      </div>
      <button type="button" class="secondary" onclick="removeJwsTimeRange(${idx})" style="height: 34px; padding: 0 8px; font-size: 11px; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Sesi Jam">✕</button>
    </div>
  `).join('');

  return panel('Admin JWS YouTube & Pengaturan JWS', 'Kelola perangkat JWS masjid, video YouTube, jeda popup, dan jadwal operasional secara terpusat & real-time.', `
    <!-- Perangkat JWS Card Section -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
        <div>
          <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 14px;">📡</span> Perangkat JWS Masjid (${x.devices.length})
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">ID Perangkat masjid penerima broadcast video & jadwal.</div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button type="button" class="secondary" onclick="fetchFirebaseJwsDevices()" style="height: 30px; padding: 0 8px; font-size: 11px; font-weight: 600;">🔄 Sync Firebase</button>
          <button type="button" class="secondary" onclick="addJwsDevice()" style="height: 30px; padding: 0 8px; font-size: 11px; font-weight: 600;">+ Perangkat</button>
        </div>
      </div>
      <div id="jwsDevicesContainer">
        ${devicesHtml}
      </div>
    </div>

    <!-- YouTube & Delay Config Card Section -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🎬</span> Konten Video YouTube & Jeda Popup
      </div>
      <div class="grid two compact-grid" style="gap: 10px;">
        <div class="field" style="margin: 0;">
          <label for="jwsYouTubeUrlInput" style="font-size: 11px; font-weight: 600;">Link Video YouTube</label>
          <input id="jwsYouTubeUrlInput" type="url" value="${esc(x.youtubeUrl || '')}" placeholder="https://www.youtube.com/watch?v=..." oninput="syncJwsBroadcastFromUI(); updateJwsYtPreview();" style="height: 36px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="jwsPopupDelayInput" style="font-size: 11px; font-weight: 600;">Jeda Popup Penayangan (detik)</label>
          <div style="display: flex; align-items: center; gap: 6px;">
            <input id="jwsPopupDelayInput" type="number" min="0" max="86400" value="${esc(x.popupDelay)}" oninput="syncJwsBroadcastFromUI()" style="height: 36px; font-size: 12px; font-weight: 600; flex: 1;">
            <span style="font-size: 11px; font-weight: 600; color: var(--text-muted, #6b7280); background: var(--bg-secondary, #f3f4f6); padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border-color, #e5e7eb);">Detik</span>
          </div>
        </div>
      </div>
      <div id="jwsYtPreviewBox">
        ${ytPreviewHtml}
      </div>
    </div>

    <!-- Operating Hours Card Section -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
        <div>
          <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 14px;">⏰</span> Jadwal Operasional Penayangan JWS
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Waktu aktif penayangan JWS secara otomatis.</div>
        </div>
        <button type="button" class="secondary" onclick="addJwsTimeRange()" style="height: 30px; padding: 0 8px; font-size: 11px; font-weight: 600;">+ Tambah Jam</button>
      </div>
      <div id="jwsTimeRangesContainer" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px;">
        ${timeRangesHtml}
      </div>
    </div>

    <!-- Main Submit Action -->
    <div style="margin-top: 8px;">
      <button type="button" class="primary" onclick="sendJwsYouTubeFirestore()" style="width: 100%; height: 42px; font-size: 13px; font-weight: 700; display: flex; justify-content: center; align-items: center; gap: 8px; border-radius: 6px; background: linear-gradient(135deg, #2563eb, #1d4ed8); box-shadow: 0 2px 4px rgba(37,99,235,0.25);">
        🚀 Tayangkan & Simpan di Perangkat JWS
      </button>
    </div>
  `);
}

function collectJwsDevices() {
  const rows = document.querySelectorAll('.jws-device-row');
  const list = [];
  const oldDevices = state.jwsBroadcast?.devices || [];
  rows.forEach((row, i) => {
    const id = row.querySelector('.jws-device-id')?.value.trim() || '';
    const oldDev = oldDevices[i] || {};
    list.push({
      masjidId: id,
      statusText: oldDev.statusText || 'Belum Dicek',
      connected: !!oldDev.connected
    });
  });
  return list.length > 0 ? list : [{ masjidId: '', statusText: 'Belum Dicek', connected: false }];
}

function collectJwsTimeRanges() {
  const rows = document.querySelectorAll('.jws-timerange-row');
  const list = [];
  rows.forEach(row => {
    const start = row.querySelector('.jws-start-time')?.value.trim() || '';
    const end = row.querySelector('.jws-end-time')?.value.trim() || '';
    if (start || end) {
      list.push({ startTime: start, endTime: end });
    }
  });
  return list.length > 0 ? list : [{ startTime: '04:30', endTime: '06:00' }];
}

function addJwsTimeRange() {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.timeRanges = state.jwsBroadcast.timeRanges || [];
  state.jwsBroadcast.timeRanges.push({ startTime: '12:00', endTime: '13:00' });
  renderContent();
}

function removeJwsTimeRange(idx) {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.timeRanges = state.jwsBroadcast.timeRanges || [];
  if (state.jwsBroadcast.timeRanges.length > 1) {
    state.jwsBroadcast.timeRanges.splice(idx, 1);
    renderContent();
  } else {
    toast('Minimal harus ada 1 rentang waktu!');
  }
}

function syncJwsBroadcastFromUI() {
  state.jwsBroadcast = state.jwsBroadcast || {};
  state.jwsBroadcast.devices = collectJwsDevices();
  state.jwsBroadcast.targets = state.jwsBroadcast.devices.map(d => d.masjidId).join(', ');
  state.jwsBroadcast.youtubeUrl = val('jwsYouTubeUrlInput').trim();
  state.jwsBroadcast.popupDelay = intVal('jwsPopupDelayInput') || 60;
  state.jwsBroadcast.timeRanges = collectJwsTimeRanges();
}

function addJwsDevice() {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.devices = state.jwsBroadcast.devices || [];
  state.jwsBroadcast.devices.push({ masjidId: '', statusText: 'Belum Dicek', connected: false });
  renderContent();
}

function removeJwsDevice(idx) {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.devices = state.jwsBroadcast.devices || [];
  if (state.jwsBroadcast.devices.length > 1) {
    state.jwsBroadcast.devices.splice(idx, 1);
    renderContent();
  } else {
    toast('Minimal harus ada 1 perangkat JWS!');
  }
}

async function autoCheckAllJwsDevices() {
  const devices = state.jwsBroadcast?.devices || [];
  let updated = false;
  for (let i = 0; i < devices.length; i++) {
    const dev = devices[i];
    if (dev.masjidId && dev.masjidId.trim() && dev.statusText === 'Belum Dicek') {
      try {
        const json = await api('/api/jws-check-status?id=' + encodeURIComponent(dev.masjidId.trim()));
        if (json && json.ok) {
          dev.connected = json.connected;
          dev.statusText = json.statusText || (json.connected ? 'Terhubung (Online)' : 'Tidak Terhubung (Offline)');
          updated = true;
        }
      } catch (_e) {
        dev.connected = false;
        dev.statusText = 'Tidak Terhubung (Offline)';
        updated = true;
      }
    }
  }
  if (updated && activeMenu === 'Broadcast Masjid') {
    // update status labels in DOM without full re-render if desired, or re-render
    renderContent();
  }
}

async function checkJwsDeviceConnection(idx) {
  syncJwsBroadcastFromUI();
  const dev = state.jwsBroadcast.devices[idx];
  if (!dev || !dev.masjidId.trim()) {
    toast('ID Masjid tidak boleh kosong!');
    return;
  }
  dev.statusText = 'Memeriksa...';
  renderContent();
  try {
    const json = await api('/api/jws-check-status?id=' + encodeURIComponent(dev.masjidId.trim()));
    if (json && json.ok) {
      dev.connected = json.connected;
      dev.statusText = json.statusText || (json.connected ? 'Terhubung (Online)' : 'Tidak Terhubung (Offline)');
    } else {
      dev.connected = false;
      dev.statusText = 'Tidak Terhubung (Offline)';
    }
  } catch (err) {
    dev.connected = false;
    dev.statusText = 'Offline / Gagal Dicek';
  }
  renderContent();
}

async function fetchFirebaseJwsDevices(silent = false) {
  try {
    const json = await api('/api/jws-list-devices');
    if (json && json.ok && Array.isArray(json.devices)) {
      if (json.devices.length > 0) {
        state.jwsBroadcast.devices = json.devices.map(d => ({
          masjidId: d.masjidId,
          statusText: 'Terhubung (Online)',
          connected: true
        }));
        renderContent();
        if (!silent) {
          toast(`Berhasil menyinkronkan ${json.devices.length} perangkat JWS dengan Firebase.`);
        }
      } else if (!silent) {
        toast('Belum ada perangkat JWS di koleksi jws Firebase.');
      }
    }
  } catch (err) {
    if (!silent) {
      toast('Gagal menyinkronkan dengan Firebase: ' + err.message);
    }
  }
}

async function sendJwsYouTubeFirestore() {
  syncJwsBroadcastFromUI();
  const x = state.jwsBroadcast;
  const youtubeUrl = x.youtubeUrl;
  const popupDelay = x.popupDelay;
  const timeRanges = x.timeRanges;
  const devices = x.devices || [];
  const targets = devices.map(d => d.masjidId.trim()).filter(Boolean).join(', ');

  if (!targets || !youtubeUrl) {
    toast('ID Masjid (minimal 1) dan Link YouTube wajib diisi!');
    return;
  }

  try {
    const json = await api('/api/jws-firestore-broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targets, youtubeUrl, popupDelay, timeRanges })
    });
    toast(json.message || 'Pengaturan & video berhasil dikirim ke perangkat JWS!');
    for (let i = 0; i < devices.length; i++) {
      if (devices[i].masjidId && devices[i].masjidId.trim()) {
        await checkJwsDeviceConnection(i);
      }
    }
  } catch (err) {
    toast('Gagal mengirim pengaturan: ' + err.message);
  }
}

function renderNews() {
  return panel('Berita & Kegiatan Wilayah', 'Publikasikan kabar terbaru, kegiatan kemasyarakatan, dan liputan foto di wilayah Anda.', listEditor('newsRows', (state.news || []).map(normalizeNews), [
    ['dateIso', 'Tanggal Berita'], ['title', 'Judul Berita'], ['text', 'Isi Ringkasan Berita'], ['imageLabel', 'Label Keterangan Foto']
  ], 'news-row', '📰 Daftar Berita & Kegiatan Resmi'));
}

function renderPrograms() {
  return panel('Program Unggulan', 'Tampilkan program kerja prioritas dan pembangunan unggulan. Maksimal 4 program tampil di layar utama TV.', listEditor('programRows', (state.programs || []).slice(0, MAX_PROGRAM_ROWS), [
    ['title', 'Nama Program Unggulan'], ['text', 'Deskripsi & Tujuan Program']
  ], 'two', '⭐ Daftar Program Unggulan', MAX_PROGRAM_ROWS));
}

function extractYouTubeVideoId(url) {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function renderVideoPromoSection() {
  const cfg = state.videoPromo || {};
  const enabled = cfg.enabled !== false;
  const videoUrl = cfg.videoUrl || '';
  const isMuted = cfg.muted !== false;
  const apbDuration = cfg.apbDurationSeconds || 60;
  const title = cfg.title || '';
  const isYoutube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');
  const sourceType = cfg.sourceType || (isYoutube ? 'youtube' : (videoUrl ? 'upload' : 'youtube'));
  const ytId = isYoutube ? extractYouTubeVideoId(videoUrl) : '';

  return `
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-top: 14px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🎥</span> Rotasi Video Promosi & APBDesa (Layar Utama)
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-bottom: 8px;">
        Video promosi akan diputar secara bergantian dengan slide APBDesa secara otomatis pada layar TV.
      </div>
      <div class="grid two compact-grid" style="gap: 8px;">
        ${selectBool('videoPromoEnabled', 'Status Rotasi Video', enabled)}
        ${field('videoPromoTitle', 'Judul Header Video (Opsional)', title, 'text', 'Sesuai Nama Jenis Wilayah')}
      </div>
      <div class="grid two compact-grid style="gap: 8px; margin-top: 8px;">
        <div class="field" style="margin: 0;">
          <label for="videoPromoSourceType" style="font-size: 11px; font-weight: 600;">Sumber Video Promosi</label>
          <select id="videoPromoSourceType" onchange="toggleVideoSourceType()" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="youtube" ${sourceType === 'youtube' ? 'selected' : ''}>YouTube (Link Tautan)</option>
            <option value="upload" ${sourceType === 'upload' ? 'selected' : ''}>Upload File Video MP4 (Lokal)</option>
          </select>
        </div>
        <div class="field" style="margin: 0;">
          <label for="videoPromoMuted" style="font-size: 11px; font-weight: 600;">Pengaturan Suara Video</label>
          <select id="videoPromoMuted" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="true" ${isMuted ? 'selected' : ''}>Tanpa Suara (Mute)</option>
            <option value="false" ${!isMuted ? 'selected' : ''}>Aktifkan Suara Audio</option>
          </select>
        </div>
      </div>
      <div class="grid two compact-grid style="gap: 8px; margin-top: 8px;">
        ${field('videoPromoApbDuration', 'Durasi Tampil APBDesa (Detik)', apbDuration, 'number', '60')}
      </div>
      <div id="videoPromoYouTubeContainer" style="margin-top: 8px; display: ${sourceType === 'youtube' ? 'block' : 'none'};">
        ${field('videoPromoYouTubeInput', 'Link Video YouTube', isYoutube ? videoUrl : (sourceType === 'youtube' ? videoUrl : ''), 'url', 'https://www.youtube.com/watch?v=...')}
      </div>
      <div id="videoPromoUploadContainer" style="margin-top: 8px; display: ${sourceType === 'upload' ? 'block' : 'none'};">
        <label class="form-label" style="font-size: 11px; font-weight: 600;">Upload File Video Lokal (MP4 / WebM)</label>
        <input type="file" id="videoFileInput" accept="video/mp4,video/webm" class="hidden">
        <input type="hidden" id="videoPromoUrlInput" value="${!isYoutube && sourceType === 'upload' ? esc(videoUrl) : ''}">
        <div class="upload-actions flex gap-12 align-center mt-8">
          <button type="button" class="primary small" data-action="trigger-video-upload" style="height: 30px; font-size: 11px; font-weight: 600;">Unggah Video (MP4)</button>
          <span id="videoUploadStatus" class="field-help" style="margin: 0; align-self: center; font-size: 11px;">${videoUrl && !isYoutube ? 'Video terpasang: ' + esc(videoUrl.split('/').pop().split('?')[0]) : 'Belum ada file video diunggah'}</span>
        </div>
      </div>
      ${videoUrl ? `
        <div class="video-admin-preview mt-12">
          <iframe id="adminYtPreview" src="${isYoutube && ytId ? `https://www.youtube.com/embed/${ytId}` : ''}" style="width: 100%; height: 200px; border-radius: 8px; border: none; display: ${isYoutube && sourceType === 'youtube' ? 'block' : 'none'};" allowfullscreen></iframe>
          <video id="adminLocalPreview" src="${!isYoutube ? esc(videoUrl) : ''}" controls style="width: 100%; max-height: 200px; border-radius: 8px; background: #000; display: ${!isYoutube && sourceType === 'upload' ? 'block' : 'none'};"></video>
        </div>
      ` : ''}
    </div>
  `;
}

function renderPotensi() {
  const regionType = state?.identity?.regionType || 'Desa';
  const title = 'Potensi ' + regionType;
  const listHtml = listEditor('potensiRows', (state.potensi || []).slice(0, MAX_POTENSI_ROWS), [
    ['title', 'Nama Potensi / Sektor'], ['text', 'Deskripsi Sektor Potensi']
  ], 'two', `🌱 Daftar ${title}`, MAX_POTENSI_ROWS);

  return panel(title, `Informasi komoditas dan sektor potensi unggulan wilayah. Maksimal 4 potensi tampil di layar.`, `
    ${listHtml}
    ${renderVideoPromoSection()}
  `);
}

function renderServices() {
  return panel('Layanan Desa', 'Informasi jenis layanan administrasi publik di kantor desa/kelurahan. Maksimal 6 layanan tampil di layar.', listEditor('serviceRows', (state.services || []).slice(0, MAX_SERVICE_ROWS), [
    ['title', 'Nama Jenis Layanan Publik']
  ], 'service-row', '🏛️ Daftar Jenis Layanan Publik', MAX_SERVICE_ROWS));
}

function renderContact() {
  const x = state.contact || {};
  const phoneWhatsapp = x.mobile || x.phone || '';
  return panel('Kontak Kami & QR Code', 'Kelola informasi nomor layanan kantor, email, media sosial, dan tautan QR Code yang tampil di TV.', `
    <!-- Card 1: Informasi Kontak Publik -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📞</span> Kontak Layanan Publik
      </div>
      <div class="grid two compact-grid" style="gap: 10px;">
        ${field('phoneWhatsapp', 'Telepon / WhatsApp Layanan', phoneWhatsapp, 'text', 'cth: 0812-3456-7890')}
        ${field('email', 'Email Resmi Kantor', x.email || '', 'email', 'cth: desa.sukajaya@go.id')}
        ${field('website', 'Website Resmi Wilayah', x.website || '', 'url', 'https://sukajaya.desa.id')}
        ${field('socialMedia', 'Sosial Media (Instagram/Facebook)', x.socialMedia || x.social || '', 'text', 'cth: @desa.sukajaya')}
      </div>
    </div>

    <!-- Card 2: Pengaturan QR Code Tampilan -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📱</span> Tautan QR Code Layar TV
      </div>
      <div class="field" style="margin: 0;">
        ${field('qrValueInput', 'Isi Tautan / URL QR Code (Opsional)', x.qrValue || '', 'text', 'Kosongkan agar QR Code otomatis terhubung ke Website atau WhatsApp resmi')}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 6px;">
        ℹ️ QR Code di layar TV memudahkan warga memindai tautan layanan langsung dari ponsel.
      </div>
    </div>
  `);
}

function updateRunningTextLivePreview() {
  const previewBox = $('runningTextLiveTicker');
  if (!previewBox) return;
  const title = val('footerTitleInput') || 'INFORMASI';
  const inputs = document.querySelectorAll('#runningTextRows .running-text-row [data-key="text"]');
  const texts = [];
  inputs.forEach(input => {
    const v = input.value.trim();
    if (v) texts.push(v);
  });
  const joinedText = texts.length > 0 ? texts.join('   •   ') : 'Teks berjalan akan tampil di sini...';
  previewBox.innerHTML = `
    <div style="display: flex; align-items: center; background: #0f172a; border-radius: 8px; border: 1px solid #1e293b; overflow: hidden; height: 38px;">
      <div style="background: #2563eb; color: #ffffff; padding: 0 12px; height: 100%; display: flex; align-items: center; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;">
        📢 ${esc(title)}
      </div>
      <div style="flex: 1; padding: 0 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; color: #f8fafc; font-family: sans-serif;">
        ${esc(joinedText)}
      </div>
    </div>
  `;
}

function previewSingleRunningText(idx) {
  const inputs = document.querySelectorAll('#runningTextRows .running-text-row [data-key="text"]');
  const targetInput = inputs[idx];
  if (!targetInput) return;
  const text = targetInput.value.trim() || 'Teks kosong';
  const previewBox = $('runningTextLiveTicker');
  if (!previewBox) return;
  previewBox.innerHTML = `
    <div style="display: flex; align-items: center; background: #0f172a; border-radius: 8px; border: 2px solid #2563eb; overflow: hidden; height: 38px; box-shadow: 0 0 10px rgba(37,99,235,0.3);">
      <div style="background: #2563eb; color: #ffffff; padding: 0 12px; height: 100%; display: flex; align-items: center; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;">
        👁️ ITEM #${idx + 1}
      </div>
      <div style="flex: 1; padding: 0 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; color: #38bdf8; font-family: sans-serif;">
        ${esc(text)}
      </div>
    </div>
  `;
}

function addRunningTextRow() {
  const container = document.getElementById('runningTextRows');
  if (!container) return;
  const index = container.querySelectorAll('.running-text-row').length;
  const newRow = document.createElement('div');
  newRow.className = 'row running-text-row';
  newRow.dataset.row = index;
  newRow.style.cssText = 'display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);';
  newRow.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span style="font-weight: 700; font-size: 11px; color: var(--text-muted, #475569); background: var(--bg-secondary, #f1f5f9); padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #cbd5e1);">Teks #${index + 1}</span>
      <div style="display: flex; gap: 4px;">
        <button type="button" class="secondary" onclick="previewSingleRunningText(${index})" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;" title="Preview item ini">👁️ Preview</button>
        <button type="button" class="secondary" onclick="this.closest('.running-text-row').remove(); updateRunningTextLivePreview();" style="height: 26px; padding: 0 6px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕ Hapus</button>
      </div>
    </div>
    <textarea data-key="text" placeholder="Tulis kalimat teks berjalan di sini..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 72px; font-size: 12px; font-weight: 500; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;"></textarea>
  `;
  container.appendChild(newRow);
  const newTa = newRow.querySelector('textarea');
  if (newTa) newTa.focus();
  updateRunningTextLivePreview();
}

function addRunningTextPreset(text) {
  const container = document.getElementById('runningTextRows');
  if (!container) return;
  const index = container.querySelectorAll('.running-text-row').length;
  const newRow = document.createElement('div');
  newRow.className = 'row running-text-row';
  newRow.dataset.row = index;
  newRow.style.cssText = 'display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);';
  newRow.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span style="font-weight: 700; font-size: 11px; color: var(--text-muted, #475569); background: var(--bg-secondary, #f1f5f9); padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #cbd5e1);">Teks #${index + 1}</span>
      <div style="display: flex; gap: 4px;">
        <button type="button" class="secondary" onclick="previewSingleRunningText(${index})" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;" title="Preview item ini">👁️ Preview</button>
        <button type="button" class="secondary" onclick="this.closest('.running-text-row').remove(); updateRunningTextLivePreview();" style="height: 26px; padding: 0 6px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕ Hapus</button>
      </div>
    </div>
    <textarea data-key="text" placeholder="Tulis kalimat teks berjalan di sini..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 72px; font-size: 12px; font-weight: 500; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;">${esc(text)}</textarea>
  `;
  container.appendChild(newRow);
  updateRunningTextLivePreview();
}

function renderFooter() {
  const x = state.footer || {};
  const display = ensureDisplaySettings();
  const rows = footerRunningTexts(x);
  const title = x.title || 'INFORMASI';
  const joinedText = rows.map(r => typeof r === 'string' ? r : (r.text || '')).filter(Boolean).join('   •   ') || 'Teks berjalan akan tampil di sini...';

  return panel('Teks Berjalan', 'Kelola teks running text ticker yang berjalan di footer layar utama TV.', `
    <!-- Card 1: Pengaturan Ticker & Kecepatan -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">⚙️</span> Pengaturan Ticker & Kecepatan
      </div>
      <div class="grid three compact-grid" style="gap: 10px; display: grid; grid-template-columns: repeat(3, 1fr);">
        <div class="field" style="margin: 0;">
          <label for="footerTitleInput" style="font-size: 11px; font-weight: 600;">Judul / Label Footer</label>
          <input id="footerTitleInput" type="text" value="${esc(title)}" placeholder="INFORMASI" oninput="updateRunningTextLivePreview()" style="height: 36px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="runningTextBatchSize" style="font-size: 11px; font-weight: 600;">Jumlah Teks per Putaran TV</label>
          <input id="runningTextBatchSize" type="number" min="1" max="20" step="1" value="${esc(runningTextBatchSizeValue(display.runningTextBatchSize))}" style="height: 36px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="runningTextSpeedSeconds" style="font-size: 11px; font-weight: 600;">Kecepatan Running Text (detik)</label>
          <div style="display: flex; align-items: center; gap: 6px;">
            <input id="runningTextSpeedSeconds" type="number" min="15" max="120" step="1" value="${esc(runningTextSpeedSecondsValue(display.runningTextSpeedSeconds))}" style="height: 36px; font-size: 12px; flex: 1;">
            <span style="font-size: 11px; font-weight: 600; color: var(--text-muted, #6b7280); background: var(--bg-secondary, #f3f4f6); padding: 6px 8px; border-radius: 4px; border: 1px solid var(--border-color, #e5e7eb);">Detik</span>
          </div>
        </div>
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 8px;">
        💡 Kecepatan 45–75 detik direkomendasikan agar animasi teks di Android TV bergerak mulus & mudah dibaca.
      </div>
    </div>

    <!-- Card 2: Live Preview Running Text -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📺</span> Live Preview Running Text (Layar TV)
      </div>
      <div id="runningTextLiveTicker">
        <div style="display: flex; align-items: center; background: #0f172a; border-radius: 8px; border: 1px solid #1e293b; overflow: hidden; height: 38px;">
          <div style="background: #2563eb; color: #ffffff; padding: 0 12px; height: 100%; display: flex; align-items: center; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;">
            📢 ${esc(title)}
          </div>
          <div style="flex: 1; padding: 0 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; color: #f8fafc; font-family: sans-serif;">
            ${esc(joinedText)}
          </div>
        </div>
      </div>
    </div>

    <!-- Card 3: Daftar Teks Berjalan Redesain (Grid 3 Kolom & Textarea Diperlebar Kebawah) -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 15px;">📝</span> Daftar Teks Berjalan (${rows.length} Item)
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Teks yang akan tampil dan berjalan bergantian di footer layar TV.</div>
        </div>
        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
          <button type="button" class="primary" onclick="addRunningTextRow()" style="height: 32px; padding: 0 12px; font-size: 11px; font-weight: 700; border-radius: 6px;">+ Tambah Teks Baru</button>
        </div>
      </div>

      <!-- Quick Template Presets Bar -->
      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 12px; background: var(--bg-secondary, #f8fafc); padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border-color, #e2e8f0); flex-wrap: wrap;">
        <span style="font-size: 11px; font-weight: 700; color: var(--text-muted, #475569); display: flex; align-items: center; gap: 4px;">⚡ Template Cepat:</span>
        <button type="button" class="secondary" onclick="addRunningTextPreset('Selamat datang di Kantor Desa/Kelurahan. Mari wujudkan pelayanan publik yang cepat, ramah, transparan, dan akuntabel.')" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;">+ Selamat Datang</button>
        <button type="button" class="secondary" onclick="addRunningTextPreset('Jam Pelayanan Kantor Desa/Kelurahan: Senin s/d Jumat pukul 08:00 - 15:30 WIB.')" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;">+ Jam Pelayanan</button>
        <button type="button" class="secondary" onclick="addRunningTextPreset('Mari bersama-sama menjaga kebersihan, ketertiban, dan keamanan lingkungan demi kenyamanan warga.')" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;">+ Kebersihan</button>
      </div>

      <!-- Rows Container (3-Column Grid) -->
      <div id="runningTextRows" class="rows" data-list="runningTextRows" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
        ${rows.map((item, index) => {
          const text = typeof item === 'string' ? item : String(item?.text || '');
          return `
            <div class="row running-text-row" data-row="${index}" style="display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 700; font-size: 11px; color: var(--text-muted, #475569); background: var(--bg-secondary, #f1f5f9); padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #cbd5e1);">Teks #${index + 1}</span>
                <div style="display: flex; gap: 4px;">
                  <button type="button" class="secondary" onclick="previewSingleRunningText(${index})" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;" title="Preview item ini">👁️ Preview</button>
                  <button type="button" class="secondary" onclick="this.closest('.running-text-row').remove(); updateRunningTextLivePreview();" style="height: 26px; padding: 0 6px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕ Hapus</button>
                </div>
              </div>
              <textarea data-key="text" placeholder="Tulis kalimat teks berjalan di sini..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 72px; font-size: 12px; font-weight: 500; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;">${esc(text)}</textarea>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `);
}

function addOfficialRow() {
  const container = document.getElementById('officialRows');
  if (!container) return;
  const index = container.querySelectorAll('.official-row').length;
  const fileId = `officialFile-${index}`;
  const regionType = state?.identity?.regionType || 'Desa';
  const newRow = document.createElement('div');
  newRow.className = 'row official-row';
  newRow.dataset.row = index;
  newRow.style.cssText = 'display: flex; gap: 10px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);';
  newRow.innerHTML = `
    <div class="official-image-admin" style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 72px; flex-shrink: 0;">
      <input type="hidden" data-key="photoUrl" value="">
      <div class="official-photo-preview" style="width: 68px; height: 88px; border-radius: 6px; overflow: hidden; border: 1.5px solid var(--border-color, #cbd5e1); background: var(--bg-secondary, #f8fafc);">
        <img src="/assets/kades-default.webp" alt="Foto" style="width: 100%; height: 100%; object-fit: cover;">
      </div>
      <input id="${esc(fileId)}" class="hidden official-file-input" type="file" accept="image/png,image/jpeg,image/webp" data-official-file>
      <button type="button" class="primary small" data-action="trigger-official-upload" data-official-index="${index}" style="height: 24px; padding: 0 6px; font-size: 9px; font-weight: 700; width: 100%; border-radius: 4px;">📤 Foto</button>
    </div>
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
        <select data-key="enabled" style="height: 26px; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; width: auto;">
          <option value="true" selected>🟢 Aktif</option>
          <option value="false">⚪ Nonaktif</option>
        </select>
        <button type="button" class="secondary small official-remove-btn" data-remove="officialRows" data-index="${index}" onclick="this.closest('.official-row').remove();" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Aparatur">✕ Hapus</button>
      </div>
      <input data-key="name" placeholder="Nama lengkap & gelar..." value="" style="height: 32px; font-size: 12px; font-weight: 600; padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
      <select data-key="title" style="height: 30px; font-size: 11px; font-weight: 600; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
        ${officialJobTitleOptions('', regionType).map(([value, text]) => `<option value="${esc(value)}">${esc(text)}</option>`).join('')}
      </select>
      <textarea data-key="message" placeholder="Pesan / slogan singkat..." style="width: 100%; height: 50px; font-size: 11px; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;"></textarea>
    </div>
  `;
  container.appendChild(newRow);
  document.querySelectorAll('[data-official-file]').forEach(input => {
    input.onchange = () => {
      const file = input.files?.[0];
      const row = input.closest('.row');
      const btn = row?.querySelector('[data-action="trigger-official-upload"]');
      const img = row?.querySelector('.official-photo-preview img');
      if (file && img && /^image\//.test(file.type || '')) {
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(objectUrl);
        img.src = objectUrl;
      }
      if (btn && file) uploadOfficialPhotoFile(btn).catch(e => toast(e.message));
    };
  });
}

function renderPopupAdmin() {
  const leader = state.leaderPopup || {};
  const identity = state.identity || {};
  const leaderPhotoSrc = safeLocalImageUrl(leader.photoUrl || identity.leaderPhotoUrl || '/assets/kades-default.webp') || '/assets/kades-default.webp';
  const leaderPosition = leaderPositionValue(leader.position);
  const regionType = identity.regionType || 'Desa';
  const official = ensureOfficialPopupSettings();
  const officialItems = officialRowsForEditor();

  return panel('Pesan & Foto Aparatur', 'Kelola pesan pimpinan wilayah dan galeri profil aparatur yang muncul di layar utama TV.', `
    <!-- Card 1: Executive Leader Message & Profile Card -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 16px;">👑</span> Pesan & Foto Pimpinan Wilayah
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Pesan pimpinan yang muncul secara berkala di layar TV. Nama & jabatan tersinkron dengan Profil Utama.</div>
        </div>
        <span style="font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: ${leader.enabled !== false ? '#d1fae5' : '#f3f4f6'}; color: ${leader.enabled !== false ? '#047857' : '#4b5563'};">
          ${leader.enabled !== false ? '🟢 Popup Aktif' : '⚪ Popup Nonaktif'}
        </span>
      </div>

      <div style="display: grid; grid-template-columns: 140px 1fr; gap: 14px; align-items: start;" class="leader-split-grid">
        <!-- Photo Frame & Actions -->
        <div style="display: flex; flex-direction: column; align-items: center; gap: 8px; background: var(--bg-secondary, #f8fafc); padding: 10px; border-radius: 8px; border: 1px solid var(--border-color, #e2e8f0);">
          <div style="width: 90px; height: 120px; border-radius: 8px; overflow: hidden; border: 2px solid #2563eb; box-shadow: 0 4px 10px rgba(37,99,235,0.15); background: #ffffff; flex-shrink: 0;">
            <img id="leaderPhotoPreview" src="${esc(leaderPhotoSrc)}" alt="Foto Pimpinan" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px; width: 100%;">
            <input id="leaderPhotoUpload" type="file" accept="image/png,image/jpeg,image/webp" class="hidden">
            <button type="button" class="primary small" data-action="trigger-leader-photo-upload" style="height: 28px; font-size: 10px; font-weight: 700; width: 100%; border-radius: 4px;">📤 Unggah Foto</button>
            <button type="button" class="secondary small" data-action="reset-leader-photo" style="height: 24px; font-size: 10px; width: 100%; border-radius: 4px;">🔄 Reset</button>
          </div>
          ${hiddenField('leaderPhotoUrl', leaderPhotoSrc)}
        </div>

        <!-- Message & Timing Controls -->
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div class="field" style="margin: 0;">
            <label for="leaderMessage" style="font-size: 11px; font-weight: 700; color: var(--text-main, #374151);">Isi Pesan Pimpinan Wilayah</label>
            <textarea id="leaderMessage" placeholder="Contoh: Selamat datang di portal informasi resmi. Mari bersama mewujudkan pelayanan yang cepat, ramah, dan transparan." style="width: 100%; height: 72px; font-size: 12px; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); resize: vertical; font-family: inherit;">${esc(leader.message || '')}</textarea>
          </div>

          <div class="grid four compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(4, 1fr);">
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Status Popup</label>
              <select id="leaderPopupEnabled" style="height: 34px; font-size: 11px; font-weight: 600;">
                <option value="true" ${leader.enabled !== false ? 'selected' : ''}>Aktif</option>
                <option value="false" ${leader.enabled === false ? 'selected' : ''}>Nonaktif</option>
              </select>
            </div>
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Durasi Muncul (Detik)</label>
              <input id="leaderShowMs" type="number" min="1" max="300" value="${esc(Math.round((leader.showMs || 8000) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
            </div>
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Jeda Popup (Detik)</label>
              <input id="leaderCyclePauseMs" type="number" min="0" max="86400" value="${esc(Math.round((leader.cyclePauseMs || 0) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
            </div>
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Posisi Tampilan</label>
              <select id="leaderPosition" style="height: 34px; font-size: 11px; font-weight: 600;">
                <option value="left" ${leaderPosition === 'left' ? 'selected' : ''}>Kiri Bawah</option>
                <option value="right" ${leaderPosition === 'right' ? 'selected' : ''}>Kanan Bawah</option>
                <option value="top-right" ${leaderPosition === 'top-right' ? 'selected' : ''}>Atas Kanan</option>
                <option value="top-left" ${leaderPosition === 'top-left' ? 'selected' : ''}>Atas Kiri</option>
                <option value="center" ${leaderPosition === 'center' ? 'selected' : ''}>Tengah</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Card 2: Pengaturan & Waktu Tampil Aparatur -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 16px;">👥</span> Pengaturan & Waktu Tampil Aparatur
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Konfigurasi durasi, jeda, dan judul popup aparatur yang tampil di layar TV.</div>
        </div>
        <span style="font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: ${official.enabled === true ? '#d1fae5' : '#f3f4f6'}; color: ${official.enabled === true ? '#047857' : '#4b5563'};">
          ${official.enabled === true ? '🟢 Popup Aktif' : '⚪ Popup Nonaktif'}
        </span>
      </div>

      <div class="grid five compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(5, 1fr);">
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Status Popup</label>
          <select id="officialPopupEnabled" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="true" ${official.enabled === true ? 'selected' : ''}>Aktif</option>
            <option value="false" ${official.enabled !== true ? 'selected' : ''}>Nonaktif</option>
          </select>
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Judul Header</label>
          <select id="officialPopupTitle" style="height: 34px; font-size: 11px; font-weight: 600;">
            ${officialPopupTitleOptions(official.title, regionType).map(([val, label]) => `<option value="${esc(val)}" ${val === official.title ? 'selected' : ''}>${esc(label)}</option>`).join('')}
          </select>
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Durasi Foto (Detik)</label>
          <input id="officialShowMs" type="number" min="1" max="300" value="${esc(Math.round((official.showMs || 6000) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Jeda Foto (Detik)</label>
          <input id="officialIntervalMs" type="number" min="0" max="300" value="${esc(Math.round((official.intervalMs || 4000) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Posisi Tampilan</label>
          <select id="officialPosition" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="left" ${official.position === 'left' ? 'selected' : ''}>Kiri Bawah</option>
            <option value="right" ${official.position === 'right' ? 'selected' : ''}>Kanan Bawah</option>
            <option value="top-right" ${official.position === 'top-right' ? 'selected' : ''}>Atas Kanan</option>
            <option value="top-left" ${official.position === 'top-left' ? 'selected' : ''}>Atas Kiri</option>
            <option value="center" ${official.position === 'center' ? 'selected' : ''}>Tengah</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Card 3: Galeri Kartu Aparatur Wilayah (Grid 3 Kolom) -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 15px;">📇</span> Daftar Aparatur Wilayah (${officialItems.length} Orang)
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Aparatur akan tampil bergilir di layar TV. Jumlah disarankan 3-8 orang.</div>
        </div>
        <button type="button" class="primary" onclick="addOfficialRow()" style="height: 32px; padding: 0 12px; font-size: 11px; font-weight: 700; border-radius: 6px;">+ Tambah Aparatur Baru</button>
      </div>

      <div id="officialRows" class="rows" data-list="officialRows" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
        ${officialItems.map((item, index) => rowHtml('officialRows', item, [], 'official-row', index)).join('')}
      </div>
    </div>
  `);
}


function normalizeBmkgWarningMode(value) {
  const val = String(value || '').toLowerCase().trim();
  if (['village', 'desa', 'kelurahan'].includes(val)) return 'village';
  if (['province', 'provinsi'].includes(val)) return 'province';
  if (['national', 'nasional', 'indonesia'].includes(val)) return 'national';
  if (['local', 'kabupaten', 'kota'].includes(val)) return 'local';
  return 'village';
}

function bmkgWarningModeLabel(value) {
  const mode = normalizeBmkgWarningMode(value);
  if (mode === 'village') return 'Spesifik Desa / Kelurahan';
  if (mode === 'local') return 'Kabupaten / Kota';
  if (mode === 'province') return 'Provinsi';
  if (mode === 'national') return 'Nasional (Seluruh Indonesia)';
  return 'Spesifik Desa / Kelurahan';
}

function bmkgWarningModeOptions() {
  return [
    ['village', 'Spesifik Desa / Kelurahan (Mengikuti Lokasi Wilayah)'],
    ['local', 'Tingkat Kabupaten / Kota'],
    ['province', 'Tingkat Provinsi'],
    ['national', 'Tingkat Nasional (Seluruh Indonesia)']
  ];
}

function bmkgWarningFilterText(mode, bmkg) {
  const identity = state?.identity || {};
  const loc = state?.weather?.location || {};
  const value = (v) => String(v || '').replace(/\s+/g, ' ').trim();
  if (mode === 'national') return 'Seluruh Indonesia';
  if (mode === 'province') return value(identity.province || loc.provinsi) || 'Provinsi dari Profil Wilayah';
  const type = value(identity.regionType) || 'Desa';
  const villageName = value(identity.villageName || identity.regionName || identity.villageManual || loc.nama);
  const districtName = value(identity.district || loc.kecamatan);
  const regencyName = value(identity.regency || identity.city || loc.kabupaten);
  const fullName = villageName ? (villageName.toLowerCase().startsWith(type.toLowerCase()) ? villageName : `${type} ${villageName}`) : '';
  const parts = [fullName, districtName, regencyName].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Lokasi Wilayah';
}

function bmkgWarningModeNote(mode) {
  if (mode === 'national') return 'Mode Nasional membaca semua peringatan aktif BMKG seluruh Indonesia.';
  if (mode === 'province') return 'Mode Provinsi menyaring peringatan di provinsi sesuai Lokasi Wilayah.';
  if (mode === 'village') return 'Mode Spesifik Desa/Kelurahan otomatis menyaring peringatan cuaca BMKG berdasarkan Desa/Kelurahan & Kecamatan yang diatur pada menu Lokasi Wilayah.';
  return 'Mode Kabupaten/Kota menyaring peringatan berdasarkan nama Kabupaten/Kota dari Lokasi Wilayah.';
}

function normalizeBmkgEarthquakeMode(value) {
  const mode = String(value || '').toLowerCase().replace(/[\s_\-]+/g, '');
  if (['felt', 'dirasakan', 'gempadirasakan'].includes(mode)) return 'felt';
  if (['m5', 'm50', 'm5plus', 'terkini', 'gempaterkini'].includes(mode)) return 'm5';
  if (['activity', 'aktivitas', 'webrealtime', 'realtimeactivity', 'aktivitasrealtime', 'gempabumirealtime', 'real200', 'realtime200', '200realtime'].includes(mode)) return 'activity';
  return 'realtime';
}

function bmkgEarthquakeModeLabel(value) {
  const mode = normalizeBmkgEarthquakeMode(value);
  if (mode === 'felt') return 'Gempa Dirasakan';
  if (mode === 'm5') return 'Gempa M5+';
  if (mode === 'activity') return 'Aktivitas Real-time';
  return 'Gempa Terbaru';
}

function bmkgEarthquakeModeOptions() {
  return [
    ['realtime', 'Gempa Terbaru / AutoGempa'],
    ['activity', 'Aktivitas Real-time BMKG'],
    ['felt', 'Gempa Dirasakan'],
    ['m5', 'Gempa M5+']
  ];
}

function bmkgEarthquakeModeUrl(value) {
  const mode = normalizeBmkgEarthquakeMode(value);
  if (mode === 'felt') return 'https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json';
  if (mode === 'm5') return 'https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json';
  if (mode === 'activity') return 'https://www.bmkg.go.id/gempabumi/gempabumi-realtime';
  return 'https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json';
}

function bmkgEarthquakeModeNote(value) {
  const mode = normalizeBmkgEarthquakeMode(value);
  if (mode === 'activity') return 'Aktivitas Real-time BMKG membaca halaman 200 Gempa Bumi Real-time. Ini mencakup gempa kecil; gunakan Minimal Magnitudo agar popup otomatis tidak terlalu sering.';
  if (mode === 'felt') return 'Gempa Dirasakan memakai daftar 15 gempa yang dilaporkan dirasakan. Tidak selalu paling baru secara nasional.';
  if (mode === 'm5') return 'Gempa M5+ memakai daftar gempa magnitudo 5 atau lebih. Aman untuk popup besar, tetapi tidak mencakup gempa kecil.';
  return 'Gempa Terbaru / AutoGempa memakai autogempa.json resmi BMKG. Isinya satu data gempa terbaru, bukan daftar Real-time 200 data website BMKG.';
}

function openDisplayScreen() {
  try {
    window.open('/display.html', 'desainfo_display');
  } catch (_) {
    window.location.href = '/display.html';
  }
}

function appendDisplayHint(message) {
  const base = String(message || '').trim();
  const hint = ' Popup tampil di Layar Utama, bukan di halaman dashboard. Buka /display.html jika belum terlihat.';
  return base.includes('/display.html') || base.includes('Layar Utama') ? base : (base + hint);
}

function renderBmkg() {
  const x = state.bmkg || {};
  const alert = state.weatherAlert || {};
  const eq = state.earthquake || {};
  const ep = state.earthquakePopup || {};
  const weather = state.weather || {};
  const manualActive = Number(ep.manualUntil || 0) > Date.now();
  const alertActive = alert.active === true;
  const warningMode = normalizeBmkgWarningMode(x.warningMode || 'village');
  const warningModeText = bmkgWarningModeLabel(warningMode);
  const earthquakeMode = normalizeBmkgEarthquakeMode(x.earthquakeMode || x.earthquakeSourceMode || 'realtime');
  const earthquakeModeText = bmkgEarthquakeModeLabel(earthquakeMode);
  const alertStatus = alertActive ? 'Ada Peringatan Dini' : 'Kondisi Aman';
  const alertNote = alert.status || (alertActive ? 'Peringatan aktif dari BMKG' : 'Belum ada peringatan sesuai mode filter');
  const autoAdm4 = getIdentityAdm4Code();
  const adm4 = isFilledAdm4(autoAdm4) ? autoAdm4 : normalizeAdm4Input(x.adm4 || '0');
  const filterText = bmkgWarningFilterText(warningMode, x);
  const quakeNote = bmkgEarthquakeModeNote(earthquakeMode);
  const keywordControl = warningMode === 'local'
    ? field('bmkgWarningKeyword', 'Wilayah Peringatan Opsional', x.warningKeyword || '', 'text', 'cth: Bandung Barat')
    : hiddenField('bmkgWarningKeyword', x.warningKeyword || '');

  const tempText = weather.temperature ? (weather.temperature.includes('°') ? weather.temperature : weather.temperature + '°C') : '--°C';
  const condText = weather.condition || 'Belum Terhubung';
  const eqMag = eq.magnitude ? 'M ' + eq.magnitude : '-';
  const eqRegion = eq.region || 'Belum Ada Data Gempa';
  const eqDepth = eq.depth ? 'Kedalaman ' + eq.depth : '';

  return panel('Cuaca & Gempa BMKG', 'Integrasi otomatis prakiraan cuaca, peringatan dini cuaca ekstrem, dan pengawasan gempa bumi real-time BMKG.', `
    <!-- Card 1: Live Status & Weather Station Hero Bar -->
    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 10px; padding: 14px; color: #ffffff; margin-bottom: 14px; box-shadow: 0 4px 12px rgba(15,23,42,0.15); border: 1px solid #334155;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #334155; padding-bottom: 8px;">
        <div style="font-weight: 700; font-size: 14px; color: #f8fafc; display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 16px;">📡</span> Stasiun Monitor Live BMKG Indonesia
        </div>
        <span style="font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: ${x.enabled !== false ? '#059669' : '#475569'}; color: #ffffff;">
          ${x.enabled !== false ? '🟢 BMKG Online' : '⚪ BMKG Nonaktif'}
        </span>
      </div>

      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;" class="bmkg-hero-grid">
        <!-- Weather Card Widget -->
        <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; justify-content: space-between;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #38bdf8; letter-spacing: 0.5px;">🌤️ Prakiraan Cuaca</span>
            <span style="font-size: 18px; font-weight: 900; color: #38bdf8;">${esc(tempText)}</span>
          </div>
          <div style="font-size: 13px; font-weight: 700; color: #f8fafc; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${esc(condText)}</div>
          <div style="font-size: 10px; color: #94a3b8; margin-top: 4px;">Wilayah: <b>${esc(filterText)}</b></div>
        </div>

        <!-- Warning Alert Widget -->
        <div style="background: ${alertActive ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255,255,255,0.06)'}; border: 1px solid ${alertActive ? '#ef4444' : 'rgba(255,255,255,0.1)'}; border-radius: 8px; padding: 10px; display: flex; flex-direction: column; justify-content: space-between;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: ${alertActive ? '#fca5a5' : '#34d399'}; letter-spacing: 0.5px;">🔔 Peringatan Cuaca</span>
            <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: ${alertActive ? '#ef4444' : '#059669'}; color: #fff;">${esc(alertStatus)}</span>
          </div>
          <div style="font-size: 11px; font-weight: 600; color: #f8fafc; line-height: 1.3; text-overflow: ellipsis; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${esc(alertNote)}</div>
          <div style="font-size: 10px; color: #94a3b8; margin-top: 4px;">Mode: <b>${esc(warningModeText)}</b></div>
        </div>

        <!-- Earthquake Widget -->
        <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; justify-content: space-between;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #f59e0b; letter-spacing: 0.5px;">🌋 Gempa Bumi Terbaru</span>
            <span style="font-size: 14px; font-weight: 900; background: #d97706; color: #ffffff; padding: 1px 8px; border-radius: 12px;">${esc(eqMag)}</span>
          </div>
          <div style="font-size: 11px; font-weight: 600; color: #f8fafc; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${esc(eqRegion)}</div>
          <div style="font-size: 10px; color: #94a3b8; margin-top: 4px; display: flex; justify-content: space-between;">
            <span>${esc(eqDepth)}</span>
            <span style="color: #fbbf24;">${esc(earthquakeModeText)}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Card 2: Pengaturan Cuaca & Peringatan Dini -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 15px;">🌤️</span> Pengaturan Prakiraan Cuaca & Peringatan Dini
      </div>
      <div class="grid three compact-grid" style="gap: 10px; display: grid; grid-template-columns: repeat(3, 1fr);">
        ${selectBool('bmkgEnabled', 'Integrasi Sistem BMKG', x.enabled !== false)}
        ${field('bmkgIntervalMinutes', 'Interval Sync Data (Menit)', x.intervalMinutes || 1, 'number')}
        ${selectBool('bmkgWeatherEnabled', 'Tampilkan Cuaca Header TV', x.weatherEnabled !== false)}
        ${selectBool('bmkgWarningEnabled', 'Peringatan Cuaca Ekstrem', x.warningEnabled !== false)}
        ${selectField('bmkgWarningMode', 'Mode Filter Wilayah', bmkgWarningModeOptions(), warningMode)}
        ${keywordControl}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 8px; background: var(--bg-secondary, #f8fafc); padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border-color, #e2e8f0); display: flex; align-items: center; gap: 6px;">
        <span>📍</span> Wilayah Pengawasan Aktif: <b>${esc(filterText)}</b> (Otomatis mengikuti menu <i>Lokasi Wilayah</i>)
      </div>
      ${hiddenField('bmkgAdm4', adm4)}
    </div>

    <!-- Card 3: Pengaturan Monitor Gempa Bumi -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 15px;">🌋</span> Pengaturan Monitor & Popup Darurat Gempa
      </div>
      <div class="grid four compact-grid" style="gap: 10px; display: grid; grid-template-columns: repeat(4, 1fr);">
        ${selectField('bmkgEarthquakeMode', 'Sumber Data Gempa', bmkgEarthquakeModeOptions(), earthquakeMode)}
        ${selectBool('earthquakePopupEnabled', 'Popup Darurat Gempa', ep.enabled !== false)}
        ${field('earthquakeMinMagnitude', 'Min. Magnitudo (M)', ep.minMagnitude ?? 4, 'number')}
        ${field('earthquakeMaxDistanceKm', 'Jarak Maks. Wilayah (Km)', ep.maxDistanceKm || 500, 'number')}
        ${field('earthquakeMaxAgeHours', 'Batas Usia Data (Jam)', ep.maxAgeHours || 6, 'number')}
        ${durationSecondsField('earthquakeShowMs', 'Durasi Popup (Detik)', ep.showMs, 30000)}
        ${selectBool('earthquakeShowTsunami', 'Tampilkan Info Tsunami', ep.showTsunami !== false)}
        ${selectBool('earthquakeShowFelt', 'Tampilkan Wilayah Dirasakan', ep.showFelt !== false)}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 8px;">
        ℹ️ ${esc(quakeNote)}
      </div>
    </div>

    <!-- Card 4: Command Actions Toolbar -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 15px;">⚡</span> Aksi Pintas Sinkronisasi & Uji Coba Display
        </div>
        <button type="button" class="secondary" data-action="open-display-screen" style="height: 30px; font-size: 11px; font-weight: 700; padding: 0 10px;">📺 Buka Layar Utama TV</button>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="primary" data-action="sync-bmkg-all" style="height: 36px; font-weight: 700; border-radius: 6px; padding: 0 14px;">🔄 Sinkronkan BMKG</button>
        <button type="button" class="secondary" data-action="sync-bmkg-earthquake-now" style="height: 36px; font-weight: 600; border-radius: 6px; padding: 0 12px;">⚡ Ambil Gempa BMKG</button>
        <button type="button" class="secondary" data-action="test-weather-alert-popup" style="height: 36px; font-weight: 600; border-radius: 6px; padding: 0 12px;">🔔 Tes Popup Cuaca</button>
        <button type="button" class="secondary" data-action="test-earthquake-popup" style="height: 36px; font-weight: 600; border-radius: 6px; padding: 0 12px;">🚨 Tes Popup Gempa</button>
        <button type="button" class="secondary danger-soft" data-action="clear-temporary-popups" style="height: 36px; font-weight: 600; border-radius: 6px; padding: 0 12px;">🛑 Matikan Popup</button>
      </div>
    </div>
  `);
}
function visualThemeName(value) {
  if (value === 'default_clean') return 'Default Bersih';
  if (value === 'red_white') return 'Merah Putih';
  return 'Premium Hijau Gold';
}

function visualThemeRadio(value, selected, title, desc) {
  return `<label class="theme-option ${value === selected ? 'active' : ''}">
    <input type="radio" name="visualThemeChoice" value="${esc(value)}" ${value === selected ? 'checked' : ''}>
    <span><b>${esc(title)}</b><small>${esc(desc)}</small></span>
  </label>`;
}

function renderVisualThemeControl(selected) {
  const value = selected || 'premium_green_gold';
  return `<div class="theme-system-box">
    <div class="theme-system-head">
      <div><strong>Tema Layar Utama</strong><span>Pilih warna dan gaya display.</span></div>
      <em id="visualThemeStatus">${esc(visualThemeName(value))}</em>
    </div>
    <div class="theme-system-grid">
      ${visualThemeRadio('premium_green_gold', value, 'Premium Hijau Gold', 'Hijau gold premium.')}
      ${visualThemeRadio('default_clean', value, 'Default Bersih', 'Netral dan ringan.')}
      ${visualThemeRadio('red_white', value, 'Merah Putih', 'Aksen Indonesia.')}
    </div>
  </div>`;
}

function selectedVisualTheme() {
  return document.querySelector('input[name="visualThemeChoice"]:checked')?.value || 'premium_green_gold';
}

function bindVisualThemeControl() {
  document.querySelectorAll('input[name="visualThemeChoice"]').forEach(input => {
    input.onchange = () => {
      const value = selectedVisualTheme();
      document.querySelectorAll('.theme-option').forEach(label => {
        label.classList.toggle('active', label.querySelector('input')?.value === value);
      });
      const status = $('visualThemeStatus');
      if (status) status.textContent = visualThemeName(value);
    };
  });
}


function formatBytesShort(value) {
  const n = Number(value || 0);
  if (!Number.isFinite(n) || n <= 0) return '-';
  if (n >= 1024 * 1024 * 1024) return (n / 1024 / 1024 / 1024).toFixed(1) + ' GB';
  if (n >= 1024 * 1024) return Math.round(n / 1024 / 1024) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

function renderSystem() {
  const x = state.system || {};
  const display = ensureDisplaySettings();
  const clock = clockSettings();
  const h = window.__lastHealthStatus || {};
  const health = h.health || {};
  const assets = health.userAssets || {};
  const backups = health.backups || {};
  const storage = health.storage || {};

  display.visualTheme = display.visualTheme || 'premium_green_gold';
  display.visualThemeName = visualThemeName(display.visualTheme);
  const pinHelp = x.mustChangePin ? '<div class="warning-note">Ganti PIN default minimal 6 digit angka.</div>' : '';

  return panel('Sistem & Keamanan', 'Pengaturan aplikasi, keamanan, tema visual, dan diagnosa kesehatan server.', `${pinHelp}
  <div class="grid two">
    ${field('deviceName', 'Nama Perangkat', x.deviceName || 'Papan Informasi Desa')}
    ${field('adminPin', 'PIN Admin Baru', '', 'password')}
    ${durationSecondsField('slideIntervalMs', 'Durasi Slide', display.slideIntervalMs, 6500)}
    ${durationSecondsField('ipQrPopupMs', 'Durasi Popup QR IP', display.ipQrPopupMs, 30000)}
    ${selectField('motionMode', 'Mode Animasi', [['normal','Normal'], ['lite','Ringan'], ['off','Mati']], display.motionMode || 'normal')}
  </div>

  <div class="calc-box system-status-card health-system-card mt-16">
    <div class="metric"><span>Server Lokal</span><strong>${esc(h.server || '-')}</strong></div>
    <div class="metric"><span>Storage Bebas</span><strong>${esc(formatBytesShort(storage.usableBytes))}</strong></div>
    <div class="metric"><span>Aset Gambar</span><strong>${esc((assets.count ?? '-') + ' file')}</strong></div>
    <div class="metric"><span>Koneksi Dashboard</span><strong id="networkStatus">Memuat...</strong></div>
    <div class="metric"><span>Waktu Perangkat</span><strong id="deviceTimeStatus">Memuat...</strong></div>
    <div class="metric"><span>Sinkron BMKG</span><strong id="bmkgSchedulerStatus">Memuat...</strong></div>
  </div>

  <div class="grid two mt-12">
    <div class="field"><label for="timeCorrectionSeconds">Koreksi Waktu Manual (+/- detik)</label><input id="timeCorrectionSeconds" type="number" step="1" value="${esc(timeCorrectionSecondsValue(clock.timeCorrectionMs))}"><small class="field-help">Dipakai layar TV untuk mengoreksi jam.</small></div>
    <div class="field action-field"><label>Aksi Sinkron</label><div class="inline-actions"><button class="secondary small" data-action="sync-time-from-admin">Ambil Jam HP Admin</button><button class="secondary small" data-action="refresh-health">Cek Kesehatan</button></div></div>
  </div>

  ${renderVisualThemeControl(display.visualTheme)}

  <div class="actions">
    <button class="secondary" data-action="refresh-display">Segarkan Tampilan TV</button>
    <button class="secondary" data-action="reload-display">Muat Ulang Layar TV</button>
    <button class="secondary" data-action="backup">Backup Lokal</button>
    <button class="secondary danger-soft" data-action="clear-cache">Bersihkan Cache</button>
    <button class="danger" data-action="reset-default">Reset Default</button>
  </div>

  <div class="file-row compact-file mt-16">
    <input id="restoreFile" type="file" accept="application/json,.json,application/zip,.zip">
    <button class="secondary" data-action="restore-file">Restore Backup</button>
  </div>

  <div class="calc-box system-status-card mt-16">
    <div class="metric"><span>Versi Terpasang</span><strong id="appCurrentVersion">Memuat...</strong></div>
    <div class="metric"><span>Izin Pasang Update</span><strong id="appInstallPermStatus">Memuat...</strong></div>
  </div>
  <div class="file-row compact-file mt-12">
    <input id="updateApkFile" type="file" accept=".apk,application/vnd.android.package-archive">
    <button class="primary" data-action="upload-update-apk">Upload &amp; Pasang APK</button>
    <button id="installPendingApkBtn" class="secondary" data-action="install-pending-apk" style="display:none;">Pasang APK Siap</button>
  </div>
  <div class="grid two mt-12">
    ${field('updateManifestUrl', 'URL Repo GitHub Releases (Tanpa API)', '', 'url', 'https://github.com/codersgabut-smartkey/infodesadigital/releases/latest')}
    ${field('updateExpectedSha256', 'SHA-256 Opsional (Verifikasi Keamanan)', '', 'text', 'Otomatis jika tersedia di manifest')}
  </div>
  <div class="actions" style="margin-top: 8px; align-items: center;">
    <button class="secondary" data-action="check-online-update">Cek Update Online</button>
    <button id="installOnlineApkBtn" class="secondary" data-action="install-online-update" disabled>Download &amp; Pasang Online</button>
    <label style="display:inline-flex; gap:6px; align-items:center; font-size:13px;"><input id="updateAllowDowngrade" type="checkbox"> Izinkan downgrade</label>
  </div>
  <div id="appUpdateResult" class="helper-text">Mendukung update offline lewat upload APK lokal maupun online via HTTPS (GitHub Releases / JSON).</div>

  <pre class="system-json-status hidden" id="healthRawStatus">${esc(JSON.stringify(h, null, 2))}</pre>

  ${renderDeveloperProfile()}
  `);
}

function renderDeveloperProfile() {
  const logoUrl = '/assets/developer.jpg';
  return `
  <div class="developer-card">
    <div class="developer-avatar">
      <img src="${logoUrl}" alt="Logo Developer" onerror="this.onerror=null;this.parentNode.innerHTML='ID';">
    </div>
    <div class="developer-info">
      <span class="developer-badge">Official Developer</span>
      <strong>Info Desa Digital Team</strong>
      <p>Aplikasi Papan Informasi Digital Wilayah dikembangkan untuk meningkatkan transparansi informasi publik di tingkat desa dan kelurahan di seluruh Indonesia.</p>
      <div class="developer-links">
        <a href="https://infodesadigital.id" class="developer-link" target="_blank">Website Resmi</a>
        <a href="https://wa.me/62811361414" class="developer-link" target="_blank">Bantuan Teknis</a>
        <a href="#" class="developer-link">Cek Update</a>
      </div>
    </div>
  </div>`;
}

function listEditor(id, items, fields, rowClass = '', title = '', maxItems = 0) {
  const list = Array.isArray(items) ? items : [];
  const isFull = maxItems > 0 && list.length >= maxItems;
  const limitInfo = maxItems > 0 ? `<span class="list-limit">${list.length}/${maxItems}</span>` : '';
  return `<div class="list-card" data-list="${id}" data-max="${maxItems || ''}">
    <div class="list-head"><strong>${esc(title || 'Daftar Data')}</strong>${limitInfo}<button type="button" class="secondary small" data-add="${id}" ${isFull ? 'disabled' : ''}>Tambah</button></div>
    <div class="rows" id="${id}">
      ${list.map((item, index) => rowHtml(id, item, fields, rowClass, index)).join('')}
    </div>
    ${maxItems > 0 ? `<div class="hint small-hint">Maksimal ${maxItems} item ditampilkan agar layar TV tetap rapi.</div>` : ''}
  </div>`;
}

function rowHtml(listId, item, fields, rowClass, index) {
  if (listId === 'runningTextRows') {
    const text = typeof item === 'string' ? item : String(item?.text || '');
    return `<div class="row running-text-row" data-row="${index}" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; margin-bottom: 6px;">
      <span style="font-weight: 700; font-size: 12px; color: var(--text-muted, #6b7280); min-width: 22px; text-align: center;">#${index + 1}</span>
      <div style="flex: 1; min-width: 0;">
        <input type="text" data-key="text" value="${esc(text)}" placeholder="Tulis teks berjalan yang tampil di bawah layar TV..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 36px; font-size: 12px; font-weight: 500; padding: 2px 10px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
      </div>
      <button type="button" class="secondary" data-remove="${listId}" data-index="${index}" style="height: 36px; padding: 0 10px; font-size: 11px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕</button>
    </div>`;
  }
  if (listId === 'announcementRows') {
    const x = normalizeAnnouncement(item);
    return `<div class="row announcement-row" data-row="${index}">
      ${rowControl('Tanggal Pengumuman', `<div class="date-cell"><input type="date" data-key="dateIso" value="${esc(x.dateIso)}"><button type="button" class="secondary small" data-set-today>Hari Ini</button></div>`)}
      ${rowControl('Judul Pengumuman', `<textarea data-key="title" class="dashboard-textarea dashboard-title-textarea" placeholder="Contoh: Jadwal Pelayanan Desa">${esc(x.title || '')}</textarea>`)}
      ${rowControl('Isi Pengumuman', `<textarea data-key="text" class="dashboard-textarea" placeholder="Tulis isi pengumuman yang akan tampil di layar TV">${esc(x.text || '')}</textarea>`)}
      <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
    </div>`;
  }
  if (listId === 'newsRows') {
    const x = normalizeNews(item);
    const photo = safeLocalImageUrl(x.imageUrl || '') || '/assets/news-default.webp';
    return `<div class="row news-row" data-row="${index}">
      <div class="news-image-admin row-field">
        <label class="row-field-label">Foto</label>
        <input type="hidden" data-key="imageUrl" value="${esc(x.imageUrl || '')}">
        <div class="news-image-preview">
          <img src="${esc(photo)}" alt="${esc(x.imageLabel || 'Foto Berita')}" onerror="this.src='/assets/news-default.webp'">
        </div>
        <div class="news-upload-line">
          <input type="file" accept="image/png,image/jpeg,image/webp" data-news-file id="newsFile-${index}" class="hidden">
          <button type="button" class="primary small" data-action="trigger-news-upload" data-news-index="${index}">Upload Foto</button>
        </div>
      </div>
      <div class="news-main-fields">
        ${rowControl('Tanggal Berita', `<div class="date-cell"><input type="date" data-key="dateIso" value="${esc(x.dateIso)}"><button type="button" class="secondary small" data-set-today>Hari Ini</button></div>`)}
        ${rowControl('Judul & Label Foto', `<div class="grid two compact-grid">${rowControl('', `<textarea data-key="title" class="dashboard-textarea dashboard-title-textarea" placeholder="Judul Berita">${esc(x.title || '')}</textarea>`)} ${rowControl('', `<input data-key="imageLabel" placeholder="Label Foto" value="${esc(x.imageLabel || '')}">`)}</div>`)}
        ${rowControl('Isi Ringkas', `<textarea data-key="text" class="dashboard-textarea" placeholder="Ringkasan berita...">${esc(x.text || '')}</textarea>`)}
      </div>
      <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
    </div>`;
  }
  if (listId === 'officialRows') {
    const x = normalizeOfficialItem(item);
    const photo = safeLocalImageUrl(x.photoUrl || '');
    const regionType = state?.identity?.regionType || 'Desa';
    const fileId = `officialFile-${index}`;
    return `
      <div class="row official-row" data-row="${index}" style="display: flex; gap: 10px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
        <div class="official-image-admin" style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 72px; flex-shrink: 0;">
          <input type="hidden" data-key="photoUrl" value="${esc(photo)}">
          <div class="official-photo-preview" style="width: 68px; height: 88px; border-radius: 6px; overflow: hidden; border: 1.5px solid var(--border-color, #cbd5e1); background: var(--bg-secondary, #f8fafc);">
            <img src="${esc(photo || '/assets/kades-default.webp')}" alt="Foto" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <input id="${esc(fileId)}" class="hidden official-file-input" type="file" accept="image/png,image/jpeg,image/webp" data-official-file>
          <button type="button" class="primary small" data-action="trigger-official-upload" data-official-index="${index}" style="height: 24px; padding: 0 6px; font-size: 9px; font-weight: 700; width: 100%; border-radius: 4px;">📤 Foto</button>
        </div>
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
            <select data-key="enabled" style="height: 26px; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; width: auto;">
              <option value="true" ${x.enabled !== false ? 'selected' : ''}>🟢 Aktif</option>
              <option value="false" ${x.enabled === false ? 'selected' : ''}>⚪ Nonaktif</option>
            </select>
            <button type="button" class="secondary small official-remove-btn" data-remove="${listId}" data-index="${index}" onclick="this.closest('.official-row').remove();" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Aparatur">✕ Hapus</button>
          </div>
          <input data-key="name" placeholder="Nama lengkap & gelar..." value="${esc(x.name)}" style="height: 32px; font-size: 12px; font-weight: 600; padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
          <select data-key="title" style="height: 30px; font-size: 11px; font-weight: 600; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
            ${officialJobTitleOptions(x.title, regionType).map(([value, text]) => `<option value="${esc(value)}" ${String(x.title || '') === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}
          </select>
          <input data-key="message" placeholder="Pesan / slogan singkat..." value="${esc(x.message)}" style="height: 30px; font-size: 11px; padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
        </div>
      </div>
    `;
  }
  return `<div class="row ${rowClass}" data-row="${index}">
    ${fields.map(([key, label]) => {
      const readonly = key === 'percent' ? 'readonly' : '';
      const numeric = key === 'amount' || key === 'percent' ? 'inputmode="numeric"' : '';
      const cls = key === 'amount' ? 'class="money-input"' : '';
      const value = key === 'amount' ? formatMoneyInputValue(item[key]) : item[key];
      if (key === 'text') {
        return rowControl(label, `<textarea class="dashboard-textarea" data-key="${key}" placeholder="${esc(label)}">${esc(item[key] || '')}</textarea>`);
      }
      return rowControl(label, `<input ${cls} data-key="${key}" placeholder="${esc(label)}" value="${esc(value)}" ${numeric} ${readonly}>`);
    }).join('')}
    <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
  </div>`;
}

function bindDynamicButtons() {
  document.querySelectorAll('[data-add]').forEach(btn => btn.onclick = event => {
    event.preventDefault();
    if (!preserveCurrentListDraftRows()) collectCurrentMenu();
    addItem(btn.dataset.add);
    setDashboardDirty(true);
    renderContent();
  });
  document.querySelectorAll('[data-remove]').forEach(btn => btn.onclick = event => {
    event.preventDefault();
    if (!preserveCurrentListDraftRows()) collectCurrentMenu();
    removeItem(btn.dataset.remove, Number(btn.dataset.index));
    setDashboardDirty(true);
    renderContent();
  });
  document.querySelectorAll('[data-set-today]').forEach(btn => btn.onclick = () => {
    const input = btn.closest('.row')?.querySelector('[data-key="dateIso"]');
    if (input) input.value = todayIso();
  });
  document.querySelectorAll('[data-action]').forEach(btn => btn.onclick = () => handleAction(btn.dataset.action, btn));
  initAutoUploadInputs();
  initLeaderPhotoPreview();
  if (activeMenu === 'Sistem & Keamanan') bindVisualThemeControl();
  if (activeMenu === 'Keuangan APBDesa') bindApbAutoCalc();
  if (activeMenu === 'Identitas Desa' || activeMenu === 'Lokasi Wilayah') {
    initRegionSelector().catch(error => {
      console.error('Region selector init error:', error);
      toast('Dropdown wilayah belum bisa dimuat. Input manual tetap bisa dipakai.');
    });
    const regionSelect = document.getElementById('regionType');
    if (regionSelect) {
      regionSelect.onchange = () => {
        const type = regionSelect.value || 'Desa';
        if (state?.identity) state.identity.regionType = type;

        // 1. Disesuaikan otomatis untuk Pimpinan Wilayah (Kepala Desa / Lurah / Wali Nagari / Keuchik / dll)
        const titleSelect = document.getElementById('leaderTitleIdentity');
        if (titleSelect) {
          const current = titleSelect.value;
          const options = leaderTitleOptions(current, type);
          titleSelect.innerHTML = options.map(opt => `<option value="${esc(opt[0])}" ${opt[0] === current ? 'selected' : ''}>${esc(opt[1])}</option>`).join('');
          if (!current || isGenericLeaderTitle(current)) {
            const newLeaderTitle = defaultLeaderTitle(type);
            titleSelect.value = newLeaderTitle;
            if (state?.identity) state.identity.leaderTitle = newLeaderTitle;
          }
        }

        // 2. Disesuaikan otomatis untuk Header Popup Aparatur
        if (state?.officialPopup) {
          if (!state.officialPopup.title || isDefaultOrGenericOfficialTitle(state.officialPopup.title)) {
            state.officialPopup.title = defaultOfficialPopupTitle(type);
            const officialTitleSelect = document.getElementById('officialPopupTitle');
            if (officialTitleSelect) {
              const optHtml = officialPopupTitleOptions(state.officialPopup.title, type);
              officialTitleSelect.innerHTML = optHtml.map(opt => `<option value="${esc(opt[0])}" ${opt[0] === state.officialPopup.title ? 'selected' : ''}>${esc(opt[1])}</option>`).join('');
              officialTitleSelect.value = state.officialPopup.title;
            }
          }

          // 3. Disesuaikan otomatis untuk Jabatan Aparatur / Petugas
          if (Array.isArray(state.officialPopup.items)) {
            state.officialPopup.items.forEach(item => {
              if (!item.title || isGenericOfficialJobTitle(item.title)) {
                item.title = defaultOfficialJobTitle(type);
              }
            });
          }
        }

        if (activeMenu === 'Identitas Desa' || activeMenu === 'Pesan & Foto Aparatur') {
          renderContent();
        }
      };
    }
  }
}

function maxItemsForList(listId) {
  if (listId === 'programRows') return MAX_PROGRAM_ROWS;
  if (listId === 'potensiRows') return MAX_POTENSI_ROWS;
  if (listId === 'serviceRows') return MAX_SERVICE_ROWS;
  if (listId === 'officialRows') return MAX_OFFICIAL_ROWS;
  return 0;
}

function addItem(listId) {
  const maxItems = maxItemsForList(listId);
  const existingPath = {
    programRows: 'programs',
    potensiRows: 'potensi',
    serviceRows: 'services',
    officialRows: 'officialPopup.items'
  }[listId];
  if (maxItems > 0 && existingPath) {
    const current = getPath(existingPath);
    if (Array.isArray(current) && current.length >= maxItems) {
      toast(`Maksimal ${maxItems} item untuk menu ini.`);
      return;
    }
  }
  const map = {
    profileRows: ['profileStats', { label: '', value: '', suffix: '' }],
    incomeRows: ['apbdesa.incomes', { label: '', amount: 0 }],
    expenseRows: ['apbdesa.expenses', { category: '', amount: 0 }],
    announcementRows: ['announcements', normalizeAnnouncement({ title: '', text: '', dateIso: todayIso() })],
    newsRows: ['news', normalizeNews({ title: '', text: '', dateIso: todayIso(), imageLabel: '', imageUrl: '' })],
    programRows: ['programs', { title: '', text: '' }],
    potensiRows: ['potensi', { title: '', text: '' }],
    serviceRows: ['services', { title: '' }],
    runningTextRows: ['footer.runningTexts', ''],
    officialRows: ['officialPopup.items', { enabled: true, name: '', title: defaultOfficialJobTitle(state?.identity?.regionType || 'Desa'), message: '', photoUrl: '' }]
  }[listId];
  if (!map) return;
  getPath(map[0]).push(map[1]);
}

function removeItem(listId, index) {
  const map = {
    incomeRows: 'apbdesa.incomes', expenseRows: 'apbdesa.expenses',
    announcementRows: 'announcements', newsRows: 'news', programRows: 'programs', potensiRows: 'potensi', serviceRows: 'services',
    runningTextRows: 'footer.runningTexts',
    officialRows: 'officialPopup.items'
  }[listId];
  const arr = getPath(map);
  arr.splice(index, 1);
}

function getPath(path) {
  const parts = path.split('.');
  let node = state;
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (i === parts.length - 1) {
      if (!Array.isArray(node[part])) node[part] = [];
      return node[part];
    }
    if (!node[part] || typeof node[part] !== 'object') node[part] = {};
    node = node[part];
  }
  return node;
}

function collectCurrentMenu() {
  if (!state) return;
  switch (activeMenu) {
    case 'Lokasi Wilayah':
    case 'Identitas Desa': {
      const previousIdentity = state.identity || {};
      const provincePick = selectedRegionOption('provinceCode');
      const regencyPick = selectedRegionOption('regencyCode');
      const districtPick = selectedRegionOption('districtCode');
      const villagePick = selectedRegionOption('villageCode');

      const provinceName = provincePick.code ? provincePick.name : (previousIdentity.province || '');
      const regencyName = regencyPick.name || val('regencyManual') || (previousIdentity.regency || '');
      const districtName = districtPick.name || val('districtManual') || (previousIdentity.district || '');
      const villageName = villagePick.name || val('villageManual') || (previousIdentity.villageName || '');
      const regionCode = villagePick.code || val('villageCode') || (previousIdentity.villageCode || '');

      state.identity = {
        ...previousIdentity,
        villageName,
        regionName: villageName,
        regionType: (activeMenu === 'Identitas Desa' ? val('regionType') : previousIdentity.regionType) || inferRegionTypeFromName(villageName, previousIdentity.regionType || 'Desa'),
        provinceCode: provincePick.code || previousIdentity.provinceCode || '',
        province: provinceName,
        regencyCode: regencyPick.code || previousIdentity.regencyCode || '',
        regency: regencyName,
        cityCode: regencyPick.code || previousIdentity.regencyCode || '',
        city: regencyName,
        districtCode: districtPick.code || previousIdentity.districtCode || '',
        district: districtName,
        villageCode: regionCode,
        regionCode,
        leaderName: (activeMenu === 'Identitas Desa' ? val('leaderNameIdentity').trim() : (previousIdentity.leaderName || '')),
        leaderTitle: (activeMenu === 'Identitas Desa' ? val('leaderTitleIdentity').trim() : (previousIdentity.leaderTitle || '')),
        logoText: (activeMenu === 'Identitas Desa' ? val('logoText') : (previousIdentity.logoText || '')),
        slogan: (activeMenu === 'Identitas Desa' ? val('slogan') : (previousIdentity.slogan || '')),
        subtitle: (activeMenu === 'Identitas Desa' ? val('subtitle') : (previousIdentity.subtitle || ''))
      };
      if (activeMenu === 'Identitas Desa') {
        state.profileStats = normalizeProfileRows(collectRows('profileRows'));
      }
      if (Array.isArray(state.profile)) delete state.profile;
      syncRelatedState();
      break;
    }
    case 'Keuangan APBDesa':
      state.apbdesa = state.apbdesa || {};
      state.apbdesa.year = val('apbYearInput');
      state.apbdesa.source = val('apbSourceInput');
      state.apbdesa.incomes = collectRows('incomeRows').map(x => ({ label: x.label, amount: numVal(x.amount) }));
      state.apbdesa.expenses = collectRows('expenseRows').map(x => ({ category: x.category, amount: numVal(x.amount) }));
      calculateApb(state.apbdesa);
      break;
    case 'Pengumuman':
      state.announcements = collectRows('announcementRows').map(normalizeAnnouncement);
      break;
    case 'Broadcast Masjid':
      state.jwsBroadcast = state.jwsBroadcast || {};
      state.jwsBroadcast.mode = $('jwsModeInput') ? $('jwsModeInput').value : 'single';
      state.jwsBroadcast.targets = state.jwsBroadcast.mode === 'all' ? 'ALL' : val('jwsTargetsInput').trim();
      state.jwsBroadcast.youtubeUrl = val('jwsYouTubeUrlInput').trim();
      state.jwsBroadcast.durationSeconds = intVal('jwsDurationSecondsInput') || 45;
      state.jwsBroadcast.popupDelay = intVal('jwsPopupDelayInput') || 60;
      state.jwsBroadcast.timeRanges = collectJwsTimeRanges();
      break;
    case 'Berita & Kegiatan':
      state.news = collectRows('newsRows').map(normalizeNews);
      break;
    case 'Program Unggulan': state.programs = collectRows('programRows').slice(0, MAX_PROGRAM_ROWS); break;
    case 'Potensi Desa': {
      state.potensi = collectRows('potensiRows').slice(0, MAX_POTENSI_ROWS);
      const sourceType = val('videoPromoSourceType') || 'youtube';
      const ytUrl = val('videoPromoYouTubeInput').trim();
      const localUrl = val('videoPromoUrlInput').trim();
      const finalVideoUrl = sourceType === 'youtube' ? ytUrl : localUrl;
      state.videoPromo = {
        enabled: val('videoPromoEnabled') === 'true',
        title: val('videoPromoTitle').trim(),
        muted: val('videoPromoMuted') === 'true',
        apbDurationSeconds: Math.max(10, Math.min(300, intVal('videoPromoApbDuration') || 60)),
        sourceType: sourceType,
        videoUrl: finalVideoUrl
      };
      break;
    }
    case 'Layanan Desa': state.services = collectRows('serviceRows').slice(0, MAX_SERVICE_ROWS); break;
    case 'Kontak Kami': {
      const previousContact = state.contact || {};
      const phoneWhatsapp = val('phoneWhatsapp');
      state.contact = {
        phone: '',
        mobile: phoneWhatsapp,
        email: val('email'),
        website: val('website'),
        socialMedia: val('socialMedia'),
        address: previousContact.address || '',
        qrValue: val('qrValueInput').trim(),
        qrText: previousContact.qrText || 'Scan QR Code'
      };
      break;
    }
    case 'Teks Berjalan': {
      const runningTexts = collectFooterRunningTexts();
      const display = ensureDisplaySettings();
      display.runningTextBatchSize = runningTextBatchSizeValue(val('runningTextBatchSize') || display.runningTextBatchSize || 8);
      display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(val('runningTextSpeedSeconds') || display.runningTextSpeedSeconds || 45);
      state.footer = {
        title: val('footerTitleInput') || 'INFORMASI',
        runningText: runningTexts.join(' • '),
        runningTexts
      };
      break;
    }
    case 'Pesan & Foto Aparatur': {
      const leaderShowMs = secondsValToMs('leaderShowMs', 0, 0);
      const leaderCyclePauseMs = secondsValToMs('leaderCyclePauseMs', 0, 0);
      const leaderIntervalMs = (leaderShowMs > 0 || leaderCyclePauseMs > 0) ? (leaderShowMs + leaderCyclePauseMs) : 0;
      const identity = state.identity || (state.identity = {});
      const previousPopup = state.leaderPopup || {};
      const leaderName = normalizeLeaderText(identity.leaderName);
      const leaderTitle = normalizeLeaderText(identity.leaderTitle) || (leaderName ? (defaultLeaderTitle(identity.regionType || 'Desa') || 'Pimpinan Wilayah') : '');
      state.leaderPopup = {
        enabled: val('leaderPopupEnabled') === 'true',
        name: leaderName,
        title: leaderTitle,
        message: val('leaderMessage'),
        photoUrl: safeLocalImageUrl(previousPopup.photoUrl || val('leaderPhotoUrl')) || '/assets/kades-default.webp',
        position: leaderPositionValue(val('leaderPosition')),
        showMs: leaderShowMs,
        cyclePauseMs: leaderCyclePauseMs,
        intervalMs: leaderIntervalMs
      };

      const official = state.officialPopup || (state.officialPopup = {});
      state.officialPopup = {
        ...official,
        enabled: val('officialPopupEnabled') === 'true',
        title: val('officialPopupTitle'),
        showMs: secondsValToMs('officialShowMs', 0, 0),
        intervalMs: secondsValToMs('officialIntervalMs', 0, 0),
        cyclePauseMs: secondsValToMs('officialCyclePauseMs', 0, 0),
        position: leaderPositionValue(val('officialPosition') || 'right'),
        items: collectOfficialRowsForEditor()
      };
      syncRelatedState();
      break;
    }
    case 'Cuaca & Gempa':
      state.bmkg = {
        ...(state.bmkg || {}),
        enabled: val('bmkgEnabled') === 'true',
        adm4: isFilledAdm4(getIdentityAdm4Code()) ? getIdentityAdm4Code() : normalizeAdm4Input(val('bmkgAdm4')),
        intervalMinutes: Math.max(1, intVal('bmkgIntervalMinutes') || 1),
        weatherEnabled: val('bmkgWeatherEnabled') === 'true',
        warningEnabled: val('bmkgWarningEnabled') === 'true',
        warningMode: normalizeBmkgWarningMode(val('bmkgWarningMode') || 'local'),
        warningKeyword: ($('bmkgWarningKeyword') ? val('bmkgWarningKeyword').trim() : ''),
        earthquakeMode: normalizeBmkgEarthquakeMode(val('bmkgEarthquakeMode') || 'realtime'),
        earthquakeUrl: bmkgEarthquakeModeUrl(val('bmkgEarthquakeMode') || 'realtime')
      };
      state.earthquakePopup = {
        ...(state.earthquakePopup || {}),
        enabled: val('earthquakePopupEnabled') === 'true',
        minMagnitude: Math.max(0, Number(val('earthquakeMinMagnitude') || 5)),
        showFelt: val('earthquakeShowFelt') === 'true',
        maxDistanceKm: Math.max(1, intVal('earthquakeMaxDistanceKm') || 500),
        showTsunami: val('earthquakeShowTsunami') === 'true',
        maxAgeHours: Math.max(1, intVal('earthquakeMaxAgeHours') || 6),
        showMs: secondsValToMs('earthquakeShowMs', 30000, 7000)
      };
      break;
    case 'Sistem & Keamanan': {
      state.system = { ...(state.system || {}), deviceName: val('deviceName'), adminPin: val('adminPin') };
      collectSlideIntervalIfVisible();
      const display = ensureDisplaySettings();
      const theme = selectedVisualTheme();
      display.ipQrPopupMs = secondsValToMs('ipQrPopupMs', 30000, 5000);
      display.motionMode = ['normal', 'lite', 'off'].includes(val('motionMode')) ? val('motionMode') : 'normal';
      display.visualTheme = ['premium_green_gold', 'default_clean', 'red_white'].includes(theme) ? theme : 'premium_green_gold';
      display.visualThemeName = visualThemeName(display.visualTheme);
      collectTimeCorrectionInput();
      break;
    }
  }
}

function collectRows(id) {
  const wrap = $(id);
  if (!wrap) return [];
  return [...wrap.querySelectorAll('.row')].map(row => {
    const item = {};
    row.querySelectorAll('[data-key]').forEach(input => {
      const key = input.dataset.key;
      item[key] = key === 'amount' || key === 'percent' ? numVal(input.value) : input.value;
    });
    return item;
  });
}

/* APBDesa dashboard helpers moved to dashboard-apb.js. */

async function uploadLogoFile() {
  const input = $('logoUpload');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih file logo lebih dulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format logo harus PNG, JPG, atau WEBP.');
  if (file.size > 1536 * 1024) throw new Error('Ukuran logo maksimal 1.5 MB. Kompres file dulu.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca file logo.');
  const json = await api('/api/upload-logo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Logo wilayah');
  mergeUploadedServerState(json);
  if (!state.identity) state.identity = {};
  state.identity.logoImage = safeUrl;
  if ($('logoImage')) $('logoImage').value = safeUrl;
  setPreviewImageSrc('logoPreview', safeUrl);
  toast('Logo berhasil diupload, tersimpan, dan diterapkan ke state.');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function readFileAsDataUrl(file, errorMessage) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(errorMessage || 'Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

function safeLocalImageUrl(url) {
  const text = String(url || '').trim();
  if (/^\/user-assets\/[A-Za-z0-9._-]+(\?v=\d+)?$/.test(text)) return text;
  if (/^\/assets\/[A-Za-z0-9._\/-]+$/.test(text)) return text;
  return '';
}

async function verifyLocalImageReadable(url, label = 'gambar') {
  const safeUrl = safeLocalImageUrl(url);
  if (!safeUrl) throw new Error(`Path ${label} tidak valid.`);
  let lastStatus = '';
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const sep = safeUrl.includes('?') ? '&' : '?';
      const probeUrl = `${safeUrl}${sep}_probe=${Date.now()}_${attempt}`;
      const response = await fetch(probeUrl, { cache: 'no-store' });
      if (response.ok) return safeUrl;
      lastStatus = `${response.status}`;
    } catch (error) {
      lastStatus = error?.message || 'fetch gagal';
    }
    await sleep(180 + attempt * 120);
  }
  throw new Error(`${label} sudah diupload tetapi belum bisa dibaca dari server lokal${lastStatus ? ` (${lastStatus})` : ''}.`);
}

function setPreviewImageSrc(elementId, url) {
  const img = $(elementId);
  if (!img) return;
  img.removeAttribute('src');
  requestAnimationFrame(() => { img.src = url; });
}

function mergeUploadedServerState(json) {
  if (!json || !json.state) return;
  if (json.state.identity?.logoImage && state?.identity) state.identity.logoImage = json.state.identity.logoImage;
  if (json.state.leaderPopup?.photoUrl && state?.leaderPopup) state.leaderPopup.photoUrl = json.state.leaderPopup.photoUrl;
}

async function persistCurrentStateSilently() {
  collectCurrentMenu();
  syncRelatedState();
  validatePinUnlockBeforeSave();
  ensureDisplaySettings();
  calculateApb(state.apbdesa || {});
  const json = await api('/api/save-all', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state)
  });
  state = json.state;
  return state;
}

function initAutoUploadInputs() {
  const logo = $('logoUpload');
  if (logo) {
    logo.onchange = () => {
      if (logo.files?.length > 0) uploadLogoFile().catch(e => toast(e.message));
    };
  }

  const leader = $('leaderPhotoUpload');
  if (leader) {
    leader.onchange = () => {
      if (leader.files?.length > 0) uploadLeaderPhotoFile().catch(e => toast(e.message));
    };
  }

  document.querySelectorAll('[data-news-file]').forEach(input => {
    input.onchange = () => {
      const row = input.closest('.row');
      const btn = row?.querySelector('[data-action="trigger-news-upload"]');
      if (btn && input.files?.length > 0) uploadNewsImageFile(btn).catch(e => toast(e.message));
    };
  });

  document.querySelectorAll('[data-official-file]').forEach(input => {
    input.onchange = () => {
      const file = input.files?.[0];
      const row = input.closest('.row');
      const btn = row?.querySelector('[data-action="trigger-official-upload"]');

      const img = row?.querySelector('.official-photo-preview img');
      if (file && img && /^image\//.test(file.type || '')) {
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(objectUrl);
        img.src = objectUrl;
      }

      if (btn && file) uploadOfficialPhotoFile(btn).catch(e => toast(e.message));
    };
  });
}

function setNewsRowImage(button, url) {
  const row = button?.closest('.row');
  if (!row) return;
  const safeUrl = safeLocalImageUrl(url);
  const imageUrlInput = row.querySelector('[data-key="imageUrl"]');
  if (imageUrlInput) imageUrlInput.value = safeUrl;
  const img = row.querySelector('.news-image-preview img');
  if (img) img.src = safeUrl || '/assets/news-default.webp';
  collectCurrentMenu();
}

async function uploadNewsImageFile(button) {
  const row = button?.closest('.row');
  const input = row?.querySelector('[data-news-file]');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih foto berita lebih dulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 3 * 1024 * 1024) throw new Error('Ukuran foto berita maksimal 3 MB. Kompres file dulu.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto berita.');
  const json = await api('/api/upload-news-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const labelInput = row.querySelector('[data-key="imageLabel"]');
  if (labelInput && !labelInput.value.trim()) {
    labelInput.value = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Foto Berita';
  }
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto berita');
  setNewsRowImage(button, safeUrl);
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto berita diupload dan otomatis tersimpan.');
}

async function removeNewsImage(button) {
  setNewsRowImage(button, '');
  const input = button?.closest('.row')?.querySelector('[data-news-file]');
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto berita dihapus dan otomatis tersimpan.');
}

function setOfficialRowPhoto(button, url) {
  const row = button?.closest('.row');
  if (!row) throw new Error('Baris aparatur tidak ditemukan.');
  const safeUrl = safeLocalImageUrl(url);
  const input = row.querySelector('[data-key="photoUrl"]');
  if (input) input.value = safeUrl;
  const img = row.querySelector('.official-photo-preview img');
  if (img) img.src = safeUrl || '/assets/kades-default.webp';
  const fileName = row.querySelector('.official-file-name');
  if (fileName) fileName.textContent = safeUrl ? 'Foto tersimpan lokal' : 'Belum ada file baru';
}

async function uploadOfficialPhotoFile(button) {
  const row = button?.closest('.row');
  const input = row?.querySelector('[data-official-file]');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih foto aparatur terlebih dahulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB. File akan dikompres otomatis ke WEBP.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto aparatur.');
  const json = await api('/api/upload-official-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto aparatur');
  setOfficialRowPhoto(button, safeUrl);
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast(`Foto aparatur berhasil dikompres ke format WEBP dan tersimpan (${json.bytes ? Math.ceil(json.bytes / 1024) + ' KB' : 'WEBP'}).`);
}

async function removeOfficialPhoto(button) {
  setOfficialRowPhoto(button, '');
  const input = button?.closest('.row')?.querySelector('[data-official-file]');
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto aparatur berhasil dihapus dan tersimpan.');
}

function initLeaderPhotoPreview() {
  const img = $('leaderPhotoPreview');
  if (!img) return;
  const url = safeLocalImageUrl($('leaderPhotoUrl')?.value || img.getAttribute('src') || '') || '/assets/kades-default.webp';
  img.src = url;
}

function setLeaderPhotoUrl(url) {
  const safeUrl = safeLocalImageUrl(url) || '/assets/kades-default.webp';
  if (!state.leaderPopup) state.leaderPopup = {};
  state.leaderPopup.photoUrl = safeUrl;
  if ($('leaderPhotoUrl')) $('leaderPhotoUrl').value = safeUrl;
  if ($('leaderPhotoPreview')) $('leaderPhotoPreview').src = safeUrl;
}

async function uploadLeaderPhotoFile() {
  const input = $('leaderPhotoUpload');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih foto pimpinan terlebih dahulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB. File akan dikompres otomatis ke WEBP.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto pimpinan.');
  const json = await api('/api/upload-leader-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto pimpinan');
  mergeUploadedServerState(json);
  setLeaderPhotoUrl(safeUrl);
  toast(`Foto pimpinan berhasil dikompres ke format WEBP dan diterapkan (${json.bytes ? Math.ceil(json.bytes / 1024) + ' KB' : 'WEBP'}).`);
}

function resetLeaderPhoto() {
  setLeaderPhotoUrl('/assets/kades-default.webp');
  const input = $('leaderPhotoUpload');
  if (input) input.value = '';
  toast('Foto bawaan dipilih. Silakan klik Simpan Semua.');
}

async function saveAll() {
  collectCurrentMenu();
  syncRelatedState();
  validatePinUnlockBeforeSave();
  ensureDisplaySettings();
  calculateApb(state.apbdesa || {});
  const json = await api('/api/save-all', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state)
  });
  state = json.state;
  renderContent();
  toast('Semua data tersimpan. Tampilan papan akan update otomatis.');
}

async function saveCurrentStateForBmkgAction() {
  collectCurrentMenu();
  syncRelatedState();
  ensureDisplaySettings();
  calculateApb(state.apbdesa || {});
  const json = await api('/api/save-all', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state)
  });
  state = json.state;
  return state;
}

function bmkgActionBody(extra = {}) {
  const bmkg = state?.bmkg || {};
  return JSON.stringify({ adm4: isFilledAdm4(getIdentityAdm4Code()) ? getIdentityAdm4Code() : normalizeAdm4Input(bmkg.adm4 || val('bmkgAdm4') || '0'), ...extra });
}

function bmkgPopupDurationFromInput() {
  const current = Number(state?.earthquakePopup?.showMs || 30000);
  const raw = $('earthquakeShowMs') ? val('earthquakeShowMs') : '';
  if (String(raw || '').trim()) return secondsValToMs('earthquakeShowMs', 30000, 7000);
  return Math.max(7000, Number.isFinite(current) && current > 0 ? current : 30000);
}

async function downloadBackupFile(downloadUrl, fileName = 'desa-backup.zip') {
  const response = await fetch(downloadUrl, { cache: 'no-store' });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || 'Download backup gagal.');
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName || 'desa-backup.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

async function handleAction(action, sourceButton = null) {
  try {
    if (action === 'refresh-dashboard') {
      await loadInitial();
      toast('Dashboard dimuat ulang.');
      return;
    }
    if (action !== 'restore-file') collectCurrentMenu();
    if (action === 'trigger-logo-upload') {
      $('logoUpload')?.click();
      return;
    }
    if (action === 'trigger-leader-photo-upload') {
      $('leaderPhotoUpload')?.click();
      return;
    }
    if (action === 'trigger-news-upload') {
      sourceButton?.closest('.row')?.querySelector('[data-news-file]')?.click();
      return;
    }
    if (action === 'trigger-official-upload') {
      sourceButton?.closest('.row')?.querySelector('[data-official-file]')?.click();
      return;
    }
    if (action === 'trigger-video-upload') {
      const fileInput = $('videoFileInput');
      if (fileInput) {
        fileInput.onchange = () => {
          const file = fileInput.files[0];
          if (!file) return;
          if (file.size > 500 * 1024 * 1024) {
            toast('Ukuran file video terlalu besar. Maksimal 500 MB.');
            return;
          }

          toast('Mulai mengunggah file video... Mohon tunggu...');
          const xhr = new XMLHttpRequest();
          const url = '/api/upload-video?fileName=' + encodeURIComponent(file.name);
          xhr.open('POST', url, true);
          if (file.type) xhr.setRequestHeader('Content-Type', file.type);
          if (adminToken) {
            xhr.setRequestHeader('X-Admin-Token', adminToken);
            xhr.setRequestHeader('X-Desa-Token', adminToken);
            xhr.setRequestHeader('Authorization', 'Bearer ' + adminToken);
          }

          xhr.upload.onprogress = event => {
            if (event.lengthComputable) {
              const percent = Math.round((event.loaded / event.total) * 100);
              toast(`Mengunggah video: ${percent}%...`);
            }
          };

          xhr.onload = () => {
            try {
              const result = JSON.parse(xhr.responseText || '{}');
              if (xhr.status === 200 && result.ok) {
                if (result.state) state = result.state;
                toast('Video berhasil diunggah!');
                renderPotensi();
              } else {
                toast('Gagal unggah video: ' + (result.error || result.message || `HTTP ${xhr.status}`));
              }
            } catch (err) {
              toast('Gagal memproses respon server: ' + err.message);
            }
          };

          xhr.onerror = () => {
            toast('Koneksi terputus saat mengunggah video. Pastikan Wi-Fi/LAN lancar.');
          };

          xhr.ontimeout = () => {
            toast('Pengunggahan video mengalami timeout. Gunakan file lebih kecil.');
          };

          xhr.timeout = 180000;
          xhr.send(file);
        };
        fileInput.click();
      }
      return;
    }
    const isBmkgAction = action.startsWith('sync-bmkg') || action === 'test-weather-alert-popup' || action === 'test-earthquake-popup' || action === 'clear-temporary-popups' || action === 'clear-earthquake-test';
    if (isBmkgAction) await saveCurrentStateForBmkgAction();
    if (action === 'sync-time-from-admin') {
      const response = await fetch('/api/status', { cache: 'no-store' });
      const status = await response.json();
      const serverMs = Number(status?.deviceEpochMs || 0);
      if (!serverMs) throw new Error('Waktu perangkat server belum bisa dibaca.');
      const offsetMs = Math.max(-86400000, Math.min(86400000, Math.round((Date.now() - serverMs) / 1000) * 1000));
      const clock = clockSettings();
      clock.timeCorrectionMs = offsetMs;
      clock.timeCorrectionSource = 'admin-browser';
      clock.timeCorrectionUpdatedAt = Date.now();
      if ($('timeCorrectionSeconds')) $('timeCorrectionSeconds').value = timeCorrectionSecondsValue(offsetMs);
      await persistCurrentStateSilently();
      renderContent();
      await refreshStatus();
      setDashboardDirty(false);
      toast(`Koreksi waktu disimpan: ${formatTimeCorrection(offsetMs)}.`);
      return;
    }
    if (action === 'reset-time-correction') {
      const clock = clockSettings();
      clock.timeCorrectionMs = 0;
      clock.timeCorrectionSource = 'none';
      clock.timeCorrectionUpdatedAt = Date.now();
      if ($('timeCorrectionSeconds')) $('timeCorrectionSeconds').value = '0';
      await persistCurrentStateSilently();
      renderContent();
      await refreshStatus();
      setDashboardDirty(false);
      toast('Koreksi waktu direset. Layar TV kembali mengikuti jam Android/TV.');
      return;
    }
    if (action === 'send-jws-broadcast') {
      collectCurrentMenu();
      const payload = buildJwsBroadcastPayload(true);
      if (!payload.url || !/^https?:\/\//i.test(payload.url)) throw new Error('URL Apps Script belum valid.');
      if (!payload.token) throw new Error('Token kirim wajib diisi.');
      if (!payload.message.trim()) throw new Error('Isi pengumuman wajib diisi.');
      if (val('jwsBroadcastImageUrl').trim() && !payload.imageUrl) throw new Error('URL foto broadcast harus diawali http:// atau https://');
      await persistCurrentStateSilently();
      const json = await api('/api/jws-broadcast-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      toast(json.message || 'Broadcast berhasil dikirim ke JWS.');
      return;
    }
    if (action === 'stop-jws-broadcast') {
      collectCurrentMenu();
      const payload = buildJwsBroadcastPayload(false);
      if (!payload.url || !/^https?:\/\//i.test(payload.url)) throw new Error('URL Apps Script belum valid.');
      if (!payload.token) throw new Error('Token kirim wajib diisi.');
      await persistCurrentStateSilently();
      const json = await api('/api/jws-broadcast-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      toast(json.message || 'Broadcast JWS dimatikan.');
      return;
    }
    if (action === 'reset-logo') {
      if (!state.identity) state.identity = {};
      state.identity.logoImage = '/assets/logo-default.svg';
      if ($('logoImage')) $('logoImage').value = '/assets/logo-default.svg';
      if ($('logoPreview')) $('logoPreview').src = '/assets/logo-default.svg';
      setDashboardDirty(true);
      toast('Logo default dipilih. Tekan Simpan Semua.');
    }
    if (action === 'refresh-health') {
      await refreshStatus();
      toast('Kesehatan sistem diperbarui.');
    }
    if (action === 'clear-cache') {
      if (!confirm('Bersihkan cache aman? Data BMKG terakhir dan foto yang masih dipakai tidak akan dihapus. Foto upload lama yang tidak lagi terpakai akan dibersihkan.')) return;
      const json = await api('/api/clear-cache', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      await refreshStatus();
      toast(json.message || 'Cache aman dibersihkan.');
    }
    if (action === 'refresh-display') {
      const json = await api('/api/refresh-display', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      toast(json.message || 'Perintah segarkan tampilan TV dikirim.');
    }
    if (action === 'reload-display') {
      if (!confirm('Muat ulang layar TV? Gunakan hanya jika tampilan TV macet atau belum sinkron.')) return;
      const json = await api('/api/reload-display', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      toast(json.message || 'Perintah muat ulang layar TV dikirim.');
    }
    if (action === 'reset-default') {
      if (!confirm('Reset default akan mengembalikan pengaturan awal dan menghapus data menu serta foto upload.\n\nCatatan: Daftar LAYANAN DESA tidak akan dihapus agar tidak perlu input ulang.\n\nLanjutkan reset?')) return;
      const json = await api('/api/reset-default', { method: 'POST' });
      state = json.state;
      renderContent();
      setDashboardDirty(false);
      toast('Reset default selesai. Daftar Layanan Desa tetap dipertahankan.');
    }
    if (action === 'backup') {
      const json = await api('/api/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      if (json.downloadUrl) await downloadBackupFile(json.downloadUrl, json.fileName || 'desa-backup.zip');
      toast(json.message || 'Backup lokal dibuat.');
    }
    if (action === 'restore-file') {
      const file = $('restoreFile')?.files?.[0];
      if (!file) throw new Error('Pilih file backup lebih dulu.');
      const isZip = /\.zip$/i.test(file.name) || /zip/i.test(file.type || '');
      const body = isZip
        ? JSON.stringify({ fileName: file.name, mime: file.type || 'application/zip', dataUrl: await readFileAsDataUrl(file, 'Gagal membaca file backup.') })
        : await file.text();
      const json = await api('/api/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      state = json.state;
      renderContent();
      setDashboardDirty(false);
      toast('Restore backup berhasil.');
    }
    if (action === 'open-display-screen') {
      openDisplayScreen();
      toast('Layar Utama dibuka. Popup BMKG tampil di tab/window tersebut, bukan di dashboard.');
    }
    if (action === 'sync-bmkg-all') {
      const json = await api('/api/sync-bmkg-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Data BMKG berhasil diambil.');
    }
    if (action === 'sync-bmkg-weather') {
      const json = await api('/api/sync-bmkg-weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Cuaca BMKG berhasil diambil.');
    }
    if (action === 'sync-bmkg-alert') {
      const json = await api('/api/sync-bmkg-alert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Peringatan BMKG berhasil diambil.');
    }
    if (action === 'sync-bmkg-earthquake-now') {
      const json = await api('/api/sync-bmkg-earthquake-now', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody({ durationMs: bmkgPopupDurationFromInput() }) });
      state = json.state;
      renderContent();
      toast(appendDisplayHint(json.message || 'Data gempa terbaru BMKG diambil. Popup dikirim ke layar utama.'));
    }
    if (action === 'sync-bmkg-earthquake') {
      const json = await api('/api/sync-bmkg-earthquake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Gempa BMKG berhasil diambil.');
    }
    if (action === 'test-weather-alert-popup') {
      const json = await api('/api/test-weather-alert-popup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody({ durationMs: bmkgPopupDurationFromInput() }) });
      state = json.state;
      renderContent();
      toast(appendDisplayHint(json.message || 'Popup cuaca tes aktif sesuai durasi popup.'));
    }
    if (action === 'test-earthquake-popup') {
      const json = await api('/api/test-earthquake-popup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody({ durationMs: bmkgPopupDurationFromInput() }) });
      state = json.state;
      renderContent();
      toast(appendDisplayHint(json.message || 'Popup gempa tes aktif sesuai durasi popup.'));
    }
    if (action === 'clear-earthquake-test') {
      const json = await api('/api/clear-earthquake-test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Tes popup gempa dimatikan.');
    }
    if (action === 'clear-temporary-popups') {
      const json = await api('/api/clear-temporary-popups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Popup sementara dimatikan.');
    }
    if (action === 'upload-update-apk') {
      await uploadUpdateApkFile();
      return;
    }
    if (action === 'check-online-update') {
      await checkOnlineAppUpdate();
      return;
    }
    if (action === 'install-online-update') {
      await installOnlineAppUpdate();
      return;
    }
    if (action === 'install-pending-apk') {
      await installPendingAppUpdate();
      return;
    }
    await refreshStatus();
  } catch (error) {
    toast(error.message || 'Terjadi kesalahan.');
  }
}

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
initMobileNavigation();
setInterval(refreshStatus, 5000);
refreshStatus();
if (adminToken) {
  hideLogin();
  loadInitial().catch(() => showLogin('Login ulang diperlukan.'));
} else {
  showLogin();
}

