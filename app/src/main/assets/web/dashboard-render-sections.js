/* Dashboard content section renderers. */

function renderAdministrativeArea() {
  const x = state.identity || {};
  return panel('Lokasi Wilayah', 'Atur hierarki wilayah dari provinsi hingga desa/kelurahan untuk sinkronisasi otomatis cuaca & data BMKG.', `
    <!-- Card 1: Pilihan Hirarki Wilayah -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🗺️</span> Pilihan Hirarki Wilayah (Otomatis BMKG)
      </div>
      <div class="grid four compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(4, 1fr);">
        ${selectField('provinceCode', 'Provinsi', regionCurrentOption(x.provinceCode || '', x.province || '', 'Pilih Provinsi'), x.provinceCode || '')}
        ${selectField('regencyCode', 'Kabupaten / Kota', regionCurrentOption(x.regencyCode || '', x.regency || x.city || '', 'Pilih Kabupaten / Kota'), x.regencyCode || '')}
        ${selectField('districtCode', 'Kecamatan', regionCurrentOption(x.districtCode || '', x.district || '', 'Pilih Kecamatan'), x.districtCode || '')}
        ${selectField('villageCode', 'Desa / Kelurahan', regionCurrentOption(x.villageCode || x.regionCode || '', x.villageName || x.regionName || '', 'Pilih Desa / Kelurahan'), x.villageCode || x.regionCode || '')}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 6px;">
        💡 Pilihlah secara berurutan agar data wilayah terhubung tepat dengan database BMKG Indonesia.
      </div>
    </div>

    <!-- Card 2: Konfirmasi Ejaan Nama Wilayah -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">✏️</span> Konfirmasi Ejaan Nama Wilayah (Layar TV)
      </div>
      <div class="grid four compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(4, 1fr);">
        ${field('provinceManualLabel', 'Provinsi', x.province || '', 'text', 'Terisi otomatis')}
        ${field('regencyManual', 'Kabupaten / Kota', x.regency || x.city || '', 'text', 'cth: BANDUNG BARAT')}
        ${field('districtManual', 'Kecamatan', x.district || '', 'text', 'cth: LEMBANG')}
        ${field('villageManual', 'Nama Desa / Kelurahan', x.villageName || x.regionName || '', 'text', 'cth: SUKAJAYA')}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 6px;">
        ℹ️ Nama di atas digunakan untuk teks header dan laporan statistik pada layar TV utama.
      </div>
    </div>
  `);
}

function renderIdentity() {
  const x = state.identity || {};
  const logoSrc = x.logoImage || '/assets/logo-default.svg';
  const regionType = x.regionType || '';
  const leaderName = x.leaderName || '';
  const leaderTitle = x.leaderTitle || '';
  const rows = profileRowsForEditor();

  return panel('Identitas Desa', 'Identitas wilayah, pimpinan, logo, dan data statistik yang tampil di layar utama TV.', `
    <div style="display: grid; grid-template-columns: 1fr 320px; gap: 12px; margin-bottom: 12px;" class="identity-top-grid">
      <!-- Card 1: Identitas & Slogan Wilayah -->
      <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 10px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 14px;">🏛️</span> Profil & Identitas Tampilan Wilayah
        </div>
        <div class="grid two compact-grid" style="gap: 8px;">
          ${selectField('regionType', 'Jenis Wilayah', regionTypeOptions(regionType), regionType)}
          ${field('logoText', 'Nama Singkat / Teks Logo', x.logoText || '', 'text', 'cth: DESA SUKAJAYA')}
        </div>
        <div class="field" style="margin: 0;">
          <label for="subtitle" style="font-size: 11px; font-weight: 600;">Subjudul Tampilan</label>
          <input id="subtitle" type="text" value="${esc(x.subtitle || '')}" placeholder="cth: KECAMATAN LEMBANG - KABUPATEN BANDUNG BARAT" style="height: 34px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="slogan" style="font-size: 11px; font-weight: 600;">Slogan / Tagline Wilayah</label>
          <input id="slogan" type="text" value="${esc(x.slogan || '')}" placeholder="cth: Maju, Sejahtera, dan Berkelanjutan" style="height: 34px; font-size: 12px;">
        </div>
      </div>

      <!-- Card 2: Logo Wilayah & Upload -->
      <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 14px;">🖼️</span> Logo Desa / Kelurahan
        </div>
        <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
          <div class="logo-preview-box" style="width: 72px; height: 72px; padding: 4px; border-radius: 6px; border: 1px solid var(--border-color, #e5e7eb); background: var(--bg-secondary, #f9fafb); flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
            <img id="logoPreview" src="${esc(logoSrc)}" alt="Logo" style="max-width: 100%; max-height: 100%; object-fit: contain;">
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-bottom: 6px;">Format PNG/JPG/WEBP (Maks 1.5 MB).</div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <input id="logoUpload" type="file" accept="image/png,image/jpeg,image/webp" class="hidden">
              <button class="primary small" data-action="trigger-logo-upload" style="height: 30px; font-size: 11px; font-weight: 600; width: 100%;">📤 Upload Logo</button>
              <button class="secondary small" data-action="reset-logo" style="height: 26px; font-size: 10px; width: 100%;">🔄 Reset Default</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Card 3: Pimpinan Wilayah -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">👤</span> Pimpinan Wilayah
      </div>
      <div class="grid two compact-grid" style="gap: 8px;">
        ${field('leaderNameIdentity', 'Nama Pimpinan', leaderName, 'text', 'cth: Ahmad Nurdin, S.Kom.')}
        ${selectField('leaderTitleIdentity', 'Jabatan Pimpinan', leaderTitleOptions(leaderTitle, regionType), leaderTitle)}
      </div>
    </div>

    <!-- Card 4: Data Statistik Wilayah (3-Column Compact Grid) -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px;">
        <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 14px;">📊</span> Data Statistik & Profil Wilayah (9 Parameter)
        </div>
        <span style="font-size: 11px; color: var(--text-muted, #6b7280);">Tampil pada card "Profil Wilayah" TV</span>
      </div>
      ${fixedProfileStatsEditor(rows)}
    </div>
  `);
}

