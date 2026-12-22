/* Dashboard list editor, row templates, bindings & collectCurrentMenu. */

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
    return `<div class="row running-text-row" data-row="${index}" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; margin-bottom: 6px;">
      <span style="font-weight: 700; font-size: 12px; color: var(--text-muted, #6b7280); min-width: 22px; text-align: center;">#${index + 1}</span>
      <div style="flex: 1; min-width: 0;">
        <input type="text" data-key="text" value="${esc(text)}" placeholder="Tulis teks berjalan yang tampil di bawah layar TV..." oninput="updateRunningTextLivePreview()" style="width: 100%; height: 36px; font-size: 12px; font-weight: 500; padding: 2px 10px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
      </div>
      <button type="button" class="secondary" data-remove="${listId}" data-index="${index}" style="height: 36px; padding: 0 10px; font-size: 11px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Teks">✕</button>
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
    const photo = safeLocalImageUrl(x.imageUrl || '') || '/assets/news-default.webp';
    return `<div class="row news-row" data-row="${index}">
      <div class="news-image-admin row-field">
        <label class="row-field-label">Foto</label>
        <input type="hidden" data-key="imageUrl" value="${esc(x.imageUrl || '')}">
        <div class="news-image-preview">
          <img src="${esc(photo)}" alt="${esc(x.imageLabel || 'Foto Berita')}" onerror="this.src='/assets/news-default.webp'">
        </div>
        <div class="news-upload-line">
          <input type="file" accept="image/png,image/jpeg,image/webp" data-news-file id="newsFile-${index}" class="hidden">
          <button type="button" class="primary small" data-action="trigger-news-upload" data-news-index="${index}">Upload Foto</button>
        </div>
      </div>
      <div class="news-main-fields">
        ${rowControl('Tanggal Berita', `<div class="date-cell"><input type="date" data-key="dateIso" value="${esc(x.dateIso)}"><button type="button" class="secondary small" data-set-today>Hari Ini</button></div>`)}
        ${rowControl('Judul & Label Foto', `<div class="grid two compact-grid">${rowControl('', `<textarea data-key="title" class="dashboard-textarea dashboard-title-textarea" placeholder="Judul Berita">${esc(x.title || '')}</textarea>`)} ${rowControl('', `<input data-key="imageLabel" placeholder="Label Foto" value="${esc(x.imageLabel || '')}">`)}</div>`)}
        ${rowControl('Isi Ringkas', `<textarea data-key="text" class="dashboard-textarea" placeholder="Ringkasan berita...">${esc(x.text || '')}</textarea>`)}
      </div>
      <button type="button" class="danger small" data-remove="${listId}" data-index="${index}">Hapus</button>
    </div>`;
  }
  if (listId === 'officialRows') {
    const x = normalizeOfficialItem(item);
    const photo = safeLocalImageUrl(x.photoUrl || '');
    const regionType = state?.identity?.regionType || 'Desa';
    const fileId = `officialFile-${index}`;
    return `
      <div class="row official-row" data-row="${index}" style="display: flex; gap: 10px; padding: 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
        <div class="official-image-admin" style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 72px; flex-shrink: 0;">
          <input type="hidden" data-key="photoUrl" value="${esc(photo)}">
          <div class="official-photo-preview" style="width: 68px; height: 88px; border-radius: 6px; overflow: hidden; border: 1.5px solid var(--border-color, #cbd5e1); background: var(--bg-secondary, #f8fafc);">
            <img src="${esc(photo || '/assets/kades-default.webp')}" alt="Foto" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <input id="${esc(fileId)}" class="hidden official-file-input" type="file" accept="image/png,image/jpeg,image/webp" data-official-file>
          <button type="button" class="primary small" data-action="trigger-official-upload" data-official-index="${index}" style="height: 24px; padding: 0 6px; font-size: 9px; font-weight: 700; width: 100%; border-radius: 4px;">📤 Foto</button>
        </div>
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
            <select data-key="enabled" style="height: 26px; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; width: auto;">
              <option value="true" ${x.enabled !== false ? 'selected' : ''}>🟢 Aktif</option>
              <option value="false" ${x.enabled === false ? 'selected' : ''}>⚪ Nonaktif</option>
            </select>
            <button type="button" class="secondary small official-remove-btn" data-remove="${listId}" data-index="${index}" onclick="this.closest('.official-row').remove();" style="height: 26px; padding: 0 8px; font-size: 10px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Aparatur">✕ Hapus</button>
          </div>
          <input data-key="name" placeholder="Nama lengkap & gelar..." value="${esc(x.name)}" style="height: 32px; font-size: 12px; font-weight: 600; padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
          <select data-key="title" style="height: 30px; font-size: 11px; font-weight: 600; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
            ${officialJobTitleOptions(x.title, regionType).map(([value, text]) => `<option value="${esc(value)}" ${String(x.title || '') === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}
          </select>
          <input data-key="message" placeholder="Pesan / slogan singkat..." value="${esc(x.message)}" style="height: 30px; font-size: 11px; padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db); background: #ffffff;">
        </div>
      </div>
    `;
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
  initAutoUploadInputs();
  initLeaderPhotoPreview();
  if (activeMenu === 'Sistem, Keamanan & Update') bindVisualThemeControl();
  if (activeMenu === 'Keuangan APBDesa') bindApbAutoCalc();
  if (activeMenu === 'Identitas Desa' || activeMenu === 'Lokasi Wilayah') {
    initRegionSelector().catch(error => {
      console.error('Region selector init error:', error);
      toast('Dropdown wilayah belum bisa dimuat. Input manual tetap bisa dipakai.');
    });
    const regionSelect = document.getElementById('regionType');
    if (regionSelect) {
      regionSelect.onchange = () => {
        const type = regionSelect.value || 'Desa';
        if (state?.identity) state.identity.regionType = type;

        // 1. Disesuaikan otomatis untuk Pimpinan Wilayah (Kepala Desa / Lurah / Wali Nagari / Keuchik / dll)
        const titleSelect = document.getElementById('leaderTitleIdentity');
        if (titleSelect) {
          const current = titleSelect.value;
          const options = leaderTitleOptions(current, type);
          titleSelect.innerHTML = options.map(opt => `<option value="${esc(opt[0])}" ${opt[0] === current ? 'selected' : ''}>${esc(opt[1])}</option>`).join('');
          if (!current || isGenericLeaderTitle(current)) {
            const newLeaderTitle = defaultLeaderTitle(type);
            titleSelect.value = newLeaderTitle;
            if (state?.identity) state.identity.leaderTitle = newLeaderTitle;
          }
        }

        // 2. Disesuaikan otomatis untuk Header Popup Aparatur
        if (state?.officialPopup) {
          if (!state.officialPopup.title || isDefaultOrGenericOfficialTitle(state.officialPopup.title)) {
            state.officialPopup.title = defaultOfficialPopupTitle(type);
            const officialTitleSelect = document.getElementById('officialPopupTitle');
            if (officialTitleSelect) {
              const optHtml = officialPopupTitleOptions(state.officialPopup.title, type);
              officialTitleSelect.innerHTML = optHtml.map(opt => `<option value="${esc(opt[0])}" ${opt[0] === state.officialPopup.title ? 'selected' : ''}>${esc(opt[1])}</option>`).join('');
              officialTitleSelect.value = state.officialPopup.title;
            }
          }

          // 3. Disesuaikan otomatis untuk Jabatan Aparatur / Petugas
          if (Array.isArray(state.officialPopup.items)) {
            state.officialPopup.items.forEach(item => {
              if (!item.title || isGenericOfficialJobTitle(item.title)) {
                item.title = defaultOfficialJobTitle(type);
              }
            });
          }
        }

        if (activeMenu === 'Identitas Desa' || activeMenu === 'Pesan & Foto Aparatur') {
          renderContent();
        }
      };
    }
  }
}

function maxItemsForList(listId) {
  if (listId === 'programRows') return MAX_PROGRAM_ROWS;
  if (listId === 'potensiRows') return MAX_POTENSI_ROWS;
  if (listId === 'serviceRows') return MAX_SERVICE_ROWS;
  if (listId === 'officialRows') return MAX_OFFICIAL_ROWS;
  return 0;
}

function addItem(listId) {
  const maxItems = maxItemsForList(listId);
  const existingPath = {
    programRows: 'programs',
    potensiRows: 'potensi',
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
    potensiRows: ['potensi', { title: '', text: '' }],
    serviceRows: ['services', { title: '' }],
    runningTextRows: ['footer.runningTexts', ''],
    officialRows: ['officialPopup.items', { enabled: true, name: '', title: defaultOfficialJobTitle(state?.identity?.regionType || 'Desa'), message: '', photoUrl: '' }]
  }[listId];
  if (!map) return;
  getPath(map[0]).push(map[1]);
}

function removeItem(listId, index) {
  const map = {
    incomeRows: 'apbdesa.incomes', expenseRows: 'apbdesa.expenses',
    announcementRows: 'announcements', newsRows: 'news', programRows: 'programs', potensiRows: 'potensi', serviceRows: 'services',
    runningTextRows: 'footer.runningTexts',
    officialRows: 'officialPopup.items'
  }[listId];
  const arr = getPath(map);
  arr.splice(index, 1);
}

function getPath(path) {
  const parts = path.split('.');
  let node = state;
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (i === parts.length - 1) {
      if (!Array.isArray(node[part])) node[part] = [];
      return node[part];
    }
    if (!node[part] || typeof node[part] !== 'object') node[part] = {};
    node = node[part];
  }
  return node;
}

