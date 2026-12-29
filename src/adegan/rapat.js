import { BufferAttribute } from 'three';

/**
 * Menyatukan titik yang seluruh atributnya persis sama, supaya GPU tidak menghitung titik kembar berkali-kali.
 * Bentuk, urutan segitiga, dan gambarnya tidak berubah karena hanya bit yang identik yang disatukan.
 */
export function rapatkan(g) {
  const daftar = Object.entries(g.attributes);
  if (daftar.some(([, a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) || Object.keys(g.morphAttributes).length) return g;
  const n = daftar[0][1].count;
  const kolom = daftar.map(([, a]) => {
    const r = a.array;
    if (!(r instanceof Float32Array)) return { b: r, d: a.itemSize };
    for (let i = 0; i < r.length; i += 1) r[i] += 0; // -0 dan 0 dianggap sama
    return { b: new Uint32Array(r.buffer, r.byteOffset, r.length), d: a.itemSize };
  });
  let besar = 16;
  while (besar < n * 2) besar *= 2;
  const petak = new Int32Array(besar).fill(-1);
  const baru = new Uint32Array(n);
  const asal = new Uint32Array(n);
  let jumlah = 0;
  for (let i = 0; i < n; i += 1) {
    let h = 2166136261;
    for (const { b, d } of kolom) for (let k = i * d; k < i * d + d; k += 1) h = Math.imul(h ^ b[k], 16777619) ^ (h >>> 15);
    let q = h & (besar - 1);
    for (;;) {
      const j = petak[q];
      if (j < 0) { petak[q] = jumlah; asal[jumlah] = i; baru[i] = jumlah; jumlah += 1; break; }
      const s = asal[j];
      let sama = true;
      for (const { b, d } of kolom) { for (let k = 0; k < d; k += 1) if (b[i * d + k] !== b[s * d + k]) { sama = false; break; } if (!sama) break; }
      if (sama) { baru[i] = j; break; }
      q = (q + 1) & (besar - 1);
    }
  }
  if (jumlah > n * 0.95) return g;
  for (const [nama, a] of daftar) {
    const d = a.itemSize;
    const r = new a.array.constructor(jumlah * d);
    for (let i = 0; i < jumlah; i += 1) for (let k = 0; k < d; k += 1) r[i * d + k] = a.array[asal[i] * d + k];
    g.setAttribute(nama, new BufferAttribute(r, d, a.normalized));
  }
  const lama = g.index?.array;
  const m = lama ? lama.length : n;
  const urut = jumlah > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  for (let i = 0; i < m; i += 1) urut[i] = baru[lama ? lama[i] : i];
  g.setIndex(new BufferAttribute(urut, 1));
  return g;
}
