/* Display Contact module - extracted from display-screen.js */
function safeLocalImageUrl(url) {
  const text = String(url || '').trim();
  if (/^\/user-assets\/[A-Za-z0-9._-]+(\?v=\d+)?$/.test(text)) return text;
  if (/^\/assets\/[A-Za-z0-9._\/-]+$/.test(text)) return text;
  return '';
}

function contactValue(value) {
  const text = String(value || '').trim();
  return text || '-';
}

function contactIconPath(kind) {
  const map = {
    phone: '/assets/icons/contact-phone.webp',
    email: '/assets/icons/contact-email.webp',
    website: '/assets/icons/contact-website.webp',
    social: '/assets/icons/contact-social.webp'
  };
  return map[kind] || map.phone;
}

function contactItem(iconKind, label, value, extraClass) {
  const iconSrc = contactIconPath(iconKind);
  return `
    <div class="contact-item ${extraClass || ''}">
      <span class="contact-icon" aria-hidden="true"><img src="${esc(iconSrc)}" alt=""></span>
      <span class="contact-copy">
        <span class="contact-label">${esc(label)}</span>
        <strong>${esc(contactValue(value))}</strong>
      </span>
    </div>`;
}

function combinedContactValue(primary, secondary) {
  const first = String(primary || '').trim();
  const second = String(secondary || '').trim();
  if (first && second) return `${first} / ${second}`;
  return first || second || '';
}

let lastContactRenderKey = '';

function resetContactRenderCache() {
  lastContactRenderKey = '';
}

function renderContact(contact) {
  const data = contact || {};
  const socialMedia = data.socialMedia || data.social || data.instagram || data.facebook || '';
  const qrText = data.qrText || 'Scan QR Code';
  const qrValue = data.qrValue || data.website || data.email || data.mobile || data.phone || socialMedia || 'Papan Informasi Desa';
  const key = JSON.stringify([data.phone || '', data.mobile || '', data.email || '', data.website || '', socialMedia, qrText, qrValue]);
  if (key === lastContactRenderKey) return;
  lastContactRenderKey = key;

  $('contactLeft').innerHTML = `
    ${contactItem('phone', 'Telepon / WhatsApp', combinedContactValue(data.phone, data.mobile), 'contact-phone')}
    ${contactItem('email', 'Email', data.email, 'contact-email')}`;
  $('contactMiddle').innerHTML = `
    ${contactItem('website', 'Website', data.website, 'contact-website')}
    ${contactItem('social', 'Sosial Media', socialMedia, 'contact-social')}`;
  $('qrText').textContent = qrText;
  renderQrCode(qrValue, 'qrCanvas', { cellSize: 6, margin: 4, maxTextLength: 120 });
}
