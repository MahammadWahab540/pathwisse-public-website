/** Reads the real type and size of an uploaded picture from its first bytes. Returns null for anything else. */
export function imageInfo(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), s = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  try {
    if (v.getUint32(0) === 0x89504e47 && v.getUint32(4) === 0x0d0a1a0a) return { mime: 'image/png', width: v.getUint32(16), height: v.getUint32(20) };
    if (/^GIF8[79]a$/.test(s(0, 6))) return { mime: 'image/gif', width: v.getUint16(6, true), height: v.getUint16(8, true) };
    if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') {
      const k = s(12, 4), mime = 'image/webp';
      if (k === 'VP8X') return { mime, width: 1 + (v.getUint32(24, true) & 0xffffff), height: 1 + (v.getUint32(27, true) & 0xffffff) };
      if (k === 'VP8L') { const n = v.getUint32(21, true); return { mime, width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 }; }
      if (k === 'VP8 ') return { mime, width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff };
      return null;
    }
    if (v.getUint16(0) === 0xffd8) {
      for (let i = 2; i < b.length - 9;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { mime: 'image/jpeg', width: v.getUint16(i + 7), height: v.getUint16(i + 5) };
        i += m === 0xff ? 1 : 2 + v.getUint16(i + 2);
      }
    }
  } catch { /* too short to be a picture */ }
  return null;
}
