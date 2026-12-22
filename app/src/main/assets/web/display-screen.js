window.__INFODESA_QR_MODE__ = 'local-library';
const BASE_W = 1920;
const BASE_H = 1080;
const rupiah = new Intl.NumberFormat('id-ID');
const colors = ['#d00000', '#f28c00', '#2f87c7', '#58a942', '#704aa8', '#c9408f', '#2d9d8f'];
let state = null;
const MAX_DISPLAY_PROGRAMS = 4;
const MAX_DISPLAY_SERVICES = 6;
let refreshTimer = null;
let refreshTimerMs = 0;
let stateFailCount = 0;
let statePollInFlight = false;
let lastStateHash = '';
let lastDisplayCommandSeq = Number(localStorage.getItem('infodesa_display_command_seq') || '0') || 0;
let nextStatusFetchAt = 0;
let slideTimer = null;
let slideTimerMs = 1500;
let lastNewsSlideKey = '';
let lastAnnouncementSlideKey = '';
let lastProgramsRenderKey = '';
let leaderPopupTimer = null;
let officialPopupTimer = null;
let officialPopupCycleStartedAt = 0;
let officialPopupRuntimeConfigKey = '';
let lastLeaderPopupKey = '';
let lastOfficialPopupKey = '';
let lastStatusPayload = null;
let lastRunningTextRenderKey = '';
let runningTextMetricTimer = null;
let ipQrPopupTimer = null;
let bmkgPopupMonitorTimer = null;
let bmkgLokasiDesa = null;
let lastBmkgEarthquakeEventId = '';
let lastBmkgEarthquakeHideTimer = null;
let lastIpQrValue = '';
const STATUS_REFRESH_MS = 15000;
const STATE_BACKOFF_MAX_MS = 20000;
const DEFAULT_RUNNING_TEXT_BATCH_ROTATE_MS = 45000;
const DEFAULT_RUNNING_TEXT_BATCH_SIZE = 8;
const DEFAULT_RUNNING_TEXT_SPEED_SECONDS = 45;
function formatIsoLong(iso, locale = 'id-ID') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return '';
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
  } catch (_) {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
  }
}

function dateBoxParts(item) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(item?.dateIso || ''))) {
    const [year, month, day] = item.dateIso.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'UTC' }).format(date);
    return { day: two(day), month: monthName.toUpperCase(), year: String(year) };
  }
  return { day: item?.day || '', month: item?.month || '', year: item?.year || '' };
}

function resizeStage() {
  const stage = (typeof $ === 'function' ? $('stage') : document.getElementById('stage'));
  if (!stage) return;
  const viewW = Math.max(1, window.innerWidth || document.documentElement.clientWidth || BASE_W);
  const viewH = Math.max(1, window.innerHeight || document.documentElement.clientHeight || BASE_H);
  const scale = Math.min(viewW / BASE_W, viewH / BASE_H) * 0.985;
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function timePartsForZone(date, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(date).reduce((acc, item) => {
      acc[item.type] = item.value;
      return acc;
    }, {});
    return { hour: parts.hour || '00', minute: parts.minute || '00', second: parts.second || '00' };
  } catch (_) {
    return { hour: two(date.getHours()), minute: two(date.getMinutes()), second: two(date.getSeconds()) };
  }
}



function correctedNow() {
  const correctionMs = Number(state?.clock?.timeCorrectionMs || 0);
  const safeCorrectionMs = Number.isFinite(correctionMs) ? Math.max(-86400000, Math.min(86400000, correctionMs)) : 0;
  return new Date(Date.now() + safeCorrectionMs);
}


function tickClock() {
  const now = correctedNow();
  const timezone = state?.clock?.timezone || 'Asia/Jakarta';
  const locale = state?.clock?.dateLocale || 'id-ID';
  const time = timePartsForZone(now, timezone);
  $('clockText').innerHTML = `<span class="clock-part">${time.hour}</span><span class="clock-sep">:</span><span class="clock-part">${time.minute}</span><span class="clock-sep">:</span><span class="clock-part second">${time.second}</span>`;
  try {
    $('dateText').textContent = new Intl.DateTimeFormat(locale, {
      timeZone: timezone, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).format(now);
  } catch (_) {
    $('dateText').textContent = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).format(now);
  }
  if (typeof updateNightDimMode === 'function') updateNightDimMode(now);
}

