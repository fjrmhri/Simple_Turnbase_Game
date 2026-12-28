import * as T from 'three';
import { garis, teksturBata, toon } from '../adegan/bahan.js';
import { Kumpulan, W, bahanAlam, batang, halus, jadikanMesh, kotak, pasang, pengacak, silinder } from '../adegan/alam/dasar.js';
import { candi } from '../adegan/alam/candi.js';
import { kain } from '../adegan/alam/kain.js';
import { kedip } from '../adegan/alam/api.js';
import { barisanBukit } from '../adegan/alam/medan.js';
import { buatKebun } from '../adegan/alam/tumbuhan.js';

const NAIK = 0.46;
const DALAM = 0.86;
const TENGAH = 0.8;
export const tinggiAnakTangga = (z) => ((6 - z) / DALAM) * NAIK - 0.35;
const EMAS = '#f0b84a';

/** Tangga batu menuju candi: anak tangga tidak rata berumput, tiang obor berhias, tebing, pohon, dan semak. */
export function bangunTangga() {
  const acak = pengacak(29);
  const A = acak.antara;
  const akar = new T.Group();
  const kebun = buatKebun(acak);
  const M = bahanAlam();
  const batu = toon({ color: '#9a5a48', map: teksturBata(acak), rim: 0.3, datar: true, kunci: 'bata' });

  const daftar = [];
  for (let i = -7; i < 54; i += 1) {
    for (let j = -3; j <= 3; j += 1) {
      if (acak() < 0.035) continue;
      daftar.push([j * 1.04 + TENGAH, i * NAIK - 0.6 + A(-0.03, 0.03), 6 - i * DALAM, A(-0.03, 0.03), 1, 0, A(-0.02, 0.02)]);
    }
  }
  pasang(akar, kotak(1.02, 0.5, 1), batu, daftar, { warna: () => W('#fff').multiplyScalar(A(0.74, 1.1)) });
  const dasar = new T.Mesh(kotak(7.6, 0.5, 66), toon({ color: '#4a2c2a', rim: 0.1, datar: true }));
  dasar.position.set(TENGAH, 23 * NAIK - 1.35, 6 - 23 * DALAM);
  dasar.rotation.x = Math.atan2(NAIK, DALAM);
  akar.add(dasar);
  const tepi = [];
  for (const s of [-1, 1]) for (let i = -4; i < 52; i += 1) tepi.push([TENGAH + s * 4, i * NAIK - 0.32, 6 - i * DALAM, A(-0.05, 0.05), [1, A(0.85, 1.15), 1]]);
  pasang(akar, kotak(0.5, 0.7, 0.92), batu, tepi, { warna: () => W('#fff').multiplyScalar(A(0.8, 1.1)) });
  pasang(akar, kotak(0.5, 0.7, 0.92), garis(0.02), tepi, { bayang: false, terima: false, polosan: true });

  // tebing di kedua sisi
  const lereng = (z) => ((6 - z) / DALAM) * NAIK;
  const yT = (x, z) => {
    const d = Math.max(0, Math.abs(x - TENGAH) - 4.2);
    return lereng(z) - 1.3 - d * 0.16 - d * d * 0.028 + (Math.sin(x * 1.3 + z * 0.7) + Math.sin(z * 1.9 - x * 0.6)) * 0.42 * Math.min(1, d) + 1.1 * Math.max(0, Math.sin(x * 0.55 + 2) * Math.sin(z * 0.42)) * Math.min(1, d * 0.5);
  };
  const tg = new T.PlaneGeometry(50, 74, 60, 90);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i += 1) {
    const x = tp.getX(i) + TENGAH;
    const z = tp.getZ(i) - 20;
    tp.setXYZ(i, x + A(-0.2, 0.2), yT(x, z) + (Math.abs(x - TENGAH) > 4.6 ? A(-0.16, 0.16) : 0), z + A(-0.2, 0.2));
  }
  const g = tg.toNonIndexed();
  const p = g.attributes.position;
  const c = [];
  for (let i = 0; i < p.count; i += 3) {
    const [u, v, w] = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, i + k));
    const n = v.sub(u).cross(w.sub(u)).normalize();
    const k = W('#4a7560').lerp(W('#5f6270'), halus(1 - Math.abs(n.y), 0.14, 0.34)).multiplyScalar(A(0.82, 1.1));
    for (let q = 0; q < 3; q += 1) c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  const tanah = new T.Mesh(g, toon({ vertexColors: true, rim: 0.12, datar: true, kunci: 'polos' }));
  tanah.receiveShadow = true;
  akar.add(tanah);

  const di = (n, a, b, z0, z1, s, y = 0) => Array.from({ length: n }, (_, i) => {
    const x = TENGAH + (i % 2 ? 1 : -1) * A(a, b);
    const z = A(z0, z1);
    return [x, yT(x, z) + y, z, acak() * 6, s()];
  });
  kebun.batu(akar, di(130, 4.9, 13, -46, 8, () => [A(1, 3.6), A(1, 3.2), A(1, 3)], 0.1));
  kebun.batu(akar, di(110, 4.6, 6.2, -30, 8, () => A(0.4, 1.1), 0.1));
  kebun.semak(akar, di(64, 5.1, 13, -46, 6, () => A(0.9, 1.9)));
  kebun.pakis(akar, di(96, 4.7, 9, -30, 7, () => A(0.8, 1.6)));
  kebun.alang(akar, di(66, 4.7, 7, -24, 7, () => A(0.7, 1.2)));
  kebun.rumput(akar, di(1300, 4.55, 10, -26, 8, () => A(0.8, 1.8)), 0.72);
  kebun.pohon(akar, di(16, 7.5, 15, -42, -1, () => A(0.7, 1.15), -0.2));
  kebun.bunga(akar, di(54, 4.6, 7, -14, 7, () => A(0.8, 1.3)));
  kebun.rumput(akar, Array.from({ length: 220 }, () => { const q = Math.floor(A(-5, 38)); return [TENGAH + (acak() < 0.5 ? -1 : 1) * A(2.4, 3.7) * (acak() < 0.75 ? 1 : acak()), q * NAIK - 0.34, 6 - q * DALAM + 0.42, acak() * 6, A(0.4, 0.8)]; }), 0.72);

  // tiang obor berhias
  const obor = [];
  const K = new Kumpulan(acak);
  for (const q of [-3, 4, 11, 18, 25, 33, 41]) {
    for (const s of [-1, 1]) {
      const x = TENGAH + s * 4;
      const z = 6 - q * DALAM;
      const y = q * NAIK;
      for (const [r, h, w] of [[0.36, 0.14, -0.02], [0.3, 0.12, 0.12], [0.17, 0.1, 0.24]]) K.tambah(silinder(r * 0.92, r, h, 9), '#a05a46', [x, y + w, z]);
      K.tambah(silinder(0.15, 0.17, 1.15, 9), '#8f4f3e', [x, y + 0.86, z]);
      for (const w of [0.42, 0.86, 1.3]) K.tambah(silinder(0.19, 0.19, 0.06, 9), EMAS, [x, y + w, z]);
      K.tambah(silinder(0.24, 0.12, 0.24, 8), EMAS, [x, y + 1.55, z]);
      for (let i = 0; i < 7; i += 1) { const w = (i / 7) * 6.283; K.tambah(new T.ConeGeometry(0.06, 0.26, 4), EMAS, [x + Math.cos(w) * 0.24, y + 1.7, z + Math.sin(w) * 0.24], [Math.sin(w) * 0.3, 0, -Math.cos(w) * 0.3]); }
      obor.push([x, y + 1.62, z, acak(), acak() * 9, q]);
      if (q % 2) kain(akar, [x + s * 0.02, y + 1.35, z + 0.18], 0.6, 1.5, { warna: q % 3 ? 1 : 0, ulang: 0.5 });
    }
  }
  akar.add(jadikanMesh(K, M.padat, M.tepiTipis));
  for (const s of [-1, 1]) { const R = new Kumpulan(acak); batang(R, Array.from({ length: 12 }, (_, i) => { const z = 6 - i * 4.4; return [TENGAH + s * 4 + A(-0.1, 0.1), lereng(z) + A(0.02, 0.1), z]; }), 0.05, 0.03, '#4f7a4a', 40, 5); akar.add(jadikanMesh(R, M.padat)); }

  for (const [x, z, s, r] of [[-7, -37, 1.5, 8], [9.4, -37, 1.5, 5.1], [-14, -44, 1.3, 8]]) candi(akar, acak, x, z, s, r, 19.4);
  const jauh = barisanBukit([[-88, 20, -16, 2, 420], [-112, 30, -17, 6, 460], [-140, 40, -18, 9, 520]]);
  jauh.warnai([['#1d3a52', '#24485f'], ['#28506a', '#31607a'], ['#3c6a82', '#47788e']]);
  akar.add(jauh.akar);
  return {
    akar, obor,
    tik(t, P, lampu) {
      for (const [x, y, z, b, f, q] of obor) {
        P.lidah.tambah(x, y, z, 0.28, 0.98, '#c8380c', 1, b * 0.7, 1);
        P.lidah.tambah(x, y, z, 0.25, 0.85, '#ff7a1e', 1.2, b, 1);
        P.lidah.tambah(x, y, z + 0.06, 0.15, 0.5, '#ffd27a', 1.5, b * 0.5, 1);
        P.percik.tambah(x, y + 0.35, z, 2.8, '#ff8a3a', 0.13);
        for (let i = 0; i < 3; i += 1) { const l = (t * 0.7 + i / 3 + b) % 1; P.percik.tambah(x + Math.sin(t * 3 + i * 2 + f) * 0.15 + l * 0.4, y + 0.6 + l * 1.6, z, 0.07 * (1 - l), '#ffb45a', 2.4); }
        if (q < 30) lampu.tambah(x, y + 0.6, z, '#ff9a4a', 9 * (1 + 0.3 * kedip(t * 4, f)), 8, 1.6);
      }
    },
    buang: () => kebun.buang(),
  };
}