function fixedProfileStatsEditor(rows) {
  const list = Array.isArray(rows) ? rows : profileRowsForEditor();
  return `
    <div class="fixed-profile-stats-container" data-list="profileRows">
      <div class="rows fixed-profile-stats" id="profileRows" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
        ${list.map((row, index) => {
          const suffix = String(row.suffix || '').trim();
          return `
            <div class="row fixed-stat-row" data-row="${index}" style="display: flex; flex-direction: column; gap: 2px; background: var(--bg-secondary, #f9fafb); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; padding: 6px 8px; margin: 0;">
              <input type="hidden" data-key="label" value="${esc(row.label)}">
              <input type="hidden" data-key="suffix" value="${esc(suffix)}">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <label style="font-size: 11px; font-weight: 600; color: var(--text-main, #374151); margin: 0; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${esc(row.label)}</label>
                ${suffix ? `<span style="font-size: 10px; font-weight: 700; color: var(--text-muted, #6b7280); background: #e5e7eb; padding: 1px 5px; border-radius: 3px;">${esc(suffix)}</span>` : ''}
              </div>
              <input data-key="value" placeholder="${esc(row.placeholder || row.label)}" value="${esc(row.value || '')}" style="height: 32px; font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderApb() {
  const apb = state.apbdesa || {};
  const calc = calculateApb(apb);
  return panel('Keuangan APBDesa', 'Kelola data laporan realisasi APBDesa/Kelurahan. Pendapatan, belanja, dan persentase realisasi dihitung secara otomatis.', `
    <!-- Card 1: Periode & Sumber Data -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📅</span> Periode Anggaran & Sumber Data
      </div>
      <div class="grid two compact-grid" style="gap: 10px;">
        ${apbYearField('apbYearInput', apb.year || currentYear())}
        ${field('apbSourceInput', 'Sumber Data / Keterangan', apb.source || '', 'text', 'cth: Laporan Realisasi APBDesa Resmi Tahun ' + (apb.year || currentYear()))}
      </div>
    </div>

    <!-- Card 2: Metrics Ringkasan APBDesa -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🧮</span> Kalkulasi Otomatis Anggaran & Realisasi
      </div>
      <div class="calc-box" style="margin: 0;">
        <div class="metric"><span>Total Pendapatan</span><strong id="apbCalcIncome">${formatRp(calc.totalIncome)}</strong></div>
        <div class="metric"><span>Total Belanja</span><strong id="apbCalcExpense">${formatRp(calc.totalExpense)}</strong></div>
        <div class="metric"><span>Surplus / Defisit</span><strong id="apbCalcSurplus">${formatRp(calc.surplusDeficit)}</strong></div>
        <div class="metric"><span>Persentase Realisasi</span><strong id="apbCalcPercent">${calc.percentTotal}%</strong></div>
      </div>
    </div>

    <!-- Card 3 & 4: Pendapatan & Belanja -->
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;" class="apb-tables-grid">
      <div>
        ${listEditor('incomeRows', apb.incomes || [], [['label', 'Nama Pendapatan'], ['amount', 'Nominal']], 'two', '💰 Daftar Pendapatan')}
      </div>
      <div>
        ${listEditor('expenseRows', apb.expenses || [], [['category', 'Kategori Belanja'], ['amount', 'Nominal'], ['percent', 'Persen']], 'three', '💸 Daftar Belanja')}
      </div>
    </div>
  `);
}

