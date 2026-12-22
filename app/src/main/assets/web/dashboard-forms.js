/* Dashboard form helpers, field builders & state normalizers. */

function panel(title, subtitle, body) {
  const meta = menuMeta[title] || subtitle || '';
  return `
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(title)}</h2>
          <div class="menu-function-box mt-12">${esc(meta)}</div>
        </div>
      </div>
      <div class="panel-body">${body}</div>
    </section>`;
}
function inputPlaceholder(id, label) {
  const key = String(id || label || '').toLowerCase();
  const map = {
    villageName: 'Contoh: Nama Desa',
    villageManual: 'Contoh: Nama Desa',
    district: 'Contoh: Nama Kecamatan',
    districtManual: 'Contoh: Nama Kecamatan',
    regency: 'Contoh: Nama Kabupaten/Kota',
    regencyManual: 'Contoh: Nama Kabupaten/Kota',
    province: 'Pilih provinsi',
    officeAddress: 'Contoh: Jl. Raya Desa No. 1, Kecamatan ...',
    areaSize: 'Contoh: 4,2 km² atau 420 Ha',
    population: 'Contoh: 8520',
    families: 'Contoh: 2350',
    leaderNameIdentity: 'Contoh: Ahmad Nurdin, S.Kom.',
    leaderTitleIdentity: 'Pilih jabatan pimpinan',
    logoText: 'Contoh: DESA',
    subtitle: 'Contoh: Informasi wilayah untuk masyarakat',
    slogan: 'Contoh: Maju, Mandiri, dan Berdaya',
    apbSourceInput: 'Contoh: Perdes APBDesa Tahun 2026',
    leaderMessage: 'Contoh: Informasi layanan publik ditampilkan secara berkala.',
    jwsBroadcastTitle: 'Contoh: PENGUMUMAN DESA',
    jwsBroadcastTargets: 'Contoh: ALL atau ID perangkat',
    footerTitleInput: 'Contoh: INFORMASI',
    deviceName: 'Contoh: Papan Informasi Desa'
  };
  if (map[id]) return map[id];
  if (key.includes('email')) return 'Contoh: info@desa.id';
  if (key.includes('website')) return 'Contoh: www.desa.id';
  if (key.includes('sosial')) return 'Contoh: @desaku';
  if (key.includes('telepon') || key.includes('whatsapp')) return 'Contoh: 0812 3456 7890';
  return `Isi ${label}`;
}
function field(id, label, value, type = 'text', placeholder = '') {
  const ph = placeholder || inputPlaceholder(id, label);
  return `<div class="field"><label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" placeholder="${esc(ph)}" value="${esc(value)}"></div>`;
}

function readonlyField(id, label, value, help = '') {
  const note = help ? `<small class="field-help">${esc(help)}</small>` : '';
  return `<div class="field field-readonly"><label for="${id}">${esc(label)}</label><input id="${id}" type="text" value="${esc(value || '')}" readonly>${note}</div>`;
}
function hiddenField(id, value) {
  return `<input id="${id}" type="hidden" value="${esc(value || '')}">`;
}
function msToSecondsValue(valueMs, fallbackMs) {
  const ms = Number(valueMs || fallbackMs || 0);
  const seconds = ms / 1000;
  if (!Number.isFinite(seconds)) return '';
  return Number.isInteger(seconds) ? String(seconds) : String(Math.round(seconds * 10) / 10);
}
function durationSecondsField(id, label, valueMs, fallbackMs) {
  return `<div class="field"><label for="${id}">${esc(label)} (detik)</label><input id="${id}" type="number" min="0" step="0.5" value="${esc(msToSecondsValue(valueMs, fallbackMs))}"></div>`;
}
function secondsValToMs(id, fallbackMs, minMs = 0) {
  const raw = String(val(id)).trim().replace(',', '.');
  if (raw === '0') return 0;
  const seconds = Number(raw);
  const ms = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : fallbackMs;
  return Math.max(minMs, ms || fallbackMs || 0);
}
function normalizeDurationMs(valueMs, fallbackMs, minMs = 0) {
  const raw = Number(valueMs);
  if (Number.isFinite(raw) && raw === 0) return 0;
  const ms = Number(valueMs || fallbackMs || 0);
  return Math.max(minMs, Number.isFinite(ms) && ms > 0 ? Math.round(ms) : (fallbackMs || minMs || 0));
}

