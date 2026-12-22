/* Display QR module - extracted from display-screen.js */
function renderQrCode(value, targetId = 'qrCanvas', options = {}) {
  const target = document.getElementById(targetId);
  if (!target) return;

  const text = String(value || '').trim() || 'Papan Informasi Desa';
  const cellSize = Number(options.cellSize || (targetId === 'ipQrCanvas' ? 8 : 6));
  const margin = Number(options.margin == null ? 4 : options.margin);
  const maxTextLength = Number(options.maxTextLength || 220);

  try {
    if (typeof qrcode !== 'function') {
      throw new Error('QR library lokal tidak tersedia');
    }

    if (targetId === 'qrCanvas' && text.length > maxTextLength) {
      throw new Error('Link Kanal Informasi terlalu panjang. Gunakan link pendek agar QR mudah discan.');
    }

    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();

    target.innerHTML = qr.createSvgTag({
      cellSize,
      margin
    });

    const svg = target.querySelector('svg');
    if (svg) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', targetId === 'ipQrCanvas' ? 'QR Code Dashboard Admin' : 'QR Code Kanal Informasi Desa');
      svg.setAttribute('focusable', 'false');
      svg.style.width = '100%';
      svg.style.height = '100%';
      svg.style.display = 'block';
      svg.style.shapeRendering = 'crispEdges';
    }
  } catch (error) {
    console.error('Gagal membuat QR Code lokal', error);
    const message = targetId === 'qrCanvas'
      ? 'QR terlalu padat. Pakai link kanal yang lebih pendek.'
      : 'QR gagal dibuat';
    target.innerHTML = '<div class="qr-error">' + esc(message) + '</div>';
  }
}

let initialIpQrShown = false;

function ensureInitialIpQrPopupOnStart() {
  if (initialIpQrShown) return;
  initialIpQrShown = true;
  setTimeout(() => {
    showIpQrPopup();
  }, 800);
}

function bindIpQrPopupTrigger() {
  const targets = [$('clockText'), document.querySelector('.clock-weather-card')].filter(Boolean);
  targets.forEach(target => {
    if (target.dataset.ipQrBound === '1') return;
    target.dataset.ipQrBound = '1';
    target.style.cursor = 'pointer';
    target.addEventListener('click', event => {
      event.preventDefault();
      showIpQrPopup();
    });
  });

  const closeBtn = $('ipQrClose');
  if (closeBtn && closeBtn.dataset.ipQrCloseBound !== '1') {
    closeBtn.dataset.ipQrCloseBound = '1';
    closeBtn.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      hideIpQrPopup();
    });
  }
}

async function showIpQrPopup() {
  const popup = $('ipQrPopup');
  if (!popup) return;
  const url = await getDashboardUrlForQr();
  $('ipQrUrl').textContent = url;
  renderStandaloneQrCode($('ipQrCanvas'), url);
  popup.hidden = false;
  requestAnimationFrame(() => popup.classList.add('is-visible'));
  if (ipQrPopupTimer) clearTimeout(ipQrPopupTimer);
  const showMs = Math.max(5000, Number(state?.display?.ipQrPopupMs || 30000));
  ipQrPopupTimer = setTimeout(hideIpQrPopup, showMs);
}

function hideIpQrPopup() {
  const popup = $('ipQrPopup');
  if (!popup) return;
  popup.classList.remove('is-visible');
  if (ipQrPopupTimer) clearTimeout(ipQrPopupTimer);
  ipQrPopupTimer = null;
  setTimeout(() => {
    if (!popup.classList.contains('is-visible')) popup.hidden = true;
  }, 480);
}
