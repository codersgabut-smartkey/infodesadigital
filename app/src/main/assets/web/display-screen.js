window.__DESAINFO_QR_MODE__ = 'local-library';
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
let lastDisplayCommandSeq = Number(localStorage.getItem('desainfo_display_command_seq') || '0') || 0;
let nextStatusFetchAt = 0;
let slideTimer = null;
let slideTimerMs = 1500;
let lastNewsSlideKey = '';
let lastAnnouncementSlideKey = '';
let lastProgramsRenderKey = '';
let leaderPopupTimer = null;
let officialPopupTimer = null;
let officialPopupSwapTimer = null;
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
let earthquakeAlertSound = null;

const STATUS_REFRESH_MS = 15000;
const STATE_BACKOFF_MAX_MS = 20000;
const DEFAULT_RUNNING_TEXT_BATCH_ROTATE_MS = 45000;
const DEFAULT_RUNNING_TEXT_BATCH_SIZE = 8;
const DEFAULT_RUNNING_TEXT_SPEED_SECONDS = 45;
/* APBDesa animation functions moved to display-apb.js. */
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
  const scale = Math.min(viewW / BASE_W, viewH / BASE_H);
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


function renderClockDigits(el, timeStr) {
  if (!el) return;
  const digits = Array.from(timeStr);
  const slots = el.querySelectorAll('.clock-digit-slot');

  if (slots.length !== 6) {
    let html = '';
    let digitIdx = 0;
    for (let i = 0; i < digits.length; i++) {
      const ch = digits[i];
      if (ch === ':') {
        html += `<span class="clock-sep">:</span>`;
      } else {
        const isSecond = digitIdx >= 4;
        const cls = isSecond ? 'clock-digit-slot clock-second-slot' : 'clock-digit-slot';
        html += `<span class="${cls}" data-slot="${digitIdx}"><span class="clock-digit-inner">${esc(ch)}</span></span>`;
        digitIdx++;
      }
    }
    el.innerHTML = html;
    return;
  }

  let slotIdx = 0;
  for (let i = 0; i < digits.length; i++) {
    const ch = digits[i];
    if (ch === ':') continue;
    const slot = slots[slotIdx];
    if (slot) {
      const inner = slot.querySelector('.clock-digit-inner');
      if (inner && inner.textContent !== ch) {
        inner.textContent = ch;
        if (!document.body.classList.contains('motion-off')) {
          inner.classList.remove('digit-lift-anim');
          void inner.offsetWidth;
          inner.classList.add('digit-lift-anim');
        }
      }
    }
    slotIdx++;
  }
}

function tickClock() {
  const now = correctedNow();
  const timezone = state?.clock?.timezone || 'Asia/Jakarta';
  const locale = state?.clock?.dateLocale || 'id-ID';
  const time = timePartsForZone(now, timezone);
  const timeStr = `${time.hour}:${time.minute}:${time.second}`;

  renderClockDigits($('clockText'), timeStr);

  try {
    $('dateText').textContent = new Intl.DateTimeFormat(locale, {
      timeZone: timezone, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).format(now);
  } catch (_) {
    $('dateText').textContent = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).format(now);
  }
  const dateEl = $('dateText');
  if (dateEl) {
    const len = (dateEl.textContent || '').length;
    if (len > 28) {
      dateEl.style.fontSize = '20px';
    } else if (len > 24) {
      dateEl.style.fontSize = '21.5px';
    } else {
      dateEl.style.fontSize = '23px';
    }
  }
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
  window.__desaInfoLatestState = json;
  try {
    window.dispatchEvent(new CustomEvent('desainfo:state', { detail: json }));
  } catch (_) {
    const event = document.createEvent('CustomEvent');
    event.initCustomEvent('desainfo:state', false, false, json);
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
  if (officialPopupSwapTimer) {
    clearTimeout(officialPopupSwapTimer);
    officialPopupSwapTimer = null;
  }
  lastRunningTextRenderKey = '';
  try { if (typeof resetApbRenderCaches === 'function') resetApbRenderCaches(); } catch (_) {}
  try { if (typeof resetServicesRenderCaches === 'function') resetServicesRenderCaches(); } catch (_) {}
  try { if (typeof resetProfileRotation === 'function') resetProfileRotation(); } catch (_) {}
}

function consumeDisplayCommand(json) {
  const control = json?.displayControl || {};
  const seq = Number(control.seq || 0);
  const action = String(control.action || '');
  if (!seq || seq <= lastDisplayCommandSeq || !action) return '';
  lastDisplayCommandSeq = seq;
  try { localStorage.setItem('desainfo_display_command_seq', String(seq)); } catch (_) {}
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
    const el = $('connectionStatus');
    if (el) {
      el.textContent = 'Offline / Menggunakan Cache';
      el.hidden = false;
    }
    scheduleRefresh(refreshTimerMs || 3000);
  } finally {
    statePollInFlight = false;
  }
}

async function loadStatus() {
  const fetchSentAt = Date.now();
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    if (!response.ok) throw new Error('Status HTTP ' + response.status);
    const status = await response.json();
    lastStatusPayload = status;
    const mode = status.dataMode || 'Menggunakan Cache';
    const el = $('connectionStatus');
    if (el) {
      el.textContent = mode;
      el.hidden = (mode === 'Online');
    }

    // Time Synchronization Professional Touch
    if (status.deviceEpochMs && state?.clock) {
      const fetchReceivedAt = Date.now();
      const roundTripMs = fetchReceivedAt - fetchSentAt;
      const serverNow = Number(status.deviceEpochMs) + (roundTripMs / 2);
      state.clock.timeCorrectionMs = serverNow - fetchReceivedAt;
    }
  } catch (_) {
    const el = $('connectionStatus');
    if (el && !state) {
      el.textContent = 'Offline / Menggunakan Cache';
      el.hidden = false;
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
  renderProgramsAndPotensi(state.programs || [], state.potensi || [], state.identity || {});
  renderFooter(state.footer || {});
}

let apbVideoCyclePhase = 0; // 0: APBDesa, 1: Video Promo
let apbTimer = null;
let lastVideoUrl = '';

function initApbVideoRotation() {
  const videoPlayer = $('promoVideoPlayer');
  if (videoPlayer && !videoPlayer.dataset.bound) {
    videoPlayer.dataset.bound = '1';
    videoPlayer.addEventListener('ended', () => {
      switchToApbPhase();
    });
    videoPlayer.addEventListener('error', () => {
      setTimeout(switchToApbPhase, 2000);
    });
  }
}

function switchToApbPhase() {
  apbVideoCyclePhase = 0;
  const apbCard = $('apbCard');
  const videoCard = $('videoPromoCard');
  const videoPlayer = $('promoVideoPlayer');

  if (videoPlayer) {
    try { videoPlayer.pause(); } catch (_) {}
  }

  if (apbCard) apbCard.hidden = false;
  if (videoCard) videoCard.hidden = true;

  if (apbTimer) clearTimeout(apbTimer);
  const apbMs = Math.max(10000, Number(state?.videoPromo?.apbDurationSeconds || 60) * 1000);
  apbTimer = setTimeout(() => {
    switchToVideoPhase();
  }, apbMs);
}

function extractYouTubeVideoId(url) {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function switchToVideoPhase() {
  const cfg = state?.videoPromo || {};
  const isVideoEnabled = cfg.enabled !== false;
  const videoUrl = String(cfg.videoUrl || '').trim();

  if (!isVideoEnabled || !videoUrl) {
    switchToApbPhase();
    return;
  }

  apbVideoCyclePhase = 1;
  const apbCard = $('apbCard');
  const videoCard = $('videoPromoCard');
  const videoPlayer = $('promoVideoPlayer');
  const youtubePlayer = $('promoYouTubePlayer');
  const videoRibbon = $('videoPromoRibbon');

  if (videoRibbon) {
    const regionType = state?.identity?.regionType || 'Desa';
    videoRibbon.textContent = cfg.title || ('VIDEO PROMOSI & POTENSI ' + regionType.toUpperCase());
  }

  if (apbCard) apbCard.hidden = true;
  if (videoCard) videoCard.hidden = false;

  const ytId = extractYouTubeVideoId(videoUrl);

  if (ytId) {
    if (videoPlayer) videoPlayer.style.display = 'none';
    if (youtubePlayer) {
      youtubePlayer.style.display = 'block';
      const muteParam = cfg.muted !== false ? 1 : 0;
      const embedSrc = `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=${muteParam}&controls=0&modestbranding=1&loop=1&playlist=${ytId}`;
      if (youtubePlayer.src !== embedSrc) {
        youtubePlayer.src = embedSrc;
      }
    }
  } else {
    if (youtubePlayer) youtubePlayer.style.display = 'none';
    if (videoPlayer) {
      videoPlayer.style.display = 'block';
      if (lastVideoUrl !== videoUrl) {
        lastVideoUrl = videoUrl;
        videoPlayer.src = videoUrl;
      } else {
        videoPlayer.currentTime = 0;
      }
      videoPlayer.muted = (cfg.muted === true);

      const playPromise = videoPlayer.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setTimeout(switchToApbPhase, 3000);
        });
      }
    }
  }

  if (apbTimer) clearTimeout(apbTimer);
  apbTimer = null;
}

