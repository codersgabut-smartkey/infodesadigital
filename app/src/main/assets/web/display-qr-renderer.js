/* Standalone QR matrix, Reed-Solomon & SVG renderer module. */

async function getDashboardUrlForQr() {
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    const status = await response.json();
    lastStatusPayload = status;
  } catch (_) {}
  const fromStatus = String(lastStatusPayload?.dashboardUrl || '').trim();
  if (/^https?:\/\//i.test(fromStatus)) return fromStatus;
  const host = window.location.hostname || '127.0.0.1';
  const port = window.location.port || '8080';
  return `http://${host}:${port}`;
}

// showIpQrPopup moved to module

// hideIpQrPopup moved to module

function renderStandaloneQrCode(target, value) {
  if (!target) return;
  const normalizedValue = String(value || 'http://127.0.0.1:8080');
  if (lastIpQrValue === normalizedValue && target.childElementCount) return;
  lastIpQrValue = normalizedValue;
  renderQrSvg(target, normalizedValue, { modulePx: 8, label: 'QR Code IP Address Dashboard' });
}

// renderQrCode moved to module

function renderQrSvg(target, value, options = {}) {
  try {
    const matrix = createQrMatrix(String(value || ''));
    const quiet = 4;
    const size = matrix.length;
    const total = size + quiet * 2;
    const modulePx = Math.max(2, Number(options.modulePx || 4));
    const viewSize = total * modulePx;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${viewSize} ${viewSize}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.label || 'QR Code');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.dataset.qrRenderer = 'svg-valid-rs-v4';

    const bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('width', String(viewSize));
    bg.setAttribute('height', String(viewSize));
    bg.setAttribute('fill', '#fff');
    svg.appendChild(bg);

    let pathData = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (matrix[y][x]) {
          const px = (x + quiet) * modulePx;
          const py = (y + quiet) * modulePx;
          pathData += `M${px} ${py}h${modulePx}v${modulePx}h-${modulePx}z`;
        }
      }
    }
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', '#111');
    path.setAttribute('d', pathData);
    svg.appendChild(path);

    target.textContent = '';
    target.appendChild(svg);
  } catch (_) {
    target.textContent = 'QR';
  }
}

function createQrMatrix(text) {
  const rawBytes = Array.from(new TextEncoder().encode(String(text || '')));
  const spec = pickQrSpec(rawBytes.length);
  const version = spec.version;
  const size = 17 + version * 4;
  const dataCodewords = spec.dataCodewords;
  const eccCodewords = spec.eccCodewords;
  const maxBytes = Math.max(1, dataCodewords - 2);
  const bytes = rawBytes.slice(0, maxBytes);
  const bits = [];
  appendBits(bits, 0b0100, 4);
  appendBits(bits, bytes.length, 8);
  bytes.forEach(b => appendBits(bits, b, 8));
  const capacityBits = dataCodewords * 8;
  appendBits(bits, 0, Math.min(4, capacityBits - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => (n << 1) | b, 0));
  for (let pad = 0; data.length < dataCodewords; pad ^= 1) data.push(pad ? 0x11 : 0xec);
  const ecc = reedSolomonCompute(data, eccCodewords);
  const allBits = [];
  data.concat(ecc).forEach(b => appendBits(allBits, b, 8));

  const modules = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));
  const setFunc = (x, y, dark) => { modules[y][x] = !!dark; reserved[y][x] = true; };

  drawFinder(modules, reserved, 3, 3);
  drawFinder(modules, reserved, size - 4, 3);
  drawFinder(modules, reserved, 3, size - 4);
  for (let i = 0; i < size; i++) {
    if (!reserved[6][i]) setFunc(i, 6, i % 2 === 0);
    if (!reserved[i][6]) setFunc(6, i, i % 2 === 0);
  }
  drawAlignmentPatterns(modules, reserved, spec.alignment);
  setFunc(8, size - 8, true);
  reserveFormatAreas(reserved, size);

  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let vert = 0; vert < size; vert++) {
      const y = upward ? size - 1 - vert : vert;
      for (let dx = 0; dx < 2; dx++) {
        const x = right - dx;
        if (!reserved[y][x]) {
          let dark = bitIndex < allBits.length ? allBits[bitIndex++] === 1 : false;
          if ((x + y) % 2 === 0) dark = !dark;
          modules[y][x] = dark;
        }
      }
    }
    upward = !upward;
  }
  drawFormatBits(modules, reserved, size, 0);
  return modules;
}