function hashText(value) {
  const text = String(value || '');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function stateHash(json) {
  try {
    return hashText(JSON.stringify(json || {}));
  } catch (_) {
    return String(Date.now());
  }
}

function publishDisplayState(json) {
  window.__infoDesaLatestState = json;
  try {
    window.dispatchEvent(new CustomEvent('infodesa:state', { detail: json }));
  } catch (_) {
    const event = document.createEvent('CustomEvent');
    event.initCustomEvent('infodesa:state', false, false, json);
    window.dispatchEvent(event);
  }
  // Popup BMKG harus responsif terhadap perubahan state walaupun render utama tidak berubah.
  // Ini mencegah tombol Ambil/Tes Popup terlihat berhasil di dashboard tetapi popup terlambat muncul di layar utama.
  try {
    if (typeof bmkgUpdateLokasiFromState === 'function') bmkgUpdateLokasiFromState(json);
    if (typeof renderBmkgPopupState === 'function') renderBmkgPopupState(json);
  } catch (error) {
    console.info('[BMKG] Popup state render ditunda:', error?.message || error);
  }
}

function resetDisplayRenderCaches() {
  lastStateHash = '';
  lastNewsSlideKey = '';
  lastAnnouncementSlideKey = '';
  lastProgramsRenderKey = '';
  lastLeaderPopupKey = '';
  lastOfficialPopupKey = '';
  officialPopupRuntimeConfigKey = '';
  officialPopupCycleStartedAt = 0;
  lastRunningTextRenderKey = '';
  try { if (typeof resetApbRenderCaches === 'function') resetApbRenderCaches(); } catch (_) {}
  try { if (typeof resetServicesRenderCaches === 'function') resetServicesRenderCaches(); } catch (_) {}
  try { if (typeof resetProfileRotation === 'function') resetProfileRotation(); } catch (_) {}
  try { if (typeof resetContactRenderCache === 'function') resetContactRenderCache(); } catch (_) {}
}

function consumeDisplayCommand(json) {
  const control = json?.displayControl || {};
  const seq = Number(control.seq || 0);
  const action = String(control.action || '');
  if (!seq || seq <= lastDisplayCommandSeq || !action) return '';
  lastDisplayCommandSeq = seq;
  try { localStorage.setItem('infodesa_display_command_seq', String(seq)); } catch (_) {}
  if (action === 'reload-page') {
    setTimeout(() => window.location.reload(), 120);
    return 'reload-page';
  }
  if (action === 'refresh-view') {
    resetDisplayRenderCaches();
    return 'refresh-view';
  }
  return '';
}

async function loadState() {
  if (statePollInFlight) return;
  statePollInFlight = true;
  try {
    const response = await fetch('/api/state', { cache: 'no-store' });
    if (!response.ok) throw new Error('State HTTP ' + response.status);
    const json = await response.json();
    const displayCommand = consumeDisplayCommand(json);
    if (displayCommand === 'reload-page') return;
    const nextHash = stateHash(json);
    state = json;
    publishDisplayState(json);
    if (displayCommand === 'refresh-view' || nextHash !== lastStateHash) {
      lastStateHash = nextHash;
      renderState(json);
    }
    stateFailCount = 0;
    scheduleRefresh(json?.display?.refreshIntervalMs || 3000);
    maybeLoadStatus();
  } catch (error) {
    stateFailCount = Math.min(stateFailCount + 1, 6);
    $('connectionStatus').textContent = 'Offline / Menggunakan Cache';
    scheduleRefresh(refreshTimerMs || 3000);
  } finally {
    statePollInFlight = false;
  }
}

async function loadStatus() {
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    if (!response.ok) throw new Error('Status HTTP ' + response.status);
    const status = await response.json();
    lastStatusPayload = status;
    if (typeof renderConnectionStatusDot === 'function') {
      renderConnectionStatusDot(!!status.online, status.online ? 'Online' : 'Offline / Cache');
    } else {
      $('connectionStatus').textContent = status.dataMode || 'Menggunakan Cache';
    }
  } catch (_) {
    if (!state) {
      if (typeof renderConnectionStatusDot === 'function') {
        renderConnectionStatusDot(false, 'Offline / Cache');
      } else {
        $('connectionStatus').textContent = 'Offline / Menggunakan Cache';
      }
    }
  }
}