function syncApbVideoRotation(data) {
  initApbVideoRotation();
  if (apbVideoCyclePhase === 0 && !apbTimer) {
    switchToApbPhase();
  }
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

function regionTypeDynamicLabels(regionType) {
  const type = String(regionType || 'Desa').trim().toLowerCase();
  if (type === 'kelurahan') {
    return {
      upperType: 'KELURAHAN',
      titleType: 'Kelurahan',
      profileRibbon: 'PROFIL KELURAHAN',
      newsRibbon: 'BERITA KELURAHAN',
      apbRibbon: 'ANGGARAN KELURAHAN TAHUN',
      donutLabel: 'Kelurahan',
      serviceRibbon: 'LAYANAN KELURAHAN',
      serviceEmpty: 'Belum ada layanan kelurahan.',
      potensiRibbon: 'POTENSI KELURAHAN',
      potensiEmpty: 'Belum ada potensi kelurahan.'
    };
  }
  if (type === 'nagari') {
    return {
      upperType: 'NAGARI',
      titleType: 'Nagari',
      profileRibbon: 'PROFIL NAGARI',
      newsRibbon: 'BERITA NAGARI',
      apbRibbon: 'APB NAGARI TAHUN',
      donutLabel: 'APB Nagari',
      serviceRibbon: 'LAYANAN NAGARI',
      serviceEmpty: 'Belum ada layanan nagari.',
      potensiRibbon: 'POTENSI NAGARI',
      potensiEmpty: 'Belum ada potensi nagari.'
    };
  }
  if (type === 'gampong') {
    return {
      upperType: 'GAMPONG',
      titleType: 'Gampong',
      profileRibbon: 'PROFIL GAMPONG',
      newsRibbon: 'BERITA GAMPONG',
      apbRibbon: 'APBG TAHUN',
      donutLabel: 'APBG',
      serviceRibbon: 'LAYANAN GAMPONG',
      serviceEmpty: 'Belum ada layanan gampong.',
      potensiRibbon: 'POTENSI GAMPONG',
      potensiEmpty: 'Belum ada potensi gampong.'
    };
  }
  if (type === 'kampung') {
    return {
      upperType: 'KAMPUNG',
      titleType: 'Kampung',
      profileRibbon: 'PROFIL KAMPUNG',
      newsRibbon: 'BERITA KAMPUNG',
      apbRibbon: 'APB KAMPUNG TAHUN',
      donutLabel: 'APB Kampung',
      serviceRibbon: 'LAYANAN KAMPUNG',
      serviceEmpty: 'Belum ada layanan kampung.',
      potensiRibbon: 'POTENSI KAMPUNG',
      potensiEmpty: 'Belum ada potensi kampung.'
    };
  }
  if (type === 'pekon') {
    return {
      upperType: 'PEKON',
      titleType: 'Pekon',
      profileRibbon: 'PROFIL PEKON',
      newsRibbon: 'BERITA PEKON',
      apbRibbon: 'APB PEKON TAHUN',
      donutLabel: 'APB Pekon',
      serviceRibbon: 'LAYANAN PEKON',
      serviceEmpty: 'Belum ada layanan pekon.',
      potensiRibbon: 'POTENSI PEKON',
      potensiEmpty: 'Belum ada potensi pekon.'
    };
  }
  if (type === 'lembang') {
    return {
      upperType: 'LEMBANG',
      titleType: 'Lembang',
      profileRibbon: 'PROFIL LEMBANG',
      newsRibbon: 'BERITA LEMBANG',
      apbRibbon: 'APB LEMBANG TAHUN',
      donutLabel: 'APB Lembang',
      serviceRibbon: 'LAYANAN LEMBANG',
      serviceEmpty: 'Belum ada layanan lembang.',
      potensiRibbon: 'POTENSI LEMBANG',
      potensiEmpty: 'Belum ada potensi lembang.'
    };
  }
  return {
    upperType: 'DESA',
    titleType: 'Desa',
    profileRibbon: 'PROFIL DESA',
    newsRibbon: 'BERITA DESA',
    apbRibbon: 'APBDesa TAHUN',
    donutLabel: 'APBDesa',
    serviceRibbon: 'LAYANAN DESA',
    serviceEmpty: 'Belum ada layanan desa.',
    potensiRibbon: 'POTENSI DESA',
    potensiEmpty: 'Belum ada potensi desa.'
  };
}

function updateRegionDynamicLabels(identity = {}) {
  const regionType = String(identity?.regionType || 'Desa').trim();
  const labels = regionTypeDynamicLabels(regionType);

  const profileRibbon = $('profileRibbon');
  if (profileRibbon) profileRibbon.textContent = labels.profileRibbon;

  const newsRibbon = $('newsRibbon');
  if (newsRibbon) newsRibbon.textContent = labels.newsRibbon;

  const apbRibbonLabel = $('apbRibbonLabel');
  if (apbRibbonLabel) apbRibbonLabel.textContent = labels.apbRibbon;

  const donutLabel = $('donutLabel');
  if (donutLabel) donutLabel.textContent = labels.donutLabel;

  const serviceRibbon = $('serviceRibbon');
  if (serviceRibbon) serviceRibbon.textContent = labels.serviceRibbon;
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

function isDefaultOrGenericLeaderTitle(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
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

function leaderPopupConfig(input) {
  const config = input || {};
  const identity = window.__desaInfoLatestState?.identity || state?.identity || {};
  const regionType = String(identity.regionType || 'Desa').trim() || 'Desa';
  const rawIntervalMs = Number(config.intervalMs || 0);
  const rawShowMs = Number(config.showMs || 0);

  // Smart defaults: If show or interval duration is 0 or unconfigured, default to 15s show / 60s total cycle
  const showMs = Number.isFinite(rawShowMs) && rawShowMs > 0 ? Math.max(1000, rawShowMs) : 15000;
  const intervalMs = Number.isFinite(rawIntervalMs) && rawIntervalMs > 0 ? Math.max(showMs + 500, rawIntervalMs) : Math.max(60000, showMs + 5000);

  const leaderName = String(identity.leaderName || config.name || '').replace(/\s+/g, ' ').trim();
  let leaderTitle = String(identity.leaderTitle || config.title || '').replace(/\s+/g, ' ').trim();

  // If leaderTitle is blank or generic default, compute automatically based on regionType
  if (!leaderTitle || isDefaultOrGenericLeaderTitle(leaderTitle)) {
    leaderTitle = regionTypeDefaultLeaderTitle(regionType);
  }

  return {
    enabled: config.enabled !== false,
    name: leaderName || 'Nama Pimpinan',
    title: leaderTitle || regionTypeDefaultLeaderTitle(regionType),
    message: String(config.message || 'Informasi layanan publik ditampilkan secara berkala untuk masyarakat.'),
    photoUrl: safeDisplayImageUrl(config.photoUrl || identity.leaderPhotoUrl || '/assets/kades-default.webp') || '/assets/kades-default.webp',
    position: normalizeLeaderPosition(config.position),
    showMs,
    intervalMs
  };
}


function popupTextLength(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().length;
}

function popupNameMaxFontSize(name) {
  const len = popupTextLength(name);
  if (len <= 10) return 50;
  if (len <= 16) return 46;
  if (len <= 24) return 42;
  return 40;
}

function popupTitleMaxFontSize(title) {
  const len = popupTextLength(title);
  if (len <= 14) return 23;
  if (len <= 24) return 21;
  return 19;
}

function fitPopupTextElement(el, minSize, maxSize) {
  if (!el) return;
  const boxWidth = Math.floor(el.clientWidth || el.parentElement?.clientWidth || 0);
  if (boxWidth <= 0) return;
  el.style.transform = '';
  el.style.fontSize = `${maxSize}px`;
  el.style.whiteSpace = 'nowrap';
  el.style.textOverflow = 'clip';
  let low = minSize;
  let high = maxSize;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    el.style.fontSize = `${mid}px`;
    if (el.scrollWidth <= el.clientWidth) low = mid;
    else high = mid;
  }
  el.style.fontSize = `${Math.max(8, Math.floor(low))}px`;
  if (el.scrollWidth > el.clientWidth) {
    const ratio = Math.max(0.35, Math.min(1, (el.clientWidth - 4) / Math.max(1, el.scrollWidth)));
    el.style.transform = `scaleX(${ratio})`;
    el.style.transformOrigin = 'center center';
  }
}

function fitPopupNames(container) {
  if (!container) return;
  const run = () => {
    const nameEl = container.querySelector('.popup-name-fit');
    const titleEl = container.querySelector('.popup-title-fit');
    if (nameEl) fitPopupTextElement(nameEl, 6, Number(nameEl.dataset.maxSize || popupNameMaxFontSize(nameEl.textContent)) || 46);
    if (titleEl) fitPopupTextElement(titleEl, 6, Number(titleEl.dataset.maxSize || popupTitleMaxFontSize(titleEl.textContent)) || 21);
  };
  requestAnimationFrame(run);
  setTimeout(run, 80);
  setTimeout(run, 260);
}

function refitAllPopupNames() {
  fitPopupNames($('leaderPopup'));
  fitPopupNames($('officialPopup'));
}

function ensureLeaderPopupTimer() {
  if (leaderPopupTimer) return;
  leaderPopupTimer = setInterval(tickLeaderPopup, 1000);
}

function renderLeaderPopup(rawConfig) {
  const container = $('leaderPopup');
  if (!container) return;
  const config = leaderPopupConfig(rawConfig);
  if (!config.enabled || !config.photoUrl) {
    container.classList.remove('is-visible');
    container.hidden = true;
    return;
  }

  container.hidden = false;
  container.classList.remove('left', 'right', 'top-left', 'top-right', 'center');
  container.classList.add(config.position);

  const key = JSON.stringify({
    name: config.name,
    title: config.title,
    message: config.message,
    photoUrl: config.photoUrl,
    position: config.position
  });
  if (lastLeaderPopupKey !== key) {
    lastLeaderPopupKey = key;
    container.innerHTML = `
      <div class="chat-card-topbar leader-bar">
        <div class="chat-status-indicator">
          <span class="chat-pulse-dot"></span>
          <span class="chat-status-text">PESAN PIMPINAN</span>
        </div>
        <div class="chat-live-badge">ONLINE</div>
      </div>
      <div class="chat-profile-card">
        <div class="chat-avatar-frame leader-frame">
          <img class="leader-photo" src="${esc(config.photoUrl)}" alt="Foto Pimpinan">
          <span class="chat-avatar-check leader-check" title="Terverifikasi">✓</span>
        </div>
        <div class="leader-info">
          <strong class="popup-name-fit" data-max-size="${popupNameMaxFontSize(config.name)}" title="${esc(config.name)}">${esc(config.name)}</strong>
          ${config.title ? `<small class="popup-title-fit" data-max-size="${popupTitleMaxFontSize(config.title)}" title="${esc(config.title)}">${esc(config.title)}</small>` : ''}
        </div>
      </div>
      <div class="chat-speech-container leader-speech">
        <div class="chat-speech-tail"></div>
        <div class="chat-speech-box">
          <div class="chat-speech-meta">
            <span class="chat-sender-label leader-label"><span class="chat-icon">💬</span> Pesan Resmi Pimpinan</span>
            <span class="chat-time">Baru saja</span>
          </div>
          <div class="chat-speech-text">
            <p>${esc(config.message)}</p>
          </div>
          <div class="chat-speech-footer">
            <span class="chat-official-seal leader-seal">✓ Informasi Resmi Desa</span>
            <span class="chat-read-ticks">✓✓</span>
          </div>
        </div>
      </div>
    `;
    fitPopupNames(container);
  }
  ensureLeaderPopupTimer();
  tickLeaderPopup();
}

function isEarthquakePopupVisible() {
  const earthquake = $('earthquakePopup');
  return !!(earthquake && !earthquake.hidden && earthquake.classList.contains('is-visible'));
}

function tickLeaderPopup() {
  const container = $('leaderPopup');
  if (!container || !state) return;
  const config = leaderPopupConfig(state.leaderPopup || {});
  if (!config.enabled || !config.photoUrl || isEarthquakePopupVisible()) {
    container.classList.remove('is-visible');
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const phase = Date.now() % config.intervalMs;
  container.classList.toggle('is-visible', phase < config.showMs);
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

function regionTypeDefaultOfficialTitle(regionType) {
  const type = String(regionType || '').trim().toLowerCase();
  if (type === 'kelurahan') return 'APARATUR KELURAHAN';
  if (type === 'nagari') return 'APARATUR NAGARI';
  if (type === 'gampong') return 'APARATUR GAMPONG';
  if (type === 'kampung') return 'APARATUR KAMPUNG';
  if (type === 'pekon') return 'APARATUR PEKON';
  if (type === 'lembang') return 'APARATUR LEMBANG';
  return 'APARATUR DESA';
}

function officialPopupConfig(input) {
  const config = input || {};
  const identity = window.__desaInfoLatestState?.identity || state?.identity || {};
  const regionType = String(identity.regionType || 'Desa').trim() || 'Desa';

  const rawShowMs = Number(config.showMs || config.intervalMs || 0);
  const rawCyclePauseMs = Number(config.cyclePauseMs || 0);

  // Smart defaults: Default 10s show duration per staff, 30s cycle pause after ALL staff finished
  const showMs = Number.isFinite(rawShowMs) && rawShowMs > 0 ? Math.max(1000, rawShowMs) : 10000;
  const cyclePauseMs = Number.isFinite(rawCyclePauseMs) && rawCyclePauseMs >= 0 ? rawCyclePauseMs : 30000;

  let title = String(config.title || '').trim();
  if (!title || isDefaultOrGenericOfficialTitle(title)) {
    title = regionTypeDefaultOfficialTitle(regionType);
  }

  // Process ALL staff items dynamically based on dashboard input array.
  // Uses fallback photo if no custom photo was uploaded so NO staff row is filtered out!
  const items = Array.isArray(config.items) ? config.items.map(item => ({
    enabled: item?.enabled !== false,
    name: String(item?.name || '').trim(),
    title: String(item?.title || '').trim(),
    message: String(item?.message || '').trim(),
    photoUrl: safeDisplayImageUrl(item?.photoUrl || '/assets/kades-default.webp') || '/assets/kades-default.webp'
  })).filter(item => item.enabled && (item.name || item.title || item.photoUrl)) : [];

  return {
    enabled: config.enabled === true,
    title: title || regionTypeDefaultOfficialTitle(regionType),
    position: normalizeLeaderPosition(config.position || 'right'),
    showMs,
    cyclePauseMs,
    items
  };
}

function officialPopupRuntimeKey(config) {
  try {
    return JSON.stringify({
      enabled: config.enabled === true,
      title: config.title || '',
      position: config.position || '',
      showMs: config.showMs || 0,
      cyclePauseMs: config.cyclePauseMs || 0,
      items: (config.items || []).map(item => ({
        enabled: item.enabled !== false,
        name: item.name || '',
        title: item.title || '',
        message: item.message || '',
        photoUrl: item.photoUrl || ''
      }))
    });
  } catch (_) {
    return String(Date.now());
  }
}

function ensureOfficialPopupCycle(config) {
  const key = officialPopupRuntimeKey(config);
  if (key !== officialPopupRuntimeConfigKey) {
    officialPopupRuntimeConfigKey = key;
    officialPopupCycleStartedAt = Date.now();
    lastOfficialPopupKey = '';
  }
  if (!officialPopupCycleStartedAt) officialPopupCycleStartedAt = Date.now();
}

function ensureOfficialPopupTimer() {
  if (officialPopupTimer) return;
  officialPopupTimer = setInterval(tickOfficialPopup, 1000);
}

function renderOfficialPopup(rawConfig) {
  const container = $('officialPopup');
  if (!container) return;
  const config = officialPopupConfig(rawConfig);
  if (!config.enabled || !config.items.length) {
    container.classList.remove('is-visible');
    container.hidden = true;
    return;
  }
  container.hidden = false;
  container.classList.remove('left', 'right', 'top-left', 'top-right', 'center');
  container.classList.add(config.position);
  ensureOfficialPopupCycle(config);
  ensureOfficialPopupTimer();
  tickOfficialPopup();
}

function tickOfficialPopup() {
  const container = $('officialPopup');
  if (!container || !state) return;
  const config = officialPopupConfig(state.officialPopup || {});
  if (!config.enabled || !config.items.length || isEarthquakePopupVisible()) {
    container.classList.remove('is-visible');
    container.hidden = true;
    if (officialPopupSwapTimer) {
      clearTimeout(officialPopupSwapTimer);
      officialPopupSwapTimer = null;
    }
    return;
  }
  ensureOfficialPopupCycle(config);

  const totalItems = config.items.length; // Dynamically adjusts to total number of staff in list!
  const itemDurationMs = config.showMs; // Durasi per foto (tanpa jeda di antara foto)
  const activeCycleMs = totalItems * itemDurationMs; // Total siklus aktif dari staf 1 s.d. staf N
  const totalCycleMs = activeCycleMs + config.cyclePauseMs; // Total cycle + pause duration

  const elapsedMs = Math.max(0, Date.now() - officialPopupCycleStartedAt);
  const elapsedCycleMs = totalCycleMs > 0 ? (elapsedMs % totalCycleMs) : 0;

  // Jeda setelah 1x putaran SELURUH aparatur selesai (Sembunyi selama cyclePauseMs)
  if (elapsedCycleMs >= activeCycleMs) {
    container.classList.remove('is-visible');
    container.hidden = true;
    if (officialPopupSwapTimer) {
      clearTimeout(officialPopupSwapTimer);
      officialPopupSwapTimer = null;
    }
    return;
  }

  container.hidden = false;
  container.classList.remove('left', 'right', 'top-left', 'top-right', 'center');
  container.classList.add(config.position);

  // Tampil KONTINU (tanpa jeda tutup) dari staf 1 sampai staf N dalam 1 siklus aktif
  container.classList.add('is-visible');

  const slot = Math.min(totalItems - 1, Math.floor(elapsedCycleMs / itemDurationMs));
  const item = config.items[slot] || config.items[0];
  const key = JSON.stringify({ slot, totalItems, label: config.title, position: config.position, item });

  if (lastOfficialPopupKey !== key) {
    lastOfficialPopupKey = key;
    if (officialPopupSwapTimer) {
      clearTimeout(officialPopupSwapTimer);
      officialPopupSwapTimer = null;
    }

    const message = item.message || 'Siap melayani masyarakat dengan cepat, ramah, dan transparan.';
    const existingWrapper = container.querySelector('.official-popup-wrapper');
    const newInnerHtml = `
      <div class="chat-card-topbar official-bar">
        <div class="chat-status-indicator">
          <span class="chat-pulse-dot official-dot"></span>
          <span class="chat-status-text">${esc(config.title)} (${slot + 1}/${totalItems})</span>
        </div>
        <div class="chat-live-badge official-live">AKTIF</div>
      </div>
      <div class="chat-profile-card">
        <div class="chat-avatar-frame official-frame">
          <img class="leader-photo" src="${esc(item.photoUrl)}" alt="Foto Aparatur">
          <span class="chat-avatar-check official-check" title="Aparatur Aktif">✓</span>
        </div>
        <div class="leader-info">
          <strong class="popup-name-fit" data-max-size="${popupNameMaxFontSize(item.name || item.title || 'Aparatur Desa')}" title="${esc(item.name || item.title || 'Aparatur Desa')}">${esc(item.name || item.title || 'Aparatur Desa')}</strong>
          ${item.title ? `<small class="popup-title-fit" data-max-size="${popupTitleMaxFontSize(item.title)}" title="${esc(item.title)}">${esc(item.title)}</small>` : ''}
        </div>
      </div>
      <div class="chat-speech-container official-speech">
        <div class="chat-speech-tail"></div>
        <div class="chat-speech-box">
          <div class="chat-speech-meta">
            <span class="chat-sender-label official-label"><span class="chat-icon">💬</span> Pelayanan Aparatur</span>
            <span class="chat-time">Baru saja</span>
          </div>
          <div class="chat-speech-text">
            <p>${esc(message)}</p>
          </div>
          <div class="chat-speech-footer">
            <span class="chat-official-seal official-seal">✓ Siap Melayani (${slot + 1}/${totalItems})</span>
            <span class="chat-read-ticks">✓✓</span>
          </div>
        </div>
      </div>
    `;

    if (existingWrapper && container.classList.contains('is-visible') && !container.hidden) {
      // Smooth cross-fade transition between officer 1 to N
      existingWrapper.classList.add('is-swapping');
      officialPopupSwapTimer = setTimeout(() => {
        officialPopupSwapTimer = null;
        if (container.hidden || !container.classList.contains('is-visible')) return;
        existingWrapper.innerHTML = newInnerHtml;
        fitPopupNames(container);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            existingWrapper.classList.remove('is-swapping');
          });
        });
      }, 250);
    } else {
      // First render / initial popup opening
      container.innerHTML = `<div class="official-popup-wrapper">${newInnerHtml}</div>`;
      fitPopupNames(container);
    }
  }
}

