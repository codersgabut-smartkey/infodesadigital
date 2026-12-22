/* Dashboard BMKG cuaca & gempa module. */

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
