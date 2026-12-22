/* Running text / marquee module for Info Desa Digital display screen. */

let runningTextRaf = null;
let runningTextState = null;

function stopRunningTextAnimation() {
  if (runningTextRaf) {
    cancelAnimationFrame(runningTextRaf);
    runningTextRaf = null;
  }
}

function syncRunningTextAnimation(forceRestart = false) {
  const ticker = $('runningText');
  const wrap = ticker?.parentElement;
  if (!ticker || !wrap) return;

  const text = String(ticker.textContent || '').trim();
  if (!text) {
    stopRunningTextAnimation();
    ticker.style.transform = 'translate3d(0px, -50%, 0)';
    return;
  }

  const wrapWidth = Math.max(1, Math.round(wrap.clientWidth || wrap.getBoundingClientRect().width || 1200));
  const textWidth = Math.max(1, Math.ceil(ticker.scrollWidth || ticker.getBoundingClientRect().width || wrapWidth));

  const edgeGap = 40;
  const startX = wrapWidth + edgeGap;
  const endX = -textWidth - edgeGap;

  const speedPxPerSec = Math.max(30, Math.min(140, 65 * (30 / runningTextSpeedSeconds())));

  if (forceRestart || !runningTextState || runningTextState.text !== text || runningTextState.startX !== startX || runningTextState.endX !== endX) {
    stopRunningTextAnimation();

    const initialX = (runningTextState && !forceRestart && runningTextState.text === text) ? runningTextState.x : startX;

    runningTextState = {
      ticker,
      text,
      startX,
      endX,
      x: initialX,
      speedPxPerMs: speedPxPerSec / 1000,
      lastTime: performance.now()
    };

    function tickMarquee(now) {
      if (!runningTextState) return;

      const dt = Math.max(0, Math.min(64, now - runningTextState.lastTime));
      runningTextState.lastTime = now;

      runningTextState.x -= runningTextState.speedPxPerMs * dt;

      if (runningTextState.x <= runningTextState.endX) {
        runningTextState.x = runningTextState.startX;
      }

      runningTextState.ticker.style.transform = `translate3d(${runningTextState.x.toFixed(2)}px, -50%, 0)`;

      runningTextRaf = requestAnimationFrame(tickMarquee);
    }

    runningTextState.lastTime = performance.now();
    runningTextRaf = requestAnimationFrame(tickMarquee);
  }
}

function scheduleRunningTextMeasure(forceRestart = false) {
  if (runningTextMetricTimer) window.clearTimeout(runningTextMetricTimer);
  runningTextMetricTimer = window.setTimeout(() => {
    window.requestAnimationFrame(() => syncRunningTextAnimation(forceRestart));
  }, 40);
}

function renderFooter(footer) {
  $('footerTitle').textContent = footer.title || 'INFORMASI';
  const list = Array.isArray(footer.runningTexts)
    ? footer.runningTexts.map(x => String(x || '').trim()).filter(Boolean)
    : [];
  const source = list.length ? list : String(footer.runningText || '').split('•').map(x => x.trim()).filter(Boolean);
  const visible = runningTextBatch(source);
  const text = visible.length ? visible.join('   •   ') : String(footer.runningText || '').trim();
  const speedSeconds = runningTextSpeedSeconds();
  const key = `${footer.title || 'INFORMASI'}|${text}|${speedSeconds}`;
  if (key === lastRunningTextRenderKey) {
    scheduleRunningTextMeasure(false);
    return;
  }
  lastRunningTextRenderKey = key;
  const ticker = $('runningText');
  if (ticker) {
    ticker.textContent = text ? '“   ' + text + '   ”' : '';
  }
  scheduleRunningTextMeasure(true);
}
