/* Dynamic typography auto-fit for TV display (720p, 1080p, 4K, and long village names). */

function fitTextSingleLine(el, minPx, maxPx) {
  if (!el || !el.parentElement) return;
  const maxW = Math.max(40, el.clientWidth || el.parentElement.clientWidth || 0);
  if (!maxW) return;
  let size = maxPx;
  el.style.whiteSpace = 'nowrap';
  el.style.fontSize = `${size}px`;
  let guard = 0;
  while (size > minPx && el.scrollWidth > maxW + 1 && guard < 48) {
    size -= 1;
    el.style.fontSize = `${size}px`;
    guard += 1;
  }
}

function fitTextLines(el, minPx, maxPx, maxHeightPx) {
  if (!el || !el.parentElement) return;
  const maxW = Math.max(40, el.clientWidth || el.parentElement.clientWidth || 0);
  if (!maxW) return;
  let size = maxPx;
  el.style.whiteSpace = 'normal';
  el.style.fontSize = `${size}px`;
  let guard = 0;
  while (size > minPx && (el.scrollHeight > maxHeightPx + 1 || el.scrollWidth > maxW + 1) && guard < 48) {
    size -= 1;
    el.style.fontSize = `${size}px`;
    guard += 1;
  }
}

function fitHeaderTypography() {
  const village = $('villageName');
  const region = $('regionText');
  const slogan = $('sloganText');
  const weatherText = $('weatherText');

  if (village) {
    const textLen = String(village.textContent || '').trim().length;
    if (textLen <= 18) {
      fitTextSingleLine(village, 34, 68);
    } else {
      fitTextLines(village, 28, 52, 92);
    }
  }
  if (region) fitTextLines(region, 14, 24, 52);
  if (slogan) fitTextLines(slogan, 13, 19, 44);
  if (weatherText) fitTextLines(weatherText, 13, 19, 54);
}

function fitDisplayTypography() {
  fitHeaderTypography();
  const totalIncome = $('totalIncome');
  const totalExpense = $('totalExpense');
  if (totalIncome) fitTextSingleLine(totalIncome, 18, 28);
  if (totalExpense) fitTextSingleLine(totalExpense, 18, 28);
}

function slideDotsHtml(total, activeIndex) {
  const count = Math.min(8, Math.max(0, Number(total) || 0));
  if (count <= 1) return '';
  const active = Math.max(0, Math.min(count - 1, Number(activeIndex) % count));
  let dots = '';
  for (let i = 0; i < count; i++) {
    dots += `<span class="slide-dot${i === active ? ' active' : ''}" aria-hidden="true"></span>`;
  }
  return `<span class="slide-dots">${dots}</span>`;
}

function updateNightDimMode(nowDate) {
  let overlay = document.getElementById('nightDimOverlay');
  if (!overlay) {
    const stage = document.getElementById('stage');
    if (!stage) return;
    overlay = document.createElement('div');
    overlay.id = 'nightDimOverlay';
    overlay.className = 'night-dim-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    stage.appendChild(overlay);
  }
  const hour = (nowDate || new Date()).getHours();
  const shouldDim = hour >= 21 || hour < 5;
  overlay.classList.toggle('is-active', shouldDim);
}

function renderConnectionStatusDot(isOnline, labelText) {
  const el = $('connectionStatus');
  if (!el) return;
  const label = String(labelText || (isOnline ? 'Online' : 'Offline / Cache')).trim();
  const cls = isOnline ? 'online' : 'offline';
  el.innerHTML = `<span class="conn-dot ${cls}" aria-hidden="true"></span><span>${esc(label)}</span>`;
}