function renderAnnouncements() {
  return panel('Pengumuman Warga', 'Kelola informasi & pengumuman penting desa. Tampil bergantian di layar utama TV.', listEditor('announcementRows', (state.announcements || []).map(normalizeAnnouncement), [
    ['dateIso', 'Tanggal'], ['title', 'Judul Pengumuman'], ['text', 'Isi Pengumuman']
  ], 'announcement-row', '📣 Daftar Pengumuman Resmi'));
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
  if (!Number.isFinite(Number(x.popupDelay))) x.popupDelay = 60;
  if (!Array.isArray(x.timeRanges)) {
    x.timeRanges = [
      { startTime: '04:30', endTime: '06:00' },
      { startTime: '11:30', endTime: '13:00' }
    ];
  }
  if (!Array.isArray(x.devices)) {
    const targetsInit = String(x.targets || 'masjid_sukajaya').split(/[,;|\n]+/).map(s => s.trim()).filter(Boolean);
    x.devices = targetsInit.length > 0 && targetsInit[0] !== 'ALL' ? targetsInit.map(id => ({ masjidId: id, statusText: 'Belum Dicek', connected: false })) : [{ masjidId: 'masjid_sukajaya', statusText: 'Belum Dicek', connected: false }];
  }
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

/* JWS Masjid broadcast module moved to dashboard-jws.js. */
function renderNews() {
  return panel('Berita & Kegiatan Wilayah', 'Publikasikan kabar terbaru, kegiatan kemasyarakatan, dan liputan foto di wilayah Anda.', listEditor('newsRows', (state.news || []).map(normalizeNews), [
    ['dateIso', 'Tanggal Berita'], ['title', 'Judul Berita'], ['text', 'Isi Ringkasan Berita'], ['imageLabel', 'Label Keterangan Foto']
  ], 'news-row', '📰 Daftar Berita & Kegiatan Resmi'));
}

function renderPrograms() {
  return panel('Program Unggulan', 'Tampilkan program kerja prioritas dan pembangunan unggulan. Maksimal 4 program tampil di layar utama TV.', listEditor('programRows', (state.programs || []).slice(0, MAX_PROGRAM_ROWS), [
    ['title', 'Nama Program Unggulan'], ['text', 'Deskripsi & Tujuan Program']
  ], 'two', '⭐ Daftar Program Unggulan', MAX_PROGRAM_ROWS));
}

function extractYouTubeVideoId(url) {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function renderVideoPromoSection() {
  const cfg = state.videoPromo || {};
  const enabled = cfg.enabled !== false;
  const videoUrl = cfg.videoUrl || '';
  const isMuted = cfg.muted !== false;
  const apbDuration = cfg.apbDurationSeconds || 60;
  const title = cfg.title || '';
  const isYoutube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');
  const sourceType = cfg.sourceType || (isYoutube ? 'youtube' : (videoUrl ? 'upload' : 'youtube'));
  const ytId = isYoutube ? extractYouTubeVideoId(videoUrl) : '';

  return `
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-top: 14px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🎥</span> Rotasi Video Promosi & APBDesa (Layar Utama)
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-bottom: 8px;">
        Video promosi akan diputar secara bergantian dengan slide APBDesa secara otomatis pada layar TV.
      </div>
      <div class="grid two compact-grid" style="gap: 8px;">
        ${selectBool('videoPromoEnabled', 'Status Rotasi Video', enabled)}
        ${field('videoPromoTitle', 'Judul Header Video (Opsional)', title, 'text', 'Sesuai Nama Jenis Wilayah')}
      </div>
      <div class="grid two compact-grid" style="gap: 8px; margin-top: 8px;">
        <div class="field" style="margin: 0;">
          <label for="videoPromoSourceType" style="font-size: 11px; font-weight: 600;">Sumber Video Promosi</label>
          <select id="videoPromoSourceType" onchange="toggleVideoSourceType()" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="youtube" ${sourceType === 'youtube' ? 'selected' : ''}>YouTube (Link Tautan)</option>
            <option value="upload" ${sourceType === 'upload' ? 'selected' : ''}>Upload File Video MP4 (Lokal)</option>
          </select>
        </div>
        <div class="field" style="margin: 0;">
          <label for="videoPromoMuted" style="font-size: 11px; font-weight: 600;">Pengaturan Suara Video</label>
          <select id="videoPromoMuted" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="true" ${isMuted ? 'selected' : ''}>Tanpa Suara (Mute)</option>
            <option value="false" ${!isMuted ? 'selected' : ''}>Aktifkan Suara Audio</option>
          </select>
        </div>
      </div>
      <div class="grid two compact-grid" style="gap: 8px; margin-top: 8px;">
        ${field('videoPromoApbDuration', 'Durasi Tampil APBDesa (Detik)', apbDuration, 'number', '60')}
      </div>
      <div id="videoPromoYouTubeContainer" style="margin-top: 8px; display: ${sourceType === 'youtube' ? 'block' : 'none'};">
        ${field('videoPromoYouTubeInput', 'Link Video YouTube', isYoutube ? videoUrl : (sourceType === 'youtube' ? videoUrl : ''), 'url', 'https://www.youtube.com/watch?v=...')}
      </div>
      <div id="videoPromoUploadContainer" style="margin-top: 8px; display: ${sourceType === 'upload' ? 'block' : 'none'};">
        <label class="form-label" style="font-size: 11px; font-weight: 600;">Upload File Video Lokal (MP4 / WebM)</label>
        <input type="file" id="videoFileInput" accept="video/mp4,video/webm" class="hidden">
        <input type="hidden" id="videoPromoUrlInput" value="${!isYoutube && sourceType === 'upload' ? esc(videoUrl) : ''}">
        <div class="upload-actions flex gap-12 align-center mt-8">
          <button type="button" class="primary small" data-action="trigger-video-upload" style="height: 30px; font-size: 11px; font-weight: 600;">Unggah Video (MP4)</button>
          <span id="videoUploadStatus" class="field-help" style="margin: 0; align-self: center; font-size: 11px;">${videoUrl && !isYoutube ? 'Video terpasang: ' + esc(videoUrl.split('/').pop().split('?')[0]) : 'Belum ada file video diunggah'}</span>
        </div>
      </div>
      ${videoUrl ? `
        <div class="video-admin-preview mt-12">
          <iframe id="adminYtPreview" src="${isYoutube && ytId ? `https://www.youtube.com/embed/${ytId}` : ''}" style="width: 100%; height: 200px; border-radius: 8px; border: none; display: ${isYoutube && sourceType === 'youtube' ? 'block' : 'none'};" allowfullscreen></iframe>
          <video id="adminLocalPreview" src="${!isYoutube ? esc(videoUrl) : ''}" controls style="width: 100%; max-height: 200px; border-radius: 8px; background: #000; display: ${!isYoutube && sourceType === 'upload' ? 'block' : 'none'};"></video>
        </div>
      ` : ''}
    </div>
  `;
}

function toggleVideoSourceType() {
  const sourceType = val('videoPromoSourceType') || 'youtube';
  const ytContainer = $('videoPromoYouTubeContainer');
  const uploadContainer = $('videoPromoUploadContainer');
  const ytPreview = $('adminYtPreview');
  const localPreview = $('adminLocalPreview');
  if (ytContainer) ytContainer.style.display = sourceType === 'youtube' ? 'block' : 'none';
  if (uploadContainer) uploadContainer.style.display = sourceType === 'upload' ? 'block' : 'none';
  if (ytPreview) ytPreview.style.display = sourceType === 'youtube' && ytPreview.getAttribute('src') ? 'block' : 'none';
  if (localPreview) localPreview.style.display = sourceType === 'upload' && localPreview.getAttribute('src') ? 'block' : 'none';
}

function renderPotensi() {
  const regionType = state?.identity?.regionType || 'Desa';
  const title = 'Potensi ' + regionType;
  const listHtml = listEditor('potensiRows', (state.potensi || []).slice(0, MAX_POTENSI_ROWS), [
    ['title', 'Nama Potensi / Sektor'], ['text', 'Deskripsi Sektor Potensi']
  ], 'two', `🌱 Daftar ${title}`, MAX_POTENSI_ROWS);

  return panel(title, `Informasi komoditas dan sektor potensi unggulan wilayah. Maksimal 4 potensi tampil di layar.`, `
    ${listHtml}
    ${renderVideoPromoSection()}
  `);
}

function renderServices() {
  return panel('Layanan Desa', 'Informasi jenis layanan administrasi publik di kantor desa/kelurahan. Maksimal 6 layanan tampil di layar.', listEditor('serviceRows', (state.services || []).slice(0, MAX_SERVICE_ROWS), [
    ['title', 'Nama Jenis Layanan Publik']
  ], 'service-row', '🏛️ Daftar Jenis Layanan Publik', MAX_SERVICE_ROWS));
}

function renderContact() {
  const x = state.contact || {};
  const phoneWhatsapp = x.mobile || x.phone || '';
  return panel('Kontak Kami & QR Code', 'Kelola informasi nomor layanan kantor, email, media sosial, dan tautan QR Code yang tampil di TV.', `
    <!-- Card 1: Informasi Kontak Publik -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📞</span> Kontak Layanan Publik
      </div>
      <div class="grid two compact-grid" style="gap: 10px;">
        ${field('phoneWhatsapp', 'Telepon / WhatsApp Layanan', phoneWhatsapp, 'text', 'cth: 0812-3456-7890')}
        ${field('email', 'Email Resmi Kantor', x.email || '', 'email', 'cth: desa.sukajaya@go.id')}
        ${field('website', 'Website Resmi Wilayah', x.website || '', 'url', 'https://sukajaya.desa.id')}
        ${field('socialMedia', 'Sosial Media (Instagram/Facebook)', x.socialMedia || x.social || '', 'text', 'cth: @desa.sukajaya')}
      </div>
    </div>

    <!-- Card 2: Pengaturan QR Code Tampilan -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📱</span> Tautan QR Code Layar TV
      </div>
      <div class="field" style="margin: 0;">
        ${field('qrValueInput', 'Isi Tautan / URL QR Code (Opsional)', x.qrValue || '', 'text', 'Kosongkan agar QR Code otomatis terhubung ke Website atau WhatsApp resmi')}
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 6px;">
        ℹ️ QR Code di layar TV memudahkan warga memindai tautan layanan langsung dari ponsel.
      </div>
    </div>
  `);
}

function updateRunningTextLivePreview() {
  const previewBox = $('runningTextLiveTicker');
  if (!previewBox) return;
  const title = val('footerTitleInput') || 'INFORMASI';
  const inputs = document.querySelectorAll('#runningTextRows .running-text-row [data-key="text"]');
  const texts = [];
  inputs.forEach(input => {
    const v = input.value.trim();
    if (v) texts.push(v);
  });
  const joinedText = texts.length > 0 ? texts.join('   •   ') : 'Teks berjalan akan tampil di sini...';
  previewBox.innerHTML = `
    <div style="display: flex; align-items: center; background: #0f172a; border-radius: 8px; border: 1px solid #1e293b; overflow: hidden; height: 38px;">
      <div style="background: #2563eb; color: #ffffff; padding: 0 12px; height: 100%; display: flex; align-items: center; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;">
        📢 ${esc(title)}
      </div>
      <div style="flex: 1; padding: 0 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; color: #f8fafc; font-family: sans-serif;">
        ${esc(joinedText)}
      </div>
    </div>
  `;
}

function previewSingleRunningText(idx) {
  const inputs = document.querySelectorAll('#runningTextRows .running-text-row [data-key="text"]');
  const targetInput = inputs[idx];
  if (!targetInput) return;
  const text = targetInput.value.trim() || 'Teks kosong';
  const previewBox = $('runningTextLiveTicker');
  if (!previewBox) return;
  previewBox.innerHTML = `
    <div style="display: flex; align-items: center; background: #0f172a; border-radius: 8px; border: 2px solid #2563eb; overflow: hidden; height: 38px; box-shadow: 0 0 10px rgba(37,99,235,0.3);">
      <div style="background: #2563eb; color: #ffffff; padding: 0 12px; height: 100%; display: flex; align-items: center; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;">
        👁️ ITEM #${idx + 1}
      </div>
      <div style="flex: 1; padding: 0 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; color: #38bdf8; font-family: sans-serif;">
        ${esc(text)}
      </div>
    </div>
  `;
}

function addRunningTextRow() {
  const container = document.getElementById('runningTextRows');
  if (!container) return;
  const index = container.querySelectorAll('.running-text-row').length;
  const newRow = document.createElement('div');
  newRow.className = 'row running-text-row';
  newRow.dataset.row = index;
  newRow.style.cssText = 'display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);';
  newRow.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span style="font-weight: 700; font-size: 11px; color: var(--text-muted, #475569); background: var(--bg-secondary, #f1f5f9); padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #cbd5e1);">Teks #${index + 1}</span>
      <div style="display: flex; gap: 4px;">
        <button type="button" class="secondary" onclick="previewSingleRunningText(${index})" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;" title="Preview item ini">👁️ Preview</button>
        <button type="button" class="secondary" onclick="this.closest('.running-text-row').remove(); updateRunningTextLivePreview();" style="height: 26px; padding: 0 6px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕ Hapus</button>
      </div>
    </div>
    <textarea data-key="text" placeholder="Tulis kalimat teks berjalan di sini..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 72px; font-size: 12px; font-weight: 500; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;"></textarea>
  `;
  container.appendChild(newRow);
  const newTa = newRow.querySelector('textarea');
  if (newTa) newTa.focus();
  updateRunningTextLivePreview();
}

function addRunningTextPreset(text) {
  const container = document.getElementById('runningTextRows');
  if (!container) return;
  const index = container.querySelectorAll('.running-text-row').length;
  const newRow = document.createElement('div');
  newRow.className = 'row running-text-row';
  newRow.dataset.row = index;
  newRow.style.cssText = 'display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);';
  newRow.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span style="font-weight: 700; font-size: 11px; color: var(--text-muted, #475569); background: var(--bg-secondary, #f1f5f9); padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #cbd5e1);">Teks #${index + 1}</span>
      <div style="display: flex; gap: 4px;">
        <button type="button" class="secondary" onclick="previewSingleRunningText(${index})" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;" title="Preview item ini">👁️ Preview</button>
        <button type="button" class="secondary" onclick="this.closest('.running-text-row').remove(); updateRunningTextLivePreview();" style="height: 26px; padding: 0 6px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕ Hapus</button>
      </div>
    </div>
    <textarea data-key="text" placeholder="Tulis kalimat teks berjalan di sini..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 72px; font-size: 12px; font-weight: 500; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;">${esc(text)}</textarea>
  `;
  container.appendChild(newRow);
  updateRunningTextLivePreview();
}

function renderFooter() {
  const x = state.footer || {};
  const display = ensureDisplaySettings();
  const rows = footerRunningTexts(x);
  const title = x.title || 'INFORMASI';
  const joinedText = rows.map(r => typeof r === 'string' ? r : (r.text || '')).filter(Boolean).join('   •   ') || 'Teks berjalan akan tampil di sini...';

  return panel('Teks Berjalan', 'Kelola teks running text ticker yang berjalan di footer layar utama TV.', `
    <!-- Card 1: Pengaturan Ticker & Kecepatan -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">⚙️</span> Pengaturan Ticker & Kecepatan
      </div>
      <div class="grid three compact-grid" style="gap: 10px; display: grid; grid-template-columns: repeat(3, 1fr);">
        <div class="field" style="margin: 0;">
          <label for="footerTitleInput" style="font-size: 11px; font-weight: 600;">Judul / Label Footer</label>
          <input id="footerTitleInput" type="text" value="${esc(title)}" placeholder="INFORMASI" oninput="updateRunningTextLivePreview()" style="height: 36px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="runningTextBatchSize" style="font-size: 11px; font-weight: 600;">Jumlah Teks per Putaran TV</label>
          <input id="runningTextBatchSize" type="number" min="1" max="20" step="1" value="${esc(runningTextBatchSizeValue(display.runningTextBatchSize))}" style="height: 36px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="runningTextSpeedSeconds" style="font-size: 11px; font-weight: 600;">Kecepatan Running Text (detik)</label>
          <div style="display: flex; align-items: center; gap: 6px;">
            <input id="runningTextSpeedSeconds" type="number" min="15" max="120" step="1" value="${esc(runningTextSpeedSecondsValue(display.runningTextSpeedSeconds))}" style="height: 36px; font-size: 12px; flex: 1;">
            <span style="font-size: 11px; font-weight: 600; color: var(--text-muted, #6b7280); background: var(--bg-secondary, #f3f4f6); padding: 6px 8px; border-radius: 4px; border: 1px solid var(--border-color, #e5e7eb);">Detik</span>
          </div>
        </div>
      </div>
      <div style="font-size: 11px; color: var(--text-muted, #6b7280); margin-top: 8px;">
        💡 Kecepatan 45–75 detik direkomendasikan agar animasi teks di Android TV bergerak mulus & mudah dibaca.
      </div>
    </div>

    <!-- Card 2: Live Preview Running Text -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">📺</span> Live Preview Running Text (Layar TV)
      </div>
      <div id="runningTextLiveTicker">
        <div style="display: flex; align-items: center; background: #0f172a; border-radius: 8px; border: 1px solid #1e293b; overflow: hidden; height: 38px;">
          <div style="background: #2563eb; color: #ffffff; padding: 0 12px; height: 100%; display: flex; align-items: center; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;">
            📢 ${esc(title)}
          </div>
          <div style="flex: 1; padding: 0 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; color: #f8fafc; font-family: sans-serif;">
            ${esc(joinedText)}
          </div>
        </div>
      </div>
    </div>

    <!-- Card 3: Daftar Teks Berjalan Redesain (Grid 3 Kolom & Textarea Diperlebar Kebawah) -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 15px;">📝</span> Daftar Teks Berjalan (${rows.length} Item)
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Teks yang akan tampil dan berjalan bergantian di footer layar TV.</div>
        </div>
        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
          <button type="button" class="primary" onclick="addRunningTextRow()" style="height: 32px; padding: 0 12px; font-size: 11px; font-weight: 700; border-radius: 6px;">+ Tambah Teks Baru</button>
        </div>
      </div>

      <!-- Quick Template Presets Bar -->
      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 12px; background: var(--bg-secondary, #f8fafc); padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border-color, #e2e8f0); flex-wrap: wrap;">
        <span style="font-size: 11px; font-weight: 700; color: var(--text-muted, #475569); display: flex; align-items: center; gap: 4px;">⚡ Template Cepat:</span>
        <button type="button" class="secondary" onclick="addRunningTextPreset('Selamat datang di Kantor Desa/Kelurahan. Mari wujudkan pelayanan publik yang cepat, ramah, transparan, dan akuntabel.')" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;">+ Selamat Datang</button>
        <button type="button" class="secondary" onclick="addRunningTextPreset('Jam Pelayanan Kantor Desa/Kelurahan: Senin s/d Jumat pukul 08:00 - 15:30 WIB.')" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;">+ Jam Pelayanan</button>
        <button type="button" class="secondary" onclick="addRunningTextPreset('Mari bersama-sama menjaga kebersihan, ketertiban, dan keamanan lingkungan demi kenyamanan warga.')" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;">+ Kebersihan</button>
      </div>

      <!-- Rows Container (3-Column Grid) -->
      <div id="runningTextRows" class="rows" data-list="runningTextRows" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
        ${rows.map((item, index) => {
          const text = typeof item === 'string' ? item : String(item?.text || '');
          return `
            <div class="row running-text-row" data-row="${index}" style="display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 700; font-size: 11px; color: var(--text-muted, #475569); background: var(--bg-secondary, #f1f5f9); padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #cbd5e1);">Teks #${index + 1}</span>
                <div style="display: flex; gap: 4px;">
                  <button type="button" class="secondary" onclick="previewSingleRunningText(${index})" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px;" title="Preview item ini">👁️ Preview</button>
                  <button type="button" class="secondary" onclick="this.closest('.running-text-row').remove(); updateRunningTextLivePreview();" style="height: 26px; padding: 0 6px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕ Hapus</button>
                </div>
              </div>
              <textarea data-key="text" placeholder="Tulis kalimat teks berjalan di sini..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 72px; font-size: 12px; font-weight: 500; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;">${esc(text)}</textarea>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `);
}

function addOfficialRow() {
  const container = document.getElementById('officialRows');
  if (!container) return;
  const index = container.querySelectorAll('.official-row').length;
  const fileId = `officialFile-${index}`;
  const regionType = state?.identity?.regionType || 'Desa';
  const newRow = document.createElement('div');
  newRow.className = 'row official-row';
  newRow.dataset.row = index;
  newRow.style.cssText = 'display: flex; gap: 10px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);';
  newRow.innerHTML = `
    <div class="official-image-admin" style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 72px; flex-shrink: 0;">
      <input type="hidden" data-key="photoUrl" value="">
      <div class="official-photo-preview" style="width: 68px; height: 88px; border-radius: 6px; overflow: hidden; border: 1.5px solid var(--border-color, #cbd5e1); background: var(--bg-secondary, #f8fafc);">
        <img src="/assets/kades-default.webp" alt="Foto" style="width: 100%; height: 100%; object-fit: cover;">
      </div>
      <input id="${esc(fileId)}" class="hidden official-file-input" type="file" accept="image/png,image/jpeg,image/webp" data-official-file>
      <button type="button" class="primary small" data-action="trigger-official-upload" data-official-index="${index}" style="height: 24px; padding: 0 6px; font-size: 9px; font-weight: 700; width: 100%; border-radius: 4px;">📤 Foto</button>
    </div>
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
        <select data-key="enabled" style="height: 26px; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; width: auto;">
          <option value="true" selected>🟢 Aktif</option>
          <option value="false">⚪ Nonaktif</option>
        </select>
        <button type="button" class="secondary small official-remove-btn" data-remove="officialRows" data-index="${index}" onclick="this.closest('.official-row').remove();" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Aparatur">✕ Hapus</button>
      </div>
      <input data-key="name" placeholder="Nama lengkap & gelar..." value="" style="height: 32px; font-size: 12px; font-weight: 600; padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
      <select data-key="title" style="height: 30px; font-size: 11px; font-weight: 600; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
        ${officialJobTitleOptions('', regionType).map(([value, text]) => `<option value="${esc(value)}">${esc(text)}</option>`).join('')}
      </select>
      <textarea data-key="message" placeholder="Pesan / slogan singkat..." style="width: 100%; height: 50px; font-size: 11px; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff; resize: vertical; font-family: inherit;"></textarea>
    </div>
  `;
  container.appendChild(newRow);
  document.querySelectorAll('[data-official-file]').forEach(input => {
    input.onchange = () => {
      const file = input.files?.[0];
      const row = input.closest('.row');
      const btn = row?.querySelector('[data-action="trigger-official-upload"]');
      const img = row?.querySelector('.official-photo-preview img');
      if (file && img && /^image\//.test(file.type || '')) {
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(objectUrl);
        img.src = objectUrl;
      }
      if (btn && file) uploadOfficialPhotoFile(btn).catch(e => toast(e.message));
    };
  });
}

function renderPopupAdmin() {
  const leader = state.leaderPopup || {};
  const identity = state.identity || {};
  const leaderPhotoSrc = safeLocalImageUrl(leader.photoUrl || identity.leaderPhotoUrl || '/assets/kades-default.webp') || '/assets/kades-default.webp';
  const leaderPosition = leaderPositionValue(leader.position);
  const regionType = identity.regionType || 'Desa';
  const official = ensureOfficialPopupSettings();
  const officialItems = officialRowsForEditor();

  return panel('Pesan & Foto Aparatur', 'Kelola pesan pimpinan wilayah dan galeri profil aparatur yang muncul di layar utama TV.', `
    <!-- Card 1: Executive Leader Message & Profile Card -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 16px;">👑</span> Pesan & Foto Pimpinan Wilayah
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Pesan pimpinan yang muncul secara berkala di layar TV. Nama & jabatan tersinkron dengan Profil Utama.</div>
        </div>
        <span style="font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: ${leader.enabled !== false ? '#d1fae5' : '#f3f4f6'}; color: ${leader.enabled !== false ? '#047857' : '#4b5563'};">
          ${leader.enabled !== false ? '🟢 Popup Aktif' : '⚪ Popup Nonaktif'}
        </span>
      </div>

      <div style="display: grid; grid-template-columns: 140px 1fr; gap: 14px; align-items: start;" class="leader-split-grid">
        <!-- Photo Frame & Actions -->
        <div style="display: flex; flex-direction: column; align-items: center; gap: 8px; background: var(--bg-secondary, #f8fafc); padding: 10px; border-radius: 8px; border: 1px solid var(--border-color, #e2e8f0);">
          <div style="width: 90px; height: 120px; border-radius: 8px; overflow: hidden; border: 2px solid #2563eb; box-shadow: 0 4px 10px rgba(37,99,235,0.15); background: #ffffff; flex-shrink: 0;">
            <img id="leaderPhotoPreview" src="${esc(leaderPhotoSrc)}" alt="Foto Pimpinan" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px; width: 100%;">
            <input id="leaderPhotoUpload" type="file" accept="image/png,image/jpeg,image/webp" class="hidden">
            <button type="button" class="primary small" data-action="trigger-leader-photo-upload" style="height: 28px; font-size: 10px; font-weight: 700; width: 100%; border-radius: 4px;">📤 Unggah Foto</button>
            <button type="button" class="secondary small" data-action="reset-leader-photo" style="height: 24px; font-size: 10px; width: 100%; border-radius: 4px;">🔄 Reset</button>
          </div>
          ${hiddenField('leaderPhotoUrl', leaderPhotoSrc)}
        </div>

        <!-- Message & Timing Controls -->
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div class="field" style="margin: 0;">
            <label for="leaderMessage" style="font-size: 11px; font-weight: 700; color: var(--text-main, #374151);">Isi Pesan Pimpinan Wilayah</label>
            <textarea id="leaderMessage" placeholder="Contoh: Selamat datang di portal informasi resmi. Mari bersama mewujudkan pelayanan yang cepat, ramah, dan transparan." style="width: 100%; height: 72px; font-size: 12px; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border-color, #d1d5db); resize: vertical; font-family: inherit;">${esc(leader.message || '')}</textarea>
          </div>

          <div class="grid four compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(4, 1fr);">
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Status Popup</label>
              <select id="leaderPopupEnabled" style="height: 34px; font-size: 11px; font-weight: 600;">
                <option value="true" ${leader.enabled !== false ? 'selected' : ''}>Aktif</option>
                <option value="false" ${leader.enabled === false ? 'selected' : ''}>Nonaktif</option>
              </select>
            </div>
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Durasi Muncul (Detik)</label>
              <input id="leaderShowMs" type="number" min="1" max="300" value="${esc(Math.round((leader.showMs || 8000) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
            </div>
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Jeda Popup (Detik)</label>
              <input id="leaderCyclePauseMs" type="number" min="0" max="86400" value="${esc(Math.round((leader.cyclePauseMs || 0) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
            </div>
            <div class="field" style="margin: 0;">
              <label style="font-size: 11px; font-weight: 600;">Posisi Tampilan</label>
              <select id="leaderPosition" style="height: 34px; font-size: 11px; font-weight: 600;">
                <option value="left" ${leaderPosition === 'left' ? 'selected' : ''}>Kiri Bawah</option>
                <option value="right" ${leaderPosition === 'right' ? 'selected' : ''}>Kanan Bawah</option>
                <option value="top-right" ${leaderPosition === 'top-right' ? 'selected' : ''}>Atas Kanan</option>
                <option value="top-left" ${leaderPosition === 'top-left' ? 'selected' : ''}>Atas Kiri</option>
                <option value="center" ${leaderPosition === 'center' ? 'selected' : ''}>Tengah</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Card 2: Pengaturan & Waktu Tampil Aparatur -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 6px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 16px;">👥</span> Pengaturan & Waktu Tampil Aparatur
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Konfigurasi durasi, jeda, dan judul popup aparatur yang tampil di layar TV.</div>
        </div>
        <span style="font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: ${official.enabled === true ? '#d1fae5' : '#f3f4f6'}; color: ${official.enabled === true ? '#047857' : '#4b5563'};">
          ${official.enabled === true ? '🟢 Popup Aktif' : '⚪ Popup Nonaktif'}
        </span>
      </div>

      <div class="grid five compact-grid" style="gap: 8px; display: grid; grid-template-columns: repeat(5, 1fr);">
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Status Popup</label>
          <select id="officialPopupEnabled" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="true" ${official.enabled === true ? 'selected' : ''}>Aktif</option>
            <option value="false" ${official.enabled !== true ? 'selected' : ''}>Nonaktif</option>
          </select>
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Judul Header</label>
          <select id="officialPopupTitle" style="height: 34px; font-size: 11px; font-weight: 600;">
            ${officialPopupTitleOptions(official.title, regionType).map(([val, label]) => `<option value="${esc(val)}" ${val === official.title ? 'selected' : ''}>${esc(label)}</option>`).join('')}
          </select>
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Durasi Foto (Detik)</label>
          <input id="officialShowMs" type="number" min="1" max="300" value="${esc(Math.round((official.showMs || 6000) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Jeda Foto (Detik)</label>
          <input id="officialIntervalMs" type="number" min="0" max="300" value="${esc(Math.round((official.intervalMs || 4000) / 1000))}" style="height: 34px; font-size: 11px; font-weight: 600;">
        </div>
        <div class="field" style="margin: 0;">
          <label style="font-size: 11px; font-weight: 600;">Posisi Tampilan</label>
          <select id="officialPosition" style="height: 34px; font-size: 11px; font-weight: 600;">
            <option value="left" ${official.position === 'left' ? 'selected' : ''}>Kiri Bawah</option>
            <option value="right" ${official.position === 'right' ? 'selected' : ''}>Kanan Bawah</option>
            <option value="top-right" ${official.position === 'top-right' ? 'selected' : ''}>Atas Kanan</option>
            <option value="top-left" ${official.position === 'top-left' ? 'selected' : ''}>Atas Kiri</option>
            <option value="center" ${official.position === 'center' ? 'selected' : ''}>Tengah</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Card 3: Galeri Kartu Aparatur Wilayah (Grid 3 Kolom) -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 10px; padding: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid var(--border-color, #e5e7eb); padding-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 14px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 15px;">📇</span> Daftar Aparatur Wilayah (${officialItems.length} Orang)
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Aparatur akan tampil bergilir di layar TV. Jumlah disarankan 3-8 orang.</div>
        </div>
        <button type="button" class="primary" onclick="addOfficialRow()" style="height: 32px; padding: 0 12px; font-size: 11px; font-weight: 700; border-radius: 6px;">+ Tambah Aparatur Baru</button>
      </div>

      <div id="officialRows" class="rows" data-list="officialRows" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
        ${officialItems.map((item, index) => rowHtml('officialRows', item, [], 'official-row', index)).join('')}
      </div>
    </div>
  `);
}


function normalizeBmkgWarningMode(value) {
  const val = String(value || '').toLowerCase().trim();
  if (['village', 'desa', 'kelurahan'].includes(val)) return 'village';
  if (['province', 'provinsi'].includes(val)) return 'province';
  if (['national', 'nasional', 'indonesia'].includes(val)) return 'national';
  if (['local', 'kabupaten', 'kota'].includes(val)) return 'local';
  return 'village';
}

/* BMKG cuaca & gempa module moved to dashboard-bmkg.js. */
/* Sistem, tema visual & profil developer module moved to dashboard-system.js. */

