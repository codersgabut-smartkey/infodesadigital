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
    'Staf Desa',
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
    'Staf Kelurahan',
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
    'Staf Nagari',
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
    'Staf Gampong',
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
    'Staf Kampung',
    'Operator Kampung',
    'Bamuskam'
  ];
  let base = desaOptions;
  if (type === 'kelurahan') base = kelurahanOptions;
  else if (type === 'nagari') base = nagariOptions;
  else if (type === 'gampong') base = gampongOptions;
  else if (type === 'kampung' || type === 'pekon' || type === 'lembang') base = kampungOptions;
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

function provinceOptions(selected) {
  const provinces = [
    '', 'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Bengkulu', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Lampung',
    'DKI Jakarta', 'Jawa Barat', 'Banten', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur',
    'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur',
    'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara',
    'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara',
    'Maluku', 'Maluku Utara', 'Papua Barat', 'Papua Barat Daya', 'Papua', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan'
  ];
  const current = String(selected || '').trim();
  if (current && !provinces.includes(current)) provinces.push(current);
  return provinces.map(value => [value, value || 'Pilih Provinsi']);
}

function leaderTitleOptions(selected, regionType) {
  const options = [
    '', defaultLeaderTitle(regionType), 'Kepala Desa', 'Lurah', 'Wali Nagari', 'Keuchik', 'Kepala Kampung', 'Kepala Pekon', 'Kepala Lembang', 'Pj. Kepala Desa', 'Pj. Lurah'
  ].filter((value, index, arr) => arr.indexOf(value) === index);
  const current = String(selected || '').trim();
  if (current && !options.includes(current)) options.push(current);
  return options.map(value => [value, value || 'Pilih Jabatan']);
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
  if (activeMenu !== 'Profil Desa / Kelurahan') return;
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
  return !text || text === 'pimpinan wilayah' || text === 'jabatan pimpinan' || text === 'contoh jabatan pimpinan';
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
  if (!Array.isArray(state.profileStats)) {
    state.profileStats = Array.isArray(state.profile) ? normalizeProfileRows(state.profile) : [];
  }
  if (Array.isArray(state.profile)) delete state.profile;
  const identity = state.identity || (state.identity = {});
  const leaderPopup = state.leaderPopup || (state.leaderPopup = {});

  const regionType = normalizeLeaderText(identity.regionType) || 'Desa';
  const identityName = normalizeLeaderText(identity.leaderName);
  const identityTitle = normalizeLeaderText(identity.leaderTitle);
  const legacyPopupName = normalizeLeaderText(leaderPopup.name);
  const legacyPopupTitle = normalizeLeaderText(leaderPopup.title);

  // Sumber utama nama/jabatan pimpinan adalah Profil Desa / Kelurahan.
  // Data lama dari leaderPopup hanya dipakai sekali sebagai migrasi jika Profil masih kosong.
  if (!identityName && legacyPopupName && !isGenericLeaderName(legacyPopupName)) identity.leaderName = legacyPopupName;
  if (!identityTitle && legacyPopupTitle && !isGenericLeaderTitle(legacyPopupTitle)) identity.leaderTitle = legacyPopupTitle;
  if (!normalizeLeaderText(identity.leaderTitle) && normalizeLeaderText(identity.leaderName)) identity.leaderTitle = defaultLeaderTitle(regionType) || 'Pimpinan Wilayah';

  const effectiveLeaderName = normalizeLeaderText(identity.leaderName);
  const effectiveLeaderTitle = normalizeLeaderText(identity.leaderTitle) || (effectiveLeaderName ? (defaultLeaderTitle(regionType) || 'Pimpinan Wilayah') : '');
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
  ensureOfficialPopupSettings();
}

