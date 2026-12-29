import * as T from 'three';
import { serasi } from './alam/dasar.js';
import { rapatkan } from './rapat.js';

const _n = new T.Vector3();
const _a = new T.Vector3();
const _b = new T.Vector3();
const _c = new T.Vector3();

function pencatatBobot(pos, bobot) {
  const p = new T.Vector3();
  return (i, ke) => {
    const w = typeof bobot === 'function' ? bobot(p.fromBufferAttribute(pos, i), i) : bobot;
    const j = [...w].sort((u, v) => v[1] - u[1]).slice(0, 4);
    const jumlah = j.reduce((u, v) => u + v[1], 0) || 1;
    for (let k = 0; k < 4; k += 1) { ke.si.push(j[k]?.[0] ?? 0); ke.sw.push((j[k]?.[1] ?? 0) / jumlah); }
  };
}

/**
 * Perakit satu SkinnedMesh dari banyak potongan. Setiap potongan membawa warna, bobot tulang,
 * dan data tambahan per vertex, lalu semuanya digabung menjadi satu geometri dan satu garis tepi.
 */
export class Rakitan {
  constructor(tambahan = {}) {
    this.jenis = tambahan; // nama atribut -> jumlah komponen
    this.p = [];
    this.n = [];
    this.c = [];
    this.si = [];
    this.sw = [];
    this.i = [];
    this.x = Object.fromEntries(Object.keys(tambahan).map((k) => [k, []]));
    this.g = { p: [], n: [], si: [], sw: [], t: [], i: [], b: [] };
  }

  /**
   * @param {T.BufferGeometry} geo
   * @param {object} o warna: Color|string|(p,i)=>Color; bobot: [[tulang,w],..]|(p,i)=>...; datar: normal per muka;
   *   tebal: lebar garis tepi (0 = tanpa); isi: nilai atribut tambahan, tetap atau fungsi (p,i)
   */
  tambah(geo, { matriks = null, warna = '#ffffff', bobot, datar = false, tebal = 0, isi = {}, seras = false, bagian = 0 } = {}) {
    let g = geo.clone();
    if (matriks) g.applyMatrix4(matriks);
    if (datar && g.index) g = g.toNonIndexed();
    if (datar || !g.attributes.normal) g.computeVertexNormals();
    const tetap = typeof warna === 'function' ? null : new T.Color(warna);
    if (tetap && seras) serasi(tetap);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const catat = pencatatBobot(pos, bobot);
    const urut = g.index ? g.index.array : null;
    const n = urut ? urut.length : pos.count;
    const mata = new Int32Array(pos.count).fill(-1);
    for (let q = 0; q < n; q += 1) {
      const i = urut ? urut[q] : q;
      if (urut && mata[i] >= 0) { this.indeks(mata[i]); continue; }
      const ke = this.p.length / 3;
      mata[i] = ke;
      this.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      const c = tetap ?? warna(_a.fromBufferAttribute(pos, i), i, g);
      this.c.push(c.r, c.g, c.b);
      catat(i, this);
      for (const [k, d] of Object.entries(this.jenis)) {
        let v = isi[k] ?? 0;
        if (typeof v === 'function') v = v(_a.fromBufferAttribute(pos, i), i, g);
        if (d === 1) this.x[k].push(v); else this.x[k].push(...(Array.isArray(v) ? v : Array(d).fill(0)));
      }
      this.indeks(ke);
    }
    if (tebal) this.kulit(g, tebal, catat, bagian);
    g.dispose();
    return this;
  }

  /** Menambahkan isi sebuah Kumpulan (warna per vertex) beserta garis tepinya. */
  tambahKumpulan(K, { matriks = null, bobot, tebal = 0.012, isi = {}, datar = true, seras = true } = {}) {
    const g = K.geometri({ seras, rapat: false });
    const c = g.attributes.color;
    this.tambah(g, { matriks, bobot, datar, isi, warna: (_, i) => new T.Color(c.getX(i), c.getY(i), c.getZ(i)) });
    if (tebal && K.tepi.length) {
      const h = new T.BufferGeometry();
      h.setAttribute('position', new T.Float32BufferAttribute(K.tepi, 3));
      if (matriks) h.applyMatrix4(matriks);
      this.kulit(h, tebal, pencatatBobot(h.attributes.position, bobot), 0);
      h.dispose();
    }
    g.dispose();
    return this;
  }

  indeks(i) { this.i.push(i); }