function maybeLoadStatus(force = false) {
  const now = Date.now();
  if (!force && now < nextStatusFetchAt) return;
  nextStatusFetchAt = now + STATUS_REFRESH_MS;
  loadStatus();
}

function scheduleRefresh(ms) {
  const baseMs = Math.max(2500, Number(ms || 3000));
  const backoffMs = stateFailCount > 0 ? Math.min(STATE_BACKOFF_MAX_MS, baseMs * Math.pow(2, stateFailCount - 1)) : baseMs;
  const nextMs = Math.round(backoffMs);
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimerMs = baseMs;
  refreshTimer = setTimeout(loadState, nextMs);
}

function scheduleSlideRefresh() {
  if (slideTimer) return;
  slideTimer = setInterval(renderRotatingSlides, slideTimerMs);
}

function renderRotatingSlides() {
  if (!state) return;
  renderNews(state.news || []);
  renderAnnouncements(state.announcements || []);
  renderApb(state.apbdesa || {});
  renderFooter(state.footer || {});
}

function slideIntervalMs() {
  const value = Number(state?.display?.slideIntervalMs || 6500);
  return Math.max(2500, value || 6500);
}

function slideIndexFor(items, offset = 0) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return 0;
  return Math.floor((Date.now() + offset) / slideIntervalMs()) % list.length;
}

function slideRenderKey(type, index, total, item) {
  return `${type}|${index}|${total}|${JSON.stringify(item || {})}`;
}

