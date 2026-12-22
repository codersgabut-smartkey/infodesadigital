function panel(title, subtitle, body) {
  return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><span>${esc(subtitle || '')}</span></div></div><div class="panel-body">${body}</div></section>`;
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
  { label: 'Wilayah Administratif', suffix: '', placeholder: 'Contoh: Kecamatan, Kabupaten/Kota, Provinsi' },
  { label: 'Alamat Kantor', suffix: '', placeholder: 'Contoh: Jl. Raya Desa No. 1' },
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

function buildAdministrativeLine(identity = {}) {
  return [identity.district, identity.regency || identity.city, identity.province].filter(Boolean).join(', ');
}

function defaultProfileRowsFromIdentity(identity = {}) {
  const administrativeLine = buildAdministrativeLine(identity);
  const identityValues = {
    'Wilayah Administratif': administrativeLine,
    'Alamat Kantor': identity.officeAddress || identity.address || '',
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

function preserveProfileDraftRows() {
  if (activeMenu !== 'Statistik Wilayah') return false;
  state.profileStats = normalizeProfileRows(collectRows('profileRows'));
  if (Array.isArray(state.profile)) delete state.profile;
  return true;
}

function preserveCurrentListDraftRows() {
  return preserveRunningTextDraftRows() || preserveProfileDraftRows() || preserveOfficialPopupDraftRows();
}

function preserveRunningTextDraftRows() {
  if (activeMenu !== 'Running Text / Footer') return false;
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
  const regionType = state?.identity?.regionType || '';
  cfg.enabled = cfg.enabled === true;
  cfg.title = String(cfg.title || defaultOfficialPopupTitle(regionType));
  cfg.showMs = normalizeDurationMs(cfg.showMs, 0, 0);
  cfg.intervalMs = normalizeDurationMs(cfg.intervalMs, 0, 0);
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
  if (activeMenu !== 'Popup Aparatur/Pegawai') return false;
  const current = state.officialPopup || {};
  const regionType = state?.identity?.regionType || '';
  const showMs = $('officialShowMs') ? secondsValToMs('officialShowMs', current.showMs || 0, 0) : normalizeDurationMs(current.showMs, 0, 0);
  const intervalMs = $('officialIntervalMs')
    ? secondsValToMs('officialIntervalMs', current.intervalMs || 0, 0)
    : normalizeDurationMs(current.intervalMs, 0, 0);
  state.officialPopup = {
    ...current,
    enabled: $('officialPopupEnabled') ? val('officialPopupEnabled') === 'true' : current.enabled === true,
    title: $('officialPopupTitle') ? (val('officialPopupTitle') || defaultOfficialPopupTitle(regionType)) : (current.title || defaultOfficialPopupTitle(regionType)),
    showMs,
    intervalMs,
    position: leaderPositionValue($('officialPosition') ? val('officialPosition') : (current.position || 'right')),
    items: collectOfficialRowsForEditor()
  };
  return true;
}


