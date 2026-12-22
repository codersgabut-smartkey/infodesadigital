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
    if (action === 'upload-logo') {
      await uploadLogoFile();
    }
    if (action === 'upload-news-image') {
      await uploadNewsImageFile(sourceButton);
    }
    if (action === 'remove-news-image') {
      await removeNewsImage(sourceButton);
    }
    if (action === 'upload-leader-photo') {
      await uploadLeaderPhotoFile();
    }
    if (action === 'reset-leader-photo') {
      resetLeaderPhoto();
    }
    if (action === 'upload-official-photo') {
      await uploadOfficialPhotoFile(sourceButton);
    }
    if (action === 'remove-official-photo') {
      await removeOfficialPhoto(sourceButton);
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
      if (!confirm('Reset default akan menghapus semua data menu, upload gambar, dan mengosongkan contoh tampilan awal. Lanjutkan?')) return;
      const json = await api('/api/reset-default', { method: 'POST' });
      state = json.state;
      renderContent();
      setDashboardDirty(false);
      toast('Reset default selesai. Semua data menu dan contoh tampilan awal sudah dikosongkan.');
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
    await refreshStatus();
  } catch (error) {
    toast(error.message || 'Terjadi kesalahan.');
  }
}

$('saveAllBtn').onclick = () => saveAll().then(() => setDashboardDirty(false)).catch(error => toast(error.message || 'Gagal menyimpan.'));
setInterval(refreshStatus, 5000);
refreshStatus();
if (adminToken) {
  hideLogin();
  loadInitial().catch(() => showLogin('Login ulang diperlukan.'));
} else {
  showLogin();
}

