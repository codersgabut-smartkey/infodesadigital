/* Display Services module - extracted from display-screen.js */
let lastServicesRenderKey = '';

function resetServicesRenderCaches() {
  lastServicesRenderKey = '';
}

function getServiceIconHtml(item, index) {
  const title = String(item?.title || '').toLowerCase();

  if (title.includes('pengantar')) {
    return '<img src="/assets/icons/service-pengantar.webp" alt="Surat Pengantar">';
  }
  if (title.includes('ktp') || title.includes('kk')) {
    return '<img src="/assets/icons/service-ktpkk.webp" alt="KTP / KK">';
  }
  if (title.includes('kelahiran')) {
    return '<img src="/assets/icons/service-kelahiran.webp" alt="Surat Kelahiran">';
  }
  if (title.includes('kematian')) {
    return '<img src="/assets/icons/service-kematian.webp" alt="Surat Kematian">';
  }
  if (title.includes('usaha')) {
    return '<img src="/assets/icons/service-usaha.webp" alt="Surat Usaha">';
  }
  if (title.includes('lain')) {
    return '<img src="/assets/icons/service-lainnya.webp" alt="Layanan Lainnya">';
  }

  const fallbacks = [
    '<img src="/assets/icons/service-pengantar.webp" alt="Layanan">',
    '<img src="/assets/icons/service-ktpkk.webp" alt="Layanan">',
    '<img src="/assets/icons/service-kelahiran.webp" alt="Layanan">',
    '<img src="/assets/icons/service-kematian.webp" alt="Layanan">',
    '<img src="/assets/icons/service-usaha.webp" alt="Layanan">',
    '<img src="/assets/icons/service-lainnya.webp" alt="Layanan">'
  ];
  return fallbacks[index] || '<img src="/assets/icons/service-lainnya.webp" alt="Layanan">';
}

function renderServices(items, identity) {
  const regionType = String(identity?.regionType || window.__desaInfoLatestState?.identity?.regionType || 'Desa').trim();
  const labels = typeof regionTypeDynamicLabels === 'function' ? regionTypeDynamicLabels(regionType) : { serviceEmpty: 'Belum ada layanan.' };
  const list = (Array.isArray(items) ? items : []).filter(item => item && item.title).slice(0, 6);
  const key = hashText(JSON.stringify({
    regionType,
    items: list.map(item => ({ title: item?.title || '' }))
  }));
  if (key === lastServicesRenderKey) return;
  lastServicesRenderKey = key;
  const serviceList = $('serviceList');
  if (!serviceList) return;
  if (!list.length) {
    serviceList.classList.remove('service-animate');
    serviceList.innerHTML = `<div class="empty-slide service-empty">${esc(labels.serviceEmpty)}</div>`;
    return;
  }
  serviceList.classList.remove('service-animate');
  serviceList.innerHTML = list.map((item, index) => `
    <div class="service-item" style="--service-delay:${index};">
      <div class="service-icon">${getServiceIconHtml(item, index)}</div>
      <div class="service-title">${esc(item.title)}</div>
    </div>`).join('');
  serviceList.classList.add('service-animate');
}