function prefersReducedMotion() {
  return isMotionOff() || isMotionLite() || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function mountSmoothSlide(containerId, html, afterMount) {
  const container = $(containerId);
  if (!container) return;

  const shouldAnimate = container.dataset.hasSlide === '1' && !prefersReducedMotion();
  if (!shouldAnimate) {
    container.innerHTML = html;
    container.dataset.hasSlide = '1';
    if (typeof afterMount === 'function') afterMount();
    return;
  }

  container.classList.add('smooth-slide-stack');
  const oldChildren = Array.from(container.children);
  oldChildren.forEach(child => {
    child.classList.remove('slide-current', 'slide-enter', 'is-active');
    child.classList.add('slide-leave');
  });

  const next = document.createElement('div');
  next.className = 'smooth-slide-frame slide-enter';
  next.innerHTML = html;
  container.appendChild(next);
  if (typeof afterMount === 'function') afterMount();

  requestAnimationFrame(() => next.classList.add('is-active'));
  window.setTimeout(() => {
    Array.from(container.children).forEach(child => {
      if (child !== next) child.remove();
    });
    next.classList.remove('slide-enter', 'is-active');
    next.classList.add('slide-current');
  }, 820);
}

function safeDisplayImageUrl(url) {
  const text = String(url || '').trim();
  if (/^\/user-assets\/[A-Za-z0-9._-]+(\?v=\d+)?$/.test(text)) return text;
  if (/^\/assets\/[A-Za-z0-9._\/-]+$/.test(text)) return text;
  return '';
}

function normalizeLeaderPosition(value) {
  const allowed = ['left', 'right', 'top-right', 'top-left', 'center'];
  const text = String(value || '').trim();
  return allowed.includes(text) ? text : 'left';
}

function regionTypeDefaultLeaderTitle(regionType) {
  const type = String(regionType || '').trim().toLowerCase();
  if (type === 'kelurahan') return 'Lurah';
  if (type === 'nagari') return 'Wali Nagari';
  if (type === 'gampong') return 'Keuchik';
  if (type === 'kampung') return 'Kepala Kampung';
  if (type === 'pekon') return 'Kepala Pekon';
  if (type === 'lembang') return 'Kepala Lembang';
  return 'Kepala Desa';
}

function cleanRegionName(regionType, rawName) {
  const type = String(regionType || '').trim();
  const name = String(rawName || '').trim();
  if (!name) return '';
  if (!type) return name;
  const pattern = new RegExp('^' + type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i');
  return name.replace(pattern, '').trim() || name;
}

function displayRegionTitle(identity) {
  const regionType = String(identity?.regionType || '').trim();
  const rawName = identity?.regionName || identity?.villageName || '';
  const name = cleanRegionName(regionType, rawName);
  const title = [regionType, name].filter(Boolean).join(' ').trim();
  return (title || 'NAMA WILAYAH').toUpperCase();
}

function normalizeDisplayProfileItems(items) {
  return (Array.isArray(items) ? items : []).map(item => ({
    label: String(item?.label || '').trim(),
    value: String(item?.value || '').trim(),
    suffix: String(item?.suffix || '').trim()
  })).filter(item => item.label && item.value);
}

function identityProfileItems(identity, fallbackItems) {
  const savedStats = normalizeDisplayProfileItems(fallbackItems);
  // Statistik Wilayah menjadi satu-satunya sumber card Profil Wilayah agar tidak dobel
  // dengan isian Profil Desa/Kelurahan. Profil hanya untuk identitas, wilayah, dan pimpinan.
  if (savedStats.length) return savedStats;

  const regionLine = [identity?.district, identity?.regency || identity?.city, identity?.province].filter(Boolean).join(', ');
  const fallbackStats = [];
  if (regionLine) fallbackStats.push({ label: 'Wilayah Administratif', value: regionLine, suffix: '' });
  if (identity?.officeAddress) fallbackStats.push({ label: 'Alamat Kantor', value: identity.officeAddress, suffix: '' });
  if (identity?.areaSize) fallbackStats.push({ label: 'Luas Wilayah', value: identity.areaSize, suffix: 'Ha' });
  if (identity?.population) fallbackStats.push({ label: 'Jumlah Penduduk', value: identity.population, suffix: 'Jiwa' });
  if (identity?.families) fallbackStats.push({ label: 'Kepala Keluarga', value: identity.families, suffix: 'KK' });
  if (identity?.malePopulation) fallbackStats.push({ label: 'Laki-laki', value: identity.malePopulation, suffix: 'Jiwa' });
  if (identity?.femalePopulation) fallbackStats.push({ label: 'Perempuan', value: identity.femalePopulation, suffix: 'Jiwa' });
  if (identity?.hamlets) fallbackStats.push({ label: 'Dusun/Lingkungan', value: identity.hamlets, suffix: 'Dusun/Lingkungan' });
  if (identity?.rwCount) fallbackStats.push({ label: 'RW', value: identity.rwCount, suffix: 'RW' });
  if (identity?.rtCount) fallbackStats.push({ label: 'RT', value: identity.rtCount, suffix: 'RT' });
  if (identity?.institutions) fallbackStats.push({ label: 'Lembaga Desa', value: identity.institutions, suffix: 'Lembaga' });
  return normalizeDisplayProfileItems(fallbackStats);
}


function triggerVillageNameEffect(el) {
  if (!el || document.body.classList.contains('motion-off')) return;
  el.classList.remove('village-name-animate');
  void el.offsetWidth;
  el.classList.add('village-name-animate');
}

function applyVisualTheme(data) {
  const theme = data?.display?.visualTheme || 'premium_green_gold';
  document.body.classList.remove('theme-premium-green-gold', 'theme-default-clean', 'theme-red-white');
  if (theme === 'default_clean') {
    document.body.classList.add('theme-default-clean');
  } else if (theme === 'red_white') {
    document.body.classList.add('theme-red-white');
  } else {
    document.body.classList.add('theme-premium-green-gold');
  }
}

function renderState(data) {
  applyVisualTheme(data);
  applyMotionMode(data);
  bmkgUpdateLokasiFromState(data);
  renderHeader(data);
  renderProfile(identityProfileItems(data.identity || {}, data.profileStats || data.profile || []));
  renderNews(data.news || []);
  renderApb(data.apbdesa || {});
  renderPrograms(data.programs || []);
  renderContact(data.contact || {});
  renderAnnouncements(data.announcements || []);
  renderServices(data.services || []);
  renderFooter(data.footer || {});
  renderLeaderPopup(data.leaderPopup || {});
  renderOfficialPopup(data.officialPopup || {});
  renderBmkgPopupState(data);
  ensureBmkgPopupMonitor();
  bindIpQrPopupTrigger();
  tickClock();
}


function weatherIconImageHtml(weather) {
  const condition = String(weather?.condition || weather?.status || weather?.iconText || '').toLowerCase();
  const src = /(cerah|panas|sun|clear)/i.test(condition) ? '/assets/icons/weather-sun.webp' : '/assets/icons/weather-cloud.webp';
  return `<img src="${src}" alt="Cuaca">`;
}

function renderHeader(data) {
  const identity = data.identity || {};
  $('logoText').textContent = identity.logoText || String(identity.regionType || 'DESA').toUpperCase();
  const logoImage = $('logoImage');
  const logoBadge = logoImage?.closest('.logo-badge');
  const src = identity.logoImage || '/assets/logo-default.svg';
  if (logoImage && src) {
    logoImage.onload = () => logoBadge?.classList.add('has-image');
    logoImage.onerror = () => logoBadge?.classList.remove('has-image');
    logoImage.src = src;
  } else {
    logoBadge?.classList.remove('has-image');
  }
  const villageNameEl = $('villageName');
  const nextVillageName = displayRegionTitle(identity);
  if (villageNameEl && villageNameEl.textContent !== nextVillageName) {
    villageNameEl.textContent = nextVillageName;
    triggerVillageNameEffect(villageNameEl);
  } else if (villageNameEl) {
    villageNameEl.textContent = nextVillageName;
  }
  const regionInfo = [identity.district, identity.regency || identity.city, identity.province].filter(Boolean).join(' · ');
  $('regionText').textContent = regionInfo || 'Kecamatan Contoh · Kabupaten/Kota Contoh · Provinsi Contoh';
  $('sloganText').textContent = identity.subtitle || identity.slogan || 'Contoh slogan wilayah tampil di sini';
  const weather = data.weather || {};
  $('temperatureText').textContent = weather.temperature || '--°C';
  const weatherDetails = [weather.condition || weather.status || 'Menunggu BMKG', weather.humidity ? `RH ${weather.humidity}` : '', weather.source === 'BMKG' ? 'BMKG' : ''].filter(Boolean).join(' • ');
  $('weatherText').textContent = weatherDetails || 'Menunggu BMKG';
  $('weatherIcon').innerHTML = weatherIconImageHtml(weather);
  if (typeof fitHeaderTypography === 'function') fitHeaderTypography();
}

function applyNewsThumbImages() {
  document.querySelectorAll('.news-thumb[data-bg]').forEach(thumb => {
    const url = safeLocalImageUrl(thumb.dataset.bg || '');
    if (!url) return;
    thumb.classList.add('has-photo');
    thumb.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,.14), rgba(0,0,0,.62)), url("${url.replace(/["\\]/g, '')}")`;
  });
}

