// Minimal offline QR Code encoder (Byte mode, ECC Level L, Versions 1..6 up to 134 bytes)
const EC_CODEWORDS = [0, 7, 10, 15, 20, 26, 18];
const TOTAL_CODEWORDS = [0, 26, 44, 70, 100, 134, 172];
const NUM_BLOCKS = [0, 1, 1, 1, 1, 1, 2];
const ALIGN_POS = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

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

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Array(ecLen).fill(0);
  for (const b of data) {
    const factor = b ^ res.shift();
    res.push(0);
    for (let i = 0; i < ecLen; i++) {
      res[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return res;
}

export function encodeQrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  let ver = 1;
  while (ver <= 6) {
    const cap = TOTAL_CODEWORDS[ver] - EC_CODEWORDS[ver] * NUM_BLOCKS[ver];
    if (bytes.length + 2 <= cap) break;
    ver++;
  }
  if (ver > 6) throw new Error("QR payload too long");

  const size = ver * 4 + 17;
  const blocks = NUM_BLOCKS[ver];
  const ecPerBlock = EC_CODEWORDS[ver];
  const dataCap = TOTAL_CODEWORDS[ver] - ecPerBlock * blocks;

  // Build bit stream: Byte mode (0100) + 8-bit length + bytes + terminator + pad
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    codewords.push(v);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (codewords.length < dataCap) {
    codewords.push(padBytes[pi % 2]);
    pi++;
  }

  // Split into blocks & compute Reed-Solomon ECC
  const dataBlocks = [];
  const ecBlocks = [];
  const baseLen = Math.floor(dataCap / blocks);
  let off = 0;
  for (let b = 0; b < blocks; b++) {
    const len = baseLen + (b >= blocks - (dataCap % blocks) ? 1 : 0);
    const slice = codewords.slice(off, off + len);
    off += len;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecPerBlock));
  }

  // Interleave
  const finalBytes = [];
  const maxD = Math.max(...dataBlocks.map((d) => d.length));
  for (let i = 0; i < maxD; i++) {
    for (const d of dataBlocks) if (i < d.length) finalBytes.push(d[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const e of ecBlocks) finalBytes.push(e[i]);
  }

  // Create matrix & function mask
  const mat = Array.from({ length: size }, () => new Int8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      mat[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        setFunc(r, c, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const ap = ALIGN_POS[ver];
  for (let i = 0; i < ap.length; i++) {
    for (let j = 0; j < ap.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(ap[i] + dr, ap[j] + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  // Timing patterns & dark module
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
  }
  setFunc(size - 8, 8, 1);

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }
  for (let i = size - 8; i < size; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }

  // Place data bits with mask 0 ((r + c) % 2 === 0)
  const maskId = 0;
  let bitIdx = 0;
  const totalBits = finalBytes.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (finalBytes[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        if ((r + c) % 2 === 0) bit ^= 1;
        mat[r][c] = bit;
      }
    }
  }

  // Format bits for ECC Level L (01) + mask 0 (000) -> data = 0b01000 = 8
  const fmtData = (0b01 << 3) | maskId;
  let rem = fmtData;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const fmtBits = ((fmtData << 10) | rem) ^ 0x5412;
  const fBit = (i) => (fmtBits >>> i) & 1;

  for (let i = 0; i <= 5; i++) mat[8][i] = fBit(14 - i);
  mat[8][7] = fBit(8);
  mat[8][8] = fBit(7);
  mat[7][8] = fBit(6);
  for (let i = 9; i < 15; i++) mat[14 - i][8] = fBit(14 - i);
  for (let i = 0; i < 8; i++) mat[size - 1 - i][8] = fBit(14 - i);
  for (let i = 8; i < 15; i++) mat[8][size - 15 + i] = fBit(14 - i);

  return mat;
}

export function renderQrToDataUrl(text, scale = 8, margin = 4) {
  const mat = encodeQrMatrix(text);
  const n = mat.length;
  const dim = (n + margin * 2) * scale;
  const canvas = document.createElement("canvas");
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = "#0b0b10";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c]) {
        ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
      }
    }
  }
  return canvas.toDataURL("image/png");
}