  // cangkang garis tepi: titik yang berimpit disatukan supaya normalnya halus
  kulit(g, tebal, catat, bagian) {
    const pos = g.attributes.position;
    const peta = new Map();
    const milik = [];
    const G = this.g;
    const awal = G.p.length / 3;
    const nr = [];
    for (let i = 0; i < pos.count; i += 1) {
      const k = `${Math.round(pos.getX(i) * 2e3)}|${Math.round(pos.getY(i) * 2e3)}|${Math.round(pos.getZ(i) * 2e3)}`;
      if (!peta.has(k)) {
        peta.set(k, peta.size);
        G.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        catat(i, G);
        G.t.push(typeof tebal === 'function' ? tebal(_a.fromBufferAttribute(pos, i)) : tebal);
        G.b.push(bagian);
        nr.push(0, 0, 0);
      }
      milik.push(peta.get(k));
    }
    const urut = g.index ? g.index.array : null;
    const n = urut ? urut.length : pos.count;
    for (let q = 0; q < n; q += 3) {
      const t = [0, 1, 2].map((k) => milik[urut ? urut[q + k] : q + k]);
      if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
      const v = (k, o) => o.set(G.p[(awal + t[k]) * 3], G.p[(awal + t[k]) * 3 + 1], G.p[(awal + t[k]) * 3 + 2]);
      v(0, _a); v(1, _b); v(2, _c);
      _n.subVectors(_b, _a).cross(_c.sub(_a));
      for (const k of t) { nr[k * 3] += _n.x; nr[k * 3 + 1] += _n.y; nr[k * 3 + 2] += _n.z; }
      G.i.push(...t.map((k) => k + awal));
    }
    for (let i = 0; i < nr.length; i += 3) {
      const l = Math.hypot(nr[i], nr[i + 1], nr[i + 2]) || 1;
      G.n.push(nr[i] / l, nr[i + 1] / l, nr[i + 2] / l);
    }
  }

  geometri() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    for (const [k, d] of Object.entries(this.jenis)) g.setAttribute(k, new T.Float32BufferAttribute(this.x[k], d));
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    return rapatkan(g);
  }

  garis() {
    const G = this.g;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(G.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(G.n, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(G.si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(G.sw, 4));
    g.setAttribute('aTebal', new T.Float32BufferAttribute(G.t, 1));
    g.setAttribute('aBagian', new T.Float32BufferAttribute(G.b, 1));
    g.setIndex(G.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(G.i, 1) : new T.Uint16BufferAttribute(G.i, 1));
    return g;
  }
}

/** Tabung dengan jari-jari berubah sepanjang lintasan: tanduk, kaki, lengan sayap. */
export function tabung(titik, jari, ruas = 22, sisi = 8, { ulir = 0, gepeng = 1, tutup = true } = {}) {
  const c = new T.CatmullRomCurve3(titik.map((p) => (p.isVector3 ? p : new T.Vector3(...p))));
  const g = new T.TubeGeometry(c, ruas, 1, sisi);
  const a = g.attributes.position;
  const r = typeof jari === 'function' ? jari : (k) => jari[0] + (jari[1] - jari[0]) * k;
  const fr = c.computeFrenetFrames(ruas, false);
  for (let i = 0; i <= ruas; i += 1) {
    const q = c.getPointAt(i / ruas);
    const w = r(i / ruas) * (1 + ulir * (i % 2 ? 1 : -1));
    for (let j = 0; j <= sisi; j += 1) {
      const k = i * (sisi + 1) + j;
      _a.fromBufferAttribute(a, k).sub(q);
      if (gepeng !== 1) { const b = fr.binormals[i]; _a.addScaledVector(b, _a.dot(b) * (gepeng - 1)); }
      a.setXYZ(k, q.x + _a.x * w, q.y + _a.y * w, q.z + _a.z * w);
    }
  }
  if (tutup) {
    // ujung ditutup dengan kipas supaya cangkang garis tepi tidak bolong
    const p = [...a.array];
    const u = [...g.attributes.uv.array];
    const ix = [...g.index.array];
    for (const [i, awal] of [[0, true], [ruas, false]]) {
      const q = c.getPointAt(i / ruas);
      const pusat = p.length / 3;
      p.push(q.x, q.y, q.z);
      u.push(0.5, i / ruas);
      for (let j = 0; j < sisi; j += 1) {
        const k = i * (sisi + 1) + j;
        if (awal) ix.push(pusat, k, k + 1); else ix.push(pusat, k + 1, k);
      }
    }
    const h = new T.BufferGeometry();
    h.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    h.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    h.setIndex(ix);
    g.dispose();
    h.computeVertexNormals();
    return h;
  }
  g.computeVertexNormals();
  return g;
}
