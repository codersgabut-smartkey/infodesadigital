/* Dashboard JWS Masjid broadcast module. */

function buildJwsBroadcastPayload(active = true) {
  const title = val('jwsBroadcastTitle') || 'PENGUMUMAN DESA';
  const message = val('jwsBroadcastMessage');
  const targetsText = normalizeBroadcastTargetsInput(val('jwsBroadcastTargets'));
  const targets = targetsText.toUpperCase() === 'ALL'
    ? ['ALL']
    : targetsText.split(/[;,\n]+/).map(x => x.trim()).filter(Boolean);
  const duration = Math.max(10, Math.min(300, intVal('jwsBroadcastDurationSeconds') || 45));
  const expiresAt = dateTimeLocalToIso(val('jwsBroadcastExpiresAt')) || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  return {
    url: val('jwsBroadcastUrl'),
    token: val('jwsBroadcastToken'),
    active: active === true,
    id: active ? `desa-${Date.now()}` : `off-${Date.now()}`,
    title,
    message: active ? message : '',
    footer: broadcastFooterFromProfile(),
    leaderName: broadcastLeaderFromProfile().name,
    leaderTitle: broadcastLeaderFromProfile().title,
    kepalaDesa: broadcastLeaderFromProfile().name,
    namaKades: broadcastLeaderFromProfile().name,
    pimpinan: broadcastLeaderFromProfile().name,
    jabatanPimpinan: broadcastLeaderFromProfile().title,
    level: ['info', 'important', 'urgent'].includes(val('jwsBroadcastLevel')) ? val('jwsBroadcastLevel') : 'important',
    targets,
    startsAt: dateTimeLocalToIso(val('jwsBroadcastStartsAt')),
    expiresAt,
    durationSeconds: duration,
    imageUrl: active ? jwsBroadcastEffectiveImageUrl() : ''
  };
}

function updateJwsYtPreview() {
  const url = val('jwsYouTubeUrlInput')?.trim() || '';
  const ytId = extractYouTubeVideoId(url);
  const container = $('jwsYtPreviewBox');
  if (!container) return;
  if (ytId) {
    container.innerHTML = `
      <div style="margin-top: 10px; padding: 10px 12px; background: #0f172a; border-radius: 8px; color: #fff; display: flex; align-items: center; gap: 12px; border: 1px solid #1e293b;">
        <img src="https://img.youtube.com/vi/${ytId}/mqdefault.jpg" style="width: 100px; height: 56px; object-fit: cover; border-radius: 6px; border: 1px solid #334155; flex-shrink: 0;" alt="YouTube Preview" onerror="this.style.display='none'">
        <div style="flex: 1; min-width: 0;">
          <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #ef4444; display: flex; align-items: center; gap: 4px;">
            <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #ef4444;"></span> Live Preview YouTube
          </div>
          <div style="font-size: 12px; font-weight: 600; color: #f8fafc; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 2px;">ID Video: <code style="background: #1e293b; padding: 2px 6px; border-radius: 4px; color: #38bdf8;">${esc(ytId)}</code></div>
          <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener" style="font-size: 11px; color: #60a5fa; text-decoration: none; display: inline-block; margin-top: 2px;">Buka Video di YouTube ↗</a>
        </div>
      </div>
    `;
  } else if (url) {
    container.innerHTML = `<div style="margin-top: 8px; font-size: 12px; color: #dc2626; background: #fef2f2; padding: 6px 10px; border-radius: 6px; border: 1px solid #fecaca; display: flex; align-items: center; gap: 6px;"><span>⚠️</span> Format link YouTube kurang sesuai (contoh: https://www.youtube.com/watch?v=XXXXXXXXXXX)</div>`;
  } else {
    container.innerHTML = '';
  }
}

