// Deterministic SHA1 hashing without Node 'crypto' (browser safe)
import type { ProjectModel } from '../../state/store';

function canonicalize(obj: unknown): string {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(canonicalize).join(',') + ']';
  const entries = Object.entries(obj as Record<string, unknown>)
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([k,v]) => JSON.stringify(k)+':'+canonicalize(v));
  return '{' + entries.join(',') + '}';
}

// Exclude volatile fields from hash (e.g., nextId)
function stripVolatile(model: ProjectModel): Omit<ProjectModel,'nextId'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { nextId: _omit, ...rest } = model;
  return rest;
}

export function hashModel(model: ProjectModel): string {
  const canon = canonicalize(stripVolatile(model));
  return sha1(canon);
}

// Minimal SHA1 (public domain style implementation)
function sha1(message: string): string {
  // Convert to UTF-8 bytes
  const msgBytes = utf8Bytes(message);
  const ml = msgBytes.length * 8;
  // Padding
  const withOne = new Uint8Array(msgBytes.length + 1);
  withOne.set(msgBytes, 0); withOne[msgBytes.length] = 0x80;
  let paddedLength = withOne.length;
  while ((paddedLength * 8) % 512 !== 448) paddedLength++;
  const padded = new Uint8Array(paddedLength + 8);
  padded.set(withOne, 0);
  // 64-bit big-endian length
  for (let i = 0; i < 8; i++) padded[padded.length - 1 - i] = (ml >>> (i * 8)) & 0xff;

  // Initial hash values
  let h0 = 0x67452301;
  let h1 = 0xEFCDAB89;
  let h2 = 0x98BADCFE;
  let h3 = 0x10325476;
  let h4 = 0xC3D2E1F0;

  const w = new Uint32Array(80);
  for (let i = 0; i < padded.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      const off = i + t * 4;
      w[t] = (padded[off] << 24) | (padded[off + 1] << 16) | (padded[off + 2] << 8) | (padded[off + 3]);
    }
    for (let t = 16; t < 80; t++) {
      const v = w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16];
      w[t] = (v << 1) | (v >>> 31);
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let t = 0; t < 80; t++) {
      let f: number, k: number;
      if (t < 20) { f = (b & c) | (~b & d); k = 0x5A827999; }
      else if (t < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
      else if (t < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
      else { f = b ^ c ^ d; k = 0xCA62C1D6; }
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[t]) >>> 0;
      e = d; d = c; c = ((b << 30) | (b >>> 2)) >>> 0; b = a; a = temp;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }
  return [h0,h1,h2,h3,h4].map(n => n.toString(16).padStart(8,'0')).join('');
}

function utf8Bytes(str: string): Uint8Array {
  const out: number[] = [];
  for (let i=0;i<str.length;i++) {
    const c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xC0 | (c>>6), 0x80 | (c & 0x3F)); }
    else if (c < 0xD800 || c >= 0xE000) {
      out.push(0xE0 | (c>>12), 0x80 | ((c>>6)&0x3F), 0x80 | (c & 0x3F));
    } else { // surrogate pair
      i++; const c2 = str.charCodeAt(i);
      const cp = 0x10000 + (((c & 0x3FF) << 10) | (c2 & 0x3FF));
      out.push(
        0xF0 | (cp>>18),
        0x80 | ((cp>>12)&0x3F),
        0x80 | ((cp>>6)&0x3F),
        0x80 | (cp & 0x3F)
      );
    }
  }
  return new Uint8Array(out);
}