function clockSettings() {
  if (!state.clock || typeof state.clock !== 'object') state.clock = {};
  state.clock.timezone = state.clock.timezone || 'Asia/Jakarta';
  state.clock.dateLocale = state.clock.dateLocale || 'id-ID';
  const raw = Number(state.clock.timeCorrectionMs || 0);
  state.clock.timeCorrectionMs = Number.isFinite(raw) ? Math.max(-86400000, Math.min(86400000, Math.round(raw))) : 0;
  return state.clock;
}

function timeCorrectionSecondsValue(valueMs) {
  const ms = Number(valueMs || 0);
  if (!Number.isFinite(ms) || Math.abs(ms) < 500) return '0';
  return String(Math.round(ms / 1000));
}

function formatTimeCorrection(valueMs) {
  const seconds = Math.round(Number(valueMs || 0) / 1000);
  if (!Number.isFinite(seconds) || seconds === 0) return 'tanpa koreksi';
  const sign = seconds > 0 ? '+' : '-';
  const abs = Math.abs(seconds);
  const minutes = Math.floor(abs / 60);
  const rest = abs % 60;
  return minutes ? `${sign}${minutes} menit ${rest} detik` : `${sign}${rest} detik`;
}

function collectTimeCorrectionInput() {
  if (!$('timeCorrectionSeconds')) return;
  const clock = clockSettings();
  const seconds = Number(String(val('timeCorrectionSeconds')).trim().replace(',', '.'));
  clock.timeCorrectionMs = Number.isFinite(seconds) ? Math.max(-86400000, Math.min(86400000, Math.round(seconds * 1000))) : 0;
  if (clock.timeCorrectionMs === 0) clock.timeCorrectionSource = 'none';
}

function runningTextBatchSizeValue(value) {
  const n = Number(value || 8);
  return Math.max(1, Math.min(20, Number.isFinite(n) ? Math.round(n) : 8));
}

function runningTextSpeedSecondsValue(value) {
  const n = Number(value || 30);
  return Math.max(15, Math.min(120, Number.isFinite(n) ? Math.round(n) : 30));
}
function textarea(id, label, value, placeholder = '') {
  const ph = placeholder || inputPlaceholder(id, label);
  return `<div class="field"><label for="${id}">${esc(label)}</label><textarea id="${id}" class="dashboard-textarea" placeholder="${esc(ph)}">${esc(value)}</textarea></div>`;
}

function footerRunningTexts(footer = {}) {
  const arr = Array.isArray(footer.runningTexts) ? footer.runningTexts : [];
  let values = arr.length ? arr.map(x => String(x ?? '')) : [];
  if (!values.length && String(footer.runningText || '').trim()) {
    values = String(footer.runningText || '').split('•').map(x => x.trim()).filter(Boolean);
  }
  while (values.length < DEFAULT_RUNNING_TEXT_ROWS) values.push('');
  return values.map(text => ({ text }));
}
function collectFooterRunningTexts(keepEmpty = false) {
  const rows = collectRows('runningTextRows')
    .map(item => keepEmpty ? String(item.text || '') : String(item.text || '').trim());
  return keepEmpty ? rows : rows.filter(Boolean);
}

function normalizeProfileLabelKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/[\s._-]+/g, ' ')
    .trim();
}

const FIXED_PROFILE_STAT_ROWS = [
  { label: 'Luas Wilayah', suffix: 'Ha', placeholder: 'Contoh: 420' },
  { label: 'Jumlah Penduduk', suffix: 'Jiwa', placeholder: 'Contoh: 8520' },
  { label: 'Kepala Keluarga', suffix: 'KK', placeholder: 'Contoh: 2350' },
  { label: 'Laki-laki', suffix: 'Jiwa', placeholder: 'Contoh: 4300' },
  { label: 'Perempuan', suffix: 'Jiwa', placeholder: 'Contoh: 4220' },
  { label: 'Dusun/Lingkungan', suffix: 'Dusun/Lingkungan', placeholder: 'Contoh: 5' },
  { label: 'RW', suffix: 'RW', placeholder: 'Contoh: 12' },
  { label: 'RT', suffix: 'RT', placeholder: 'Contoh: 45' },
  { label: 'Lembaga Desa', suffix: 'Lembaga', placeholder: 'Contoh: 7' }
];

function normalizeProfileRows(rows) {
  return (Array.isArray(rows) ? rows : []).map(row => ({
    label: String(row?.label || '').trim(),
    value: String(row?.value || '').trim(),
    suffix: String(row?.suffix || '').trim()
  })).filter(row => row.label && row.value);
}