function bmkgEl(selector) {
  const key = String(selector || '').replace(/^#/, '');
  if (typeof $ === 'function') {
    const found = $(key);
    if (found) return found;
  }
  return document.getElementById(key) || document.querySelector(selector);
}

function bmkgShow(el) {
  if (!el) return;
  el.hidden = false;
  el.removeAttribute('hidden');
  el.classList.add('is-visible');

  // Play alert sound based on popup type
  if (el.id === 'earthquakePopup') {
    playEarthquakeAlertSound();
  } else if (el.id === 'weatherAlertPopup') {
    playWeatherAlertSound();
  }
}

function bmkgHide(el) {
  if (!el) return;
  el.classList.remove('is-visible');
  el.hidden = true;
  el.setAttribute('hidden', '');
  delete el.dataset.bmkgOwner;

  // Stop alert sound
  if (el.id === 'earthquakePopup') {
    stopEarthquakeAlertSound();
  }
}

function playEarthquakeAlertSound() {
  try {
    const snd = document.getElementById('alertSoundEarthquake');
    if (snd && snd.paused) {
      snd.currentTime = 0;
      snd.play().catch(err => console.warn('[BMKG] Audio gempa diblokir browser. Klik layar sekali.', err));
    }
  } catch (e) { console.error('[BMKG] Audio error:', e); }
}

function stopEarthquakeAlertSound() {
  try {
    const snd = document.getElementById('alertSoundEarthquake');
    if (snd) {
      snd.pause();
      snd.currentTime = 0;
    }
  } catch (e) {}
}

function playWeatherAlertSound() {
  try {
    const snd = document.getElementById('alertSoundWeather');
    if (snd && snd.paused) {
      snd.currentTime = 0;
      snd.play().catch(() => {});
    }
  } catch (e) {}
}

function bmkgEscape(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[c]));
}

