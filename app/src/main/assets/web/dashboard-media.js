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

function initNewsImagePreviews() {
  document.querySelectorAll('.news-image-preview').forEach(preview => {
    const url = safeLocalImageUrl(preview.dataset.previewUrl || '') || '/assets/news-default.webp';
    const cleanUrl = url.replaceAll('"', '').replaceAll('\\', '');
    preview.classList.add('has-image');
    preview.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,.16), rgba(0,0,0,.58)), url("${cleanUrl}")`;
  });
}


function initOfficialPhotoInputs() {
  document.querySelectorAll('[data-official-file]').forEach(input => {
    input.onchange = () => {
      const file = input.files?.[0];
      const row = input.closest('.row');
      const label = row?.querySelector('.official-file-name');
      if (label) label.textContent = file ? file.name : 'Belum ada file baru';
      const img = row?.querySelector('.official-photo-preview img');
      if (file && img && /^image\//.test(file.type || '')) {
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(objectUrl);
        img.src = objectUrl;
      }
    };
  });
}

function setNewsRowImage(button, url) {
  const row = button?.closest('.row');
  if (!row) return;
  const safeUrl = safeLocalImageUrl(url);
  const imageUrlInput = row.querySelector('[data-key="imageUrl"]');
  if (imageUrlInput) imageUrlInput.value = safeUrl;
  const preview = row.querySelector('.news-image-preview');
  if (preview) {
    preview.dataset.previewUrl = safeUrl;
    const label = row.querySelector('[data-key="imageLabel"]')?.value || 'Foto Berita';
    preview.innerHTML = `<span>${esc(label)}</span>`;
  }
  initNewsImagePreviews();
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
  if (!file) throw new Error('Pilih foto aparatur/pegawai lebih dulu.');
  if (!/^image\/(png|jpeg|webp)$/.test(file.type || '')) throw new Error('Format foto harus PNG, JPG, atau WEBP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB. File akan dikompres otomatis ke WEBP.');
  const dataUrl = await readFileAsDataUrl(file, 'Gagal membaca foto aparatur/pegawai.');
  const json = await api('/api/upload-official-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mime: file.type, dataUrl })
  });
  const safeUrl = await verifyLocalImageReadable(json.url, 'Foto aparatur/pegawai');
  setOfficialRowPhoto(button, safeUrl);
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast(`Foto aparatur/pegawai berhasil dikompres ke WEBP dan tersimpan lokal (${json.bytes ? Math.ceil(json.bytes / 1024) + ' KB' : 'WEBP'}).`);
}

async function removeOfficialPhoto(button) {
  setOfficialRowPhoto(button, '');
  const input = button?.closest('.row')?.querySelector('[data-official-file]');
  if (input) input.value = '';
  await persistCurrentStateSilently();
  renderContent();
  toast('Foto aparatur/pegawai dihapus dan otomatis tersimpan.');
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
  if (!file) throw new Error('Pilih foto pimpinan lebih dulu.');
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
  toast(`Foto pimpinan berhasil dikompres ke WEBP dan diterapkan (${json.bytes ? Math.ceil(json.bytes / 1024) + ' KB' : 'WEBP'}).`);
}

function resetLeaderPhoto() {
  setLeaderPhotoUrl('/assets/kades-default.webp');
  const input = $('leaderPhotoUpload');
  if (input) input.value = '';
  toast('Foto default dipilih. Tekan Simpan Semua.');
}

