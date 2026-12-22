function getPath(path) {
  return path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), state);
}

function collectIdentitySection() {
  const previousIdentity = state.identity || {};
  const provincePick = selectedRegionOption('provinceCode');
  const regencyPick = selectedRegionOption('regencyCode');
  const districtPick = selectedRegionOption('districtCode');
  const villagePick = selectedRegionOption('villageCode');
  const manualVillage = val('villageManual');
  const villageName = villagePick.name || manualVillage;
  const regionCode = villagePick.code || val('villageCode') || previousIdentity.regionCode || '';
  state.identity = {
    ...previousIdentity,
    villageName,
    regionName: villageName,
    regionType: val('regionType') || inferRegionTypeFromName(villageName, previousIdentity.regionType || 'Desa'),
    provinceCode: provincePick.code || val('provinceCode'),
    province: provincePick.name || previousIdentity.province || '',
    regencyCode: regencyPick.code || val('regencyCode'),
    regency: regencyPick.name || val('regencyManual'),
    cityCode: regencyPick.code || val('regencyCode'),
    city: regencyPick.name || val('regencyManual'),
    districtCode: districtPick.code || val('districtCode'),
    district: districtPick.name || val('districtManual'),
    villageCode: regionCode,
    regionCode,
    officeAddress: previousIdentity.officeAddress || previousIdentity.address || '',
    areaSize: previousIdentity.areaSize || '',
    population: previousIdentity.population || '',
    families: previousIdentity.families || '',
    leaderName: val('leaderNameIdentity'),
    leaderTitle: val('leaderTitleIdentity'),
    logoText: val('logoText'),
    slogan: val('slogan'),
    subtitle: val('subtitle')
  };
  const existingProfileRows = normalizeProfileRows(state.profileStats || state.profile || []);
  if (!existingProfileRows.length) {
    state.profileStats = normalizeProfileRows(defaultProfileRowsFromIdentity(state.identity));
  }
  if (Array.isArray(state.profile)) delete state.profile;
  syncRelatedState();
}

function collectContactSection() {
  const previousContact = state.contact || {};
  state.contact = {
    phone: '',
    mobile: val('phoneWhatsapp'),
    email: val('email'),
    website: val('website'),
    socialMedia: val('socialMedia'),
    address: previousContact.address || '',
    qrValue: val('qrValueInput').trim(),
    qrText: previousContact.qrText || 'Scan QR Code'
  };
}

function collectFooterSection() {
  const runningTexts = collectFooterRunningTexts();
  const display = ensureDisplaySettings();
  display.runningTextBatchSize = runningTextBatchSizeValue(val('runningTextBatchSize') || display.runningTextBatchSize || 8);
  display.runningTextSpeedSeconds = runningTextSpeedSecondsValue(val('runningTextSpeedSeconds') || display.runningTextSpeedSeconds || 45);
  state.footer = {
    title: val('footerTitleInput') || 'INFORMASI',
    runningText: runningTexts.join(' • '),
    runningTexts
  };
}

function collectLeaderPopupSection() {
  const showMs = secondsValToMs('leaderShowMs', 0, 0);
  const intervalMs = secondsValToMs('leaderIntervalMs', 0, 0);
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
    showMs,
    intervalMs
  };
  syncRelatedState();
}

function collectOfficialPopupSection() {
  const showMs = secondsValToMs('officialShowMs', 0, 0);
  const intervalMs = secondsValToMs('officialIntervalMs', 0, 0);
  const regionType = state?.identity?.regionType || 'Desa';
  state.officialPopup = {
    enabled: val('officialPopupEnabled') === 'true',
    title: val('officialPopupTitle') || defaultOfficialPopupTitle(regionType),
    showMs,
    intervalMs,
    position: leaderPositionValue(val('officialPosition') || 'right'),
    items: collectOfficialRowsForEditor()
  };
  syncRelatedState();
}