function bmkgFitText(el, minSize = 10, maxSize = 100) {
  if (!el) return;
  el.style.fontSize = maxSize + 'px';
  let size = maxSize;
  while (size > minSize && (el.scrollHeight > el.offsetHeight || el.scrollWidth > el.offsetWidth)) {
    size -= 1;
    el.style.fontSize = size + 'px';
  }
}

function bmkgPopupConfig() {
  return state?.earthquakePopup || {};
}

function bmkgUpdateLokasiFromState(data) {
  const loc = data?.weather?.location || data?.bmkgLocation || data?.bmkg?.location || {};
  const lat = bmkgNumber(loc.lat ?? loc.latitude);
  const lon = bmkgNumber(loc.lon ?? loc.longitude);
  const identity = data?.identity || {};
  const next = {
    lat: lat == null ? null : lat,
    lon: lon == null ? null : lon,
    adm4: loc.adm4 || data?.bmkg?.adm4 || '',
    nama: loc.nama || loc.desa || loc.kelurahan || identity.regionName || identity.villageName || identity.name || '',
    kecamatan: loc.kecamatan || identity.district || '',
    kabupaten: loc.kabupaten || loc.kotkab || identity.regency || identity.city || '',
    provinsi: loc.provinsi || identity.province || ''
  };
  bmkgLokasiDesa = next;
}

function bmkgQuakeAgeHours(gempa) {
  const raw = String(gempa?.dateTime || gempa?.DateTime || '').trim();
  if (!raw) return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  return Math.max(0, (Date.now() - ms) / 3600000);
}

