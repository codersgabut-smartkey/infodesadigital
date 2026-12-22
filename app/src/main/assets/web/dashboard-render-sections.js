function renderIdentity() {
  const x = state.identity || {};
  const logoSrc = x.logoImage || '/assets/logo-default.svg';
  const regionType = x.regionType || '';
  const leaderName = x.leaderName || '';
  const leaderTitle = x.leaderTitle || '';
  return panel('Profil Desa / Kelurahan', 'Identitas wilayah dibuat fleksibel untuk desa, kelurahan, nagari, gampong, kampung, pekon, dan lembang.', `
  <div class="profile-admin-grid">
    <section class="profile-admin-card">
      <strong>Identitas Wilayah</strong>
      <div class="grid two compact-profile-grid">
        ${selectField('regionType', 'Jenis Wilayah', regionTypeOptions(regionType), regionType)}
        ${field('villageManual', 'Nama Desa / Kelurahan', x.villageName || x.regionName || '')}
      </div>
    </section>
    <section class="profile-admin-card">
      <strong>Wilayah Administratif</strong>
      <p class="region-picker-note">Pilih berurutan dari provinsi sampai desa/kelurahan. Jika data lokal belum tersedia, isian manual tetap bisa dipakai.</p>
      <div class="grid four compact-profile-grid region-picker-grid">
        ${selectField('provinceCode', 'Provinsi', regionCurrentOption(x.provinceCode || '', x.province || '', 'Pilih Provinsi'), x.provinceCode || '')}
        ${selectField('regencyCode', 'Kabupaten / Kota', regionCurrentOption(x.regencyCode || '', x.regency || x.city || '', 'Pilih Kabupaten / Kota'), x.regencyCode || '')}
        ${selectField('districtCode', 'Kecamatan', regionCurrentOption(x.districtCode || '', x.district || '', 'Pilih Kecamatan'), x.districtCode || '')}
        ${selectField('villageCode', 'Desa / Kelurahan', regionCurrentOption(x.villageCode || x.regionCode || '', x.villageName || x.regionName || '', 'Pilih Desa / Kelurahan'), x.villageCode || x.regionCode || '')}
      </div>
      <div class="grid three compact-profile-grid region-manual-grid">
        ${field('regencyManual', 'Kabupaten / Kota', x.regency || x.city || '')}
        ${field('districtManual', 'Kecamatan', x.district || '')}
        ${field('provinceManualLabel', 'Provinsi Terpilih', x.province || '', 'text', 'Terisi otomatis dari dropdown')}
      </div>
      <p class="region-code-note">Kode wilayah aktif: <code id="regionCodePreview">${esc(x.villageCode || x.regionCode || x.districtCode || x.regencyCode || x.provinceCode || '-')}</code></p>
    </section>
    <section class="profile-admin-card">
      <strong>Pimpinan Wilayah</strong>
      <div class="grid two compact-profile-grid">
        ${field('leaderNameIdentity', 'Nama Pimpinan', leaderName)}
        ${selectField('leaderTitleIdentity', 'Jabatan Pimpinan', leaderTitleOptions(leaderTitle, regionType), leaderTitle)}
      </div>
    </section>
    <section class="profile-admin-card">
      <strong>Identitas Tampilan</strong>
      <div class="grid two compact-profile-grid">
        ${field('logoText', 'Teks Logo / Nama Singkat', x.logoText || '')}
        ${field('subtitle', 'Subjudul Tampilan', x.subtitle || '')}
      </div>
      ${textarea('slogan', 'Slogan / Tagline', x.slogan || '')}
    </section>
  </div>
  <div class="logo-upload-card">
    <div class="logo-preview-box"><img id="logoPreview" src="${esc(logoSrc)}" alt="Preview logo"></div>
    <div class="logo-upload-form">
      <strong>Ubah Logo Desa / Kelurahan</strong>
      <p class="help">Pilih PNG, JPG, atau WEBP. File disimpan lokal.</p>
      <div class="file-row">
        <input id="logoUpload" type="file" accept="image/png,image/jpeg,image/webp">
        <button class="secondary" data-action="upload-logo">Upload Logo</button>
        <button class="secondary" data-action="reset-logo">Pakai Logo Default</button>
      </div>
    </div>
  </div>`);
}

function renderProfile() {
  const rows = profileRowsForEditor();
  return panel('Statistik Wilayah', 'Sumber tunggal untuk statistik wilayah yang tampil di layar TV.', `
    <div class="warning-note soft-note">Label dan satuan sudah dikunci agar tidak dobel dan tidak salah input. Admin cukup mengisi nilai.</div>
    <div class="stats-helper-grid">
      <div class="metric"><span>Format</span><strong>Label + Satuan Tetap</strong></div>
      <div class="metric"><span>Sumber Data</span><strong>Statistik Wilayah</strong></div>
      <div class="metric"><span>Tampil di TV</span><strong>Card Profil Wilayah</strong></div>
    </div>
    ${fixedProfileStatsEditor(rows)}
    <div class="helper-text">Kosongkan nilai yang tidak ingin ditampilkan. Baris kosong tidak akan muncul di layar TV.</div>
  `);
}

