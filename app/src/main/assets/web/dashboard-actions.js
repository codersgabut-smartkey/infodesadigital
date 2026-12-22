/* Dashboard media uploads, save, and action handlers. */

async function uploadLogoFile() {
  const input = $('logoUpload');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih file logo lebih dulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format logo harus PNG, JPG, atau WEBP.');
  if (file.size > 1536 * 1024) throw new Error('Ukuran logo maksimal 1.5 MB. Kompres file dulu.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca file logo.');
  const json = await api('/api/upload-logo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Logo wilayah');
  mergeUploadedServerState(json);
  if (!state.identity) state.identity = {};
  state.identity.logoImage = safeUrl;
  if ($('logoImage')) $('logoImage').value = safeUrl;
  setPreviewImageSrc('logoPreview', safeUrl);
  toast('Logo berhasil diupload, tersimpan, dan diterapkan ke state.');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function readFileAsDataUrl(file, errorMessage) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(errorMessage || 'Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

function safeLocalImageUrl(url) {
  const text = String(url || '').trim();
  if (/^\/user-assets\/[A-Za-z0-9._-]+(\?v=\d+)?$/.test(text)) return text;
  if (/^\/assets\/[A-Za-z0-9._\/-]+$/.test(text)) return text;
  return '';
}

async function verifyLocalImageReadable(url, label = 'gambar') {
  const safeUrl = safeLocalImageUrl(url);
  if (!safeUrl) throw new Error(`Path ${label} tidak valid.`);
  let lastStatus = '';
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const sep = safeUrl.includes('?') ? '&' : '?';
      const probeUrl = `${safeUrl}${sep}_probe=${Date.now()}_${attempt}`;
      const response = await fetch(probeUrl, { cache: 'no-store' });
      if (response.ok) return safeUrl;
      lastStatus = `${response.status}`;
    } catch (error) {
      lastStatus = error?.message || 'fetch gagal';
    }
    await sleep(180 + attempt * 120);
  }
  throw new Error(`${label} sudah diupload tetapi belum bisa dibaca dari server lokal${lastStatus ? ` (${lastStatus})` : ''}.`);
}

function setPreviewImageSrc(elementId, url) {
  const img = $(elementId);
  if (!img) return;
  img.removeAttribute('src');
  requestAnimationFrame(() => { img.src = url; });
}

function mergeUploadedServerState(json) {
  if (!json || !json.state) return;
  if (json.state.identity?.logoImage && state?.identity) state.identity.logoImage = json.state.identity.logoImage;
  if (json.state.leaderPopup?.photoUrl && state?.leaderPopup) state.leaderPopup.photoUrl = json.state.leaderPopup.photoUrl;
}

async function persistCurrentStateSilently() {
  collectCurrentMenu();
  syncRelatedState();
  validatePinUnlockBeforeSave();
  ensureDisplaySettings();
  calculateApb(state.apbdesa || {});
  const json = await api('/api/save-all', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state)
  });
  state = json.state;
  return state;
}

