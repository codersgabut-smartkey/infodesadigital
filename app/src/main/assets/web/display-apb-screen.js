var apbTypewriterState = {};
var apbTypewriterTimer = null;
var apbPercentState = {};
var apbPercentRaf = null;
var apbDonutState = null;
var apbDonutRaf = null;
var lastExpenseRenderKey = '';
var lastExpenseDataKey = '';
var lastExpenseSlideKey = '';
var lastApbDonutTotalKey = '';

function resetApbRenderCaches() {
  lastExpenseRenderKey = '';
  lastExpenseDataKey = '';
  lastExpenseSlideKey = '';
  lastApbDonutTotalKey = '';
  apbTypewriterState = {};
  apbPercentState = {};
  apbDonutState = null;
}


/* BMKG: display hanya merender cache dari backend lokal. Fetch langsung ke internet sengaja dimatikan agar ADM4 satu sumber dari dashboard dan layar tetap stabil saat offline. */

function $(id) { return document.getElementById(id); }
function esc(value) { return String(value ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function formatRp(value) { return 'Rp. ' + rupiah.format(Number(value || 0)); }
function two(value) { return String(value).padStart(2, '0'); }
function numVal(value) { return Number(String(value ?? '').replace(/[^0-9-]/g, '')) || 0; }
function clamp01(value) { return Math.max(0, Math.min(1, Number(value || 0))); }
function easeOutQuart(value) { const t = clamp01(value); return 1 - Math.pow(1 - t, 4); }
function easeInOutCubic(value) { const t = clamp01(value); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

function motionMode() {
  const mode = String(state?.display?.motionMode || 'normal').trim().toLowerCase();
  return ['normal', 'lite', 'off'].includes(mode) ? mode : 'normal';
}

function isMotionOff() {
  return motionMode() === 'off' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function isMotionLite() {
  return motionMode() === 'lite';
}

function applyMotionMode(data) {
  const mode = String(data?.display?.motionMode || 'normal').trim().toLowerCase();
  document.body.classList.remove('motion-normal', 'motion-lite', 'motion-off');
  document.body.classList.add(['normal', 'lite', 'off'].includes(mode) ? `motion-${mode}` : 'motion-normal');
}



function startApbTypewriterTimer() {
  if (apbTypewriterTimer) return;
  apbTypewriterTimer = setInterval(tickApbTypewriterNumbers, 80);
}

function apbTypewriterPrefix(target) {
  return target.startsWith('Rp. ') ? 'Rp. ' : '';
}

function setApbTypewriterNumber(id, targetText, options = {}) {
  const element = $(id);
  if (!element) return;
  const target = String(targetText || 'Rp. 0');
  if (isMotionOff() || isMotionLite()) {
    delete apbTypewriterState[id];
    element.textContent = target;
    return;
  }
  const prefix = apbTypewriterPrefix(target);
  const restart = options.restart === true;
  element.classList.add('typewriter-number');
  element.dataset.typewriterTarget = target;

  const current = apbTypewriterState[id];
  if (!restart && current && current.target === target) {
    const minIndex = prefix.length || 1;
    const safeIndex = Math.max(minIndex, Math.min(target.length, current.index || minIndex));
    element.textContent = current.phase === 'hold' ? target : target.slice(0, safeIndex);
    startApbTypewriterTimer();
    return;
  }

  apbTypewriterState[id] = {
    target,
    prefix,
    index: prefix.length,
    phase: 'typing',
    holdUntil: 0
  };
  element.textContent = prefix || target.slice(0, 1);
  startApbTypewriterTimer();
}

function tickApbTypewriterNumbers() {
  const now = Date.now();
  Object.keys(apbTypewriterState).forEach(id => {
    const item = apbTypewriterState[id];
    const element = $(id);
    if (!item || !element) return;
    const target = item.target || 'Rp. 0';
    const prefix = item.prefix || apbTypewriterPrefix(target);

    if (item.phase === 'hold') {
      if (isMotionLite()) return;
      if (now < item.holdUntil) return;
      item.phase = 'reset';
    }

    if (item.phase === 'reset') {
      item.index = prefix.length;
      element.textContent = prefix || target.slice(0, 1);
      item.phase = 'typing';
      return;
    }

    item.index = Math.min(target.length, item.index + (isMotionLite() ? 2 : 1));
    element.textContent = target.slice(0, item.index);

    if (item.index >= target.length) {
      element.textContent = target;
      item.phase = 'hold';
      item.holdUntil = now + (isMotionLite() ? 6000 : 1800);
    }
  });
}

function startApbPercentTimer() {
  if (apbPercentRaf) return;
  apbPercentRaf = requestAnimationFrame(tickApbPercentCounters);
}

function setApbPercentCounter(id, targetPercent, options = {}) {
  const element = $(id);
  if (!element) return;
  const target = Math.max(0, Math.min(100, Number(targetPercent || 0)));
  if (isMotionOff() || isMotionLite()) {
    delete apbPercentState[id];
    element.textContent = Math.round(target) + '%';
    return;
  }
  const restart = options.restart === true;
  element.classList.add('counting-percent');
  element.dataset.percentTarget = String(target);

  const current = apbPercentState[id];
  if (!restart && current && current.target === target) {
    element.textContent = Math.round(current.value ?? 0) + '%';
    startApbPercentTimer();
    return;
  }

  apbPercentState[id] = {
    target,
    value: 0,
    startAt: Date.now(),
    duration: isMotionLite() ? Math.max(650, Math.min(1400, 650 + target * 6)) : Math.max(1100, Math.min(2400, 1100 + target * 11)),
    phase: 'counting',
    holdUntil: 0,
    rewindStartAt: 0,
    rewindDuration: 520
  };
  element.textContent = '0%';
  startApbPercentTimer();
}

function tickApbPercentCounters() {
  apbPercentRaf = null;
  const now = Date.now();
  let active = false;
  Object.keys(apbPercentState).forEach(id => {
    const item = apbPercentState[id];
    const element = $(id);
    if (!item || !element) {
      delete apbPercentState[id];
      return;
    }

    active = true;
    if (item.phase === 'hold') {
      element.textContent = Math.round(item.target) + '%';
      if (isMotionLite()) return;
      if (now < item.holdUntil) return;
      item.phase = 'reset';
    }

    if (item.phase === 'reset') {
      item.value = 0;
      item.startAt = now;
      item.phase = 'counting';
      element.textContent = '0%';
      return;
    }

    const elapsed = now - item.startAt;
    const progress = clamp01(elapsed / item.duration);
    const eased = easeOutQuart(progress);
    item.value = item.target * eased;
    element.textContent = Math.round(item.value) + '%';

    if (progress >= 1) {
      item.value = item.target;
      item.phase = 'hold';
      item.holdUntil = now + 2200;
      element.textContent = Math.round(item.target) + '%';
    }
  });

  if (active) apbPercentRaf = requestAnimationFrame(tickApbPercentCounters);
}


function startApbDonutTimer() {
  if (apbDonutRaf) return;
  apbDonutRaf = requestAnimationFrame(tickApbDonutProgress);
}

function apbDonutGradient(value, fallbackColor, segments = []) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  const maxDeg = pct * 3.6;
  const usableSegments = (Array.isArray(segments) ? segments : [])
    .map(item => ({
      color: item.color || fallbackColor || '#d00000',
      percent: Math.max(0, Number(item.percent || 0))
    }))
    .filter(item => item.percent > 0);

  if (!usableSegments.length) {
    const deg = maxDeg;
    return `conic-gradient(${fallbackColor || '#d00000'} 0deg ${deg}deg, #ececec ${deg}deg 360deg)`;
  }

  const stops = [];
  let cursor = 0;
  let remaining = maxDeg;
  usableSegments.forEach(item => {
    if (remaining <= 0) return;
    const segmentDeg = item.percent * 3.6;
    const visibleDeg = Math.min(segmentDeg, remaining);
    const end = cursor + visibleDeg;
    if (end > cursor) stops.push(`${item.color} ${cursor.toFixed(2)}deg ${end.toFixed(2)}deg`);
    cursor = end;
    remaining -= visibleDeg;
  });

  if (cursor < 360) stops.push(`#ececec ${cursor.toFixed(2)}deg 360deg`);
  return `conic-gradient(${stops.join(', ')})`;
}

function paintApbDonut(value, color, segments = []) {
  const donut = $('donut');
  if (!donut) return;
  donut.style.background = apbDonutGradient(value, color, segments);
}

function setApbDonutProgress(targetPercent, color, options = {}) {
  const donut = $('donut');
  if (!donut) return;
  const target = Math.max(0, Math.min(100, Number(targetPercent || 0)));
  const fillColor = color || '#d00000';
  const segments = Array.isArray(options.segments) ? options.segments : [];
  if (isMotionOff() || isMotionLite()) {
    apbDonutState = null;
    paintApbDonut(target, fillColor, segments);
    return;
  }
  const segmentsKey = JSON.stringify(segments.map(item => [item.color || '', Math.round(Number(item.percent || 0) * 1000) / 1000]));
  const restart = options.restart === true;

  if (!restart && apbDonutState && apbDonutState.target === target && apbDonutState.color === fillColor && apbDonutState.segmentsKey === segmentsKey) {
    startApbDonutTimer();
    return;
  }

  apbDonutState = {
    target,
    color: fillColor,
    segments,
    segmentsKey,
    value: 0,
    startAt: Date.now(),
    duration: isMotionLite() ? Math.max(700, Math.min(1500, 700 + target * 6)) : Math.max(1300, Math.min(2600, 1300 + target * 12)),
    phase: 'counting',
    holdUntil: 0,
    rewindStartAt: 0,
    rewindDuration: 520
  };
  paintApbDonut(0, fillColor, segments);
  startApbDonutTimer();
}

function tickApbDonutProgress() {
  apbDonutRaf = null;
  if (!apbDonutState) return;

  const now = Date.now();
  const item = apbDonutState;

  if (item.phase === 'hold') {
    paintApbDonut(item.target, item.color, item.segments);
    if (isMotionLite()) return;
    if (now < item.holdUntil) {
      apbDonutRaf = requestAnimationFrame(tickApbDonutProgress);
      return;
    }
    item.phase = 'rewind';
    item.rewindStartAt = now;
  }

  if (item.phase === 'rewind') {
    const progress = clamp01((now - item.rewindStartAt) / item.rewindDuration);
    const eased = easeInOutCubic(progress);
    item.value = item.target * (1 - eased);
    paintApbDonut(item.value, item.color, item.segments);
    if (progress < 1) {
      apbDonutRaf = requestAnimationFrame(tickApbDonutProgress);
      return;
    }
    item.value = 0;
    item.startAt = now;
    item.phase = 'counting';
    paintApbDonut(0, item.color, item.segments);
  }

  const elapsed = now - item.startAt;
  const progress = clamp01(elapsed / item.duration);
  const eased = easeOutQuart(progress);
  item.value = item.target * eased;
  paintApbDonut(item.value, item.color, item.segments);

  if (progress >= 1) {
    item.value = item.target;
    item.phase = 'hold';
    item.holdUntil = now + 2400;
    paintApbDonut(item.target, item.color, item.segments);
  }

  apbDonutRaf = requestAnimationFrame(tickApbDonutProgress);
}


function buildApbDonutSegments(expenses, calc) {
  const totalExpense = Math.max(0, Number(calc.totalExpense || 0));
  const totalPercent = Math.max(0, Math.min(100, Number(calc.percentTotal || 0)));
  if (!Array.isArray(expenses) || totalExpense <= 0 || totalPercent <= 0) return [];
  return expenses
    .map((item, index) => ({
      color: colors[index % colors.length],
      percent: totalPercent * (numVal(item.amount) / totalExpense)
    }))
    .filter(item => item.percent > 0);
}

function renderApb(apb) {
  const calc = calculateApbLocal(apb);
  const expenses = apb.expenses || [];
  $('apbYear').textContent = apb.year ? ' ' + apb.year : '';
  $('donutYear').textContent = apb.year || '';
  setApbTypewriterNumber('totalIncome', formatRp(calc.totalIncome));
  setApbTypewriterNumber('totalExpense', formatRp(calc.totalExpense));
  $('apbSource').textContent = 'Sumber: ' + (apb.source || '-');

  const donutSegments = buildApbDonutSegments(expenses, calc);
  const donutTotalColor = colors[0] || '#d00000';
  const donutTotalKey = `${calc.totalIncome}|${calc.totalExpense}|${calc.percentTotal}|${JSON.stringify(donutSegments.map(item => [item.color, Math.round(item.percent * 1000) / 1000]))}`;
  const donutTotalChanged = donutTotalKey !== lastApbDonutTotalKey;
  lastApbDonutTotalKey = donutTotalKey;
  setApbDonutProgress(calc.percentTotal, donutTotalColor, { restart: donutTotalChanged, segments: donutSegments });
  setApbPercentCounter('donutCenterPercent', calc.percentTotal, { restart: donutTotalChanged });

  const shownExpenses = expenses
    .filter(item => item && (item.category || numVal(item.amount) || Number(item.percent || 0)))
    .slice(0, 6);
  const expenseDataKey = JSON.stringify(shownExpenses.map(item => [item.category || '', numVal(item.amount), Number(item.percent || 0)]));

  if (!shownExpenses.length) {
    if (lastExpenseRenderKey !== 'empty') {
      lastExpenseRenderKey = 'empty';
      lastExpenseDataKey = '';
      lastExpenseSlideKey = '';
      Object.keys(apbTypewriterState).filter(key => key.startsWith('expenseRp')).forEach(key => delete apbTypewriterState[key]);
      Object.keys(apbPercentState).filter(key => key.startsWith('expensePercent')).forEach(key => delete apbPercentState[key]);
      $('expenseList').innerHTML = '<div class="expense-empty">Belum ada rincian belanja.</div>';
    }
    return;
  }

  const activeIndex = slideIndexFor(shownExpenses, Math.floor(slideIntervalMs() / 3));
  const activeItem = shownExpenses[activeIndex] || shownExpenses[0];
  const expenseSlideKey = `${expenseDataKey}|${activeIndex}`;
  const expenseChanged = expenseDataKey !== lastExpenseDataKey;
  const slideChanged = expenseSlideKey !== lastExpenseSlideKey;

  const activeColor = colors[activeIndex % colors.length];

  if (slideChanged) {
    lastExpenseDataKey = expenseDataKey;
    lastExpenseSlideKey = expenseSlideKey;
    lastExpenseRenderKey = expenseSlideKey;
    Object.keys(apbTypewriterState).filter(key => key.startsWith('expenseRp')).forEach(key => delete apbTypewriterState[key]);
    Object.keys(apbPercentState).filter(key => key.startsWith('expensePercent')).forEach(key => delete apbPercentState[key]);
    $('expenseList').innerHTML = `
      <div class="expense-slide-card">
        <div class="expense-slide-head">
          <span class="expense-dot" style="background:${activeColor}"></span>
          <span class="expense-counter">KEGIATAN ${activeIndex + 1}/${shownExpenses.length}</span>
        </div>
        <div class="expense-slide-name">${esc(activeItem.category || '-')}</div>
        <div class="expense-slide-values">
          <span id="expenseRpActive" class="expense-rp expense-rp-large">Rp. </span>
          <span id="expensePercentActive" class="expense-percent expense-percent-large">0%</span>
        </div>
      </div>`;
  }

  setApbTypewriterNumber('expenseRpActive', formatRp(activeItem.amount), { restart: slideChanged || expenseChanged });
  setApbPercentCounter('expensePercentActive', Number(activeItem.percent || 0), { restart: slideChanged || expenseChanged });
}

function calculateApbLocal(apb) {
  const incomes = apb.incomes || [];
  const expenses = apb.expenses || [];
  const totalIncome = incomes.reduce((sum, item) => sum + numVal(item.amount), 0);
  const totalExpense = expenses.reduce((sum, item) => sum + numVal(item.amount), 0);
  let used = 0;
  expenses.forEach((item, index) => {
    if (totalExpense <= 0) {
      item.percent = 0;
      return;
    }
    const remaining = Math.max(0, 100 - used);
    const raw = Math.round(numVal(item.amount) / totalExpense * 100);
    const percent = index === expenses.length - 1 ? remaining : Math.min(remaining, Math.max(0, raw));
    item.percent = percent;
    used += percent;
  });
  const percentTotal = totalIncome > 0
    ? Math.max(0, Math.min(100, Math.round(totalExpense / totalIncome * 100)))
    : (totalExpense > 0 ? 100 : 0);
  return { totalIncome, totalExpense, surplusDeficit: totalIncome - totalExpense, percentTotal };
}


