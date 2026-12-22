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

/* Region labels moved to display-region-labels.js. */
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

/* Officer popups moved to display-officer-popups.js. */
/* BMKG popups moved to display-bmkg-popups.js. */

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

/* Slide renderers moved to display-slides.js. */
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

/* Running text / marquee animation moved to display-marquee.js. */

// bindIpQrPopupTrigger moved to module

/* QR renderer moved to display-qr-renderer.js. */

window.addEventListener('resize', () => { resizeStage(); scheduleRunningTextMeasure(true); refitAllPopupNames(); });
window.addEventListener('keydown', event => { if (event.key === 'Escape') hideIpQrPopup(); });
resizeStage();
setInterval(tickClock, 1000);
scheduleSlideRefresh();
tickClock();
loadState();
ensureBmkgPopupMonitor();
maybeLoadStatus(true);