function initAutoUploadInputs() {
  const logo = $('logoUpload');
  if (logo) {
    logo.onchange = () => {
      if (logo.files?.length > 0) uploadLogoFile().catch(e => toast(e.message));
    };
  }

  const leader = $('leaderPhotoUpload');
  if (leader) {
    leader.onchange = () => {
      if (leader.files?.length > 0) uploadLeaderPhotoFile().catch(e => toast(e.message));
    };
  }

  document.querySelectorAll('[data-news-file]').forEach(input => {
    input.onchange = () => {
      const row = input.closest('.row');
      const btn = row?.querySelector('[data-action="trigger-news-upload"]');
      if (btn && input.files?.length > 0) uploadNewsImageFile(btn).catch(e => toast(e.message));
    };
  });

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

function setNewsRowImage(button, url) {
  const row = button?.closest('.row');
  if (!row) return;
  const safeUrl = safeLocalImageUrl(url);
  const imageUrlInput = row.querySelector('[data-key="imageUrl"]');
  if (imageUrlInput) imageUrlInput.value = safeUrl;
  const img = row.querySelector('.news-image-preview img');
  if (img) img.src = safeUrl || '/assets/news-default.webp';
  collectCurrentMenu();
}

async function uploadNewsImageFile(button) {
  const row = button?.closest('.row');
  const input = row?.querySelector('[data-news-file]');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih foto berita lebih dulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 3 * 1024 * 1024) throw new Error('Ukuran foto berita maksimal 3 MB. Kompres file dulu.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto berita.');
  const json = await api('/api/upload-news-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const labelInput = row.querySelector('[data-key="imageLabel"]');
  if (labelInput && !labelInput.value.trim()) {
    labelInput.value = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Foto Berita';
  }
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto berita');
  setNewsRowImage(button, safeUrl);
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto berita diupload dan otomatis tersimpan.');
}

async function removeNewsImage(button) {
  setNewsRowImage(button, '');
  const input = button?.closest('.row')?.querySelector('[data-news-file]');
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto berita dihapus dan otomatis tersimpan.');
}

function setOfficialRowPhoto(button, url) {
  const row = button?.closest('.row');
  if (!row) throw new Error('Baris aparatur tidak ditemukan.');
  const safeUrl = safeLocalImageUrl(url);
  const input = row.querySelector('[data-key="photoUrl"]');
  if (input) input.value = safeUrl;
  const img = row.querySelector('.official-photo-preview img');
  if (img) img.src = safeUrl || '/assets/kades-default.webp';
  const fileName = row.querySelector('.official-file-name');
  if (fileName) fileName.textContent = safeUrl ? 'Foto tersimpan lokal' : 'Belum ada file baru';
}

async function uploadOfficialPhotoFile(button) {
  const row = button?.closest('.row');
  const input = row?.querySelector('[data-official-file]');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih foto aparatur terlebih dahulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB. File akan dikompres otomatis ke WEBP.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto aparatur.');
  const json = await api('/api/upload-official-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto aparatur');
  setOfficialRowPhoto(button, safeUrl);
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast(`Foto aparatur berhasil dikompres ke format WEBP dan tersimpan (${json.bytes ? Math.ceil(json.bytes / 1024) + ' KB' : 'WEBP'}).`);
}

async function removeOfficialPhoto(button) {
  setOfficialRowPhoto(button, '');
  const input = button?.closest('.row')?.querySelector('[data-official-file]');
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto aparatur berhasil dihapus dan tersimpan.');
}

function initLeaderPhotoPreview() {
  const img = $('leaderPhotoPreview');
  if (!img) return;
  const url = safeLocalImageUrl($('leaderPhotoUrl')?.value || img.getAttribute('src') || '') || '/assets/kades-default.webp';
  img.src = url;
}

function setLeaderPhotoUrl(url) {
  const safeUrl = safeLocalImageUrl(url) || '/assets/kades-default.webp';
  if (!state.leaderPopup) state.leaderPopup = {};
  state.leaderPopup.photoUrl = safeUrl;
  if ($('leaderPhotoUrl')) $('leaderPhotoUrl').value = safeUrl;
  if ($('leaderPhotoPreview')) $('leaderPhotoPreview').src = safeUrl;
}

async function uploadLeaderPhotoFile() {
  const input = $('leaderPhotoUpload');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih foto pimpinan terlebih dahulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB. File akan dikompres otomatis ke WEBP.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto pimpinan.');
  const json = await api('/api/upload-leader-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto pimpinan');
  mergeUploadedServerState(json);
  setLeaderPhotoUrl(safeUrl);
  toast(`Foto pimpinan berhasil dikompres ke format WEBP dan diterapkan (${json.bytes ? Math.ceil(json.bytes / 1024) + ' KB' : 'WEBP'}).`);
}

function resetLeaderPhoto() {
  setLeaderPhotoUrl('/assets/kades-default.webp');
  const input = $('leaderPhotoUpload');
  if (input) input.value = '';
  toast('Foto bawaan dipilih. Silakan klik Simpan Semua.');
}

async function saveAll() {
  collectCurrentMenu();
  syncRelatedState();
  validatePinUnlockBeforeSave();
  ensureDisplaySettings();
  calculateApb(state.apbdesa || {});
  const json = await api('/api/save-all', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state)
  });
  state = json.state;
  renderContent();
  toast('Semua data tersimpan. Tampilan papan akan update otomatis.');
}

async function saveCurrentStateForBmkgAction() {
  collectCurrentMenu();
  syncRelatedState();
  ensureDisplaySettings();
  calculateApb(state.apbdesa || {});
  const json = await api('/api/save-all', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state)
  });
  state = json.state;
  return state;
}