function renderNews(items) {
  const locale = state?.clock?.dateLocale || 'id-ID';
  const list = (Array.isArray(items) ? items : []).filter(item => item && (item.title || item.text || item.imageUrl || item.imageLabel || item.dateIso || item.date));
  if (!list.length) {
    if (lastNewsSlideKey !== 'empty') {
      $('newsList').innerHTML = '<div class="empty-slide">Belum ada berita desa.</div>';
      lastNewsSlideKey = 'empty';
    }
    return;
  }
  const index = slideIndexFor(list, 0);
  const item = list[index];
  const key = slideRenderKey('news', index, list.length, item);
  if (key === lastNewsSlideKey) return;
  lastNewsSlideKey = key;
  const imageUrl = safeLocalImageUrl(item.imageUrl || '/assets/news-default.webp') || '/assets/news-default.webp';
  const label = item.imageLabel || 'Berita Desa';
  const date = formatIsoLong(item.dateIso, locale) || item.date || '';
  const dots = typeof slideDotsHtml === 'function' ? slideDotsHtml(list.length, index) : '';
  const html = `<div class="news-slide ${imageUrl ? 'has-photo' : ''}">
    <div class="news-thumb news-thumb-large ${imageUrl ? 'has-photo' : ''}" data-bg="${esc(imageUrl)}"><span>${esc(label)}</span></div>
    <div class="slide-meta"><span>BERITA ${index + 1}/${list.length}</span>${dots}</div>
    <div class="news-title">${esc(item.title)}</div>
    <div class="news-text">${esc(item.text)}</div>
    <div class="news-date">${esc(date)}</div>
  </div>`;
  mountSmoothSlide('newsList', html, applyNewsThumbImages);
}