function collectSystemSection() {
  state.system = { ...(state.system || {}), deviceName: val('deviceName'), adminPin: val('adminPin') };
  collectSlideIntervalIfVisible();
  const display = ensureDisplaySettings();
  const theme = selectedVisualTheme();
  display.ipQrPopupMs = secondsValToMs('ipQrPopupMs', 30000, 5000);
  display.motionMode = ['normal', 'lite', 'off'].includes(val('motionMode')) ? val('motionMode') : 'normal';
  display.visualTheme = ['premium_green_gold', 'default_clean', 'red_white'].includes(theme) ? theme : 'premium_green_gold';
  display.visualThemeName = visualThemeName(display.visualTheme);
  collectTimeCorrectionInput();
}

function collectCurrentMenu() {
  if (!state) return;
  switch (activeMenu) {
    case 'Profil Wilayah':
      collectIdentitySection();
      if ($('profileRows')) {
        state.profileStats = normalizeProfileRows(collectRows('profileRows'));
        if (Array.isArray(state.profile)) delete state.profile;
      }
      break;
    case 'Profil Desa / Kelurahan':
      collectIdentitySection();
      break;
    case 'Statistik Wilayah':
      state.profileStats = normalizeProfileRows(collectRows('profileRows'));
      if (Array.isArray(state.profile)) delete state.profile;
      break;
    case 'APBDesa':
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
    case 'Broadcast JWS Masjid':
      state.jwsBroadcast = {
        endpointUrl: val('jwsBroadcastUrl').trim(),
        writeToken: val('jwsBroadcastToken').trim(),
        active: true,
        title: val('jwsBroadcastTitle') || 'PENGUMUMAN DESA',
        message: val('jwsBroadcastMessage'),
        footer: broadcastFooterFromProfile(),
        leaderName: broadcastLeaderFromProfile().name,
        leaderTitle: broadcastLeaderFromProfile().title,
        kepalaDesa: broadcastLeaderFromProfile().name,
        namaKades: broadcastLeaderFromProfile().name,
        pimpinan: broadcastLeaderFromProfile().name,
        jabatanPimpinan: broadcastLeaderFromProfile().title,
        level: ['info', 'important', 'urgent'].includes(val('jwsBroadcastLevel')) ? val('jwsBroadcastLevel') : 'important',
        targets: normalizeBroadcastTargetsInput(val('jwsBroadcastTargets')),
        durationSeconds: Math.max(10, Math.min(300, intVal('jwsBroadcastDurationSeconds') || 45)),
        imageUrl: normalizeJwsBroadcastImageUrl(val('jwsBroadcastImageUrl')),
        startsAt: dateTimeLocalToIso(val('jwsBroadcastStartsAt')),
        expiresAt: dateTimeLocalToIso(val('jwsBroadcastExpiresAt'))
      };
      break;
    case 'Berita Desa':
      state.news = collectRows('newsRows').map(normalizeNews);
      break;
    case 'Program Unggulan':
      state.programs = collectRows('programRows').slice(0, MAX_PROGRAM_ROWS);
      break;
    case 'Layanan Desa':
      state.services = collectRows('serviceRows').slice(0, MAX_SERVICE_ROWS);
      break;
    case 'Kontak & Running Text':
      collectContactSection();
      collectFooterSection();
      break;
    case 'Kontak Kami':
      collectContactSection();
      break;
    case 'Running Text / Footer':
      collectFooterSection();
      break;
    case 'Popup Aparatur':
      collectLeaderPopupSection();
      collectOfficialPopupSection();
      break;
    case 'Popup Pimpinan':
      collectLeaderPopupSection();
      break;
    case 'Popup Aparatur/Pegawai':
      collectOfficialPopupSection();
      break;
    case 'BMKG Cuaca & Gempa':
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
    case 'Sistem & Update':
    case 'Sistem':
      collectSystemSection();
      break;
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