function bmkgActionBody(extra = {}) {
  const bmkg = state?.bmkg || {};
  return JSON.stringify({ adm4: isFilledAdm4(getIdentityAdm4Code()) ? getIdentityAdm4Code() : normalizeAdm4Input(bmkg.adm4 || val('bmkgAdm4') || '0'), ...extra });
}

function bmkgPopupDurationFromInput() {
  const current = Number(state?.earthquakePopup?.showMs || 30000);
  const raw = $('earthquakeShowMs') ? val('earthquakeShowMs') : '';
  if (String(raw || '').trim()) return secondsValToMs('earthquakeShowMs', 30000, 7000);
  return Math.max(7000, Number.isFinite(current) && current > 0 ? current : 30000);
}

async function downloadBackupFile(downloadUrl, fileName = 'desa-backup.zip') {
  const response = await fetch(downloadUrl, { cache: 'no-store' });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || 'Download backup gagal.');
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName || 'desa-backup.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

async function handleAction(action, sourceButton = null) {
  try {
    if (action === 'refresh-dashboard') {
      await loadInitial();
      toast('Dashboard dimuat ulang.');
      return;
    }
    if (action !== 'restore-file') collectCurrentMenu();
    if (action === 'trigger-logo-upload') {
      $('logoUpload')?.click();
      return;
    }
    if (action === 'trigger-leader-photo-upload') {
      $('leaderPhotoUpload')?.click();
      return;
    }
    if (action === 'trigger-news-upload') {
      sourceButton?.closest('.row')?.querySelector('[data-news-file]')?.click();
      return;
    }
    if (action === 'trigger-official-upload') {
      sourceButton?.closest('.row')?.querySelector('[data-official-file]')?.click();
      return;
    }
    if (action === 'trigger-video-upload') {
      const fileInput = $('videoFileInput');
      if (fileInput) {
        fileInput.onchange = () => {
          const file = fileInput.files[0];
          if (!file) return;
          if (file.size > 500 * 1024 * 1024) {
            toast('Ukuran file video terlalu besar. Maksimal 500 MB.');
            return;
          }

          toast('Mulai mengunggah file video... Mohon tunggu...');
          const xhr = new XMLHttpRequest();
          const url = '/api/upload-video?fileName=' + encodeURIComponent(file.name);
          xhr.open('POST', url, true);
          if (file.type) xhr.setRequestHeader('Content-Type', file.type);
          if (adminToken) {
            xhr.setRequestHeader('X-Admin-Token', adminToken);
            xhr.setRequestHeader('X-Desa-Token', adminToken);
            xhr.setRequestHeader('Authorization', 'Bearer ' + adminToken);
          }

          xhr.upload.onprogress = event => {
            if (event.lengthComputable) {
              const percent = Math.round((event.loaded / event.total) * 100);
              toast(`Mengunggah video: ${percent}%...`);
            }
          };

          xhr.onload = () => {
            try {
              const result = JSON.parse(xhr.responseText || '{}');
              if (xhr.status === 200 && result.ok) {
                if (result.state) state = result.state;
                toast('Video berhasil diunggah!');
                renderPotensi();
              } else {
                toast('Gagal unggah video: ' + (result.error || result.message || `HTTP ${xhr.status}`));
              }
            } catch (err) {
              toast('Gagal memproses respon server: ' + err.message);
            }
          };

          xhr.onerror = () => {
            toast('Koneksi terputus saat mengunggah video. Pastikan Wi-Fi/LAN lancar.');
          };

          xhr.ontimeout = () => {
            toast('Pengunggahan video mengalami timeout. Gunakan file lebih kecil.');
          };

          xhr.timeout = 180000;
          xhr.send(file);
        };
        fileInput.click();
      }
      return;
    }
    const isBmkgAction = action.startsWith('sync-bmkg') || action === 'test-weather-alert-popup' || action === 'test-earthquake-popup' || action === 'clear-temporary-popups' || action === 'clear-earthquake-test';
    if (isBmkgAction) await saveCurrentStateForBmkgAction();
    if (action === 'sync-time-from-admin') {
      const response = await fetch('/api/status', { cache: 'no-store' });
      const status = await response.json();
      const serverMs = Number(status?.deviceEpochMs || 0);
      if (!serverMs) throw new Error('Waktu perangkat server belum bisa dibaca.');
      const offsetMs = Math.max(-86400000, Math.min(86400000, Math.round((Date.now() - serverMs) / 1000) * 1000));
      const clock = clockSettings();
      clock.timeCorrectionMs = offsetMs;
      clock.timeCorrectionSource = 'admin-browser';
      clock.timeCorrectionUpdatedAt = Date.now();
      if ($('timeCorrectionSeconds')) $('timeCorrectionSeconds').value = timeCorrectionSecondsValue(offsetMs);
      await persistCurrentStateSilently();
      renderContent();
      await refreshStatus();
      setDashboardDirty(false);
      toast(`Koreksi waktu disimpan: ${formatTimeCorrection(offsetMs)}.`);
      return;
    }
    if (action === 'reset-time-correction') {
      const clock = clockSettings();
      clock.timeCorrectionMs = 0;
      clock.timeCorrectionSource = 'none';
      clock.timeCorrectionUpdatedAt = Date.now();
      if ($('timeCorrectionSeconds')) $('timeCorrectionSeconds').value = '0';
      await persistCurrentStateSilently();
      renderContent();
      await refreshStatus();
      setDashboardDirty(false);
      toast('Koreksi waktu direset. Layar TV kembali mengikuti jam Android/TV.');
      return;
    }
    if (action === 'send-jws-broadcast') {
      collectCurrentMenu();
      const payload = buildJwsBroadcastPayload(true);
      if (!payload.url || !/^https?:\/\//i.test(payload.url)) throw new Error('URL Apps Script belum valid.');
      if (!payload.token) throw new Error('Token kirim wajib diisi.');
      if (!payload.message.trim()) throw new Error('Isi pengumuman wajib diisi.');
      if (val('jwsBroadcastImageUrl').trim() && !payload.imageUrl) throw new Error('URL foto broadcast harus diawali http:// atau https://');
      await persistCurrentStateSilently();
      const json = await api('/api/jws-broadcast-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      toast(json.message || 'Broadcast berhasil dikirim ke JWS.');
      return;
    }
    if (action === 'stop-jws-broadcast') {
      collectCurrentMenu();
      const payload = buildJwsBroadcastPayload(false);
      if (!payload.url || !/^https?:\/\//i.test(payload.url)) throw new Error('URL Apps Script belum valid.');
      if (!payload.token) throw new Error('Token kirim wajib diisi.');
      await persistCurrentStateSilently();
      const json = await api('/api/jws-broadcast-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      toast(json.message || 'Broadcast JWS dimatikan.');
      return;
    }
    if (action === 'reset-logo') {
      if (!state.identity) state.identity = {};
      state.identity.logoImage = '/assets/logo-default.svg';
      if ($('logoImage')) $('logoImage').value = '/assets/logo-default.svg';
      if ($('logoPreview')) $('logoPreview').src = '/assets/logo-default.svg';
      setDashboardDirty(true);
      toast('Logo default dipilih. Tekan Simpan Semua.');
    }
    if (action === 'refresh-health') {
      await refreshStatus();
      toast('Kesehatan sistem diperbarui.');
    }
    if (action === 'clear-cache') {
      if (!confirm('Bersihkan cache aman? Data BMKG terakhir dan foto yang masih dipakai tidak akan dihapus. Foto upload lama yang tidak lagi terpakai akan dibersihkan.')) return;
      const json = await api('/api/clear-cache', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      await refreshStatus();
      toast(json.message || 'Cache aman dibersihkan.');
    }
    if (action === 'refresh-display') {
      const json = await api('/api/refresh-display', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      toast(json.message || 'Perintah segarkan tampilan TV dikirim.');
    }
    if (action === 'reload-display') {
      if (!confirm('Muat ulang layar TV? Gunakan hanya jika tampilan TV macet atau belum sinkron.')) return;
      const json = await api('/api/reload-display', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      toast(json.message || 'Perintah muat ulang layar TV dikirim.');
    }
    if (action === 'reset-default') {
      if (!confirm('Reset default akan mengembalikan pengaturan awal dan menghapus data menu serta foto upload.\n\nCatatan: Daftar LAYANAN DESA tidak akan dihapus agar tidak perlu input ulang.\n\nLanjutkan reset?')) return;
      const json = await api('/api/reset-default', { method: 'POST' });
      state = json.state;
      renderContent();
      setDashboardDirty(false);
      toast('Reset default selesai. Daftar Layanan Desa tetap dipertahankan.');
    }
    if (action === 'backup') {
      const json = await api('/api/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      if (json.downloadUrl) await downloadBackupFile(json.downloadUrl, json.fileName || 'desa-backup.zip');
      toast(json.message || 'Backup lokal dibuat.');
    }
    if (action === 'restore-file') {
      const file = $('restoreFile')?.files?.[0];
      if (!file) throw new Error('Pilih file backup lebih dulu.');
      const isZip = /\.zip$/i.test(file.name) || /zip/i.test(file.type || '');
      const body = isZip
        ? JSON.stringify({ fileName: file.name, mime: file.type || 'application/zip', dataUrl: await readFileAsDataUrl(file, 'Gagal membaca file backup.') })
        : await file.text();
      const json = await api('/api/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      state = json.state;
      renderContent();
      setDashboardDirty(false);
      toast('Restore backup berhasil.');
    }
    if (action === 'open-display-screen') {
      openDisplayScreen();
      toast('Layar Utama dibuka. Popup BMKG tampil di tab/window tersebut, bukan di dashboard.');
    }
    if (action === 'sync-bmkg-all') {
      const json = await api('/api/sync-bmkg-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Data BMKG berhasil diambil.');
    }
    if (action === 'sync-bmkg-weather') {
      const json = await api('/api/sync-bmkg-weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Cuaca BMKG berhasil diambil.');
    }
    if (action === 'sync-bmkg-alert') {
      const json = await api('/api/sync-bmkg-alert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Peringatan BMKG berhasil diambil.');
    }
    if (action === 'sync-bmkg-earthquake-now') {
      const json = await api('/api/sync-bmkg-earthquake-now', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody({ durationMs: bmkgPopupDurationFromInput() }) });
      state = json.state;
      renderContent();
      toast(appendDisplayHint(json.message || 'Data gempa terbaru BMKG diambil. Popup dikirim ke layar utama.'));
    }
    if (action === 'sync-bmkg-earthquake') {
      const json = await api('/api/sync-bmkg-earthquake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Gempa BMKG berhasil diambil.');
    }
    if (action === 'test-weather-alert-popup') {
      const json = await api('/api/test-weather-alert-popup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody({ durationMs: bmkgPopupDurationFromInput() }) });
      state = json.state;
      renderContent();
      toast(appendDisplayHint(json.message || 'Popup cuaca tes aktif sesuai durasi popup.'));
    }
    if (action === 'test-earthquake-popup') {
      const json = await api('/api/test-earthquake-popup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody({ durationMs: bmkgPopupDurationFromInput() }) });
      state = json.state;
      renderContent();
      toast(appendDisplayHint(json.message || 'Popup gempa tes aktif sesuai durasi popup.'));
    }
    if (action === 'clear-earthquake-test') {
      const json = await api('/api/clear-earthquake-test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Tes popup gempa dimatikan.');
    }
    if (action === 'clear-temporary-popups') {
      const json = await api('/api/clear-temporary-popups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bmkgActionBody() });
      state = json.state;
      renderContent();
      toast(json.message || 'Popup sementara dimatikan.');
    }
    if (action === 'upload-update-apk') {
      await uploadUpdateApkFile();
      return;
    }
    if (action === 'check-online-update') {
      await checkOnlineAppUpdate();
      return;
    }
    if (action === 'install-online-update') {
      await installOnlineAppUpdate();
      return;
    }
    if (action === 'install-pending-apk') {
      await installPendingAppUpdate();
      return;
    }
    if (action === 'reset-leader-photo') {
      const defaultPhoto = '/assets/kades-default.webp';
      if (!state.leaderPopup) state.leaderPopup = {};
      if (!state.identity) state.identity = {};
      state.leaderPopup.photoUrl = defaultPhoto;
      state.identity.leaderPhotoUrl = defaultPhoto;
      if ($('leaderPhotoUrl')) $('leaderPhotoUrl').value = defaultPhoto;
      if ($('leaderPhotoPreview')) $('leaderPhotoPreview').src = defaultPhoto;
      setDashboardDirty(true);
      toast('Foto pimpinan dikembalikan ke default. Klik Simpan Semua untuk menerapkan.');
      return;
    }
    await refreshStatus();
  } catch (error) {
    toast(error.message || 'Terjadi kesalahan.');
  }
}
