/* Shared utilities and motion helpers for Info Desa Digital display screens. */

function $(id) { return document.getElementById(id); }
function esc(value) { return String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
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
