function listEditor(id, items, fields, rowClass = '', title = '', maxItems = 0) {
  const list = Array.isArray(items) ? items : [];
  const isFull = maxItems > 0 && list.length >= maxItems;
  const limitInfo = maxItems > 0 ? `<span class="list-limit">${list.length}/${maxItems}</span>` : '';
  return `<div class="list-card" data-list="${id}" data-max="${maxItems || ''}">
    <div class="list-head"><strong>${esc(title || 'Daftar Data')}</strong>${limitInfo}<button type="button" class="secondary small" data-add="${id}" ${isFull ? 'disabled' : ''}>Tambah</button></div>
    <div class="rows" id="${id}">
      ${list.map((item, index) => rowHtml(id, item, fields, rowClass, index)).join('')}
    </div>
    ${maxItems > 0 ? `<div class="hint small-hint">Maksimal ${maxItems} item ditampilkan agar layar TV tetap rapi.</div>` : ''}
  </div>`;
}

function rowHtml(listId, item, fields, rowClass, index) {
  if (listId === 'runningTextRows') {
    const text = typeof item === 'string' ? item : String(item?.text || '');
    return `<div class="row running-text-row" data-row="${index}">
      ${rowControl('Isi Running Text', `<textarea class="dashboard-textarea" data-key="text" placeholder="Tulis teks berjalan yang tampil di bawah layar TV">${esc(text)}</textarea>`)}
      <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
    </div>`;
  }
  if (listId === 'announcementRows') {
    const x = normalizeAnnouncement(item);
    return `<div class="row announcement-row" data-row="${index}">
      ${rowControl('Tanggal Pengumuman', `<div class="date-cell"><input type="date" data-key="dateIso" value="${esc(x.dateIso)}"><button type="button" class="secondary small" data-set-today>Hari Ini</button></div>`)}
      ${rowControl('Judul Pengumuman', `<textarea data-key="title" class="dashboard-textarea dashboard-title-textarea" placeholder="Contoh: Jadwal Pelayanan Desa">${esc(x.title || '')}</textarea>`)}
      ${rowControl('Isi Pengumuman', `<textarea data-key="text" class="dashboard-textarea" placeholder="Tulis isi pengumuman yang akan tampil di layar TV">${esc(x.text || '')}</textarea>`)}
      <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
    </div>`;
  }
  if (listId === 'newsRows') {
    const x = normalizeNews(item);
    return `<div class="row news-row" data-row="${index}">
      ${rowControl('Tanggal Berita', `<div class="date-cell"><input type="date" data-key="dateIso" value="${esc(x.dateIso)}"><button type="button" class="secondary small" data-set-today>Hari Ini</button></div>`)}
      ${rowControl('Judul Berita', `<textarea data-key="title" class="dashboard-textarea dashboard-title-textarea" placeholder="Contoh: Musyawarah Desa Tahun Ini">${esc(x.title || '')}</textarea>`)}
      ${rowControl('Isi Berita', `<textarea data-key="text" class="dashboard-textarea" placeholder="Tulis ringkasan berita yang akan tampil di layar TV">${esc(x.text || '')}</textarea>`)}
      <div class="news-image-admin row-field">
        <label class="row-field-label">Foto Berita</label>
        <input data-key="imageLabel" placeholder="Label foto, contoh: Kegiatan Desa" value="${esc(x.imageLabel || '')}">
        <input type="hidden" data-key="imageUrl" value="${esc(x.imageUrl || '')}">
        <div class="news-image-preview" data-preview-url="${esc(x.imageUrl || '')}"><span>${esc(x.imageLabel || 'Foto Berita')}</span></div>
        <div class="news-upload-line">
          <input type="file" accept="image/png,image/jpeg,image/webp" data-news-file>
          <button type="button" class="secondary small" data-action="upload-news-image" data-news-index="${index}">Upload Foto</button>
          <button type="button" class="secondary small" data-action="remove-news-image" data-news-index="${index}">Hapus Foto</button>
        </div>
      </div>
      <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
    </div>`;
  }
  if (listId === 'officialRows') {
    const x = normalizeOfficialItem(item);
    const photo = safeLocalImageUrl(x.photoUrl || '');
    const regionType = state?.identity?.regionType || 'Desa';
    const fileId = `officialFile-${index}`;
    return `<div class="row official-row" data-row="${index}">
      <div class="official-main-fields">
        ${rowControl('Status', `<select data-key="enabled"><option value="true" ${x.enabled !== false ? 'selected' : ''}>Aktif</option><option value="false" ${x.enabled === false ? 'selected' : ''}>Nonaktif</option></select>`)}
        ${rowControl('Nama', `<input data-key="name" placeholder="Nama aparatur / pegawai" value="${esc(x.name)}">`)}
        ${rowControl('Jabatan', `<select data-key="title">${officialJobTitleOptions(x.title, regionType).map(([value, text]) => `<option value="${esc(value)}" ${String(x.title || '') === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>`)}
        ${rowControl('Kalimat Singkat', `<textarea class="dashboard-textarea official-message" data-key="message" placeholder="Contoh: Siap melayani masyarakat dengan cepat dan transparan.">${esc(x.message)}</textarea>`)}
      </div>
      <div class="official-image-admin row-field">
        <label class="row-field-label">Foto</label>
        <input type="hidden" data-key="photoUrl" value="${esc(photo)}">
        <div class="official-photo-line">
          <div class="official-photo-preview"><img src="${esc(photo || '/assets/kades-default.webp')}" alt="Preview foto aparatur"></div>
          <div class="official-photo-actions">
            <input id="${esc(fileId)}" class="official-file-input" type="file" accept="image/png,image/jpeg,image/webp" data-official-file>
            <label class="secondary small official-file-pick" for="${esc(fileId)}">Pilih Foto</label>
            <button type="button" class="secondary small" data-action="upload-official-photo" data-official-index="${index}">Upload</button>
            <button type="button" class="secondary small" data-action="remove-official-photo" data-official-index="${index}">Hapus</button>
            <small class="official-file-name">Belum ada file baru</small>
          </div>
        </div>
      </div>
      <button type="button" class="danger small official-remove-btn" data-remove="${listId}" data-index="${index}">Hapus Baris</button>
    </div>`;
  }
  return `<div class="row ${rowClass}" data-row="${index}">
    ${fields.map(([key, label]) => {
      const readonly = key === 'percent' ? 'readonly' : '';
      const numeric = key === 'amount' || key === 'percent' ? 'inputmode="numeric"' : '';
      const cls = key === 'amount' ? 'class="money-input"' : '';
      const value = key === 'amount' ? formatMoneyInputValue(item[key]) : item[key];
      if (key === 'text') {
        return rowControl(label, `<textarea class="dashboard-textarea" data-key="${key}" placeholder="${esc(label)}">${esc(item[key] || '')}</textarea>`);
      }
      return rowControl(label, `<input ${cls} data-key="${key}" placeholder="${esc(label)}" value="${esc(value)}" ${numeric} ${readonly}>`);
    }).join('')}
    <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
  </div>`;
}

function bindDynamicButtons() {
  document.querySelectorAll('[data-add]').forEach(btn => btn.onclick = event => {
    event.preventDefault();
    if (!preserveCurrentListDraftRows()) collectCurrentMenu();
    addItem(btn.dataset.add);
    setDashboardDirty(true);
    renderContent();
  });
  document.querySelectorAll('[data-remove]').forEach(btn => btn.onclick = event => {
    event.preventDefault();
    if (!preserveCurrentListDraftRows()) collectCurrentMenu();
    removeItem(btn.dataset.remove, Number(btn.dataset.index));
    setDashboardDirty(true);
    renderContent();
  });
  document.querySelectorAll('[data-set-today]').forEach(btn => btn.onclick = () => {
    const input = btn.closest('.row')?.querySelector('[data-key="dateIso"]');
    if (input) input.value = todayIso();
  });
  document.querySelectorAll('[data-action]').forEach(btn => btn.onclick = () => handleAction(btn.dataset.action, btn));
  initNewsImagePreviews();
  initOfficialPhotoInputs();
  initLeaderPhotoPreview();
  if (activeMenu === 'Sistem') bindVisualThemeControl();
  if (activeMenu === 'APBDesa') bindApbAutoCalc();
  if (activeMenu === 'Profil Desa / Kelurahan') initRegionSelector().catch(error => {
    console.error('Region selector init error:', error);
    toast('Dropdown wilayah belum bisa dimuat. Input manual tetap bisa dipakai.');
  });
}

function maxItemsForList(listId) {
  if (listId === 'programRows') return MAX_PROGRAM_ROWS;
  if (listId === 'serviceRows') return MAX_SERVICE_ROWS;
  if (listId === 'officialRows') return MAX_OFFICIAL_ROWS;
  return 0;
}

function addItem(listId) {
  const maxItems = maxItemsForList(listId);
  const existingPath = {
    programRows: 'programs',
    serviceRows: 'services',
    officialRows: 'officialPopup.items'
  }[listId];
  if (maxItems > 0 && existingPath) {
    const current = getPath(existingPath);
    if (Array.isArray(current) && current.length >= maxItems) {
      toast(`Maksimal ${maxItems} item untuk menu ini.`);
      return;
    }
  }
  const map = {
    profileRows: ['profileStats', { label: '', value: '', suffix: '' }],
    incomeRows: ['apbdesa.incomes', { label: '', amount: 0 }],
    expenseRows: ['apbdesa.expenses', { category: '', amount: 0 }],
    announcementRows: ['announcements', normalizeAnnouncement({ title: '', text: '', dateIso: todayIso() })],
    newsRows: ['news', normalizeNews({ title: '', text: '', dateIso: todayIso(), imageLabel: '', imageUrl: '' })],
    programRows: ['programs', { title: '', text: '' }],
    serviceRows: ['services', { title: '' }],
    runningTextRows: ['footer.runningTexts', ''],
    officialRows: ['officialPopup.items', { enabled: true, name: '', title: '', message: '', photoUrl: '' }]
  }[listId];
  if (!map) return;
  getPath(map[0]).push(map[1]);
}

function removeItem(listId, index) {
  const map = {
    profileRows: 'profileStats', incomeRows: 'apbdesa.incomes', expenseRows: 'apbdesa.expenses',
    announcementRows: 'announcements', newsRows: 'news', programRows: 'programs', serviceRows: 'services',
    runningTextRows: 'footer.runningTexts',
    officialRows: 'officialPopup.items'
  }[listId];
  const arr = getPath(map);
  arr.splice(index, 1);
}

