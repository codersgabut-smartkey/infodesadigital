function $(id) { return document.getElementById(id); }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function val(id) { return $(id)?.value ?? ''; }
function intVal(id) { return Number(String(val(id)).replace(/[^0-9-]/g, '')) || 0; }
function numVal(value) { return Number(String(value ?? '').replace(/[^0-9-]/g, '')) || 0; }
function normalizeAdm4Input(value) {
  const text = String(value || '').trim();
  if (!text || text === '0') return '0';
  const fromUrl = text.match(/[?&]adm4=([0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4})/i);
  if (fromUrl) return fromUrl[1];
  const code = text.match(/\b[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4}\b/);
  return code ? code[0] : text;
}
function isFilledAdm4(value) { return /^[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4}$/.test(String(value || '').trim()); }
function formatRp(value) {
  const n = Math.round(Number(value || 0));
  const sign = n < 0 ? '-' : '';
  return 'Rp. ' + sign + formatDigits(Math.abs(n).toString());
}
function formatDigits(digits) { return String(digits || '').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function formatMoneyInputValue(value) {
  const digits = String(value ?? '').replace(/[^0-9]/g, '');
  return digits ? formatDigits(digits) : '';
}
function pad2(value) { return String(value).padStart(2, '0'); }