function pickQrSpec(byteLength) {
  if (byteLength <= 17) return { version: 1, dataCodewords: 19, eccCodewords: 7, alignment: [] };
  if (byteLength <= 32) return { version: 2, dataCodewords: 34, eccCodewords: 10, alignment: [6, 18] };
  if (byteLength <= 53) return { version: 3, dataCodewords: 55, eccCodewords: 15, alignment: [6, 22] };
  if (byteLength <= 78) return { version: 4, dataCodewords: 80, eccCodewords: 20, alignment: [6, 26] };
  return { version: 5, dataCodewords: 108, eccCodewords: 26, alignment: [6, 30] };
}

function drawAlignmentPatterns(modules, reserved, positions) {
  if (!positions || positions.length < 2) return;
  const size = modules.length;
  positions.forEach(cx => positions.forEach(cy => {
    const overlapsFinder = (cx <= 8 && cy <= 8) || (cx >= size - 9 && cy <= 8) || (cx <= 8 && cy >= size - 9);
    if (!overlapsFinder) drawAlignment(modules, reserved, cx, cy);
  }));
}

function appendBits(arr, value, length) {
  for (let i = length - 1; i >= 0; i--) arr.push((value >>> i) & 1);
}

function drawFinder(modules, reserved, cx, cy) {
  const size = modules.length;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      modules[y][x] = dist !== 2 && dist !== 4;
      reserved[y][x] = true;
    }
  }
}

function drawAlignment(modules, reserved, cx, cy) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx, y = cy + dy;
      modules[y][x] = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
      reserved[y][x] = true;
    }
  }
}

function reserveFormatAreas(reserved, size) {
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) { reserved[8][i] = true; reserved[i][8] = true; }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }
}

function drawFormatBits(modules, reserved, size, mask) {
  const eccLevelL = 1;
  let data = (eccLevelL << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) ? 0x537 : 0);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const get = i => ((bits >>> i) & 1) !== 0;
  const set = (x, y, dark) => { modules[y][x] = dark; reserved[y][x] = true; };
  for (let i = 0; i <= 5; i++) set(8, i, get(i));
  set(8, 7, get(6));
  set(8, 8, get(7));
  set(7, 8, get(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, get(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, get(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, get(i));
  set(8, size - 8, true);
}

function reedSolomonCompute(data, degree) {
  const generator = reedSolomonGenerator(degree);
  const result = Array(degree).fill(0);
  data.forEach(byte => {
    const factor = byte ^ result.shift();
    result.push(0);
    for (let i = 0; i < degree; i++) result[i] ^= gfMultiply(generator[i], factor);
  });
  return result;
}

function reedSolomonGenerator(degree) {
  let result = [1];
  for (let i = 0; i < degree; i++) {
    const next = Array(result.length + 1).fill(0);
    result.forEach((coef, j) => {
      next[j] ^= gfMultiply(coef, gfPow(2, i));
      next[j + 1] ^= coef;
    });
    result = next;
  }
  return result.slice().reverse().slice(1);
}

function gfPow(x, power) {
  let result = 1;
  for (let i = 0; i < power; i++) result = gfMultiply(result, x);
  return result;
}

function gfMultiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    if (((y >>> i) & 1) !== 0) z ^= x;
  }
  return z & 0xff;
}