function renderJwsBroadcast() {
  const x = state.jwsBroadcast || {};
  if (!x.mode) x.mode = 'single';
  if (x.mode === 'single' && x.targets === 'ALL') x.targets = '';
  if (x.mode === 'all') x.targets = 'ALL';
  if (!x.youtubeUrl) x.youtubeUrl = '';
  if (!Number.isFinite(Number(x.popupDelay))) x.popupDelay = 60;
  if (!Array.isArray(x.timeRanges)) {
    x.timeRanges = [
      { startTime: '04:30', endTime: '06:00' },
      { startTime: '11:30', endTime: '13:00' }
    ];
  }
  if (!Array.isArray(x.devices)) {
    x.devices = [{ masjidId: 'masjid_sukajaya', statusText: 'Belum Dicek', connected: false }];
  }

  const ytId = extractYouTubeVideoId(x.youtubeUrl);
  const ytPreviewHtml = ytId ? `
    <div style="margin-top: 10px; padding: 10px 12px; background: #0f172a; border-radius: 8px; color: #fff; display: flex; align-items: center; gap: 12px; border: 1px solid #1e293b;">
      <img src="https://img.youtube.com/vi/${ytId}/mqdefault.jpg" style="width: 100px; height: 56px; object-fit: cover; border-radius: 6px; border: 1px solid #334155; flex-shrink: 0;" alt="YouTube Preview" onerror="this.style.display='none'">
      <div style="flex: 1; min-width: 0;">
        <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #ef4444; display: flex; align-items: center; gap: 4px;">
          <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #ef4444;"></span> Live Preview YouTube
        </div>
        <div style="font-size: 12px; font-weight: 600; color: #f8fafc; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 2px;">ID Video: <code style="background: #1e293b; padding: 2px 6px; border-radius: 4px; color: #38bdf8;">${esc(ytId)}</code></div>
        <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener" style="font-size: 11px; color: #60a5fa; text-decoration: none; display: inline-block; margin-top: 2px;">Buka Video di YouTube ↗</a>
      </div>
    </div>
  ` : (x.youtubeUrl ? `<div style="margin-top: 8px; font-size: 12px; color: #dc2626; background: #fef2f2; padding: 6px 10px; border-radius: 6px; border: 1px solid #fecaca; display: flex; align-items: center; gap: 6px;"><span>⚠️</span> Format link YouTube kurang sesuai (contoh: https://www.youtube.com/watch?v=XXXXXXXXXXX)</div>` : '');

  const devicesHtml = x.devices.map((dev, idx) => {
    let statusBg = '#f3f4f6';
    let statusColor = '#4b5563';
    let statusDot = '⚪';
    if (dev.statusText === 'Memeriksa...') {
      statusBg = '#dbeafe';
      statusColor = '#1d4ed8';
      statusDot = '⏳';
    } else if (dev.connected) {
      statusBg = '#d1fae5';
      statusColor = '#047857';
      statusDot = '🟢';
    } else if (dev.statusText.includes('Tidak') || dev.statusText.includes('Offline') || dev.statusText.includes('Gagal')) {
      statusBg = '#fee2e2';
      statusColor = '#b91c1c';
      statusDot = '🔴';
    }

    return `
      <div class="jws-device-row" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; margin-bottom: 6px;" data-index="${idx}">
        <span style="font-weight: 700; font-size: 12px; color: var(--text-muted, #6b7280); min-width: 22px; text-align: center;">#${idx + 1}</span>
        <div style="flex: 1; min-width: 0;">
          <input type="text" class="jws-device-id" value="${esc(dev.masjidId || '')}" placeholder="cth: masjid_sukajaya" oninput="syncJwsBroadcastFromUI()" style="width: 100%; height: 34px; font-size: 12px; font-weight: 600; font-family: monospace; padding: 2px 8px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
        </div>
        <span style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 12px; background: ${statusBg}; color: ${statusColor}; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px;">
          ${statusDot} ${esc(dev.statusText || 'Belum Dicek')}
        </span>
        <button type="button" class="secondary" onclick="checkJwsDeviceConnection(${idx})" style="height: 34px; padding: 0 10px; font-size: 11px; font-weight: 600; border-radius: 4px; white-space: nowrap;" title="Cek status koneksi">Cek</button>
        <button type="button" class="secondary" onclick="removeJwsDevice(${idx})" style="height: 34px; padding: 0 8px; font-size: 11px; font-weight: 600; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Perangkat">✕</button>
      </div>
    `;
  }).join('');

  const timeRangesHtml = x.timeRanges.map((tr, idx) => `
    <div class="jws-timerange-row" style="display: flex; align-items: center; gap: 6px; padding: 6px 10px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px;" data-index="${idx}">
      <span style="font-weight: 600; font-size: 11px; color: var(--text-muted, #6b7280); min-width: 42px;">Sesi ${idx + 1}</span>
      <div style="display: flex; align-items: center; gap: 4px; flex: 1;">
        <input type="text" class="jws-start-time" value="${esc(tr.startTime || '')}" placeholder="04:30" oninput="syncJwsBroadcastFromUI()" style="width: 68px; text-align: center; height: 34px; font-size: 12px; font-weight: 600; padding: 2px 4px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
        <span style="font-size: 11px; color: var(--text-muted, #9ca3af); font-weight: 700;">s/d</span>
        <input type="text" class="jws-end-time" value="${esc(tr.endTime || '')}" placeholder="06:00" oninput="syncJwsBroadcastFromUI()" style="width: 68px; text-align: center; height: 34px; font-size: 12px; font-weight: 600; padding: 2px 4px; border-radius: 4px; border: 1px solid var(--border-color, #d1d5db);">
      </div>
      <button type="button" class="secondary" onclick="removeJwsTimeRange(${idx})" style="height: 34px; padding: 0 8px; font-size: 11px; border-radius: 4px; background: #fee2e2; color: #991b1b; border-color: #f87171;" title="Hapus Sesi Jam">✕</button>
    </div>
  `).join('');

  return panel('Admin JWS YouTube & Pengaturan JWS', 'Kelola perangkat JWS masjid, video YouTube, jeda popup, dan jadwal operasional secara terpusat & real-time.', `
    <!-- Perangkat JWS Card Section -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
        <div>
          <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 14px;">📡</span> Perangkat JWS Masjid (${x.devices.length})
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">ID Perangkat masjid penerima broadcast video & jadwal.</div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button type="button" class="secondary" onclick="fetchFirebaseJwsDevices()" style="height: 30px; padding: 0 8px; font-size: 11px; font-weight: 600;">🔄 Sync Firebase</button>
          <button type="button" class="secondary" onclick="addJwsDevice()" style="height: 30px; padding: 0 8px; font-size: 11px; font-weight: 600;">+ Perangkat</button>
        </div>
      </div>
      <div id="jwsDevicesContainer">
        ${devicesHtml}
      </div>
    </div>

    <!-- YouTube & Delay Config Card Section -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
      <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 14px;">🎬</span> Konten Video YouTube & Jeda Popup
      </div>
      <div class="grid two compact-grid" style="gap: 10px;">
        <div class="field" style="margin: 0;">
          <label for="jwsYouTubeUrlInput" style="font-size: 11px; font-weight: 600;">Link Video YouTube</label>
          <input id="jwsYouTubeUrlInput" type="url" value="${esc(x.youtubeUrl || '')}" placeholder="https://www.youtube.com/watch?v=..." oninput="syncJwsBroadcastFromUI(); updateJwsYtPreview();" style="height: 36px; font-size: 12px;">
        </div>
        <div class="field" style="margin: 0;">
          <label for="jwsPopupDelayInput" style="font-size: 11px; font-weight: 600;">Jeda Popup Penayangan (detik)</label>
          <div style="display: flex; align-items: center; gap: 6px;">
            <input id="jwsPopupDelayInput" type="number" min="0" max="86400" value="${esc(x.popupDelay)}" oninput="syncJwsBroadcastFromUI()" style="height: 36px; font-size: 12px; font-weight: 600; flex: 1;">
            <span style="font-size: 11px; font-weight: 600; color: var(--text-muted, #6b7280); background: var(--bg-secondary, #f3f4f6); padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border-color, #e5e7eb);">Detik</span>
          </div>
        </div>
      </div>
      <div id="jwsYtPreviewBox">
        ${ytPreviewHtml}
      </div>
    </div>

    <!-- Operating Hours Card Section -->
    <div style="background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 8px; padding: 12px; margin-bottom: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
        <div>
          <div style="font-weight: 700; font-size: 13px; color: var(--text-main, #111827); display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 14px;">⏰</span> Jadwal Operasional Penayangan JWS
          </div>
          <div style="font-size: 11px; color: var(--text-muted, #6b7280);">Waktu aktif penayangan JWS secara otomatis.</div>
        </div>
        <button type="button" class="secondary" onclick="addJwsTimeRange()" style="height: 30px; padding: 0 8px; font-size: 11px; font-weight: 600;">+ Tambah Jam</button>
      </div>
      <div id="jwsTimeRangesContainer" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px;">
        ${timeRangesHtml}
      </div>
    </div>

    <!-- Main Submit Action -->
    <div style="margin-top: 8px;">
      <button type="button" class="primary" onclick="sendJwsYouTubeFirestore()" style="width: 100%; height: 42px; font-size: 13px; font-weight: 700; display: flex; justify-content: center; align-items: center; gap: 8px; border-radius: 6px; background: linear-gradient(135deg, #2563eb, #1d4ed8); box-shadow: 0 2px 4px rgba(37,99,235,0.25);">
        🚀 Tayangkan & Simpan di Perangkat JWS
      </button>
    </div>
  `);
}

