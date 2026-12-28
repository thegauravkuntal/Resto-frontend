// Self-contained QR Code generator (byte mode, EC level M, versions 1-10).
// No external image service needed — works offline and prints crisply as SVG.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

const gfMul = (a, b) => (a && b) ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0;

function rsGenerator(degree) {
  let g = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= gfMul(g[j], GF_EXP[i]);
    }
    g = next;
  }
  return g;
}

function rsEncode(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const rem = new Array(ecLen).fill(0);
  for (const b of data) {
    const factor = b ^ rem[0];
    for (let i = 0; i < ecLen - 1; i++) rem[i] = rem[i + 1];
    rem[ecLen - 1] = 0;
    for (let i = 0; i < ecLen; i++) rem[i] ^= gfMul(gen[i + 1], factor);
  }
  return rem;
}

// [totalCodewords, ecPerBlock, numBlocks] for Error Correction Level M
const VERSIONS = [
  null,
  [26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2],
  [172, 16, 4], [196, 18, 4], [242, 22, 4], [292, 22, 5], [346, 26, 5],
];
const ALIGN = [
  null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
];

function bchFormat(data) {
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersion(version) {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

export function makeQr(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text || '')));
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    const [total, ecPerBlock, blocks] = VERSIONS[v];
    const dataCw = total - ecPerBlock * blocks;
    const headerBits = 4 + (v < 10 ? 8 : 16);
    if (bytes.length * 8 + headerBits <= dataCw * 8) { version = v; break; }
  }
  if (!version) throw new Error('QR text too long');

  const [total, ecPerBlock, blocks] = VERSIONS[version];
  const dataCw = total - ecPerBlock * blocks;
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array(size).fill(null));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

  const set = (r, c, val, reserve = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = val ? 1 : 0;
    if (reserve) reserved[r][c] = true;
  };

  // Finder patterns + separators
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
      const inRing = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const dark = inRing && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      set(rr, cc, dark);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const coords = ALIGN[version];
  for (const r of coords) for (const c of coords) {
    if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      set(r + dr, c + dc, dark);
    }
  }

  // Dark module & format info reserved area
  set(4 * version + 9, 8, true);
  for (let i = 0; i <= 8; i++) {
    if (!reserved[8][i]) set(8, i, false);
    if (!reserved[i][8]) set(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    set(8, size - 1 - i, false);
    set(size - 1 - i, 8, false);
  }

  // Version info (v >= 7)
  if (version >= 7) {
    const bits = bchVersion(version);
    for (let i = 0; i < 18; i++) {
      const bit = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(a, b, bit);
      set(b, a, bit);
    }
  }

  // Build bit stream: mode 0100 (byte), char count, data, terminator, pad
  const bits = [];
  const pushBits = (value, len) => { for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  pushBits(4, 4);
  pushBits(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach(b => pushBits(b, 8));
  for (let i = 0; i < 4 && bits.length < dataCw * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataBytes.push(b);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (dataBytes.length < dataCw) dataBytes.push(pads[p++ % 2]);

  // Split into blocks and add Reed-Solomon EC
  const shortLen = Math.floor(dataCw / blocks);
  const longBlocks = dataCw % blocks;
  const shortBlocks = blocks - longBlocks;
  const dataBlocks = [], ecBlocks = [];
  let pos = 0;
  for (let i = 0; i < blocks; i++) {
    const len = shortLen + (i >= shortBlocks ? 1 : 0);
    const block = dataBytes.slice(pos, pos + len);
    pos += len;
    dataBlocks.push(block);
    ecBlocks.push(rsEncode(block, ecPerBlock));
  }
  const codewords = [];
  const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
  for (let i = 0; i < maxDataLen; i++) dataBlocks.forEach(b => { if (i < b.length) codewords.push(b[i]); });
  for (let i = 0; i < ecPerBlock; i++) ecBlocks.forEach(b => codewords.push(b[i]));

  // Place data bits in zigzag, mask 0: (r + c) % 2 === 0
  const stream = [];
  codewords.forEach(b => { for (let i = 7; i >= 0; i--) stream.push((b >>> i) & 1); });
  let idx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (reserved[r][c]) continue;
        const bit = idx < stream.length ? stream[idx++] : 0;
        const masked = bit ^ (((r + c) % 2) === 0 ? 1 : 0);
        modules[r][c] = masked;
      }
    }
    upward = !upward;
  }

  // Format info (EC M = 00, mask 0 = 000)
  const fmt = bchFormat(0);
  const fbit = (i) => ((fmt >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, fbit(i), false);
  set(8, 7, fbit(6), false);
  set(8, 8, fbit(7), false);
  set(7, 8, fbit(8), false);
  for (let i = 9; i < 15; i++) set(14 - i, 8, fbit(i), false);
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, fbit(i), false);
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, fbit(i), false);

  return { size, modules };
}

export function qrSvgPath(text, cell = 4, quiet = 3) {
  const { size, modules } = makeQr(text);
  const n = size + quiet * 2;
  let d = '';
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    if (modules[r][c]) d += `M${(c + quiet) * cell},${(r + quiet) * cell}h${cell}v${cell}h-${cell}z`;
  }
  return { path: d, width: n * cell, height: n * cell };
}