function getProgramIconHtml(item, index) {
  const title = String(item?.title || '').toLowerCase();
  const text = String(item?.text || '').toLowerCase();
  const hay = `${title} ${text}`;
  if (hay.includes('sehat') || hay.includes('kesehatan') || hay.includes('medis') || hay.includes('posyandu')) {
    return '<img src="/assets/icons/program-sehat.webp" alt="Program Sehat">';
  }
  if (hay.includes('cerdas') || hay.includes('pendidikan') || hay.includes('edukasi') || hay.includes('belajar') || hay.includes('literasi')) {
    return '<img src="/assets/icons/program-cerdas.webp" alt="Program Cerdas">';
  }
  if (hay.includes('lestari') || hay.includes('lingkungan') || hay.includes('hijau') || hay.includes('sampah') || hay.includes('konservasi')) {
    return '<img src="/assets/icons/program-lestari.webp" alt="Program Lestari">';
  }
  if (hay.includes('mandiri') || hay.includes('ekonomi') || hay.includes('usaha') || hay.includes('umkm') || hay.includes('wisata') || hay.includes('ketahanan')) {
    return '<img src="/assets/icons/program-mandiri.webp" alt="Program Mandiri">';
  }
  const fallbacks = [
    '<img src="/assets/icons/program-sehat.webp" alt="Program">',
    '<img src="/assets/icons/program-cerdas.webp" alt="Program">',
    '<img src="/assets/icons/program-mandiri.webp" alt="Program">',
    '<img src="/assets/icons/program-lestari.webp" alt="Program">'
  ];
  return fallbacks[index] || '<img src="/assets/icons/program-mandiri.webp" alt="Program">';
}

function renderPrograms(items) {
  const list = (Array.isArray(items) ? items : []).filter(item => item && (item.title || item.text)).slice(0, MAX_DISPLAY_PROGRAMS);
  const key = hashText(JSON.stringify(list.map(item => ({
    title: item?.title || '',
    text: item?.text || ''
  }))));
  if (key === lastProgramsRenderKey) return;
  lastProgramsRenderKey = key;
  const programList = $('programList');
  if (!list.length) {
    programList.innerHTML = '<div class="empty-slide program-empty">Belum ada program unggulan.</div>';
    return;
  }
  programList.classList.remove('program-animate');
  programList.innerHTML = list.map((item, index) => `
    <div class="program-item" style="--program-delay:${index};">
      <div class="program-icon">${getProgramIconHtml(item, index)}</div>
      <div class="program-title">${esc(item.title)}</div>
      <div class="program-text">${esc(item.text)}</div>
    </div>`).join('');
  programList.classList.add('program-animate');
}