function collectJwsDevices() {
  const rows = document.querySelectorAll('.jws-device-row');
  const list = [];
  const oldDevices = state.jwsBroadcast?.devices || [];
  rows.forEach((row, i) => {
    const id = row.querySelector('.jws-device-id')?.value.trim() || '';
    const oldDev = oldDevices[i] || {};
    list.push({
      masjidId: id,
      statusText: oldDev.statusText || 'Belum Dicek',
      connected: !!oldDev.connected
    });
  });
  return list.length > 0 ? list : [{ masjidId: '', statusText: 'Belum Dicek', connected: false }];
}

function collectJwsTimeRanges() {
  const rows = document.querySelectorAll('.jws-timerange-row');
  const list = [];
  rows.forEach(row => {
    const start = row.querySelector('.jws-start-time')?.value.trim() || '';
    const end = row.querySelector('.jws-end-time')?.value.trim() || '';
    if (start || end) {
      list.push({ startTime: start, endTime: end });
    }
  });
  return list.length > 0 ? list : [{ startTime: '04:30', endTime: '06:00' }];
}

function addJwsTimeRange() {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.timeRanges = state.jwsBroadcast.timeRanges || [];
  state.jwsBroadcast.timeRanges.push({ startTime: '12:00', endTime: '13:00' });
  renderContent();
}