function bmkgNumber(value) {
  const n = Number(String(value == null ? '' : value).replace(',', '.').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function bmkgParseKoordinatGempa(value) {
  if (!value) return null;
  const parts = String(value).split(',').map(v => bmkgNumber(v.trim()));
  if (parts.length < 2 || parts[0] == null || parts[1] == null) return null;
  return { lat: parts[0], lon: parts[1] };
}

function bmkgFormatCoordinates(lat, lon) {
  if (lat == null || lon == null) return '-';
  const latStr = Math.abs(lat).toFixed(2);
  const lonStr = Math.abs(lon).toFixed(2);
  const latDir = lat >= 0 ? 'LU' : 'LS';
  const lonDir = lon >= 0 ? 'BT' : 'BB';
  return `${latStr}° ${latDir}, ${lonStr}° ${lonDir}`;
}

function bmkgHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}


function bmkgFormatKm(value) {
  if (!Number.isFinite(value)) return '-';
  if (value < 1) return `${rupiah.format(Math.round(value * 1000))} m`;
  if (value < 10) return `${value.toFixed(1).replace('.', ',')} km`;
  return `${rupiah.format(Math.round(value))} km`;
}

function bmkgMagnitudeNumber(value) {
  return bmkgNumber(String(value ?? '').replace(',', '.'));
}

function bmkgGempaAdaPotensiTsunami(gempa) {
  const text = String(gempa?.Potensi || gempa?.potential || '').toLowerCase();
  if (!text.includes('tsunami')) return false;
  return !(text.includes('tidak') || text.includes('none') || text.includes('no tsunami'));
}

function bmkgNormalizeRegionText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\b(kabupaten|kab\.|kota|kec\.|kecamatan|provinsi|prov\.|desa|kelurahan|nagari|gampong|kampung|pekon|lembang)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function bmkgRegionKeywordsDinamis() {
  const lokasi = bmkgLokasiDesa || {};
  const values = [
    lokasi.nama,
    lokasi.kecamatan,
    lokasi.kabupaten,
    lokasi.provinsi
  ];

  const keywords = [];
  values.forEach(value => {
    const raw = String(value || '').trim().toLowerCase();
    const normalized = bmkgNormalizeRegionText(value);
    [raw, normalized].forEach(item => {
      if (item && item.length >= 3 && !keywords.includes(item)) keywords.push(item);
    });
  });

  return keywords;
}

function bmkgGempaWilayahCocok(gempa) {
  const combinedRaw = [
    gempa?.Dirasakan,
    gempa?.felt,
    gempa?.Wilayah,
    gempa?.region,
    gempa?.area,
    gempa?.Lokasi
  ].filter(Boolean).join(' ');

  const combined = combinedRaw.toLowerCase();
  const normalizedCombined = bmkgNormalizeRegionText(combinedRaw);
  const keywords = bmkgRegionKeywordsDinamis();
  const keyword = keywords.find(item => combined.includes(item) || normalizedCombined.includes(item));

  return { cocok: Boolean(keyword), keyword: keyword || '' };
}

function bmkgEvaluasiGempaUntukPopup(gempa, jarakKm) {
  const cfg = bmkgPopupConfig();
  const magnitude = bmkgMagnitudeNumber(gempa?.Magnitude ?? gempa?.magnitude);
  const maxDistanceKm = Math.max(1, Number(cfg.maxDistanceKm || 500));
  const minMagnitude = Math.max(0, Number(cfg.minMagnitude || 5));
  const maxAgeHours = Math.max(1, Number(cfg.maxAgeHours || 6));
  const ageHours = bmkgQuakeAgeHours(gempa);
  if (ageHours != null && ageHours > maxAgeHours) {
    return { tampil: false, alasan: `diabaikan otomatis: data gempa sudah ${ageHours.toFixed(1)} jam, batas ${maxAgeHours} jam` };
  }

  const dekat = Number.isFinite(jarakKm) && jarakKm <= maxDistanceKm;
  const besar = magnitude != null && magnitude >= minMagnitude;
  const tsunami = cfg.showTsunami !== false && bmkgGempaAdaPotensiTsunami(gempa);
  const wilayah = cfg.showFelt !== false ? bmkgGempaWilayahCocok(gempa) : { cocok: false, keyword: '' };

  if (dekat) return { tampil: true, alasan: `jarak ${bmkgFormatKm(jarakKm)} dari desa` };
  if (besar) return { tampil: true, alasan: `magnitudo M ${magnitude}` };
  if (tsunami) return { tampil: true, alasan: 'ada potensi tsunami' };
  if (wilayah.cocok) return { tampil: true, alasan: `wilayah dirasakan mencakup ${wilayah.keyword}` };

  return {
    tampil: false,
    alasan: `diabaikan otomatis: jarak ${bmkgFormatKm(jarakKm)}, magnitudo ${magnitude ?? '-'}, tidak mencakup wilayah ADM4 aktif, dan tidak ada potensi tsunami`
  };
}

function bmkgFutureUntil(value) {
  return Number(value || 0) > correctedNow().getTime();
}

function bmkgHideIfOwned(selector, owner) {
  const el = bmkgEl(selector);
  if (!el) return;
  if (el.dataset.bmkgOwner === owner) bmkgHide(el);
}

function bmkgWeatherAlertSignature(alert) {
  return String(alert?.popupSignature || [alert?.title || '', alert?.text || alert?.area || '', alert?.validUntil || ''].join('|'));
}


function isWeatherAlertPopupVisible() {
  const weather = $('weatherAlertPopup');
  return !!(weather && !weather.hidden && weather.classList.contains('is-visible'));
}

function ensureBmkgPopupMonitor() {
  if (bmkgPopupMonitorTimer) return;
  bmkgPopupMonitorTimer = setInterval(() => {
    const data = window.__desaInfoLatestState || state;
    if (!data) return;
    const ep = data.earthquakePopup || {};
    const alert = data.weatherAlert || {};
    const earthquakeArmed = ep.enabled !== false && (
      bmkgFutureUntil(ep.testUntil) ||
      bmkgFutureUntil(ep.manualUntil) ||
      bmkgFutureUntil(ep.activeUntil) ||
      ep.forceShow === true ||
      ((ep.active === true || ep.visible === true) && bmkgFutureUntil(ep.activeUntil || ep.manualUntil || ep.testUntil))
    );
    const weatherArmed = (bmkgFutureUntil(alert.testUntil) || Number(alert.popupUntil || 0) > Date.now());
    if (earthquakeArmed && !isEarthquakePopupVisible()) bmkgRenderEarthquakeFromState(data);
    if (weatherArmed && !isWeatherAlertPopupVisible()) bmkgRenderWeatherAlertFromState(data);
  }, 1000);
}

function bmkgRenderWeatherAlertFromState(data) {
  const alert = data?.weatherAlert || {};
  const popup = bmkgEl('#weatherAlertPopup');
  if (!popup) return false;

  const testActive = bmkgFutureUntil(alert.testUntil);
  const signature = bmkgWeatherAlertSignature(alert);
  const dismissed = signature && String(alert.dismissedSignature || '') === signature;
  const realUntil = Number(alert.popupUntil || 0);
  const realActive = alert.enabled !== false &&
    alert.active === true &&
    !alert.testMode &&
    !dismissed &&
    realUntil > correctedNow().getTime();

  if (!testActive && !realActive) {
    bmkgHideIfOwned('#weatherAlertPopup', 'state-weather');
    return false;
  }

  const mode = String(alert.filterMode || '').toLowerCase();
  const modeLabel = mode === 'national' ? 'NASIONAL' : mode === 'province' ? 'PROVINSI' : 'LOKAL';
  const title = alert.title || (testActive ? 'Tes Popup Cuaca' : 'Peringatan Dini Cuaca BMKG');
  const text = alert.text || alert.area || 'Peringatan cuaca aktif.';
  const area = alert.area && alert.area !== text ? alert.area : '';
  const validUntil = alert.validUntil || '';
  const source = testActive ? 'Mode uji tampilan' : (alert.source || 'BMKG');

  popup.innerHTML = `
    <div class="weather-alert-shell">
      <div class="weather-alert-topline">
        <div class="weather-alert-badge">
          <span class="weather-alert-dot"></span>
          ${testActive ? 'TES POPUP CUACA EKSTREM' : `PERINGATAN DINI CUACA BMKG (${modeLabel})`}
        </div>
      </div>
      <div class="weather-alert-content">
        <div class="weather-alert-icon">
          <img src="/assets/icons/weather-cloud.webp" alt="Cuaca BMKG">
        </div>
        <div class="weather-alert-text-block">
          <strong>${bmkgEscape(title)}</strong>
          <p>${bmkgEscape(text)}</p>
          ${area ? `<div class="weather-alert-area">${bmkgEscape(area)}</div>` : ''}
        </div>
      </div>
      <div class="weather-alert-footer">
        <span>${bmkgEscape(validUntil ? `Berlaku: ${validUntil} • Sumber: ${source}` : `Sumber resmi: ${source}`)}</span>
      </div>
    </div>
  `;
  popup.dataset.bmkgOwner = 'state-weather';
  bmkgShow(popup);

  requestAnimationFrame(() => {
    bmkgFitText(popup.querySelector('strong'), 18, 41);
    bmkgFitText(popup.querySelector('p'), 14, 28);
  });

  clearTimeout(window.__bmkgStateWeatherTimer);
  const until = Number(testActive ? alert.testUntil : realUntil);
  window.__bmkgStateWeatherTimer = setTimeout(() => {
    bmkgHideIfOwned('#weatherAlertPopup', 'state-weather');
  }, Math.max(500, until - correctedNow().getTime()));
  return true;
}

function bmkgNormalizeQuakeForState(quake) {
  return {
    magnitude: quake?.magnitude || quake?.Magnitude || quake?.mag || quake?.m || '-',
    date: quake?.date || quake?.Tanggal || '',
    time: quake?.time || quake?.Jam || '',
    dateTime: quake?.dateTime || quake?.DateTime || '',
    depth: quake?.depth || quake?.Kedalaman || '-',
    region: quake?.region || quake?.Wilayah || quake?.location || quake?.lokasi || quake?.area || quake?.locationText || '-',
    potential: quake?.potential || quake?.Potensi || quake?.tsunami || '',
    felt: quake?.felt || quake?.Dirasakan || '-',
    coordinates: quake?.coordinates || quake?.Coordinates || quake?.coord || '',
    dataSource: quake?.dataSource || quake?._dataSource || quake?.sourceLabel || quake?.source || 'BMKG',
    sourceLabel: quake?.sourceLabel || quake?.dataSource || quake?._dataSource || quake?.source || 'BMKG',
    eventId: quake?.eventId || quake?.fingerprint || ''
  };
}

function bmkgActiveUntil(popupCfg, testActive) {
  const values = testActive
    ? [popupCfg?.testUntil]
    : [popupCfg?.manualUntil, popupCfg?.activeUntil];
  return values.map(v => Number(v || 0)).filter(v => Number.isFinite(v)).reduce((max, v) => Math.max(max, v), 0);
}

function bmkgLooksLikeTestQuake(quake) {
  const text = [quake?.mode, quake?.source, quake?.region, quake?.potential, quake?.felt, quake?.dataSource, quake?.sourceLabel]
    .map(v => String(v || '').toLowerCase()).join(' ');
  return text.includes('simulasi') || text.includes('mode uji') || text.includes('tes tampilan') || text.includes('dummy') || text.includes('pengujian');
}

function bmkgQuakeHasRealContent(quake) {
  const normalized = bmkgNormalizeQuakeForState(quake || {});
  const mag = String(normalized.magnitude || '').trim();
  const region = String(normalized.region || '').trim();
  if (!mag || mag === '-') return false;
  if (!region || region === '-') return false;
  return true;
}

function bmkgPickEarthquakePayload(data, testActive) {
  const popupCfg = data?.earthquakePopup || {};
  if (testActive && data?.earthquakeTest) return { payload: data.earthquakeTest, isTest: true };

  const candidates = [
    popupCfg.data,
    data?.earthquake,
    popupCfg,
    data?.bmkg?.earthquake?.latest,
    data?.bmkg?.latestEarthquake,
    data?.bmkg?.gempa
  ].filter(item => item && typeof item === 'object');

  for (const item of candidates) {
    if (bmkgQuakeHasRealContent(item) && !bmkgLooksLikeTestQuake(item)) {
      return { payload: item, isTest: false };
    }
  }

  if (data?.earthquakeTest && bmkgFutureUntil(popupCfg.testUntil)) {
    return { payload: data.earthquakeTest, isTest: true };
  }

  return { payload: null, isTest: false };
}

function bmkgRenderEarthquakeFromState(data) {
  const popupCfg = data?.earthquakePopup || {};
  const testActive = popupCfg.enabled !== false && bmkgFutureUntil(popupCfg.testUntil);
  const until = bmkgActiveUntil(popupCfg, testActive);
  const serverNow = correctedNow().getTime();
  const hardWindowActive = bmkgFutureUntil(popupCfg.activeUntil || popupCfg.manualUntil || popupCfg.testUntil);
  const hardActive = popupCfg.forceShow === true || ((popupCfg.active === true || popupCfg.visible === true) && hardWindowActive);
  const manualActive = popupCfg.enabled !== false && (testActive || until > serverNow || hardActive);
  const popup = bmkgEl('#earthquakePopup');
  if (!popup) return false;

  if (!manualActive) {
    bmkgHideIfOwned('#earthquakePopup', 'state-earthquake');
    return false;
  }

  const picked = bmkgPickEarthquakePayload(data, testActive);
  if (!picked.payload) {
    console.info('[BMKG] Popup gempa tidak ditampilkan: data gempa valid belum tersedia.', popupCfg);
    bmkgHideIfOwned('#earthquakePopup', 'state-earthquake');
    return false;
  }

  const quake = bmkgNormalizeQuakeForState(picked.payload);
  const isTest = picked.isTest || bmkgLooksLikeTestQuake(picked.payload);
  const sourceKey = String(popupCfg.sourceKey || quake.sourceKey || quake.source || '').toLowerCase();
  const isActivityRealtime = /webrealtime|activity|aktivitas/.test(sourceKey) || String(popupCfg.sourceLabel || quake.sourceLabel || quake.dataSource || '').toLowerCase().includes('aktivitas real-time');

  // Data Expiry Warning for Earthquake
  const lastSync = Number(quake.lastSync || 0);
  const isStale = lastSync > 0 && (Date.now() - lastSync) > 24 * 3600 * 1000;

  const label = isTest ? 'TES POPUP GEMPA' : (isActivityRealtime ? 'INFO AKTIVITAS GEMPA REAL-TIME' : 'INFO GEMPA BMKG TERBARU');
  const liveLabel = isStale ? 'DATA CACHE (LAMA)' : (isTest ? 'MODE UJI' : (isActivityRealtime ? 'AKTIVITAS REAL-TIME BMKG' : 'GEMPA TERBARU BMKG'));
  const waktu = quake.date && quake.time ? `${quake.date} • ${quake.time}` : (quake.dateTime || quake.time || '-');

  let jarak = '';
  let jarakKm = NaN;
  const coord = bmkgParseKoordinatGempa(quake.coordinates);
  let quakeCoordinates = String(quake.coordinates || '').trim() || '-';
  if (coord) {
    quakeCoordinates = bmkgFormatCoordinates(coord.lat, coord.lon);
    if (bmkgLokasiDesa && bmkgLokasiDesa.lat != null && bmkgLokasiDesa.lon != null) {
      jarakKm = bmkgHaversineKm(bmkgLokasiDesa.lat, bmkgLokasiDesa.lon, coord.lat, coord.lon);
      jarak = bmkgFormatKm(jarakKm);
    }
  }

  // Jalur test/manual dari dashboard wajib tampil. Popup otomatis hanya muncul untuk eventId gempa baru.
  const forcedByServer = !isTest && (popupCfg.forceShow === true || ((popupCfg.active === true || popupCfg.visible === true) && hardWindowActive) || popupCfg.showReason === 'manual_bmkg_realtime');
  if (!isTest && !forcedByServer && !bmkgFutureUntil(popupCfg.manualUntil)) {
    const evaluasi = bmkgEvaluasiGempaUntukPopup(quake, jarakKm);
    if (!evaluasi.tampil) {
      console.info('[BMKG] Popup gempa otomatis tidak ditampilkan:', evaluasi.alasan);
      bmkgHideIfOwned('#earthquakePopup', 'state-earthquake');
      return false;
    }
  }

  const sourceLabel = popupCfg.sourceLabel || quake.sourceLabel || quake.dataSource || 'BMKG';
  const quakePotential = String(quake.potential || '').trim() || 'Tidak ada informasi potensi tsunami';
  const quakeFelt = String(quake.felt || '').trim() || '-';
  const popupNote = isTest
    ? 'Ini simulasi tampilan, bukan data BMKG asli.'
    : `Data resmi ${sourceLabel}. Parameter gempa dapat berubah mengikuti pembaruan BMKG.`;

  popup.innerHTML = `
    <div class="earthquake-full-shell ${isStale ? 'data-stale' : ''}">
      <div class="earthquake-topline">
        <div class="earthquake-badge">${bmkgEscape(label)}</div>
        <div class="earthquake-live">${bmkgEscape(liveLabel)}</div>
      </div>
      <div class="earthquake-main-row">
        <div class="earthquake-magnitude-card">
          <span>MAGNITUDO</span>
          <strong>M ${bmkgEscape(quake.magnitude)}</strong>
        </div>
        <div class="earthquake-location-card">
          <span>LOKASI GEMPA</span>
          <strong>${bmkgEscape(quake.region)}</strong>
        </div>
      </div>
      <div class="earthquake-info-grid">
        <div><span>Waktu Kejadian</span><strong>${bmkgEscape(waktu)}</strong></div>
        <div><span>Kedalaman</span><strong>${bmkgEscape(quake.depth)}</strong></div>
        <div><span>Koordinat</span><strong>${bmkgEscape(quakeCoordinates)}</strong></div>
        <div><span>Dirasakan</span><strong>${bmkgEscape(quakeFelt)}</strong></div>
        <div><span>Jarak ke Desa</span><strong>${bmkgEscape(jarak || '-')}</strong></div>
        <div class="${/tsunami/i.test(quakePotential) && !/tidak/i.test(quakePotential) ? 'tsunami-alert-box' : ''}"><span>Potensi</span><strong>${bmkgEscape(quakePotential)}</strong></div>
      </div>
      <div class="earthquake-bottom-note">
        <strong>Sumber: ${bmkgEscape(sourceLabel)}${isStale ? ' (Cache)' : ''}</strong>
        <span>${bmkgEscape(popupNote)}</span>
      </div>
    </div>
  `;
  popup.dataset.bmkgOwner = 'state-earthquake';
  popup.dataset.eventId = popupCfg.eventId || quake.eventId || '';
  bmkgShow(popup);

  requestAnimationFrame(() => {
    bmkgFitText(popup.querySelector('.earthquake-location-card strong'), 24, 62);
    // DIRASAKAN dan POTENSI seringkali panjang, berikan prioritas pengecilan lebih agresif
    popup.querySelectorAll('.earthquake-info-grid strong').forEach(el => bmkgFitText(el, 14, 38));
    bmkgFitText(popup.querySelector('.earthquake-bottom-note span'), 18, 28);
  });

  tickLeaderPopup();

  const hardUntil = Number(popupCfg.activeUntil || popupCfg.manualUntil || popupCfg.testUntil || 0);
  const hideAt = hardUntil > serverNow ? hardUntil : (until > serverNow ? until : serverNow + Number(popupCfg.showMs || 30000));
  clearTimeout(lastBmkgEarthquakeHideTimer || window.__bmkgStateEarthquakeTimer);
  lastBmkgEarthquakeHideTimer = setTimeout(() => {
    bmkgHideIfOwned('#earthquakePopup', 'state-earthquake');
    tickLeaderPopup();
  }, Math.max(500, hideAt - serverNow));
  window.__bmkgStateEarthquakeTimer = lastBmkgEarthquakeHideTimer;
  lastBmkgEarthquakeEventId = popupCfg.eventId || quake.eventId || String(hideAt);
  return true;
}

function renderBmkgPopupState(data) {
  bmkgRenderWeatherAlertFromState(data);
  bmkgRenderEarthquakeFromState(data);
}

function renderWaveText(el, text) {
  if (!el) return;
  const raw = String(text || '').trim();
  if (!raw) {
    el.innerHTML = '';
    return;
  }
  const currentRaw = el.getAttribute('data-raw-title');
  if (currentRaw === raw && el.children.length > 0) {
    return;
  }
  el.setAttribute('data-raw-title', raw);
  const chars = Array.from(raw);
  const html = chars.map((ch, idx) => {
    if (ch === ' ') {
      return '<span class="wave-char-space">&nbsp;</span>';
    }
    const delay = (idx * 0.05).toFixed(2);
    return `<span class="wave-char" style="animation-delay: ${delay}s;">${esc(ch)}</span>`;
  }).join('');

  el.innerHTML = html;
}

function triggerVillageNameEffect(el) {
  if (!el || document.body.classList.contains('motion-off')) return;
  el.removeAttribute('data-raw-title');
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
  updateRegionDynamicLabels(data.identity || {});
  renderProfile(identityProfileItems(data.identity || {}, data.profileStats || data.profile || []));
  renderNews(data.news || []);
  renderApb(data.apbdesa || {});
  syncApbVideoRotation(data);
  renderProgramsAndPotensi(data.programs || [], data.potensi || [], data.identity || {});
  renderContact(data.contact || {});
  renderAnnouncements(data.announcements || []);
  renderServices(data.services || [], data.identity || {});
  renderFooter(data.footer || {});
  renderLeaderPopup(data.leaderPopup || {});
  renderOfficialPopup(data.officialPopup || {});
  renderBmkgPopupState(data);
  ensureBmkgPopupMonitor();
  bindIpQrPopupTrigger();
  ensureInitialIpQrPopupOnStart();
  tickClock();
}


function weatherIconImageHtml(weather) {
  const condition = String(weather?.condition || weather?.status || weather?.iconText || '').toLowerCase();
  const src = /(cerah|panas|sun|clear)/i.test(condition) ? '/assets/icons/weather-sun.webp' : '/assets/icons/weather-cloud.webp';
  return `<img src="${src}" alt="Cuaca" loading="lazy">`;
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

  // Dynamic Browser Title Professional Touch
  if (nextVillageName) {
    document.title = "Display - " + nextVillageName;
  }

  if (villageNameEl) {
    renderWaveText(villageNameEl, nextVillageName);
  }
  const regionInfo = [identity.district, identity.regency || identity.city, identity.province].filter(Boolean).join(' · ');
  $('regionText').textContent = regionInfo || 'Kecamatan Contoh · Kabupaten/Kota Contoh · Provinsi Contoh';

  const sloganEl = $('sloganText');
  const nextSloganText = identity.subtitle || identity.slogan || 'Melayani dengan cepat, mudah dan transparan';
  if (sloganEl) {
    renderWaveText(sloganEl, nextSloganText);
  }
  const weather = data.weather || {};
  const rawTemp = String(weather.temperature || '--°C').trim();
  const formattedTemp = rawTemp.includes('°')
    ? rawTemp.replace(/°C?/i, '<span class="temp-unit">°C</span>')
    : `${rawTemp}<span class="temp-unit">°C</span>`;
  $('temperatureText').innerHTML = formattedTemp;

  const humidityText = weather.humidity ? `RH ${weather.humidity}${String(weather.humidity).includes('%') ? '' : '%'}` : '';
  let weatherDetails = [weather.condition || weather.status || 'Menunggu BMKG', humidityText, weather.source === 'BMKG' ? 'BMKG' : ''].filter(Boolean).join(' • ');

  // Data Expiry Warning for Weather
  const lastSync = Number(weather.lastSync || 0);
  if (lastSync > 0 && (Date.now() - lastSync) > 24 * 3600 * 1000) {
    weatherDetails += ' (Cache)';
    $('weatherText').classList.add('data-stale');
  } else {
    $('weatherText').classList.remove('data-stale');
  }

  $('weatherText').textContent = weatherDetails || 'Menunggu BMKG';
  $('weatherIcon').innerHTML = weatherIconImageHtml(weather);
}

// getProfileIconHtml moved to module

// renderProfile moved to module

// safeLocalImageUrl moved to module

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
  const label = item.imageLabel || 'Dokumentasi Berita';
  const date = formatIsoLong(item.dateIso, locale) || item.date || '';

  const html = `<div class="news-slide">
    <div class="news-photo-box">
      <img src="${esc(imageUrl)}" alt="${esc(item.title || 'Foto Berita')}" class="news-photo-img" onerror="this.src='/assets/news-default.webp'">
      ${label ? `<span class="news-photo-tag">${esc(label)}</span>` : ''}
    </div>
    <div class="news-content-box">
      <div class="news-meta-row">
        <span class="news-badge-tag">BERITA ${index + 1}/${list.length}</span>
        <span class="news-date-text">${esc(date)}</span>
      </div>
      <div class="news-title">${esc(item.title)}</div>
      <div class="news-text">${esc(item.text)}</div>
    </div>
  </div>`;
  mountSmoothSlide('newsList', html);
}

