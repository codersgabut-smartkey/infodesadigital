let latestOnlineUpdateInfo = null;

function setUpdateStatusText(text, isError = false) {
  const el = $('appUpdateResult');
  if (!el) return;
  el.textContent = text;
  el.style.color = isError ? '#b91c1c' : '';
}

function renderPendingUpdateButton(pending) {
  const btn = $('installPendingApkBtn');
  if (!btn) return;
  if (pending && pending.exists) {
    btn.style.display = '';
    btn.textContent = `Pasang APK Siap (${pending.versionName || pending.versionCode || 'pending'})`;
  } else {
    btn.style.display = 'none';
  }
}

async function refreshUpdateInfo() {
  if (!$('appCurrentVersion')) return;
  try {
    const info = await api('/api/update-info');
    $('appCurrentVersion').textContent = `v${info.versionName || '?'} (build ${info.versionCode ?? '?'})`;
    const permEl = $('appInstallPermStatus');
    if (permEl) {
      permEl.textContent = info.canRequestPackageInstalls
        ? 'Diizinkan'
        : 'Perlu izin Install unknown apps di TV';
    }
    const urlInput = $('updateManifestUrl');
    if (urlInput && !urlInput.value.trim() && info.defaultManifestUrl) {
      urlInput.value = info.defaultManifestUrl;
    }
    renderPendingUpdateButton(info.pending);
  } catch (error) {
    if ($('appCurrentVersion')) $('appCurrentVersion').textContent = 'Gagal membaca versi';
    console.warn('refreshUpdateInfo error:', error?.message || error);
  }
}

async function uploadUpdateApkFile() {
  const input = $('updateApkFile');
  const file = input?.files?.[0];
  if (!file) throw new Error('Pilih file .apk update lebih dulu.');
  if (!/\.apk$/i.test(file.name || '')) throw new Error('Format file harus .apk');
  if (file.size > 120 * 1024 * 1024) throw new Error('Ukuran APK maksimal 120 MB.');

  const allowDowngrade = $('updateAllowDowngrade')?.checked ? '1' : '0';
  const expectedSha256 = ($('updateExpectedSha256')?.value || '').trim();
  const params = new URLSearchParams({ allowDowngrade });
  if (expectedSha256) params.set('sha256', expectedSha256);

  setUpdateStatusText(`Mengunggah ${file.name} (${formatBytesShort(file.size)})...`);
  const response = await fetch(`/api/upload-update-apk?${params.toString()}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/vnd.android.package-archive' }),
    body: file
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.ok) {
    const msg = json.error || json.message || `Gagal upload APK (HTTP ${response.status})`;
    setUpdateStatusText(msg, true);
    if (json.permissionRequired) await refreshUpdateInfo();
    throw new Error(msg);
  }
  setUpdateStatusText(json.message || 'APK valid. Dialog instalasi dibuka di layar TV.');
  if (input) input.value = '';
  toast(json.message || 'APK update berhasil dikirim ke layar TV.');
  await refreshUpdateInfo();
}

async function checkOnlineAppUpdate() {
  const manifestUrl = ($('updateManifestUrl')?.value || '').trim();
  setUpdateStatusText('Mengecek update online...');
  const json = await api('/api/update-check-online', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ manifestUrl })
  });
  if (!json.ok) {
    setUpdateStatusText(json.error || 'Gagal mengecek update online.', true);
    throw new Error(json.error || 'Gagal mengecek update online.');
  }
  latestOnlineUpdateInfo = json.latest || null;
  const installBtn = $('installOnlineApkBtn');
  if (installBtn) {
    const hasApkUrl = !!(latestOnlineUpdateInfo && latestOnlineUpdateInfo.apkUrl);
    installBtn.disabled = !hasApkUrl;
    installBtn.textContent = hasApkUrl
      ? `Download & Pasang (${latestOnlineUpdateInfo.versionName || 'terbaru'})`
      : 'Download & Pasang Online';
  }
  const summary = [
    json.message || 'Pengecekan selesai.',
    latestOnlineUpdateInfo?.apkName ? `File: ${latestOnlineUpdateInfo.apkName}` : '',
    latestOnlineUpdateInfo?.changelog ? `Catatan: ${latestOnlineUpdateInfo.changelog}` : ''
  ].filter(Boolean).join(' • ');
  setUpdateStatusText(summary);
  toast(json.message || 'Pengecekan update selesai.');
}

async function installOnlineAppUpdate() {
  if (!latestOnlineUpdateInfo?.apkUrl) {
    throw new Error('Tekan Cek Update Online lebih dulu agar tautan APK ditemukan.');
  }
  const allowDowngrade = !!$('updateAllowDowngrade')?.checked;
  const manualSha = ($('updateExpectedSha256')?.value || '').trim();
  const sha256 = manualSha || latestOnlineUpdateInfo.sha256 || '';
  setUpdateStatusText('Mengunduh APK dari server update...');
  const response = await fetch('/api/update-install-online', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      apkUrl: latestOnlineUpdateInfo.apkUrl,
      sha256,
      allowDowngrade
    })
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.ok) {
    const msg = json.error || json.message || 'Gagal mengunduh/memasang update online.';
    setUpdateStatusText(msg, true);
    if (json.permissionRequired) await refreshUpdateInfo();
    throw new Error(msg);
  }
  setUpdateStatusText(json.message || 'Dialog instalasi dibuka di layar TV.');
  toast(json.message || 'Update online siap dipasang.');
  await refreshUpdateInfo();
}

async function installPendingAppUpdate() {
  setUpdateStatusText('Membuka dialog instalasi APK di layar TV...');
  const response = await fetch('/api/update-install-pending', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: '{}'
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.ok) {
    const msg = json.error || json.message || 'Gagal membuka installer APK.';
    setUpdateStatusText(msg, true);
    throw new Error(msg);
  }
  setUpdateStatusText(json.message || 'Dialog instalasi dibuka di layar TV.');
  toast(json.message || 'Dialog instalasi dibuka di layar TV.');
}
