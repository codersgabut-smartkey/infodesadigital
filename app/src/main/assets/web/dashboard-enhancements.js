/* Modular UX enhancements for all dashboard admin menus. */

function ensureEnhancementBanner(id, html, isWarning = false) {
  const content = $('content');
  if (!content) return null;
  let banner = $(id);
  if (!banner) {
    banner = document.createElement('div');
    banner.id = id;
    banner.className = isWarning ? 'warning-note' : 'helper-text';
    banner.style.cssText = isWarning
      ? 'margin: 0 0 12px; padding: 10px 14px; border-radius: 10px;'
      : 'margin: 0 0 12px; padding: 10px 14px; border-radius: 10px; background: rgba(15,23,42,.04); border: 1px solid rgba(15,23,42,.08);';
    const target = content.querySelector('.panel') || content;
    target.insertBefore(banner, target.children[1] || target.firstChild);
  }
  banner.innerHTML = html;
  return banner;
}

function enhanceProfileCompleteness() {
  const x = state?.identity || {};
  const adm4 = String(state?.bmkg?.adm4 || '').trim();
  const checks = [
    ['Nama Wilayah', !!(x.villageName || x.regionName)],
    ['Logo', !!x.logoImage],
    ['Kecamatan', !!x.district],
    ['Kabupaten/Kota', !!(x.regency || x.city)],
    ['Provinsi', !!x.province],
    ['Nama Pimpinan', !!x.leaderName],
    ['Kode ADM4 BMKG', isFilledAdm4(adm4)]
  ];
  const done = checks.filter(c => c[1]).length;
  const pct = Math.round((done / checks.length) * 100);
  const missing = checks.filter(c => !c[1]).map(c => c[0]);
  const adm4Badge = isFilledAdm4(adm4)
    ? `<strong style="color:#15803d;">BMKG Terhubung (${esc(adm4)})</strong>`
    : `<strong style="color:#b45309;">ADM4 BMKG Belum Lengkap</strong>`;
  const missingText = missing.length ? ` • Belum diisi: ${esc(missing.join(', '))}` : ' • Semua data utama lengkap.';
  ensureEnhancementBanner(
    'profileCompletenessBanner',
    `Kelengkapan Profil: <strong>${pct}%</strong> (${done}/${checks.length}) • ${adm4Badge}${missingText}`,
    pct < 70
  );
}

function attachCharCounter(input, maxLen) {
  if (!input || input.dataset.charBound === '1') return;
  input.dataset.charBound = '1';
  const counter = document.createElement('small');
  counter.className = 'field-help';
  counter.style.cssText = 'display:block; text-align:right; margin-top:2px; font-variant-numeric:tabular-nums;';
  const update = () => {
    const len = String(input.value || '').length;
    counter.textContent = `${len}/${maxLen} karakter`;
    counter.style.color = len > maxLen ? '#b91c1c' : '';
  };
  input.insertAdjacentElement('afterend', counter);
  input.addEventListener('input', update);
  update();
}

function enhanceContentCounters(titleMax, textMax) {
  document.querySelectorAll('#content [data-key="title"]').forEach(el => attachCharCounter(el, titleMax));
  document.querySelectorAll('#content [data-key="text"]').forEach(el => attachCharCounter(el, textMax));
}

function enhanceContactQrPreview() {
  const qrInput = $('qrValueInput') || $('website');
  if (!qrInput || $('adminQrPreviewWrap')) return;
  const wrap = document.createElement('div');
  wrap.id = 'adminQrPreviewWrap';
  wrap.style.cssText = 'margin-top: 12px; display:flex; align-items:center; gap:14px; padding:10px 14px; border-radius:12px; border:1px solid rgba(15,23,42,.1); background:rgba(255,255,255,.7);';
  wrap.innerHTML = `<div id="adminQrPreviewBox" style="width:76px; height:76px; background:#fff; border:1px solid #cbd5e1; border-radius:8px; padding:4px; display:flex; align-items:center; justify-content:center; flex:0 0 auto;"></div>
    <div><strong style="display:block; margin-bottom:2px;">Preview QR Kontak TV</strong><small id="adminQrPreviewStatus" class="field-help">Menunggu tautan...</small></div>`;
  const panelEl = $('content')?.querySelector('.panel');
  if (panelEl) panelEl.appendChild(wrap);

  const renderPreview = () => {
    const value = String(
      $('qrValueInput')?.value ||
      $('website')?.value ||
      $('email')?.value ||
      $('phoneWhatsapp')?.value ||
      ''
    ).trim();
    const box = $('adminQrPreviewBox');
    const status = $('adminQrPreviewStatus');
    if (!box || !status) return;
    if (!value) {
      box.innerHTML = '<small style="color:#64748b;">QR</small>';
      status.textContent = 'Isi Website / QR Value untuk melihat preview.';
      status.style.color = '';
      return;
    }
    if (value.length > 120) {
      box.innerHTML = '<small style="color:#b91c1c;">!</small>';
      status.textContent = `Terlalu panjang (${value.length}/120 karakter). Pendekkan link agar mudah discan di TV.`;
      status.style.color = '#b91c1c';
      return;
    }
    if (typeof qrcode === 'function') {
      try {
        const qr = qrcode(0, 'M');
        qr.addData(value);
        qr.make();
        box.innerHTML = qr.createSvgTag({ cellSize: 3, margin: 2 });
        const svg = box.querySelector('svg');
        if (svg) { svg.style.width = '100%'; svg.style.height = '100%'; svg.style.display = 'block'; }
        status.textContent = `Siap di-scan di layar TV (${value.length}/120 karakter).`;
        status.style.color = '#15803d';
        return;
      } catch (_) {}
    }
    status.textContent = `Link valid (${value.length}/120 karakter).`;
    status.style.color = '#15803d';
  };

  ['qrValueInput', 'website', 'email', 'phoneWhatsapp'].forEach(id => {
    $(id)?.addEventListener('input', renderPreview);
  });
  renderPreview();
}