/* APBDesa rendering moved to display-apb.js. */

function getProgramIconHtml(item, index) {
  const title = String(item?.title || '').toLowerCase();
  const text = String(item?.text || '').toLowerCase();
  const hay = `${title} ${text}`;
  if (hay.includes('tani') || hay.includes('kebun') || hay.includes('perkebunan') || hay.includes('pertanian') || hay.includes('panen') || hay.includes('sawah')) {
    return '<img src="/assets/icons/program-mandiri.webp" alt="Pertanian" loading="lazy">';
  }
  if (hay.includes('wisata') || hay.includes('budaya') || hay.includes('ekowisata') || hay.includes('alam') || hay.includes('tradisi') || hay.includes('pantai')) {
    return '<img src="/assets/icons/program-lestari.webp" alt="Wisata" loading="lazy">';
  }
  if (hay.includes('umkm') || hay.includes('usaha') || hay.includes('produksi') || hay.includes('kerajinan') || hay.includes('dagang') || hay.includes('pasar')) {
    return '<img src="/assets/icons/service-usaha.webp" alt="UMKM" loading="lazy">';
  }
  if (hay.includes('ternak') || hay.includes('ikan') || hay.includes('perikanan') || hay.includes('peternakan') || hay.includes('tambak')) {
    return '<img src="/assets/icons/program-sehat.webp" alt="Peternakan" loading="lazy">';
  }
  if (hay.includes('sehat') || hay.includes('kesehatan') || hay.includes('medis') || hay.includes('posyandu')) {
    return '<img src="/assets/icons/program-sehat.webp" alt="Program Sehat" loading="lazy">';
  }
  if (hay.includes('cerdas') || hay.includes('pendidikan') || hay.includes('edukasi') || hay.includes('belajar') || hay.includes('literasi')) {
    return '<img src="/assets/icons/program-cerdas.webp" alt="Program Cerdas" loading="lazy">';
  }
  if (hay.includes('lestari') || hay.includes('lingkungan') || hay.includes('hijau') || hay.includes('sampah') || hay.includes('konservasi')) {
    return '<img src="/assets/icons/program-lestari.webp" alt="Program Lestari" loading="lazy">';
  }
  if (hay.includes('mandiri') || hay.includes('ekonomi') || hay.includes('usaha') || hay.includes('umkm') || hay.includes('wisata') || hay.includes('ketahanan')) {
    return '<img src="/assets/icons/program-mandiri.webp" alt="Program Mandiri" loading="lazy">';
  }
  const fallbacks = [
    '<img src="/assets/icons/program-sehat.webp" alt="Program" loading="lazy">',
    '<img src="/assets/icons/program-cerdas.webp" alt="Program" loading="lazy">',
    '<img src="/assets/icons/service-usaha.webp" alt="Program" loading="lazy">',
    '<img src="/assets/icons/program-lestari.webp" alt="Program" loading="lazy">'
  ];
  return fallbacks[index % fallbacks.length];
}