function defaultProfileRowsFromIdentity(identity = {}) {
  const identityValues = {
    'Luas Wilayah': identity.areaSize || '',
    'Jumlah Penduduk': identity.population || '',
    'Kepala Keluarga': identity.families || '',
    'Laki-laki': identity.malePopulation || '',
    'Perempuan': identity.femalePopulation || '',
    'Dusun/Lingkungan': identity.hamlets || '',
    'RW': identity.rwCount || '',
    'RT': identity.rtCount || '',
    'Lembaga Desa': identity.institutions || ''
  };
  return FIXED_PROFILE_STAT_ROWS.map(row => ({
    label: row.label,
    value: String(identityValues[row.label] || ''),
    suffix: row.suffix
  }));
}

function profileRowsForEditor() {
  const rawRows = Array.isArray(state.profileStats) ? state.profileStats : (Array.isArray(state.profile) ? state.profile : []);
  const valueMap = new Map();
  (Array.isArray(rawRows) ? rawRows : []).forEach(row => {
    const key = normalizeProfileLabelKey(row?.label || '');
    if (!key) return;
    valueMap.set(key, String(row?.value || ''));
  });

  const aliases = {
    [normalizeProfileLabelKey('Dusun / Lingkungan')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Jumlah Dusun')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Dusun')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Lingkungan')]: normalizeProfileLabelKey('Dusun/Lingkungan'),
    [normalizeProfileLabelKey('Lembaga')]: normalizeProfileLabelKey('Lembaga Desa')
  };
  Object.entries(aliases).forEach(([from, to]) => {
    if (!valueMap.has(to) && valueMap.has(from)) valueMap.set(to, valueMap.get(from));
  });

  const identityFallback = defaultProfileRowsFromIdentity(state.identity || {});
  const fallbackMap = new Map(identityFallback.map(row => [normalizeProfileLabelKey(row.label), row.value]));
  return FIXED_PROFILE_STAT_ROWS.map(row => {
    const key = normalizeProfileLabelKey(row.label);
    return {
      label: row.label,
      value: valueMap.has(key) ? valueMap.get(key) : (fallbackMap.get(key) || ''),
      suffix: row.suffix,
      placeholder: row.placeholder || ''
    };
  });
}

function preserveCurrentListDraftRows() {
  return preserveRunningTextDraftRows() || preserveOfficialPopupDraftRows();
}

