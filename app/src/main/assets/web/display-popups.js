function leaderPopupConfig(input) {
  const config = input || {};
  const identity = window.__infoDesaLatestState?.identity || {};
  const regionType = String(identity.regionType || 'Desa').trim() || 'Desa';
  const rawIntervalMs = Number(config.intervalMs || 0);
  const rawShowMs = Number(config.showMs || 0);
  const intervalMs = Number.isFinite(rawIntervalMs) && rawIntervalMs > 0 ? Math.max(15000, rawIntervalMs) : 0;
  const showMs = intervalMs > 0 && Number.isFinite(rawShowMs) && rawShowMs > 0 ? Math.min(Math.max(4000, rawShowMs), Math.max(4000, intervalMs - 2200)) : 0;
  const leaderName = String(identity.leaderName || config.name || '').replace(/\s+/g, ' ').trim();
  const leaderTitle = String(identity.leaderTitle || config.title || (leaderName ? regionTypeDefaultLeaderTitle(regionType) : '') || '').replace(/\s+/g, ' ').trim();
  return {
    enabled: config.enabled !== false,
    name: leaderName || 'Nama Pimpinan',
    title: leaderTitle || 'Pimpinan Wilayah',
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
  if (!config.enabled || !config.photoUrl || config.showMs <= 0 || config.intervalMs <= 0) {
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
      <div class="leader-photo-wrap"><img class="leader-photo" src="${esc(config.photoUrl)}" alt="Foto Pimpinan"></div>
      <div class="leader-info">
        <strong class="popup-name-fit" data-max-size="${popupNameMaxFontSize(config.name)}" title="${esc(config.name)}">${esc(config.name)}</strong>
        ${config.title ? `<small class="popup-title-fit" data-max-size="${popupTitleMaxFontSize(config.title)}" title="${esc(config.title)}">${esc(config.title)}</small>` : ''}
        <p>${esc(config.message)}</p>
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
  if (!config.enabled || !config.photoUrl || config.showMs <= 0 || config.intervalMs <= 0 || isEarthquakePopupVisible()) {
    container.classList.remove('is-visible');
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const phase = Date.now() % config.intervalMs;
  container.classList.toggle('is-visible', phase < config.showMs);
}

function officialPopupConfig(input) {
  const config = input || {};
  const rawIntervalMs = Number(config.intervalMs || 0);
  const rawShowMs = Number(config.showMs || 0);
  const intervalMs = Number.isFinite(rawIntervalMs) && rawIntervalMs > 0 ? Math.max(15000, rawIntervalMs) : 0;
  const showMs = intervalMs > 0 && Number.isFinite(rawShowMs) && rawShowMs > 0 ? Math.min(Math.max(4000, rawShowMs), Math.max(4000, intervalMs - 2200)) : 0;
  const items = Array.isArray(config.items) ? config.items.map(item => ({
    enabled: item?.enabled !== false,
    name: String(item?.name || '').trim(),
    title: String(item?.title || '').trim(),
    message: String(item?.message || '').trim(),
    photoUrl: safeDisplayImageUrl(item?.photoUrl || '')
  })).filter(item => item.enabled && item.photoUrl) : [];
  return {
    enabled: config.enabled === true,
    title: String(config.title || 'APARATUR DESA'),
    position: normalizeLeaderPosition(config.position || 'right'),
    showMs,
    intervalMs,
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
      intervalMs: config.intervalMs || 0,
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
  if (!config.enabled || !config.items.length || config.showMs <= 0 || config.intervalMs <= 0) {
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
  if (!config.enabled || !config.items.length || config.showMs <= 0 || config.intervalMs <= 0 || isEarthquakePopupVisible()) {
    container.classList.remove('is-visible');
    container.hidden = true;
    return;
  }
  ensureOfficialPopupCycle(config);
  container.hidden = false;
  container.classList.remove('left', 'right', 'top-left', 'top-right', 'center');
  container.classList.add(config.position);
  const elapsedMs = Math.max(0, Date.now() - officialPopupCycleStartedAt);
  const slot = Math.floor(elapsedMs / config.intervalMs) % config.items.length;
  const item = config.items[slot] || config.items[0];
  const key = JSON.stringify({ slot, label: config.title, position: config.position, item });
  if (lastOfficialPopupKey !== key) {
    lastOfficialPopupKey = key;
    const message = item.message || 'Siap melayani masyarakat dengan cepat, ramah, dan transparan.';
    container.innerHTML = `
      <div class="leader-photo-wrap"><img class="leader-photo" src="${esc(item.photoUrl)}" alt="Foto Aparatur"></div>
      <div class="leader-info" data-popup-label="${esc(config.title)}">
        <strong class="popup-name-fit" data-max-size="${popupNameMaxFontSize(item.name || item.title || 'Aparatur Desa')}" title="${esc(item.name || item.title || 'Aparatur Desa')}">${esc(item.name || item.title || 'Aparatur Desa')}</strong>
        ${item.title ? `<small class="popup-title-fit" data-max-size="${popupTitleMaxFontSize(item.title)}" title="${esc(item.title)}">${esc(item.title)}</small>` : ''}
        <p>${esc(message)}</p>
      </div>
    `;
    fitPopupNames(container);
  }
  const phase = Math.max(0, Date.now() - officialPopupCycleStartedAt) % config.intervalMs;
  container.classList.toggle('is-visible', phase < config.showMs);
}