function removeJwsTimeRange(idx) {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.timeRanges = state.jwsBroadcast.timeRanges || [];
  if (state.jwsBroadcast.timeRanges.length > 1) {
    state.jwsBroadcast.timeRanges.splice(idx, 1);
    renderContent();
  } else {
    toast('Minimal harus ada 1 rentang waktu!');
  }
}

function syncJwsBroadcastFromUI() {
  state.jwsBroadcast = state.jwsBroadcast || {};
  state.jwsBroadcast.devices = collectJwsDevices();
  state.jwsBroadcast.targets = state.jwsBroadcast.devices.map(d => d.masjidId).join(', ');
  state.jwsBroadcast.youtubeUrl = val('jwsYouTubeUrlInput').trim();
  state.jwsBroadcast.popupDelay = intVal('jwsPopupDelayInput') || 60;
  state.jwsBroadcast.timeRanges = collectJwsTimeRanges();
}

function addJwsDevice() {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.devices = state.jwsBroadcast.devices || [];
  state.jwsBroadcast.devices.push({ masjidId: '', statusText: 'Belum Dicek', connected: false });
  renderContent();
}

function removeJwsDevice(idx) {
  syncJwsBroadcastFromUI();
  state.jwsBroadcast.devices = state.jwsBroadcast.devices || [];
  if (state.jwsBroadcast.devices.length > 1) {
    state.jwsBroadcast.devices.splice(idx, 1);
    renderContent();
  } else {
    toast('Minimal harus ada 1 perangkat JWS!');
  }
}

