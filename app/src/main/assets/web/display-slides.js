/* Header, news, programs, potensi & announcement slide renderers. */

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