function fixedProfileStatsEditor(rows) {
  const list = Array.isArray(rows) ? rows : profileRowsForEditor();
  return `<div class="list-card fixed-profile-stats-card" data-list="profileRows">
    <div class="list-head"><strong>Data Statistik Wilayah</strong><span class="list-limit">Label tetap</span></div>
    <div class="rows fixed-profile-stats" id="profileRows">
      ${list.map((row, index) => {
        const suffix = String(row.suffix || '').trim();
        const labelText = suffix ? `${row.label} (${suffix})` : row.label;
        return `<div class="row fixed-stat-row" data-row="${index}">
          <input type="hidden" data-key="label" value="${esc(row.label)}">
          <input type="hidden" data-key="suffix" value="${esc(suffix)}">
          <div class="fixed-stat-label">
            <strong>${esc(row.label)}</strong>
            ${suffix ? `<span>${esc(suffix)}</span>` : '<span>Teks</span>'}
          </div>
          <input data-key="value" placeholder="${esc(row.placeholder || labelText)}" value="${esc(row.value || '')}">
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function renderApb() {
  const apb = state.apbdesa || {};
  const calc = calculateApb(apb);
  return panel('APBDesa', 'Total dihitung otomatis.', `
    <div class="grid two">
      ${apbYearField('apbYearInput', apb.year || currentYear())}
      ${field('apbSourceInput', 'Sumber Data', apb.source)}
    </div>
    <div class="calc-box">
      <div class="metric"><span>Total Pendapatan</span><strong id="apbCalcIncome">${formatRp(calc.totalIncome)}</strong></div>
      <div class="metric"><span>Total Belanja</span><strong id="apbCalcExpense">${formatRp(calc.totalExpense)}</strong></div>
      <div class="metric"><span>Surplus / Defisit</span><strong id="apbCalcSurplus">${formatRp(calc.surplusDeficit)}</strong></div>
      <div class="metric"><span>Total Persentase</span><strong id="apbCalcPercent">${calc.percentTotal}%</strong></div>
    </div>
    ${listEditor('incomeRows', apb.incomes || [], [['label', 'Nama Pendapatan'], ['amount', 'Nominal']], 'two', 'Daftar Pendapatan')}
    ${listEditor('expenseRows', apb.expenses || [], [['category', 'Kategori Belanja'], ['amount', 'Nominal'], ['percent', 'Persen']], 'three', 'Daftar Belanja')}
  `);
}

function renderAnnouncements() {
  return panel('Pengumuman', 'Tampil bergiliran.', listEditor('announcementRows', (state.announcements || []).map(normalizeAnnouncement), [
    ['dateIso', 'Tanggal'], ['title', 'Judul'], ['text', 'Isi']
  ], 'announcement-row'));
}


function cleanVillageDisplayName(value) {
  const raw = String(value || '').replace(/\s+/g, ' ').trim();
  if (!raw) return '';
  return raw;
}

function broadcastFooterFromProfile() {
  const identity = state?.identity || {};
  const type = String(identity.regionType || '').replace(/\s+/g, ' ').trim() || 'Desa';
  const name = cleanVillageDisplayName(identity.villageName || identity.regionName || identity.villageManual || '');
  if (!name) return `Pemerintah ${type}`;
  const lower = name.toLowerCase();
  if (lower.startsWith(type.toLowerCase() + ' ')) return `Pemerintah ${name}`;
  return `Pemerintah ${type} ${name}`;
}

function normalizeBroadcastTargetsInput(value) {
  const text = String(value || '').trim();
  return text || 'ALL';
}

function jwsBroadcastSettings() {
  if (!state.jwsBroadcast || typeof state.jwsBroadcast !== 'object') state.jwsBroadcast = {};
  const x = state.jwsBroadcast;
  // URL Apps Script /exec dan Token Kirim sengaja dibiarkan kosong secara default.
  if (typeof x.endpointUrl === 'undefined' || x.endpointUrl === null) x.endpointUrl = '';
  if (typeof x.writeToken === 'undefined' || x.writeToken === null) x.writeToken = '';
  x.footer = broadcastFooterFromProfile();
  if (!String(x.level || '').trim()) x.level = 'important';
  if (!String(x.targets || '').trim()) x.targets = 'ALL';
  if (typeof x.imageUrl === 'undefined') x.imageUrl = '';
  if (!Number.isFinite(Number(x.durationSeconds))) x.durationSeconds = 45;
  return x;
}

function dateTimeLocalToIso(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString();
}

function isoToDateTimeLocal(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}


function normalizeJwsBroadcastImageUrl(value) {
  const url = String(value || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) return '';
  return url;
}



function absoluteLocalUrl(pathValue) {
  const raw = String(pathValue || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (!raw.startsWith('/')) return '';
  try {
    return window.location.origin + raw;
  } catch (_err) {
    return raw;
  }
}

function jwsBroadcastLeaderPhotoUrl() {
  const identity = state?.identity || {};
  const popup = state?.leaderPopup || {};
  const raw = popup.photoUrl || identity.leaderPhotoUrl || '';
  const safe = safeLocalImageUrl(raw);
  if (!safe || /kades-default\.webp$/i.test(safe)) return '';
  return absoluteLocalUrl(safe);
}

function jwsBroadcastEffectiveImageUrl() {
  const manual = normalizeJwsBroadcastImageUrl(val('jwsBroadcastImageUrl'));
  if (manual) return manual;
  return normalizeJwsBroadcastImageUrl(jwsBroadcastLeaderPhotoUrl());
}

function broadcastLeaderFromProfile() {
  const identity = state?.identity || {};
  const popup = state?.leaderPopup || {};
  const name = String(identity.leaderName || popup.name || '').replace(/\s+/g, ' ').trim();
  const title = String(identity.leaderTitle || popup.title || '').replace(/\s+/g, ' ').trim();
  return { name, title };
}

function buildJwsBroadcastPayload(active = true) {
  const title = val('jwsBroadcastTitle') || 'PENGUMUMAN DESA';
  const message = val('jwsBroadcastMessage');
  const targetsText = normalizeBroadcastTargetsInput(val('jwsBroadcastTargets'));
  const targets = targetsText.toUpperCase() === 'ALL'
    ? ['ALL']
    : targetsText.split(/[;,\n]+/).map(x => x.trim()).filter(Boolean);
  const duration = Math.max(10, Math.min(300, intVal('jwsBroadcastDurationSeconds') || 45));
  const expiresAt = dateTimeLocalToIso(val('jwsBroadcastExpiresAt')) || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  return {
    url: val('jwsBroadcastUrl'),
    token: val('jwsBroadcastToken'),
    active: active === true,
    id: active ? `desa-${Date.now()}` : `off-${Date.now()}`,
    title,
    message: active ? message : '',
    footer: broadcastFooterFromProfile(),
    leaderName: broadcastLeaderFromProfile().name,
    leaderTitle: broadcastLeaderFromProfile().title,
    kepalaDesa: broadcastLeaderFromProfile().name,
    namaKades: broadcastLeaderFromProfile().name,
    pimpinan: broadcastLeaderFromProfile().name,
    jabatanPimpinan: broadcastLeaderFromProfile().title,
    level: ['info', 'important', 'urgent'].includes(val('jwsBroadcastLevel')) ? val('jwsBroadcastLevel') : 'important',
    targets,
    startsAt: dateTimeLocalToIso(val('jwsBroadcastStartsAt')),
    expiresAt,
    durationSeconds: duration,
    imageUrl: active ? jwsBroadcastEffectiveImageUrl() : ''
  };
}

function renderJwsBroadcast() {
  const x = jwsBroadcastSettings();
  return panel('Broadcast JWS Masjid', 'Kirim popup fullscreen dari aplikasi desa ke semua/masjid tertentu melalui Google Apps Script. Footer otomatis mengikuti Profil Desa / Kelurahan.', `
    <div class="warning-note soft-note">URL Apps Script /exec dan Token Kirim sengaja dikosongkan secara default. Isi hanya jika broadcast ke JWS lewat Apps Script akan dipakai.</div><div class="info-note compact-note">Footer, nama pimpinan, dan foto pimpinan otomatis mengambil data dari Profil Desa / Popup Pimpinan.</div>
    <div class="grid two">
      ${field('jwsBroadcastUrl', 'URL Apps Script /exec', x.endpointUrl || '', 'url', 'Kosongkan jika belum memakai Apps Script')}
      ${field('jwsBroadcastToken', 'Token Kirim', x.writeToken || '', 'password', 'Kosongkan jika belum memakai Apps Script')}
    </div>
    <div class="grid three">
      ${field('jwsBroadcastTitle', 'Judul Broadcast', x.title || 'PENGUMUMAN DESA')}
      ${readonlyField('jwsBroadcastFooterReadonly', 'Footer/Sumber Otomatis', broadcastFooterFromProfile(), 'Diambil dari Profil Desa / Kelurahan')}
      <div class="field"><label for="jwsBroadcastLevel">Level</label><select id="jwsBroadcastLevel">
        <option value="info" ${x.level === 'info' ? 'selected' : ''}>Info</option>
        <option value="important" ${x.level === 'important' ? 'selected' : ''}>Penting</option>
        <option value="urgent" ${x.level === 'urgent' ? 'selected' : ''}>Darurat</option>
      </select></div>
    </div>
    <div class="grid two">
      ${field('jwsBroadcastTargets', 'Target TV JWS', x.targets || 'ALL', 'text', 'ALL atau masjid-al-ikhlas, masjid-al-hidayah')}
      ${field('jwsBroadcastDurationSeconds', 'Durasi Tampil / detik', x.durationSeconds || 45, 'number', '45')}
    </div>
    <div class="grid">
      ${field('jwsBroadcastImageUrl', 'URL Foto Broadcast Manual', x.imageUrl || '', 'url', 'https://.../foto-pengumuman.jpg')}
      <small class="field-help">Opsional. Jika kosong, otomatis memakai foto pimpinan dari menu Popup Pimpinan / Profil Desa. Pastikan Info Desa Digital tetap aktif di jaringan yang sama agar JWS bisa mengambil foto lokal.</small>
    </div>
    <div class="info-note compact-note">Foto otomatis saat ini: <b>${esc(jwsBroadcastLeaderPhotoUrl() || 'Belum tersedia / masih foto default')}</b></div>
    <div class="grid two">
      <div class="field"><label for="jwsBroadcastStartsAt">Mulai Tampil</label><input id="jwsBroadcastStartsAt" type="datetime-local" value="${esc(isoToDateTimeLocal(x.startsAt || ''))}"><small class="field-help">Kosongkan jika ingin langsung aktif.</small></div>
      <div class="field"><label for="jwsBroadcastExpiresAt">Berakhir</label><input id="jwsBroadcastExpiresAt" type="datetime-local" value="${esc(isoToDateTimeLocal(x.expiresAt || ''))}"><small class="field-help">Kosongkan saat kirim untuk otomatis 24 jam.</small></div>
    </div>
    ${textarea('jwsBroadcastMessage', 'Isi Pengumuman Fullscreen', x.message || '', 'Tulis pengumuman yang akan muncul di seluruh TV JWS target.')}
    <div class="actions">
      <button class="primary" data-action="send-jws-broadcast">Kirim Broadcast ke JWS</button>
      <button class="secondary" data-action="stop-jws-broadcast">Matikan Broadcast</button>
    </div>
    <div class="info-note compact-note">Target <b>ALL</b> tampil di semua TV. Target per masjid harus sama dengan ID Perangkat/Masjid di aplikasi JWS.</div>
  `);
}

function renderNews() {
  return panel('Berita Desa', 'Berita dengan foto lokal.', listEditor('newsRows', (state.news || []).map(normalizeNews), [
    ['dateIso', 'Tanggal'], ['title', 'Judul'], ['text', 'Isi'], ['imageLabel', 'Label Gambar']
  ], 'news-row'));
}

function renderPrograms() {
  return panel('Program Unggulan', 'Program prioritas. Maksimal 4 program tampil di layar.', listEditor('programRows', (state.programs || []).slice(0, MAX_PROGRAM_ROWS), [
    ['title', 'Nama Program'], ['text', 'Deskripsi']
  ], 'two', 'Daftar Program Unggulan', MAX_PROGRAM_ROWS));
}

function renderServices() {
  return panel('Layanan Desa', 'Layanan utama. Maksimal 6 layanan tampil di layar.', listEditor('serviceRows', (state.services || []).slice(0, MAX_SERVICE_ROWS), [
    ['title', 'Nama Layanan']
  ], 'service-row', 'Daftar Layanan', MAX_SERVICE_ROWS));
}

function renderContact() {
  const x = state.contact || {};
  const phoneWhatsapp = x.mobile || x.phone || '';
  return panel('Kontak Kami', 'Kontak utama dan QR Code.', `<div class="grid two">
    ${field('phoneWhatsapp', 'Telepon / WhatsApp', phoneWhatsapp)}
    ${field('email', 'Email', x.email)}
    ${field('website', 'Website', x.website)}
    ${field('socialMedia', 'Sosial Media', x.socialMedia || x.social || '')}
  </div>
  <div class="grid" style="margin-top: 11px;">
    ${field('qrValueInput', 'Isi QR Code (opsional)', x.qrValue || '', 'text', 'Kosongkan agar QR otomatis memakai Website, WhatsApp, Email, atau Sosial Media')}
  </div>`);
}

function renderFooter() {
  const x = state.footer || {};
  const display = ensureDisplaySettings();
  const rows = footerRunningTexts(x);
  return panel('Running Text / Footer', 'Footer layar utama. Jumlah teks bisa ditambah sesuai kebutuhan; layar TV menampilkan per batch agar tetap ringan.', `<div class="grid two">
    ${field('footerTitleInput', 'Judul Footer', x.title || 'INFORMASI', 'text', 'Contoh: INFORMASI')}
    <div class="field"><label for="runningTextBatchSize">Jumlah teks per putaran layar TV</label><input id="runningTextBatchSize" type="number" min="1" max="20" step="1" value="${esc(runningTextBatchSizeValue(display.runningTextBatchSize))}"><small class="field-help">Data tetap bisa banyak. Layar TV hanya menampilkan batch supaya running text tidak terlalu berat.</small></div>
    <div class="field"><label for="runningTextSpeedSeconds">Kecepatan Running Text (detik)</label><input id="runningTextSpeedSeconds" type="number" min="15" max="120" step="1" value="${esc(runningTextSpeedSecondsValue(display.runningTextSpeedSeconds))}"><small class="field-help">Angka kecil lebih cepat. Rekomendasi 45–75 detik untuk Android TV.</small></div>
  </div>
  ${listEditor('runningTextRows', rows, [['text', 'Isi Running Text']], 'running-text-row', 'Daftar Running Text')}`);
}

function renderLeaderPopupAdmin() {
  const x = state.leaderPopup || {};
  const identity = state.identity || {};
  const photoSrc = safeLocalImageUrl(x.photoUrl || identity.leaderPhotoUrl || '/assets/kades-default.webp') || '/assets/kades-default.webp';
  const position = leaderPositionValue(x.position);
  const regionType = identity.regionType || 'Desa';
  const leaderName = leaderNameFromProfile();
  const leaderTitle = leaderTitleFromProfile();
  return panel('Popup Pimpinan', 'Nama dan jabatan diambil dari menu Profil Desa / Kelurahan. Di menu ini hanya atur pesan, foto, durasi, dan posisi popup.', `
    ${hiddenField('leaderPhotoUrl', photoSrc)}
    <div class="leader-source-card">
      <div class="leader-source-head">
        <strong>Data Pimpinan dari Profil</strong>
        <span>Sumber utama: Profil Desa / Kelurahan</span>
      </div>
      <div class="leader-source-preview">
        <div>
          <span>Nama Pimpinan</span>
          <strong>${esc(leaderName || 'Nama Pimpinan')}</strong>
          <small>Contoh: Ahmad Nurdin, S.Kom.</small>
        </div>
        <div>
          <span>Jabatan Pimpinan</span>
          <strong>${esc(leaderTitle || defaultLeaderTitle(regionType) || 'Pimpinan Wilayah')}</strong>
          <small>Contoh: Pimpinan Wilayah</small>
        </div>
      </div>
      <p class="help">Untuk mengganti nama atau jabatan, buka menu <b>Profil Desa / Kelurahan</b>, isi bagian <b>Pimpinan Wilayah</b>, lalu tekan <b>Simpan Semua</b>. Popup akan otomatis memakai data tersebut.</p>
    </div>
    <div class="grid">
      ${selectBool('leaderPopupEnabled', 'Tampilkan Popup', x.enabled !== false)}
      ${textarea('leaderMessage', 'Kalimat Singkat', x.message || '', 'Contoh: Informasi layanan publik ditampilkan secara berkala untuk masyarakat.')}
      ${durationSecondsField('leaderShowMs', 'Durasi Muncul', x.showMs, 0)}
      ${durationSecondsField('leaderIntervalMs', 'Jeda Muncul Ulang', x.intervalMs, 0)}
      <div class="field"><label>Posisi Popup</label><select id="leaderPosition">
        <option value="left" ${position === 'left' ? 'selected' : ''}>Kiri Bawah</option>
        <option value="right" ${position === 'right' ? 'selected' : ''}>Kanan Bawah</option>
        <option value="top-right" ${position === 'top-right' ? 'selected' : ''}>Atas Kanan</option>
        <option value="top-left" ${position === 'top-left' ? 'selected' : ''}>Atas Kiri</option>
        <option value="center" ${position === 'center' ? 'selected' : ''}>Tengah</option>
      </select></div>
    </div>
    <div class="leader-upload-card">
      <div class="leader-photo-preview"><img id="leaderPhotoPreview" src="${esc(photoSrc)}" alt="Preview foto pimpinan"></div>
      <div class="leader-upload-form">
        <strong>Ubah Foto Pimpinan</strong>
        <p class="help">Pilih PNG, JPG, atau WEBP maksimal 8 MB. File otomatis dikompres dan disimpan sebagai WEBP lokal.</p>
        <div class="file-row">
          <input id="leaderPhotoUpload" type="file" accept="image/png,image/jpeg,image/webp">
          <button class="secondary" data-action="upload-leader-photo">Upload Foto</button>
          <button class="secondary" data-action="reset-leader-photo">Pakai Foto Default</button>
        </div>
      </div>
    </div>`);
}

function renderOfficialPopupAdmin() {
  const x = ensureOfficialPopupSettings();
  const regionType = state?.identity?.regionType || 'Desa';
  return panel('Popup Aparatur/Pegawai', 'Foto aparatur atau pegawai tampil bergilir di layar TV. Jabatan dipilih dari dropdown agar input lebih rapi.', `
    <div class="warning-note soft-note">Gunakan seperlunya. Ideal 3–8 orang. Foto maksimal 8 MB otomatis dikompres menjadi WEBP lokal.</div>
    <div class="grid">
      ${selectBool('officialPopupEnabled', 'Tampilkan Popup Aparatur/Pegawai', x.enabled === true)}
      ${selectField('officialPopupTitle', 'Label Popup', officialPopupTitleOptions(x.title, regionType), x.title || defaultOfficialPopupTitle(regionType))}
      ${durationSecondsField('officialShowMs', 'Durasi Muncul', x.showMs, 0)}
      ${durationSecondsField('officialIntervalMs', 'Jeda Antar Popup', x.intervalMs, 0)}
      <div class="field"><label>Posisi Popup</label><select id="officialPosition">
        <option value="left" ${x.position === 'left' ? 'selected' : ''}>Kiri Bawah</option>
        <option value="right" ${x.position === 'right' ? 'selected' : ''}>Kanan Bawah</option>
        <option value="top-right" ${x.position === 'top-right' ? 'selected' : ''}>Atas Kanan</option>
        <option value="top-left" ${x.position === 'top-left' ? 'selected' : ''}>Atas Kiri</option>
        <option value="center" ${x.position === 'center' ? 'selected' : ''}>Tengah</option>
      </select></div>
    </div>
    ${listEditor('officialRows', officialRowsForEditor(), [], 'official-row', 'Daftar Aparatur / Pegawai', MAX_OFFICIAL_ROWS)}
  `);
}

function normalizeBmkgWarningMode(value) {
  return ['local', 'province', 'national'].includes(String(value || '').toLowerCase()) ? String(value || '').toLowerCase() : 'local';
}
function bmkgWarningModeLabel(value) {
  const mode = normalizeBmkgWarningMode(value);
  if (mode === 'province') return 'Provinsi';
  if (mode === 'national') return 'Nasional / 1 Indonesia';
  return 'Lokal Kabupaten/Kota';
}
function bmkgWarningModeOptions() {
  return [
    ['local', 'Lokal Kabupaten/Kota'],
    ['province', 'Provinsi'],
    ['national', 'Nasional / 1 Indonesia']
  ];
}

function bmkgWarningFilterText(mode, bmkg) {
  const identity = state?.identity || {};
  const loc = state?.weather?.location || {};
  const value = (v) => String(v || '').replace(/\s+/g, ' ').trim();
  if (mode === 'national') return 'Seluruh Indonesia';
  if (mode === 'province') return value(identity.province || loc.provinsi) || 'Provinsi dari Profil';
  return value(bmkg?.warningKeyword)
    || [identity.regency || identity.city, identity.province].map(value).filter(Boolean).join(', ')
    || value(loc.kabupaten || loc.provinsi)
    || 'Otomatis dari Profil';
}

function bmkgWarningModeNote(mode) {
  if (mode === 'national') return 'Mode Nasional membaca semua peringatan aktif Indonesia. Wilayah Peringatan manual tidak dipakai.';
  if (mode === 'province') return 'Mode Provinsi otomatis memakai provinsi dari Profil. Wilayah Peringatan manual tidak dipakai.';
  return 'Mode Lokal otomatis mengikuti kabupaten/kota/provinsi dari Profil. Kolom Wilayah Peringatan hanya opsional untuk kata kunci tambahan.';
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
    window.open('/display.html', 'infodesa_display');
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
  const manualActive = Number(ep.manualUntil || 0) > Date.now();
  const alertActive = alert.active === true;
  const warningMode = normalizeBmkgWarningMode(x.warningMode || 'local');
  const warningModeText = bmkgWarningModeLabel(warningMode);
  const earthquakeMode = normalizeBmkgEarthquakeMode(x.earthquakeMode || x.earthquakeSourceMode || 'realtime');
  const earthquakeModeText = bmkgEarthquakeModeLabel(earthquakeMode);
  const alertStatus = alertActive ? 'Ada Peringatan' : 'Tidak Ada Peringatan';
  const alertNote = alert.status || (alertActive ? 'Peringatan aktif dari BMKG' : 'Belum ada peringatan sesuai mode filter');
  const autoAdm4 = getIdentityAdm4Code();
  const adm4 = isFilledAdm4(autoAdm4) ? autoAdm4 : normalizeAdm4Input(x.adm4 || '0');
  const adm4Ready = isFilledAdm4(adm4);
  const filterText = bmkgWarningFilterText(warningMode, x);
  const modeNote = bmkgWarningModeNote(warningMode);
  const quakeNote = bmkgEarthquakeModeNote(earthquakeMode);
  const keywordControl = warningMode === 'local'
    ? field('bmkgWarningKeyword', 'Wilayah Peringatan Opsional', x.warningKeyword || '', 'text')
    : hiddenField('bmkgWarningKeyword', x.warningKeyword || '');
  return panel('BMKG Cuaca & Gempa', 'Cuaca, gempa terbaru BMKG, dan peringatan dini resmi BMKG.', `
    <div class=\"bmkg-grid\">
      ${selectBool('bmkgEnabled', 'BMKG Aktif', x.enabled !== false)}
      ${field('bmkgIntervalMinutes', 'Sinkron BMKG / Menit', x.intervalMinutes || 1, 'number')}
      ${selectBool('bmkgWeatherEnabled', 'Cuaca Header', x.weatherEnabled !== false)}
      ${selectBool('bmkgWarningEnabled', 'Peringatan Cuaca', x.warningEnabled !== false)}
      ${selectField('bmkgWarningMode', 'Mode Peringatan Cuaca', bmkgWarningModeOptions(), warningMode)}
      ${keywordControl}
      ${hiddenField('bmkgAdm4', adm4)}

      ${selectField('bmkgEarthquakeMode', 'Mode Gempa', bmkgEarthquakeModeOptions(), earthquakeMode)}
      ${selectBool('earthquakePopupEnabled', 'Popup Gempa', ep.enabled !== false)}
      ${field('earthquakeMinMagnitude', 'Minimal Magnitudo', ep.minMagnitude ?? 4, 'number')}
      ${field('earthquakeMaxDistanceKm', 'Jarak Maks. Km', ep.maxDistanceKm || 500, 'number')}
      ${field('earthquakeMaxAgeHours', 'Usia Data / Jam', ep.maxAgeHours || 6, 'number')}
      ${selectBool('earthquakeShowTsunami', 'Info Tsunami', ep.showTsunami !== false)}
      ${selectBool('earthquakeShowFelt', 'Wilayah Dirasakan', ep.showFelt !== false)}
      ${durationSecondsField('earthquakeShowMs', 'Durasi Popup Gempa', ep.showMs, 30000)}
    </div>
    <div class=\"calc-box bmkg-summary\">
      <div class=\"metric\"><span>Cuaca</span><strong>${esc(state.weather?.condition || '-')} · ${esc(state.weather?.temperature || '--°C')}</strong></div>
      <div class=\"metric\"><span>Mode Peringatan</span><strong>${esc(warningModeText)}</strong></div>
      <div class=\"metric\"><span>Wilayah Pantau</span><strong>${esc(filterText)}</strong></div>
      <div class=\"metric\"><span>Status BMKG</span><strong>${esc(alertStatus)}</strong></div>
      <div class=\"metric\"><span>Mode Gempa</span><strong>${esc(earthquakeModeText)}</strong></div>
      <div class=\"metric\"><span>Gempa</span><strong>${esc(eq.magnitude ? 'M ' + eq.magnitude : '-')}</strong></div>
      <div class=\"metric\"><span>Sumber Gempa</span><strong>${esc(eq.sourceLabel || eq.dataSource || earthquakeModeText)}</strong></div>
      <div class=\"metric\"><span>Popup</span><strong>${manualActive ? 'Aktif' : 'Siap'}</strong></div>
      <div class=\"metric\"><span>ADM4 Cuaca</span><strong>${adm4Ready ? esc(adm4) : 'Belum disetel'}</strong></div>
    </div>
    <div class=\"info-note compact-note\">${esc(alertNote)}. ${esc(modeNote)}</div>
    <div class=\"info-note compact-note\">${esc(quakeNote)} Scheduler BMKG mengecek otomatis tiap 60 detik. Semua data BMKG aktif disinkron minimal 1 menit sesuai isian ini. Tombol Ambil Gempa BMKG mengambil data sesuai Mode Gempa.</div>
    <div class=\"actions bmkg-actions\">
      <button class=\"primary\" data-action=\"sync-bmkg-all\">Sinkronkan BMKG</button>
      <button class=\"secondary\" data-action=\"sync-bmkg-earthquake-now\">Ambil Gempa BMKG</button>
      <button class=\"secondary\" data-action=\"test-weather-alert-popup\">Tes Popup Peringatan Cuaca</button>
      <button class=\"secondary\" data-action=\"test-earthquake-popup\">Tes Popup Gempa</button>
      <button class=\"secondary\" data-action=\"clear-temporary-popups\">Matikan Popup Sekarang</button>
    </div>
  `);
}
function visualThemeName(value) {
  if (value === 'default_clean') return 'Default Bersih';
  if (value === 'red_white') return 'Merah Putih';
  return 'Premium Hijau Gold';
}

function visualThemeRadio(value, selected, title, desc) {
  return `<label class="theme-option ${value === selected ? 'active' : ''}">
    <input type="radio" name="visualThemeChoice" value="${esc(value)}" ${value === selected ? 'checked' : ''}>
    <span><b>${esc(title)}</b><small>${esc(desc)}</small></span>
  </label>`;
}

function renderVisualThemeControl(selected) {
  const value = selected || 'premium_green_gold';
  return `<div class="theme-system-box">
    <div class="theme-system-head">
      <div><strong>Tema Layar Utama</strong><span>Pilih warna dan gaya display.</span></div>
      <em id="visualThemeStatus">${esc(visualThemeName(value))}</em>
    </div>
    <div class="theme-system-grid">
      ${visualThemeRadio('premium_green_gold', value, 'Premium Hijau Gold', 'Hijau gold premium.')}
      ${visualThemeRadio('default_clean', value, 'Default Bersih', 'Netral dan ringan.')}
      ${visualThemeRadio('red_white', value, 'Merah Putih', 'Aksen Indonesia.')}
    </div>
  </div>`;
}

function selectedVisualTheme() {
  return document.querySelector('input[name="visualThemeChoice"]:checked')?.value || 'premium_green_gold';
}

function bindVisualThemeControl() {
  document.querySelectorAll('input[name="visualThemeChoice"]').forEach(input => {
    input.onchange = () => {
      const value = selectedVisualTheme();
      document.querySelectorAll('.theme-option').forEach(label => {
        label.classList.toggle('active', label.querySelector('input')?.value === value);
      });
      const status = $('visualThemeStatus');
      if (status) status.textContent = visualThemeName(value);
    };
  });
}


function renderHealthSystem() {
  const h = window.__lastHealthStatus || {};
  const health = h.health || {};
  const assets = health.userAssets || {};
  const backups = health.backups || {};
  const storage = health.storage || {};
  const webp = health.webp || {};
  return panel('Kesehatan Sistem', 'Diagnosa cepat untuk server lokal, display, backup, aset gambar, BMKG, dan koneksi JWS.', `
  <div class="calc-box system-status-card health-system-card">
    <div class="metric"><span>Server Lokal</span><strong id="healthServerStatus">${esc(h.server || '-')}</strong></div>
    <div class="metric"><span>Alamat Dashboard</span><strong id="healthDashboardUrl">${esc(h.dashboardUrl || '-')}</strong></div>
    <div class="metric"><span>Aset Upload</span><strong id="healthAssetStatus">${esc((assets.count ?? '-') + ' file / ' + formatBytesShort(assets.bytes))}</strong></div>
    <div class="metric"><span>Backup Lokal</span><strong id="healthBackupStatus">${esc((backups.count ?? '-') + ' file / ' + formatBytesShort(backups.bytes))}</strong></div>
    <div class="metric"><span>Storage Bebas</span><strong id="healthStorageStatus">${esc(formatBytesShort(storage.usableBytes))}</strong></div>
    <div class="metric"><span>WebP Otomatis</span><strong id="healthWebpStatus">${esc(webp.enabled ? 'Aktif' : '-')}</strong></div>
    <div class="metric"><span>Cache JS/CSS</span><strong id="healthCacheStatus">${esc(health.cache?.jsCssAutoRefresh ? `Auto-refresh · v${h.assetVersion || '-'}` : '-')}</strong></div>
    <div class="metric"><span>Foto Lama Tidak Dipakai</span><strong id="healthUnusedAssetStatus">${esc((assets.unusedManagedCount ?? 0) + ' file / ' + formatBytesShort(assets.unusedManagedBytes))}</strong></div>
    <div class="metric"><span>Cache BMKG</span><strong id="healthBmkgCacheStatus">${esc(health.cache?.bmkgLastDataRetained ? 'Disimpan sebagai data terakhir' : '-')}</strong></div>
  </div>
  <div class="actions">
    <button class="secondary" data-action="refresh-health">Refresh Kesehatan</button>
    <button class="secondary danger-soft" data-action="clear-cache">Bersihkan Cache</button>
    <button class="secondary" data-action="refresh-display">Tes Refresh Display</button>
    <button class="secondary" data-action="reload-display">Tes Reload Display</button>
    <button class="secondary" data-action="test-weather-alert-popup">Tes Popup Cuaca</button>
    <button class="secondary" data-action="test-earthquake-popup">Tes Popup Gempa</button>
    <button class="secondary" data-action="clear-temporary-popups">Matikan Popup Tes</button>
    <button class="secondary" data-action="backup">Backup Full ZIP</button>
  </div>
  <div class="warning-note soft-note">Bersihkan Cache hanya menghapus foto/upload lama yang tidak lagi dipakai dan folder sementara restore. Data BMKG terakhir serta foto WebP yang masih terhubung ke data aktif tetap disimpan.</div>
  <div class="warning-note soft-note">Backup ZIP mencakup state.json dan folder user-assets, termasuk foto pimpinan, aparatur, berita, dan logo lokal. Untuk JWS, cek status sinkron di aplikasi JWS karena JWS yang membaca endpoint broadcast.</div>
  <pre class="system-json-status" id="healthRawStatus">${esc(JSON.stringify(h, null, 2))}</pre>`);
}
function formatBytesShort(value) {
  const n = Number(value || 0);
  if (!Number.isFinite(n) || n <= 0) return '-';
  if (n >= 1024 * 1024 * 1024) return (n / 1024 / 1024 / 1024).toFixed(1) + ' GB';
  if (n >= 1024 * 1024) return Math.round(n / 1024 / 1024) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

function renderSystem() {
  const x = state.system || {};
  const display = ensureDisplaySettings();
  const clock = clockSettings();
  display.visualTheme = display.visualTheme || 'premium_green_gold';
  display.visualThemeName = visualThemeName(display.visualTheme);
  const pinHelp = x.mustChangePin ? '<div class="warning-note">Ganti PIN default minimal 6 digit angka.</div>' : '';
  return panel('Sistem', 'Status aplikasi, keamanan, backup, refresh tampilan, dan reset.', `${pinHelp}<div class="grid two">
    ${field('deviceName', 'Nama Perangkat', x.deviceName || 'Papan Informasi Desa')}
    ${field('adminPin', 'PIN Admin Baru', '', 'password')}
    ${durationSecondsField('slideIntervalMs', 'Durasi Slide', display.slideIntervalMs, 6500)}
    ${durationSecondsField('ipQrPopupMs', 'Durasi Popup QR IP', display.ipQrPopupMs, 30000)}
    ${selectField('motionMode', 'Mode Animasi', [['normal','Normal'], ['lite','Ringan'], ['off','Mati']], display.motionMode || 'normal')}
  </div>
  <div class="grid two" style="margin-top: 11px;">
    <div class="field"><label for="timeCorrectionSeconds">Koreksi Waktu Manual (+/- detik)</label><input id="timeCorrectionSeconds" type="number" step="1" value="${esc(timeCorrectionSecondsValue(clock.timeCorrectionMs))}"><small class="field-help">Dipakai layar TV untuk mengoreksi jam tanpa mengubah jam Android/TV.</small></div>
    <div class="field action-field"><label>Sinkron dari HP Admin</label><div class="inline-actions"><button class="secondary small" data-action="sync-time-from-admin">Ambil Koreksi dari HP Ini</button><button class="secondary small" data-action="reset-time-correction">Reset Koreksi</button></div><small class="field-help">Gunakan jika jam HP/laptop admin sudah benar.</small></div>
  </div>
  <div class="calc-box system-status-card">
    <div class="metric"><span>Koneksi Dashboard Lokal</span><strong id="networkStatus">Memuat...</strong></div>
    <div class="metric"><span>Status Waktu Perangkat</span><strong id="deviceTimeStatus">Memuat...</strong></div>
    <div class="metric"><span>Font Lokal Manrope</span><strong id="fontLocalStatus">Memuat...</strong></div>
    <div class="metric"><span>Sinkron BMKG Mandiri</span><strong id="bmkgSchedulerStatus">Cek 60 detik; interval minimal 1 menit</strong></div>
  </div>
  ${renderVisualThemeControl(display.visualTheme)}
  <div class="actions">
    <button class="secondary" data-action="refresh-display">Segarkan Tampilan TV</button>
    <button class="secondary" data-action="reload-display">Muat Ulang Layar TV</button>
    <button class="secondary" data-action="backup">Backup Lokal</button>
    <button class="danger" data-action="reset-default">Reset Default</button>
  </div>
  <div class="helper-text">Segarkan Tampilan TV aman dipakai setelah ubah data. Muat Ulang Layar TV hanya untuk kondisi tampilan macet/blank.</div>
  <div class="file-row compact-file">
    <input id="restoreFile" type="file" accept="application/json,.json,application/zip,.zip">
    <button class="secondary" data-action="restore-file">Restore Backup</button>
  </div>
  <hr style="margin: 18px 0; border: 0; border-top: 1px solid rgba(15,23,42,.12);">
  <h3 style="margin: 0 0 8px;">Update Aplikasi (APK)</h3>
  <div class="calc-box system-status-card">
    <div class="metric"><span>Versi Terpasang</span><strong id="appCurrentVersion">Memuat...</strong></div>
    <div class="metric"><span>Izin Pasang Update</span><strong id="appInstallPermStatus">Memuat...</strong></div>
  </div>
  <div class="file-row compact-file" style="margin-top: 10px;">
    <input id="updateApkFile" type="file" accept=".apk,application/vnd.android.package-archive">
    <button class="primary" data-action="upload-update-apk">Upload &amp; Pasang APK</button>
    <button id="installPendingApkBtn" class="secondary" data-action="install-pending-apk" style="display:none;">Pasang APK Siap</button>
  </div>
  <div class="grid two" style="margin-top: 10px;">
    ${field('updateManifestUrl', 'URL Repo GitHub Releases (Tanpa API)', '', 'url', 'https://github.com/codersgabut-smartkey/infodesadigital/releases/latest')}
    ${field('updateExpectedSha256', 'SHA-256 Opsional (Verifikasi Keamanan)', '', 'text', 'Otomatis jika tersedia di manifest')}
  </div>
  <div class="actions" style="margin-top: 8px; align-items: center;">
    <button class="secondary" data-action="check-online-update">Cek Update Online</button>
    <button id="installOnlineApkBtn" class="secondary" data-action="install-online-update" disabled>Download &amp; Pasang Online</button>
    <label style="display:inline-flex; gap:6px; align-items:center; font-size:13px;"><input id="updateAllowDowngrade" type="checkbox"> Izinkan downgrade</label>
  </div>
  <div id="appUpdateResult" class="helper-text">Mendukung update offline lewat upload APK lokal maupun online via HTTPS (GitHub Releases / JSON).</div>`);
}

function renderProfilWilayah() {
  return renderIdentity() + renderProfile();
}

function renderKontakDanFooter() {
  return renderContact() + renderFooter();
}

function renderPopupAparatur() {
  return renderLeaderPopupAdmin() + renderOfficialPopupAdmin();
}

function renderSistemDanUpdate() {
  return renderSystem() + renderHealthSystem();
}

