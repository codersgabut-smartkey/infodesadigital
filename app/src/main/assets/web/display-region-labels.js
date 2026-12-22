/* Dynamic region labels & identity helpers. */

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