function enhanceRunningTextPresets() {
  const speedInput = $('runningTextSpeedSeconds');
  if (!speedInput || $('runningTextSpeedPresets')) return;
  const bar = document.createElement('div');
  bar.id = 'runningTextSpeedPresets';
  bar.style.cssText = 'display:flex; gap:8px; margin-top:6px; flex-wrap:wrap;';
  const presets = [
    ['Lambat', 65],
    ['Normal', 45],
    ['Cepat', 25]
  ];
  presets.forEach(([label, seconds]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary small';
    btn.textContent = `${label} (${seconds}d)`;
    btn.onclick = () => {
      speedInput.value = String(seconds);
      speedInput.dispatchEvent(new Event('input', { bubbles: true }));
      setDashboardDirty(true);
      toast(`Kecepatan running text diatur ke ${label} (${seconds} detik).`);
    };
    bar.appendChild(btn);
  });
  speedInput.insertAdjacentElement('afterend', bar);
}

function enhanceBmkgSummaryBanner() {
  const sync = state?.sync || {};
  const lastSync = Number(state?.weather?.lastSync || 0);
  const when = lastSync > 0 ? new Date(lastSync).toLocaleString('id-ID') : 'Belum pernah sinkron';
  const statusText = sync.bmkgStatus || 'Menunggu sinkronisasi';
  ensureEnhancementBanner(
    'bmkgSummaryBanner',
    `Status BMKG: <strong>${esc(statusText)}</strong> • Update cuaca terakhir: <strong>${esc(when)}</strong>`
  );
}

function enhanceSystemBackupReminder() {
  const lastBackupMs = Number(state?.system?.lastBackupAt || 0);
  const days = lastBackupMs > 0 ? Math.floor((Date.now() - lastBackupMs) / (24 * 60 * 60 * 1000)) : null;
  if (days === null || days >= 30) {
    ensureEnhancementBanner(
      'systemBackupReminder',
      days === null
        ? 'Pengingat: disarankan membuat <strong>Backup Lokal</strong> berkala agar data desa aman.'
        : `Pengingat: backup terakhir sudah <strong>${days} hari lalu</strong>. Sebaiknya buat backup baru.`,
      true
    );
  }
}

function enhanceApbDeficitWarning() {
  const calc = state?.apbdesa?.calculated || {};
  const surplus = Number(calc.surplusDeficit || 0);
  if (surplus < 0) {
    ensureEnhancementBanner(
      'apbDeficitBanner',
      `Perhatian: APBDesa saat ini <strong>DEFISIT ${esc(formatRp(Math.abs(surplus)))}</strong> (Total Belanja melebihi Total Pendapatan).`,
      true
    );
  } else {
    $('apbDeficitBanner')?.remove();
  }
}

function ensureMenuSearchBox() {
  const sidebar = $('sidebar');
  const menuList = $('menuList');
  if (!sidebar || !menuList || $('menuSearchInput')) return;
  const wrap = document.createElement('div');
  wrap.className = 'menu-search-wrap';
  wrap.innerHTML = `<input id="menuSearchInput" class="menu-search-input" type="search" placeholder="Cari menu (apb, bmkg, qr...)" aria-label="Cari menu dashboard">`;
  sidebar.insertBefore(wrap, menuList);
  const input = $('menuSearchInput');
  input?.addEventListener('input', () => {
    const q = String(input.value || '').trim().toLowerCase();
    document.querySelectorAll('#menuList .menu-section').forEach(section => {
      let visibleCount = 0;
      section.querySelectorAll('.menu-btn').forEach(btn => {
        const match = !q || String(btn.textContent || '').toLowerCase().includes(q);
        btn.style.display = match ? '' : 'none';
        if (match) visibleCount += 1;
      });
      section.style.display = visibleCount > 0 ? '' : 'none';
    });
  });
}

function applyMenuEnhancements(menuName) {
  try {
    ensureMenuSearchBox();
    if (menuName === 'Profil Wilayah' || menuName === 'Profil Desa / Kelurahan') enhanceProfileCompleteness();
    if (menuName === 'APBDesa') enhanceApbDeficitWarning();
    if (menuName === 'Berita Desa') enhanceContentCounters(90, 260);
    if (menuName === 'Pengumuman') enhanceContentCounters(80, 220);
    if (menuName === 'Kontak & Running Text' || menuName === 'Kontak Kami') enhanceContactQrPreview();
    if (menuName === 'Kontak & Running Text' || menuName === 'Running Text / Footer') enhanceRunningTextPresets();
    if (menuName === 'BMKG Cuaca & Gempa') enhanceBmkgSummaryBanner();
    if (menuName === 'Sistem & Update' || menuName === 'Sistem') enhanceSystemBackupReminder();
  } catch (error) {
    console.warn('Menu enhancement skipped:', menuName, error?.message || error);
  }
}
