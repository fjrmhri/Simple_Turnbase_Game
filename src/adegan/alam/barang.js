import * as T from 'three';
import { polos, toon } from '../bahan.js';
import { Kumpulan, W, bahanAlam, batang, jadikanMesh, kotak, lerp, loft, putaran, silinder } from './dasar.js';
import { kain, teksturSongket } from './kain.js';

const KAYU = '#6a3f2c';

export const tempayan = (K, x, z, s) => K.tambah(putaran([[0, 0], [0.22, 0], [0.38, 0.25], [0.36, 0.5], [0.2, 0.68], [0.26, 0.78], [0.18, 0.76], [0, 0.5]], 12, s), '#b0603c', [x, 0, z]);

export function keranjang(K, x, z, s = 1) {
  const { acak } = K;
  K.tambah(silinder(0.32 * s, 0.24 * s, 0.32 * s, 10), '#c79a55', [x, 0.16 * s, z]);
  for (let i = 0; i < 3; i += 1) K.tambah(new T.TorusGeometry((0.255 + 0.03 * i) * s, 0.016 * s, 4, 12), i % 2 ? '#a87a40' : '#dab06a', [x, (0.05 + 0.11 * i) * s, z], [Math.PI / 2, 0, 0], 1, { garis: false });
  for (let i = 0; i < 7; i += 1) K.tambah(new T.IcosahedronGeometry(0.1 * s, 1), ['#b8694c', '#c9a263', '#7f9668'][i % 3], [x + acak.antara(-0.17, 0.17) * s, 0.36 * s, z + acak.antara(-0.17, 0.17) * s]);
}

export function pagar(K, [x0, z0], [x1, z1], n) {
  for (let i = 0; i <= n; i += 1) K.tambah(silinder(0.05, 0.06, 0.75, 6), KAYU, [lerp(x0, x1, i / n), 0.34, lerp(z0, z1, i / n)], [0, 0, K.acak.antara(-0.06, 0.06)]);
  for (const y of [0.32, 0.58]) batang(K, [[x0, y, z0], [(x0 + x1) / 2, y - 0.03, (z0 + z1) / 2], [x1, y, z1]], 0.032, 0.032, KAYU, 6, 6, { alur: 0 });
}

export function jemuran(induk, K, x, z, w, warna = [0, 1]) {
  for (const s of [-1, 1]) K.tambah(silinder(0.06, 0.07, 2.1, 6), KAYU, [x + (s * w) / 2, 1.05, z]);
  batang(K, [[x - w / 2, 2.02, z], [x, 1.92, z], [x + w / 2, 2.02, z]], 0.018, 0.018, KAYU, 8, 5, { alur: 0 });
  kain(induk, [x - w * 0.24, 1.95, z], w * 0.4, 1.25, { warna: warna[0], ulang: 0.8 });
  kain(induk, [x + w * 0.24, 1.95, z], w * 0.38, 1.1, { warna: warna[1], ulang: 0.8 });
}

export function dermaga(K, xAwal, z) {
  for (let i = 0; i < 9; i += 1) {
    const x = xAwal - i * 0.42;
    K.tambah(kotak(0.36, 0.08, 1.5), KAYU, [x, 0.12, z], [0, K.acak.antara(-0.03, 0.03), 0]);
    if (i % 4 === 1) for (const b of [-0.6, 0.6]) K.tambah(silinder(0.07, 0.08, 1.5, 6), KAYU, [x, -0.35, z + b]);
  }
}

/** Ayam yang mematuk. Mengembalikan fungsi gerak. */
export function ayam(induk, acak, x, z) {
  const M = bahanAlam();
  const G = new T.Group();
  G.position.set(x, 0, z);
  G.rotation.y = acak() * 6;
  induk.add(G);
  const K = new Kumpulan(acak);
  K.tambah(new T.IcosahedronGeometry(0.17, 1), '#f3e6cf', [0, 0.24, 0], undefined, [1, 0.9, 1.35]);
  K.tambah(new T.ConeGeometry(0.12, 0.3, 5), '#6a3a2a', [0, 0.36, -0.24], [-0.9, 0, 0]);
  for (const s of [-1, 1]) { K.tambah(new T.IcosahedronGeometry(0.1, 1), '#d9b48a', [s * 0.14, 0.26, -0.02], undefined, [0.4, 0.7, 1.2]); K.tambah(silinder(0.012, 0.012, 0.16, 4), '#c79a58', [s * 0.06, 0.06, 0.02], undefined, 1, { garis: false }); }
  G.add(jadikanMesh(K, M.padat, M.tepiTipis));
  const kepala = new T.Group();
  kepala.position.set(0, 0.32, 0.18);
  G.add(kepala);
  const Q = new Kumpulan(acak);
  Q.tambah(new T.IcosahedronGeometry(0.09, 1), '#f3e6cf', [0, 0.1, 0.04]);
  Q.tambah(new T.ConeGeometry(0.03, 0.1, 4), '#d9a441', [0, 0.09, 0.15], [1.57, 0, 0], 1, { garis: false });
  Q.tambah(kotak(0.03, 0.07, 0.1), '#d8342a', [0, 0.2, 0.03], undefined, 1, { garis: false });
  Q.tambah(new T.IcosahedronGeometry(0.02, 0), '#d8342a', [0, 0.02, 0.12], undefined, 1, { garis: false });
  for (const s of [-1, 1]) Q.tambah(new T.IcosahedronGeometry(0.014, 0), '#14100e', [s * 0.07, 0.12, 0.09], undefined, 1, { garis: false });
  kepala.add(jadikanMesh(Q, M.padat, M.tepiTipis));
  const f = acak() * 9;
  const y0 = G.rotation.y;
  return (t) => {
    const patuk = Math.max(0, Math.sin(t * 2.1 + f)) ** 4;
    kepala.rotation.x = 1.25 * patuk * (0.7 + 0.3 * Math.sin(t * 13));
    G.rotation.y = y0 + 0.5 * Math.sin(t * 0.35 + f) + 0.05 * Math.sin(t * 5 + f);
    G.position.y = 0.012 * Math.abs(Math.sin(t * 5 + f));
  };
}