function renderProgramsAndPotensi(programsItems, potensiItems, identity) {
  const regionType = String(identity?.regionType || state?.identity?.regionType || 'Desa').trim();
  const labels = regionTypeDynamicLabels(regionType);

  // Switch mode every 60 seconds (1 minute)
  const modeIndex = Math.floor(Date.now() / 60000) % 2;
  const isPotensiMode = (modeIndex === 1);

  const ribbonText = isPotensiMode ? labels.potensiRibbon : 'PROGRAM UNGGULAN';
  const rawItems = isPotensiMode ? potensiItems : programsItems;
  const emptyText = isPotensiMode ? labels.potensiEmpty : 'Belum ada program unggulan.';

  const list = (Array.isArray(rawItems) ? rawItems : []).filter(item => item && (item.title || item.text)).slice(0, MAX_DISPLAY_PROGRAMS);
  const key = hashText(JSON.stringify({
    modeIndex,
    ribbonText,
    list: list.map(item => ({
      title: item?.title || '',
      text: item?.text || ''
    }))
  }));
  if (key === lastProgramsRenderKey) return;
  lastProgramsRenderKey = key;

  const ribbonEl = $('programRibbon');
  if (ribbonEl) ribbonEl.textContent = ribbonText;

  const programList = $('programList');
  if (!programList) return;

  if (!list.length) {
    programList.innerHTML = `<div class="empty-slide program-empty">${esc(emptyText)}</div>`;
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

function renderPrograms(items) {
  renderProgramsAndPotensi(items || [], state?.potensi || [], state?.identity || {});
}

// renderContact moved to module

function renderAnnouncements(items) {
  const list = (Array.isArray(items) ? items : []).filter(item => item && (item.title || item.text || item.dateIso || item.day || item.month || item.year));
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
  const html = `<div class="announcement-slide">
    <div class="announcement-top">
      <div class="date-box date-box-large"><span class="day">${esc(d.day)}</span><span class="month">${esc(d.month)}</span><span class="year">${esc(d.year)}</span></div>
      <div class="slide-meta">PENGUMUMAN ${index + 1}/${list.length}</div>
    </div>
    <div class="announcement-title">${esc(item.title)}</div>
    <div class="announcement-text">${esc(item.text)}</div>
  </div>`;
  mountSmoothSlide('announcementList', html);
}

// getServiceIconHtml moved to module

// renderServices moved to module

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

let runningTextRaf = null;
let runningTextState = null;

function stopRunningTextAnimation() {
  if (runningTextRaf) {
    cancelAnimationFrame(runningTextRaf);
    runningTextRaf = null;
  }
}

function syncRunningTextAnimation(forceRestart = false) {
  const ticker = $('runningText');
  const wrap = ticker?.parentElement;
  if (!ticker || !wrap) return;

  const text = String(ticker.textContent || '').trim();
  if (!text) {
    stopRunningTextAnimation();
    ticker.style.transform = 'translate3d(0px, -50%, 0)';
    return;
  }

  const wrapWidth = Math.max(1, Math.round(wrap.clientWidth || wrap.getBoundingClientRect().width || 1200));
  const textWidth = Math.max(1, Math.ceil(ticker.scrollWidth || ticker.getBoundingClientRect().width || wrapWidth));

  const edgeGap = 40;
  const startX = wrapWidth + edgeGap;
  const endX = -textWidth - edgeGap;

  const speedPxPerSec = Math.max(30, Math.min(140, 65 * (30 / runningTextSpeedSeconds())));

  if (forceRestart || !runningTextState || runningTextState.text !== text || runningTextState.startX !== startX || runningTextState.endX !== endX) {
    stopRunningTextAnimation();

    const initialX = (runningTextState && !forceRestart && runningTextState.text === text) ? runningTextState.x : startX;

    runningTextState = {
      ticker,
      text,
      startX,
      endX,
      x: initialX,
      speedPxPerMs: speedPxPerSec / 1000,
      lastTime: performance.now()
    };

    function tickMarquee(now) {
      if (!runningTextState) return;

      const dt = Math.max(0, Math.min(64, now - runningTextState.lastTime));
      runningTextState.lastTime = now;

      runningTextState.x -= runningTextState.speedPxPerMs * dt;

      if (runningTextState.x <= runningTextState.endX) {
        runningTextState.x = runningTextState.startX;
      }

      runningTextState.ticker.style.transform = `translate3d(${runningTextState.x.toFixed(2)}px, -50%, 0)`;

      runningTextRaf = requestAnimationFrame(tickMarquee);
    }

    runningTextState.lastTime = performance.now();
    runningTextRaf = requestAnimationFrame(tickMarquee);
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
  if (ticker) {
    ticker.textContent = text ? '“   ' + text + '   ”' : '';
  }
  scheduleRunningTextMeasure(true);
}

// bindIpQrPopupTrigger moved to module

async function getDashboardUrlForQr() {
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    const status = await response.json();
    lastStatusPayload = status;
  } catch (_) {}
  const fromStatus = String(lastStatusPayload?.dashboardUrl || '').trim();
  if (/^https?:\/\//i.test(fromStatus)) return fromStatus;
  const host = window.location.hostname || '127.0.0.1';
  const port = window.location.port || '8080';
  return `http://${host}:${port}`;
}

// showIpQrPopup moved to module

// hideIpQrPopup moved to module

function renderStandaloneQrCode(target, value) {
  if (!target) return;
  const normalizedValue = String(value || 'http://127.0.0.1:8080');
  if (lastIpQrValue === normalizedValue && target.childElementCount) return;
  lastIpQrValue = normalizedValue;
  renderQrSvg(target, normalizedValue, { modulePx: 8, label: 'QR Code IP Address Dashboard' });
}

// renderQrCode moved to module

function renderQrSvg(target, value, options = {}) {
  try {
    const matrix = createQrMatrix(String(value || ''));
    const quiet = 4;
    const size = matrix.length;
    const total = size + quiet * 2;
    const modulePx = Math.max(2, Number(options.modulePx || 4));
    const viewSize = total * modulePx;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${viewSize} ${viewSize}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.label || 'QR Code');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.dataset.qrRenderer = 'svg-valid-rs-v4';

    const bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('width', String(viewSize));
    bg.setAttribute('height', String(viewSize));
    bg.setAttribute('fill', '#fff');
    svg.appendChild(bg);

    let pathData = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (matrix[y][x]) {
          const px = (x + quiet) * modulePx;
          const py = (y + quiet) * modulePx;
          pathData += `M${px} ${py}h${modulePx}v${modulePx}h-${modulePx}z`;
        }
      }
    }
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', '#111');
    path.setAttribute('d', pathData);
    svg.appendChild(path);

    target.textContent = '';
    target.appendChild(svg);
  } catch (_) {
    target.textContent = 'QR';
  }
}

