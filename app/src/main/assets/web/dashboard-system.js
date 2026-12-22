/* Dashboard Sistem, tema visual & profil developer module. */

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
  const h = window.__lastHealthStatus || {};
  const health = h.health || {};
  const assets = health.userAssets || {};
  const backups = health.backups || {};
  const storage = health.storage || {};

  display.visualTheme = display.visualTheme || 'premium_green_gold';
  display.visualThemeName = visualThemeName(display.visualTheme);
  const pinHelp = x.mustChangePin ? '<div class="warning-note">Ganti PIN default minimal 6 digit angka.</div>' : '';

  return panel('Sistem, Keamanan & Update', 'Pengaturan aplikasi, keamanan, tema visual, diagnosa server, dan update APK.', `${pinHelp}
  <div class="grid two">
    ${field('deviceName', 'Nama Perangkat', x.deviceName || 'Papan Informasi Desa')}
    ${field('adminPin', 'PIN Admin Baru', '', 'password')}
    ${durationSecondsField('slideIntervalMs', 'Durasi Slide', display.slideIntervalMs, 6500)}
    ${durationSecondsField('ipQrPopupMs', 'Durasi Popup QR IP', display.ipQrPopupMs, 30000)}
    ${selectField('motionMode', 'Mode Animasi', [['normal','Normal'], ['lite','Ringan'], ['off','Mati']], display.motionMode || 'normal')}
  </div>

  <div class="calc-box system-status-card health-system-card mt-16">
    <div class="metric"><span>Server Lokal</span><strong>${esc(h.server || '-')}</strong></div>
    <div class="metric"><span>Storage Bebas</span><strong>${esc(formatBytesShort(storage.usableBytes))}</strong></div>
    <div class="metric"><span>Aset Gambar</span><strong>${esc((assets.count ?? '-') + ' file')}</strong></div>
    <div class="metric"><span>Koneksi Dashboard</span><strong id="networkStatus">Memuat...</strong></div>
    <div class="metric"><span>Waktu Perangkat</span><strong id="deviceTimeStatus">Memuat...</strong></div>
    <div class="metric"><span>Sinkron BMKG</span><strong id="bmkgSchedulerStatus">Memuat...</strong></div>
  </div>

  <div class="grid two mt-12">
    <div class="field"><label for="timeCorrectionSeconds">Koreksi Waktu Manual (+/- detik)</label><input id="timeCorrectionSeconds" type="number" step="1" value="${esc(timeCorrectionSecondsValue(clock.timeCorrectionMs))}"><small class="field-help">Dipakai layar TV untuk mengoreksi jam.</small></div>
    <div class="field action-field"><label>Aksi Sinkron</label><div class="inline-actions"><button class="secondary small" data-action="sync-time-from-admin">Ambil Jam HP Admin</button><button class="secondary small" data-action="refresh-health">Cek Kesehatan</button></div></div>
  </div>

  ${renderVisualThemeControl(display.visualTheme)}

  <div class="actions">
    <button class="secondary" data-action="refresh-display">Segarkan Tampilan TV</button>
    <button class="secondary" data-action="reload-display">Muat Ulang Layar TV</button>
    <button class="secondary" data-action="backup">Backup Lokal</button>
    <button class="secondary danger-soft" data-action="clear-cache">Bersihkan Cache</button>
    <button class="danger" data-action="reset-default">Reset Default</button>
  </div>

  <div class="file-row compact-file mt-16">
    <input id="restoreFile" type="file" accept="application/json,.json,application/zip,.zip">
    <button class="secondary" data-action="restore-file">Restore Backup</button>
  </div>

  <div class="calc-box system-status-card mt-16">
    <div class="metric"><span>Versi Terpasang</span><strong id="appCurrentVersion">Memuat...</strong></div>
    <div class="metric"><span>Izin Pasang Update</span><strong id="appInstallPermStatus">Memuat...</strong></div>
  </div>
  <div class="file-row compact-file mt-12">
    <input id="updateApkFile" type="file" accept=".apk,application/vnd.android.package-archive">
    <button class="primary" data-action="upload-update-apk">Upload &amp; Pasang APK</button>
    <button id="installPendingApkBtn" class="secondary" data-action="install-pending-apk" style="display:none;">Pasang APK Siap</button>
  </div>
  <div class="grid two mt-12">
    ${field('updateManifestUrl', 'URL Update Aplikasi (GitHub Releases)', '', 'url', 'https://github.com/codersgabut-smartkey/infodesadigital/releases/latest')}
    ${field('updateExpectedSha256', 'Kode Verifikasi File (SHA-256, opsional)', '', 'text', 'Otomatis jika tersedia di release notes')}
  </div>
  <div class="actions" style="margin-top: 8px; align-items: center;">
    <button class="secondary" data-action="check-online-update">Cek Update Online</button>
    <button id="installOnlineApkBtn" class="secondary" data-action="install-online-update" disabled>Download &amp; Pasang Online</button>
    <label style="display:inline-flex; gap:6px; align-items:center; font-size:13px;"><input id="updateAllowDowngrade" type="checkbox"> Izinkan downgrade</label>
  </div>
  <div id="appUpdateResult" class="helper-text">Mendukung update offline lewat upload APK lokal maupun online via HTTPS (GitHub Releases / JSON).</div>

  <pre class="system-json-status hidden" id="healthRawStatus">${esc(JSON.stringify(h, null, 2))}</pre>

  ${renderDeveloperProfile()}
  `);
}

function renderDeveloperProfile() {
  const logoUrl = '/assets/developer.jpg';
  return `
  <div class="developer-card">
    <div class="developer-avatar">
      <img src="${logoUrl}" alt="Logo Developer" onerror="this.onerror=null;this.parentNode.innerHTML='ID';">
    </div>
    <div class="developer-info">
      <span class="developer-badge">Official Developer</span>
      <strong>Info Desa Digital Team</strong>
      <p>Aplikasi Papan Informasi Digital Wilayah dikembangkan untuk meningkatkan transparansi informasi publik di tingkat desa dan kelurahan di seluruh Indonesia.</p>
      <div class="developer-links">
        <a href="https://infodesadigital.id" class="developer-link" target="_blank" rel="noopener noreferrer">Website Resmi</a>
        <a href="https://wa.me/62811361414" class="developer-link" target="_blank" rel="noopener noreferrer">Bantuan Teknis</a>
        <a href="#cek-update" class="developer-link" onclick="if (typeof checkOnlineAppUpdate === 'function') { checkOnlineAppUpdate().catch(e => toast(e.message || 'Gagal cek update.')); } return false;">Cek Update</a>
      </div>
    </div>
  </div>`;
}