async function autoCheckAllJwsDevices() {
  const devices = state.jwsBroadcast?.devices || [];
  let updated = false;
  for (let i = 0; i < devices.length; i++) {
    const dev = devices[i];
    if (dev.masjidId && dev.masjidId.trim() && dev.statusText === 'Belum Dicek') {
      try {
        const json = await api('/api/jws-check-status?id=' + encodeURIComponent(dev.masjidId.trim()));
        if (json && json.ok) {
          dev.connected = json.connected;
          dev.statusText = json.statusText || (json.connected ? 'Terhubung (Online)' : 'Tidak Terhubung (Offline)');
          updated = true;
        }
      } catch (_e) {
        dev.connected = false;
        dev.statusText = 'Tidak Terhubung (Offline)';
        updated = true;
      }
    }
  }
  if (updated && activeMenu === 'Broadcast Masjid') {
    // update status labels in DOM without full re-render if desired, or re-render
    renderContent();
  }
}

async function checkJwsDeviceConnection(idx) {
  syncJwsBroadcastFromUI();
  const dev = state.jwsBroadcast.devices[idx];
  if (!dev || !dev.masjidId.trim()) {
    toast('ID Masjid tidak boleh kosong!');
    return;
  }
  dev.statusText = 'Memeriksa...';
  renderContent();
  try {
    const json = await api('/api/jws-check-status?id=' + encodeURIComponent(dev.masjidId.trim()));
    if (json && json.ok) {
      dev.connected = json.connected;
      dev.statusText = json.statusText || (json.connected ? 'Terhubung (Online)' : 'Tidak Terhubung (Offline)');
    } else {
      dev.connected = false;
      dev.statusText = 'Tidak Terhubung (Offline)';
    }
  } catch (err) {
    dev.connected = false;
    dev.statusText = 'Offline / Gagal Dicek';
  }
  renderContent();
}

async function fetchFirebaseJwsDevices(silent = false) {
  try {
    const json = await api('/api/jws-list-devices');
    if (json && json.ok && Array.isArray(json.devices)) {
      if (json.devices.length > 0) {
        state.jwsBroadcast.devices = json.devices.map(d => ({
          masjidId: d.masjidId,
          statusText: 'Terhubung (Online)',
          connected: true
        }));
        renderContent();
        if (!silent) {
          toast(`Berhasil menyinkronkan ${json.devices.length} perangkat JWS dengan Firebase.`);
        }
      } else if (!silent) {
        toast('Belum ada perangkat JWS di koleksi jws Firebase.');
      }
    }
  } catch (err) {
    if (!silent) {
      toast('Gagal menyinkronkan dengan Firebase: ' + err.message);
    }
  }
}

async function sendJwsYouTubeFirestore() {
  syncJwsBroadcastFromUI();
  const x = state.jwsBroadcast;
  const youtubeUrl = x.youtubeUrl;
  const popupDelay = x.popupDelay;
  const timeRanges = x.timeRanges;
  const devices = x.devices || [];
  const targets = devices.map(d => d.masjidId.trim()).filter(Boolean).join(', ');

  if (!targets || !youtubeUrl) {
    toast('ID Masjid (minimal 1) dan Link YouTube wajib diisi!');
    return;
  }

  try {
    const json = await api('/api/jws-firestore-broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targets, youtubeUrl, popupDelay, timeRanges })
    });
    toast(json.message || 'Pengaturan & video berhasil dikirim ke perangkat JWS!');
    for (let i = 0; i < devices.length; i++) {
      if (devices[i].masjidId && devices[i].masjidId.trim()) {
        await checkJwsDeviceConnection(i);
      }
    }
  } catch (err) {
    toast('Gagal mengirim pengaturan: ' + err.message);
  }
}