function createQrMatrix(text) {
  const rawBytes = Array.from(new TextEncoder().encode(String(text || '')));
  const spec = pickQrSpec(rawBytes.length);
  const version = spec.version;
  const size = 17 + version * 4;
  const dataCodewords = spec.dataCodewords;
  const eccCodewords = spec.eccCodewords;
  const maxBytes = Math.max(1, dataCodewords - 2);
  const bytes = rawBytes.slice(0, maxBytes);
  const bits = [];
  appendBits(bits, 0b0100, 4);
  appendBits(bits, bytes.length, 8);
  bytes.forEach(b => appendBits(bits, b, 8));
  const capacityBits = dataCodewords * 8;
  appendBits(bits, 0, Math.min(4, capacityBits - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => (n << 1) | b, 0));
  for (let pad = 0; data.length < dataCodewords; pad ^= 1) data.push(pad ? 0x11 : 0xec);
  const ecc = reedSolomonCompute(data, eccCodewords);
  const allBits = [];
  data.concat(ecc).forEach(b => appendBits(allBits, b, 8));

  const modules = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));
  const setFunc = (x, y, dark) => { modules[y][x] = !!dark; reserved[y][x] = true; };

  drawFinder(modules, reserved, 3, 3);
  drawFinder(modules, reserved, size - 4, 3);
  drawFinder(modules, reserved, 3, size - 4);
  for (let i = 0; i < size; i++) {
    if (!reserved[6][i]) setFunc(i, 6, i % 2 === 0);
    if (!reserved[i][6]) setFunc(6, i, i % 2 === 0);
  }
  drawAlignmentPatterns(modules, reserved, spec.alignment);
  setFunc(8, size - 8, true);
  reserveFormatAreas(reserved, size);

  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let vert = 0; vert < size; vert++) {
      const y = upward ? size - 1 - vert : vert;
      for (let dx = 0; dx < 2; dx++) {
        const x = right - dx;
        if (!reserved[y][x]) {
          let dark = bitIndex < allBits.length ? allBits[bitIndex++] === 1 : false;
          if ((x + y) % 2 === 0) dark = !dark;
          modules[y][x] = dark;
        }
      }
    }
    upward = !upward;
  }
  drawFormatBits(modules, reserved, size, 0);
  return modules;
}

function pickQrSpec(byteLength) {
  if (byteLength <= 17) return { version: 1, dataCodewords: 19, eccCodewords: 7, alignment: [] };
  if (byteLength <= 32) return { version: 2, dataCodewords: 34, eccCodewords: 10, alignment: [6, 18] };
  if (byteLength <= 53) return { version: 3, dataCodewords: 55, eccCodewords: 15, alignment: [6, 22] };
  if (byteLength <= 78) return { version: 4, dataCodewords: 80, eccCodewords: 20, alignment: [6, 26] };
  return { version: 5, dataCodewords: 108, eccCodewords: 26, alignment: [6, 30] };
}

function drawAlignmentPatterns(modules, reserved, positions) {
  if (!positions || positions.length < 2) return;
  const size = modules.length;
  positions.forEach(cx => positions.forEach(cy => {
    const overlapsFinder = (cx <= 8 && cy <= 8) || (cx >= size - 9 && cy <= 8) || (cx <= 8 && cy >= size - 9);
    if (!overlapsFinder) drawAlignment(modules, reserved, cx, cy);
  }));
}

function appendBits(arr, value, length) {
  for (let i = length - 1; i >= 0; i--) arr.push((value >>> i) & 1);
}

function drawFinder(modules, reserved, cx, cy) {
  const size = modules.length;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      modules[y][x] = dist !== 2 && dist !== 4;
      reserved[y][x] = true;
    }
  }
}

function drawAlignment(modules, reserved, cx, cy) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx, y = cy + dy;
      modules[y][x] = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
      reserved[y][x] = true;
    }
  }
}

function reserveFormatAreas(reserved, size) {
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) { reserved[8][i] = true; reserved[i][8] = true; }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }
}

function drawFormatBits(modules, reserved, size, mask) {
  const eccLevelL = 1;
  let data = (eccLevelL << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) ? 0x537 : 0);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const get = i => ((bits >>> i) & 1) !== 0;
  const set = (x, y, dark) => { modules[y][x] = dark; reserved[y][x] = true; };
  for (let i = 0; i <= 5; i++) set(8, i, get(i));
  set(8, 7, get(6));
  set(8, 8, get(7));
  set(7, 8, get(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, get(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, get(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, get(i));
  set(8, size - 8, true);
}

function reedSolomonCompute(data, degree) {
  const generator = reedSolomonGenerator(degree);
  const result = Array(degree).fill(0);
  data.forEach(byte => {
    const factor = byte ^ result.shift();
    result.push(0);
    for (let i = 0; i < degree; i++) result[i] ^= gfMultiply(generator[i], factor);
  });
  return result;
}

function reedSolomonGenerator(degree) {
  let result = [1];
  for (let i = 0; i < degree; i++) {
    const next = Array(result.length + 1).fill(0);
    result.forEach((coef, j) => {
      next[j] ^= gfMultiply(coef, gfPow(2, i));
      next[j + 1] ^= coef;
    });
    result = next;
  }
  return result.slice().reverse().slice(1);
}

function gfPow(x, power) {
  let result = 1;
  for (let i = 0; i < power; i++) result = gfMultiply(result, x);
  return result;
}

function gfMultiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    if (((y >>> i) & 1) !== 0) z ^= x;
  }
  return z & 0xff;
}

window.addEventListener('resize', () => { resizeStage(); scheduleRunningTextMeasure(true); refitAllPopupNames(); });
window.addEventListener('keydown', event => { if (event.key === 'Escape') hideIpQrPopup(); });
resizeStage();
setInterval(tickClock, 1000);
scheduleSlideRefresh();
tickClock();
loadState();
ensureBmkgPopupMonitor();
maybeLoadStatus(true);

