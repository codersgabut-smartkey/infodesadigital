/* Display Profile module - extracted from display-screen.js */
let lastProfileRenderKey = '';
let profileRotateTimer = null;
let profilePageIndex = 0;
const PROFILE_PAGE_SIZE = 4;
const PROFILE_ROTATE_MS = 6400;

function resetProfileRotation() {
  if (profileRotateTimer) {
    clearInterval(profileRotateTimer);
    profileRotateTimer = null;
  }
  profilePageIndex = 0;
  lastProfileRenderKey = '';
}

function getProfileIconHtml(item, index) {
  const label = String(item?.label || '').toLowerCase();

  if (label.includes('penduduk')) {
    return '<img src="/assets/icons/icon-population.webp" alt="Penduduk">';
  }
  if (label.includes('kepala keluarga') || label.includes('kk')) {
    return '<img src="/assets/icons/icon-family.webp" alt="Kepala Keluarga">';
  }
  if (label.includes('luas wilayah') || label.includes('wilayah')) {
    return '<img src="/assets/icons/icon-area.webp" alt="Luas Wilayah">';
  }
  if (label.includes('dusun') || label.includes('rw')) {
    return '<img src="/assets/icons/icon-dusunrw.webp" alt="Dusun / RW">';
  }

  const fallbacks = [
    '<img src="/assets/icons/icon-population.webp" alt="Profil">',
    '<img src="/assets/icons/icon-family.webp" alt="Profil">',
    '<img src="/assets/icons/icon-area.webp" alt="Profil">',
    '<img src="/assets/icons/icon-dusunrw.webp" alt="Profil">'
  ];
  return fallbacks[index] || '<img src="/assets/icons/icon-population.webp" alt="Profil">';
}

function isTextualProfileValue(item) {
  const label = String(item?.label || '').toLowerCase();
  return /(wilayah|provinsi|alamat|pimpinan|kepala|lurah|wali|keuchik|camat|kabupaten|kota|kecamatan|desa|kelurahan|nagari|gampong|kampung|pekon|lembang)/i.test(label);
}

function profilePageHtml(list) {
  return list.map((item, index) => {
    const valueClass = isTextualProfileValue(item) ? 'profile-value profile-value-textual' : 'profile-value';
    const label = String(item?.label || '').trim() || 'Data Wilayah';
    const value = String(item?.value || '').trim() || '-';
    const suffixText = String(item.suffix || '').trim();
    const suffixHtml = suffixText ? ` <small>${esc(suffixText)}</small>` : '';
    return `
    <div class="profile-item profile-flow-item" style="--profile-delay:${index};">
      <div class="profile-icon">${getProfileIconHtml(item, index)}</div>
      <div class="profile-content">
        <div class="profile-label">${esc(label)}</div>
        <div class="${valueClass}">${esc(value)}${suffixHtml}</div>
      </div>
    </div>`;
  }).join('');
}


function mountProfilePage(profileList, items) {
  const totalPages = Math.max(1, Math.ceil(items.length / PROFILE_PAGE_SIZE));
  if (profilePageIndex >= totalPages) profilePageIndex = 0;
  const start = profilePageIndex * PROFILE_PAGE_SIZE;
  const pageItems = items.slice(start, start + PROFILE_PAGE_SIZE);
  profileList.classList.remove('profile-flow-animate');
  const pageDots = totalPages > 1 && typeof slideDotsHtml === 'function'
    ? `<div class="profile-page-dots">${slideDotsHtml(totalPages, profilePageIndex)}</div>`
    : '';
  profileList.innerHTML = profilePageHtml(pageItems) + pageDots;
  void profileList.offsetWidth;
  profileList.classList.add('profile-flow-animate');
}

function renderProfile(items) {
  const profileList = $('profileList');
  if (!profileList) return;
  const list = (Array.isArray(items) ? items : []).filter(item => item && (item.label || item.value || item.suffix));
  const key = hashText(JSON.stringify(list.map(item => ({ label: item.label || '', value: item.value || '', suffix: item.suffix || '' }))));
  if (key === lastProfileRenderKey) return;
  lastProfileRenderKey = key;
  if (profileRotateTimer) {
    clearInterval(profileRotateTimer);
    profileRotateTimer = null;
  }
  profilePageIndex = 0;
  if (!list.length) {
    profileList.classList.remove('profile-flow-animate');
    profileList.innerHTML = '<div class="empty-slide profile-empty">Profil wilayah belum diisi.</div>';
    return;
  }
  mountProfilePage(profileList, list);
  if (list.length > PROFILE_PAGE_SIZE) {
    profileRotateTimer = setInterval(() => {
      profilePageIndex = (profilePageIndex + 1) % Math.ceil(list.length / PROFILE_PAGE_SIZE);
      mountProfilePage(profileList, list);
    }, PROFILE_ROTATE_MS);
  }
}
