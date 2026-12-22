/* BMKG weather alert & earthquake popup module. */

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