function isAnnouncementExpired(item) {
  const raw = String(item?.expiresIso || item?.expiredIso || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const now = correctedNow();
  const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return raw < today;
}

function renderAnnouncements(items) {
  const list = (Array.isArray(items) ? items : [])
    .filter(item => item && (item.title || item.text || item.dateIso || item.day || item.month || item.year))
    .filter(item => !isAnnouncementExpired(item));
  if (!list.length) {
    if (lastAnnouncementSlideKey !== 'empty') {
      $('announcementList').innerHTML = '<div class="empty-slide">Belum ada pengumuman.</div>';
      lastAnnouncementSlideKey = 'empty';
    }
    return;
  }
  const index = slideIndexFor(list, Math.floor(slideIntervalMs() / 2));
  const item = list[index];
  const key = slideRenderKey('announcement', index, list.length, item);
  if (key === lastAnnouncementSlideKey) return;
  lastAnnouncementSlideKey = key;
  const d = dateBoxParts(item);
  const dots = typeof slideDotsHtml === 'function' ? slideDotsHtml(list.length, index) : '';
  const html = `<div class="announcement-slide">
    <div class="announcement-top">
      <div class="date-box date-box-large"><span class="day">${esc(d.day)}</span><span class="month">${esc(d.month)}</span><span class="year">${esc(d.year)}</span></div>
      <div class="slide-meta"><span>PENGUMUMAN ${index + 1}/${list.length}</span>${dots}</div>
    </div>
    <div class="announcement-title">${esc(item.title)}</div>
    <div class="announcement-text">${esc(item.text)}</div>
  </div>`;
  mountSmoothSlide('announcementList', html);
}

function runningTextSpeedSeconds() {
  const raw = Number(state?.display?.runningTextSpeedSeconds || DEFAULT_RUNNING_TEXT_SPEED_SECONDS);
  return Math.max(15, Math.min(120, Number.isFinite(raw) ? Math.round(raw) : DEFAULT_RUNNING_TEXT_SPEED_SECONDS));
}

function runningTextBatchRotateMs() {
  return Math.max(DEFAULT_RUNNING_TEXT_BATCH_ROTATE_MS, (runningTextSpeedSeconds() + 15) * 1000);
}

function runningTextBatch(list) {
  const all = Array.isArray(list) ? list : [];
  const rawSize = Number(state?.display?.runningTextBatchSize || DEFAULT_RUNNING_TEXT_BATCH_SIZE);
  const batchSize = Math.max(1, Math.min(20, Number.isFinite(rawSize) ? Math.round(rawSize) : DEFAULT_RUNNING_TEXT_BATCH_SIZE));
  if (all.length <= batchSize) return all;
  const totalBatches = Math.max(1, Math.ceil(all.length / batchSize));
  const batchIndex = Math.floor(Date.now() / runningTextBatchRotateMs()) % totalBatches;
  const start = batchIndex * batchSize;
  const batch = all.slice(start, start + batchSize);
  return batch.length ? batch : all.slice(0, batchSize);
}

function syncRunningTextAnimation(forceRestart = false) {
  const ticker = $('runningText');
  const wrap = ticker?.parentElement;
  if (!ticker || !wrap) return;

  if (!String(ticker.textContent || '').trim()) {
    ticker.style.animation = 'none';
    return;
  }

  const wrapRect = wrap.getBoundingClientRect();
  const wrapWidth = Math.max(1, Math.round(wrapRect.width || wrap.clientWidth || 1200));
  const textWidth = Math.max(1, Math.ceil(ticker.scrollWidth || ticker.getBoundingClientRect().width || wrapWidth));
  const edgeGap = 32;
  const start = wrapWidth + edgeGap;
  const end = -textWidth - edgeGap;

  // Durasi dasar tetap mengikuti setting dashboard. Untuk teks sangat panjang,
  // durasi dinaikkan proporsional agar kecepatan piksel tetap halus dan tidak patah.
  const baseSeconds = runningTextSpeedSeconds();
  const distance = Math.max(1, start - end);
  const referenceDistance = Math.max(1, wrapWidth + Math.min(textWidth, Math.round(wrapWidth * 1.2)) + edgeGap * 2);
  const duration = Math.max(baseSeconds, Math.min(180, Math.round(baseSeconds * (distance / referenceDistance))));

  ticker.style.setProperty('--marquee-start', `${start}px`);
  ticker.style.setProperty('--marquee-end', `${end}px`);
  ticker.style.setProperty('--running-text-duration', `${duration}s`);

  if (forceRestart) {
    ticker.style.animation = 'none';
    void ticker.offsetWidth;
    ticker.style.animation = 'marquee-gpu var(--running-text-duration, 45s) linear infinite';
  }
}

function scheduleRunningTextMeasure(forceRestart = false) {
  if (runningTextMetricTimer) window.clearTimeout(runningTextMetricTimer);
  runningTextMetricTimer = window.setTimeout(() => {
    window.requestAnimationFrame(() => syncRunningTextAnimation(forceRestart));
  }, 40);
}

function renderFooter(footer) {
  $('footerTitle').textContent = footer.title || 'INFORMASI';
  const list = Array.isArray(footer.runningTexts)
    ? footer.runningTexts.map(x => String(x || '').trim()).filter(Boolean)
    : [];
  const source = list.length ? list : String(footer.runningText || '').split('•').map(x => x.trim()).filter(Boolean);
  const visible = runningTextBatch(source);
  const text = visible.length ? visible.join('   •   ') : String(footer.runningText || '').trim();
  const speedSeconds = runningTextSpeedSeconds();
  const key = `${footer.title || 'INFORMASI'}|${text}|${speedSeconds}`;
  if (key === lastRunningTextRenderKey) {
    scheduleRunningTextMeasure(false);
    return;
  }
  lastRunningTextRenderKey = key;
  const ticker = $('runningText');
  ticker.textContent = text ? '“   ' + text + '   ”' : '';
  scheduleRunningTextMeasure(true);
}

window.addEventListener('resize', () => { resizeStage(); scheduleRunningTextMeasure(true); refitAllPopupNames(); if (typeof fitDisplayTypography === 'function') fitDisplayTypography(); });
window.addEventListener('keydown', event => { if (event.key === 'Escape') hideIpQrPopup(); });
resizeStage();
setInterval(tickClock, 1000);
scheduleSlideRefresh();
tickClock();
loadState();
ensureBmkgPopupMonitor();
maybeLoadStatus(true);