function preserveRunningTextDraftRows() {
  if (activeMenu !== 'Teks Berjalan') return false;
  const display = ensureDisplaySettings();
  if ($('runningTextBatchSize')) {
    display.runningTextBatchSize = runningTextBatchSizeValue(val('runningTextBatchSize') || display.runningTextBatchSize || 8);
  }
  if ($('runningTextSpeedSeconds')) {
    display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(val('runningTextSpeedSeconds') || display.runningTextSpeedSeconds || 45);
  }
  const rawRows = collectFooterRunningTexts(true);
  const cleanRows = rawRows.map(text => String(text || '').trim()).filter(Boolean);
  state.footer = {
    title: val('footerTitleInput') || 'INFORMASI',
    runningText: cleanRows.join(' • '),
    runningTexts: rawRows
  };
  return true;
}
function rowControl(label, controlHtml, extraClass = '') {
  const cls = extraClass ? ` row-field ${esc(extraClass)}` : ' row-field';
  return `<div class="${cls.trim()}"><label class="row-field-label">${esc(label)}</label>${controlHtml}</div>`;
}
function selectBool(id, label, active) {
  return `<div class="field"><label>${esc(label)}</label><select id="${id}"><option value="true" ${active ? 'selected' : ''}>Aktif</option><option value="false" ${!active ? 'selected' : ''}>Nonaktif</option></select></div>`;
}
function selectField(id, label, options, selected) {
  return `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}">${options.map(([value, text]) => `<option value="${esc(value)}" ${String(selected) === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;
}
function ensureDisplaySettings() {
  if (!state.display) state.display = {};
  state.display.refreshIntervalMs = Number(state.display.refreshIntervalMs || 3000);
  state.display.slideIntervalMs = Math.max(2500, Number(state.display.slideIntervalMs || 6500));
  state.display.motionMode = state.display.motionMode || 'normal';
  state.display.runningTextBatchSize = runningTextBatchSizeValue(state.display.runningTextBatchSize || 8);
  state.display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(state.display.runningTextSpeedSeconds || 45);
  return state.display;
}
function collectSlideIntervalIfVisible() {
  const input = $('slideIntervalMs');
  if (!input) return;
  const display = ensureDisplaySettings();
  display.slideIntervalMs = secondsValToMs('slideIntervalMs', 6500, 2500);
}
function leaderPositionValue(value) {
  const allowed = ['left', 'right', 'top-right', 'top-left', 'center'];
  return allowed.includes(String(value || '').trim()) ? String(value || '').trim() : 'left';
}

function ensureOfficialPopupSettings() {
  if (!state.officialPopup || typeof state.officialPopup !== 'object') state.officialPopup = {};
  const cfg = state.officialPopup;
  const regionType = state?.identity?.regionType || 'Desa';
  cfg.enabled = cfg.enabled === true;
  if (!cfg.title || isDefaultOrGenericOfficialTitle(cfg.title)) {
    cfg.title = defaultOfficialPopupTitle(regionType);
  }
  cfg.showMs = normalizeDurationMs(cfg.showMs, 0, 0);
  cfg.intervalMs = normalizeDurationMs(cfg.intervalMs, 0, 0);
  cfg.cyclePauseMs = normalizeDurationMs(cfg.cyclePauseMs, 0, 0);
  cfg.position = leaderPositionValue(cfg.position || 'right');
  if (!Array.isArray(cfg.items)) cfg.items = [];
  // Jangan filter baris kosong di editor. Kalau difilter saat render, tombol Tambah selalu kembali mentok di 1 baris.
  cfg.items = cfg.items.map(item => normalizeOfficialItem(item));
  return cfg;
}

function normalizeOfficialItem(item = {}) {
  return {
    enabled: item.enabled !== false,
    name: String(item.name || '').trim(),
    title: String(item.title || '').trim(),
    message: String(item.message || '').trim(),
    photoUrl: safeLocalImageUrl(item.photoUrl || '')
  };
}

function officialRowsForEditor() {
  const cfg = ensureOfficialPopupSettings();
  return cfg.items.length ? cfg.items : [{ enabled: true, name: '', title: '', message: '', photoUrl: '' }];
}

function collectOfficialRowsForEditor() {
  return collectRows('officialRows').map(item => normalizeOfficialItem({
    ...item,
    enabled: String(item.enabled || 'true') === 'true'
  })).slice(0, MAX_OFFICIAL_ROWS);
}

function preserveOfficialPopupDraftRows() {
  if (activeMenu !== 'Pesan & Foto Aparatur') return false;
  const current = state.officialPopup || {};
  const regionType = state?.identity?.regionType || '';
  const showMs = $('officialShowMs') ? secondsValToMs('officialShowMs', current.showMs || 0, 0) : normalizeDurationMs(current.showMs, 0, 0);
  const intervalMs = $('officialIntervalMs')
    ? secondsValToMs('officialIntervalMs', current.intervalMs || 0, 0)
    : normalizeDurationMs(current.intervalMs, 0, 0);
  const cyclePauseMs = $('officialCyclePauseMs')
    ? secondsValToMs('officialCyclePauseMs', current.cyclePauseMs || 0, 0)
    : normalizeDurationMs(current.cyclePauseMs, 0, 0);
  state.officialPopup = {
    ...current,
    enabled: $('officialPopupEnabled') ? val('officialPopupEnabled') === 'true' : current.enabled === true,
    title: $('officialPopupTitle') ? (val('officialPopupTitle') || defaultOfficialPopupTitle(regionType)) : (current.title || defaultOfficialPopupTitle(regionType)),
    showMs,
    intervalMs,
    cyclePauseMs,
    position: leaderPositionValue($('officialPosition') ? val('officialPosition') : (current.position || 'right')),
    items: collectOfficialRowsForEditor()
  };
  return true;
}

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


function defaultOfficialJobTitle(regionType) {
  const type = String(regionType || '').trim().toLowerCase();
  if (type === 'kelurahan') return 'Aparatur Kelurahan';
  if (type === 'nagari') return 'Aparatur Nagari';
  if (type === 'gampong') return 'Aparatur Gampong';
  if (type === 'kampung') return 'Aparatur Kampung';
  if (type === 'pekon') return 'Aparatur Pekon';
  if (type === 'lembang') return 'Aparatur Lembang';
  return 'Aparatur Desa';
}

function isGenericOfficialJobTitle(title) {
  const clean = String(title || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!clean) return true;
  const generics = [
    'aparatur desa', 'aparatur kelurahan', 'aparatur nagari', 'aparatur gampong',
    'aparatur kampung', 'aparatur pekon', 'aparatur lembang',
    'staf desa', 'staf kelurahan', 'staf nagari', 'staf gampong',
    'staf kampung', 'staf pekon', 'staf lembang', 'staf', 'pegawai', 'petugas'
  ];
  return generics.includes(clean);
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
    'Aparatur Desa',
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
    'Aparatur Kelurahan',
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
    'Aparatur Nagari',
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
    'Aparatur Gampong',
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
    'Aparatur Kampung',
    'Operator Kampung',
    'Bamuskam'
  ];
  const pekonOptions = [
    '',
    'Sekretaris Pekon',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun / Pekon',
    'Aparatur Pekon',
    'Operator Pekon',
    'BHP Pekon'
  ];
  const lembangOptions = [
    '',
    'Sekretaris Lembang',
    'Kaur Tata Usaha dan Umum',
    'Kaur Keuangan',
    'Kaur Perencanaan',
    'Kasi Pemerintahan',
    'Kasi Kesejahteraan',
    'Kasi Pelayanan',
    'Kepala Dusun / Lembang',
    'Aparatur Lembang',
    'Operator Lembang',
    'BPL Lembang'
  ];

  let base = desaOptions;
  if (type === 'kelurahan') base = kelurahanOptions;
  else if (type === 'nagari') base = nagariOptions;
  else if (type === 'gampong') base = gampongOptions;
  else if (type === 'kampung') base = kampungOptions;
  else if (type === 'pekon') base = pekonOptions;
  else if (type === 'lembang') base = lembangOptions;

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

function leaderTitleOptions(selected, regionType) {
  const options = [
    '', defaultLeaderTitle(regionType), 'Kepala Desa', 'Lurah', 'Wali Nagari', 'Keuchik', 'Kepala Kampung', 'Kepala Pekon', 'Kepala Lembang', 'Pj. Kepala Desa', 'Pj. Lurah'
  ].filter((value, index, arr) => arr.indexOf(value) === index);
  const current = String(selected || '').trim();
  if (current && !options.includes(current)) options.push(current);
  return options.map(value => [value, value === '' ? 'Pilih Jabatan' : value]);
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
  if (activeMenu !== 'Identitas Desa' && activeMenu !== 'Lokasi Wilayah') return;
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
  state.system = state.system || {};
  state.display = state.display || {};

  if (!Array.isArray(state.profileStats)) {
    state.profileStats = Array.isArray(state.profile) ? normalizeProfileRows(state.profile) : [];
  }
  if (Array.isArray(state.profile)) delete state.profile;
  const identity = state.identity || (state.identity = {});
  const leaderPopup = state.leaderPopup || (state.leaderPopup = {});

  const regionType = normalizeLeaderText(identity.regionType) || 'Desa';
  const identityNameRaw = identity.leaderName;
  const identityTitleRaw = identity.leaderTitle;

  const legacyPopupName = normalizeLeaderText(leaderPopup.name);
  const legacyPopupTitle = normalizeLeaderText(leaderPopup.title);

  // Sumber utama nama/jabatan pimpinan adalah Profil Desa / Kelurahan.
  // Data lama dari leaderPopup hanya dipakai sekali sebagai migrasi jika Profil masih kosong.
  if (identityNameRaw === undefined && legacyPopupName && !isGenericLeaderName(legacyPopupName)) {
    identity.leaderName = legacyPopupName;
  }
  if (identityTitleRaw === undefined && legacyPopupTitle && !isGenericLeaderTitle(legacyPopupTitle)) {
    identity.leaderTitle = legacyPopupTitle;
  }

  // Set default title matching the current regionType if empty or if set to a standard default title of another region type.
  if (!identity.leaderTitle || isGenericLeaderTitle(identity.leaderTitle)) {
    identity.leaderTitle = defaultLeaderTitle(regionType);
  }

  const effectiveLeaderName = normalizeLeaderText(identity.leaderName);
  const effectiveLeaderTitle = normalizeLeaderText(identity.leaderTitle) || defaultLeaderTitle(regionType);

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

  const officialPopup = state.officialPopup || (state.officialPopup = {});
  if (!officialPopup.title || isDefaultOrGenericOfficialTitle(officialPopup.title)) {
    officialPopup.title = defaultOfficialPopupTitle(regionType);
  }

  ensureOfficialPopupSettings();
}