function collectCurrentMenu() {
  if (!state) return;
  switch (activeMenu) {
    case 'Lokasi Wilayah':
    case 'Identitas Desa': {
      const previousIdentity = state.identity || {};
      const provincePick = selectedRegionOption('provinceCode');
      const regencyPick = selectedRegionOption('regencyCode');
      const districtPick = selectedRegionOption('districtCode');
      const villagePick = selectedRegionOption('villageCode');

      const provinceName = provincePick.code ? provincePick.name : (previousIdentity.province || '');
      const regencyName = regencyPick.name || val('regencyManual') || (previousIdentity.regency || '');
      const districtName = districtPick.name || val('districtManual') || (previousIdentity.district || '');
      const villageName = villagePick.name || val('villageManual') || (previousIdentity.villageName || '');
      const regionCode = villagePick.code || val('villageCode') || (previousIdentity.villageCode || '');

      state.identity = {
        ...previousIdentity,
        villageName,
        regionName: villageName,
        regionType: (activeMenu === 'Identitas Desa' ? val('regionType') : previousIdentity.regionType) || inferRegionTypeFromName(villageName, previousIdentity.regionType || 'Desa'),
        provinceCode: provincePick.code || previousIdentity.provinceCode || '',
        province: provinceName,
        regencyCode: regencyPick.code || previousIdentity.regencyCode || '',
        regency: regencyName,
        cityCode: regencyPick.code || previousIdentity.regencyCode || '',
        city: regencyName,
        districtCode: districtPick.code || previousIdentity.districtCode || '',
        district: districtName,
        villageCode: regionCode,
        regionCode,
        leaderName: (activeMenu === 'Identitas Desa' ? val('leaderNameIdentity').trim() : (previousIdentity.leaderName || '')),
        leaderTitle: (activeMenu === 'Identitas Desa' ? val('leaderTitleIdentity').trim() : (previousIdentity.leaderTitle || '')),
        logoText: (activeMenu === 'Identitas Desa' ? val('logoText') : (previousIdentity.logoText || '')),
        slogan: (activeMenu === 'Identitas Desa' ? val('slogan') : (previousIdentity.slogan || '')),
        subtitle: (activeMenu === 'Identitas Desa' ? val('subtitle') : (previousIdentity.subtitle || ''))
      };
      if (activeMenu === 'Identitas Desa') {
        state.profileStats = normalizeProfileRows(collectRows('profileRows'));
      }
      if (Array.isArray(state.profile)) delete state.profile;
      syncRelatedState();
      break;
    }
    case 'Keuangan APBDesa':
      state.apbdesa = state.apbdesa || {};
      state.apbdesa.year = val('apbYearInput');
      state.apbdesa.source = val('apbSourceInput');
      state.apbdesa.incomes = collectRows('incomeRows').map(x => ({ label: x.label, amount: numVal(x.amount) }));
      state.apbdesa.expenses = collectRows('expenseRows').map(x => ({ category: x.category, amount: numVal(x.amount) }));
      calculateApb(state.apbdesa);
      break;
    case 'Pengumuman':
      state.announcements = collectRows('announcementRows').map(normalizeAnnouncement);
      break;
    case 'Broadcast Masjid':
      state.jwsBroadcast = state.jwsBroadcast || {};
      state.jwsBroadcast.mode = $('jwsModeInput') ? $('jwsModeInput').value : 'single';
      state.jwsBroadcast.targets = state.jwsBroadcast.mode === 'all' ? 'ALL' : val('jwsTargetsInput').trim();
      state.jwsBroadcast.youtubeUrl = val('jwsYouTubeUrlInput').trim();
      state.jwsBroadcast.durationSeconds = intVal('jwsDurationSecondsInput') || 45;
      state.jwsBroadcast.popupDelay = intVal('jwsPopupDelayInput') || 60;
      state.jwsBroadcast.timeRanges = collectJwsTimeRanges();
      break;
    case 'Berita & Kegiatan':
      state.news = collectRows('newsRows').map(normalizeNews);
      break;
    case 'Program Unggulan': state.programs = collectRows('programRows').slice(0, MAX_PROGRAM_ROWS); break;
    case 'Potensi Desa': {
      state.potensi = collectRows('potensiRows').slice(0, MAX_POTENSI_ROWS);
      const sourceType = val('videoPromoSourceType') || 'youtube';
      const ytUrl = val('videoPromoYouTubeInput').trim();
      const localUrl = val('videoPromoUrlInput').trim();
      const finalVideoUrl = sourceType === 'youtube' ? ytUrl : localUrl;
      state.videoPromo = {
        enabled: val('videoPromoEnabled') === 'true',
        title: val('videoPromoTitle').trim(),
        muted: val('videoPromoMuted') === 'true',
        apbDurationSeconds: Math.max(10, Math.min(300, intVal('videoPromoApbDuration') || 60)),
        sourceType: sourceType,
        videoUrl: finalVideoUrl
      };
      break;
    }
    case 'Layanan Desa': state.services = collectRows('serviceRows').slice(0, MAX_SERVICE_ROWS); break;
    case 'Kontak Kami': {
      const previousContact = state.contact || {};
      const phoneWhatsapp = val('phoneWhatsapp');
      state.contact = {
        phone: '',
        mobile: phoneWhatsapp,
        email: val('email'),
        website: val('website'),
        socialMedia: val('socialMedia'),
        address: previousContact.address || '',
        qrValue: val('qrValueInput').trim(),
        qrText: previousContact.qrText || 'Scan QR Code'
      };
      break;
    }
    case 'Teks Berjalan': {
      const runningTexts = collectFooterRunningTexts();
      const display = ensureDisplaySettings();
      display.runningTextBatchSize = runningTextBatchSizeValue(val('runningTextBatchSize') || display.runningTextBatchSize || 8);
      display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(val('runningTextSpeedSeconds') || display.runningTextSpeedSeconds || 45);
      state.footer = {
        title: val('footerTitleInput') || 'INFORMASI',
        runningText: runningTexts.join(' • '),
        runningTexts
      };
      break;
    }
    case 'Pesan & Foto Aparatur': {
      const leaderShowMs = secondsValToMs('leaderShowMs', 0, 0);
      const leaderCyclePauseMs = secondsValToMs('leaderCyclePauseMs', 0, 0);
      const leaderIntervalMs = (leaderShowMs > 0 || leaderCyclePauseMs > 0) ? (leaderShowMs + leaderCyclePauseMs) : 0;
      const identity = state.identity || (state.identity = {});
      const previousPopup = state.leaderPopup || {};
      const leaderName = normalizeLeaderText(identity.leaderName);
      const leaderTitle = normalizeLeaderText(identity.leaderTitle) || (leaderName ? (defaultLeaderTitle(identity.regionType || 'Desa') || 'Pimpinan Wilayah') : '');
      state.leaderPopup = {
        enabled: val('leaderPopupEnabled') === 'true',
        name: leaderName,
        title: leaderTitle,
        message: val('leaderMessage'),
        photoUrl: safeLocalImageUrl(previousPopup.photoUrl || val('leaderPhotoUrl')) || '/assets/kades-default.webp',
        position: leaderPositionValue(val('leaderPosition')),
        showMs: leaderShowMs,
        cyclePauseMs: leaderCyclePauseMs,
        intervalMs: leaderIntervalMs
      };

      const official = state.officialPopup || (state.officialPopup = {});
      state.officialPopup = {
        ...official,
        enabled: val('officialPopupEnabled') === 'true',
        title: val('officialPopupTitle'),
        showMs: secondsValToMs('officialShowMs', 0, 0),
        intervalMs: secondsValToMs('officialIntervalMs', 0, 0),
        cyclePauseMs: secondsValToMs('officialCyclePauseMs', 0, 0),
        position: leaderPositionValue(val('officialPosition') || 'right'),
        items: collectOfficialRowsForEditor()
      };
      syncRelatedState();
      break;
    }
    case 'Cuaca & Gempa':
      state.bmkg = {
        ...(state.bmkg || {}),
        enabled: val('bmkgEnabled') === 'true',
        adm4: isFilledAdm4(getIdentityAdm4Code()) ? getIdentityAdm4Code() : normalizeAdm4Input(val('bmkgAdm4')),
        intervalMinutes: Math.max(1, intVal('bmkgIntervalMinutes') || 1),
        weatherEnabled: val('bmkgWeatherEnabled') === 'true',
        warningEnabled: val('bmkgWarningEnabled') === 'true',
        warningMode: normalizeBmkgWarningMode(val('bmkgWarningMode') || 'local'),
        warningKeyword: ($('bmkgWarningKeyword') ? val('bmkgWarningKeyword').trim() : ''),
        earthquakeMode: normalizeBmkgEarthquakeMode(val('bmkgEarthquakeMode') || 'realtime'),
        earthquakeUrl: bmkgEarthquakeModeUrl(val('bmkgEarthquakeMode') || 'realtime')
      };
      state.earthquakePopup = {
        ...(state.earthquakePopup || {}),
        enabled: val('earthquakePopupEnabled') === 'true',
        minMagnitude: Math.max(0, Number(val('earthquakeMinMagnitude') || 5)),
        showFelt: val('earthquakeShowFelt') === 'true',
        maxDistanceKm: Math.max(1, intVal('earthquakeMaxDistanceKm') || 500),
        showTsunami: val('earthquakeShowTsunami') === 'true',
        maxAgeHours: Math.max(1, intVal('earthquakeMaxAgeHours') || 6),
        showMs: secondsValToMs('earthquakeShowMs', 30000, 7000)
      };
      break;
    case 'Sistem, Keamanan & Update': {
      state.system = { ...(state.system || {}), deviceName: val('deviceName'), adminPin: val('adminPin') };
      collectSlideIntervalIfVisible();
      const display = ensureDisplaySettings();
      const theme = selectedVisualTheme();
      display.ipQrPopupMs = secondsValToMs('ipQrPopupMs', 30000, 5000);
      display.motionMode = ['normal', 'lite', 'off'].includes(val('motionMode')) ? val('motionMode') : 'normal';
      display.visualTheme = ['premium_green_gold', 'default_clean', 'red_white'].includes(theme) ? theme : 'premium_green_gold';
      display.visualThemeName = visualThemeName(display.visualTheme);
      collectTimeCorrectionInput();
      break;
    }
  }
}

function collectRows(id) {
  const wrap = $(id);
  if (!wrap) return [];
  return [...wrap.querySelectorAll('.row')].map(row => {
    const item = {};
    row.querySelectorAll('[data-key]').forEach(input => {
      const key = input.dataset.key;
      item[key] = key === 'amount' || key === 'percent' ? numVal(input.value) : input.value;
    });
    return item;
  });
}

/* APBDesa dashboard helpers moved to dashboard-apb.js. */

/* Upload, saveAll, and handleAction moved to dashboard-actions.js. */


