/* Leader and official popup renderer module. */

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