export function perahu(induk, acak, berlayar) {
  const M = bahanAlam();
  const G = new T.Group();
  induk.add(G);
  const K = new Kumpulan(acak);
  K.tambah(loft([[-2.4, 0.05, 0.1, 1.0], [-1.7, 0.34, 0.22, 0.44], [-0.9, 0.54, 0.29, 0.25], [0, 0.61, 0.31, 0.2], [0.9, 0.54, 0.29, 0.25], [1.7, 0.34, 0.22, 0.44], [2.4, 0.05, 0.1, 1.0]], 12), KAYU);
  K.tambah(loft([[-1.5, 0.22, 0.05, 0.6], [-0.8, 0.42, 0.05, 0.5], [0, 0.48, 0.05, 0.47], [0.8, 0.42, 0.05, 0.5], [1.5, 0.22, 0.05, 0.6]], 8), '#3a2018', undefined, undefined, 1, { garis: false });
  for (const z of [-0.9, 0, 0.9]) K.tambah(kotak(0.95, 0.05, 0.2), '#a87a4e', [0, 0.52, z]);
  batang(K, [[0.5, 0.68, -1.52], [0.52, 0.42, -0.66], [0.52, 0.4, 0.66], [0.5, 0.68, 1.52]], 0.032, 0.032, '#c79a58', 8, 6, { alur: 0 });
  if (berlayar) batang(K, [[0, 0.2, 0.2], [0, 3.25, 0.2]], 0.06, 0.045, KAYU, 4, 6, { alur: 0 });
  G.add(jadikanMesh(K, M.padat, M.tepi));
  if (berlayar) {
    const g = new T.PlaneGeometry(2.1, 2.4, 10, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 1) { const v = (p.getY(i) + 1.2) / 2.4; const x = p.getX(i) * (1 - 0.78 * v); p.setXYZ(i, x, p.getY(i), 0.38 * Math.cos(x * 1.3) * (1 - Math.abs(p.getY(i)) * 0.5)); }
    g.computeVertexNormals();
    const m = new T.Mesh(g, toon({ map: teksturSongket(0), side: T.DoubleSide, rim: 0.35, malamkan: true, kunci: 'layar' }));
    m.position.set(0, 1.85, 0.25);
    m.rotation.y = 0.35;
    m.castShadow = true;
    G.add(m);
  }
  return G;
}

/** Kawanan burung yang terbang membentuk V. */
export function burung(induk, acak, n, [x, y, z], v) {
  const bahan = new T.MeshBasicMaterial({ color: W('#2f3b46'), side: T.DoubleSide, fog: false });
  const daftar = Array.from({ length: n }, (_, i) => {
    const G = new T.Group();
    const sayap = [-1, 1].map((s) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.16, s * 0.34, 0.04, 0.02, s * 0.34, 0.04, 0.02, 0, 0, -0.12, s * 0.66, 0, -0.08], 3));
      const m = polos(new T.Mesh(g, bahan));
      G.add(m);
      return [m, s];
    });
    G.rotation.y = (Math.PI / 2) * Math.sign(v);
    induk.add(G);
    return { G, sayap, k: Math.ceil(i / 2) * (i % 2 ? 1 : -1), f: acak() * 6 };
  });
  return (t) => {
    for (const { G, sayap, k, f } of daftar) {
      G.position.set(x + t * v - Math.abs(k) * 0.9 * Math.sign(v), y + k * 0.12 + Math.sin(t * 1.3 + f) * 0.25, z + k * 0.9);
      for (const [m, s] of sayap) m.rotation.z = s * (0.25 + 0.6 * Math.sin(t * 9 + f));
    }
  };
}
