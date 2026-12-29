import * as T from 'three';
import { garis, polos, teksturBata, toon } from '../bahan.js';
import { Kumpulan, V, bahanAlam, kotak, lembar } from './dasar.js';

const PROFIL = [[2.7, 0], [2.7, 0.32], [2.55, 0.32], [2.55, 0.5], [2.35, 0.5], [2.35, 1], [2.5, 1], [2.5, 1.14], [2.1, 1.14], [2.1, 1.5], [2.25, 1.5], [2.25, 1.62], [1.75, 1.62], [1.65, 2.1], [1.95, 2.16], [1.95, 2.36],
  [1.5, 2.36], [1.56, 3], [1.48, 3.7], [1.22, 4.3], [0.92, 4.66], [1, 4.72], [1, 4.92], [0.72, 4.92], [0.66, 5.2], [0.5, 6], [0.28, 7], [0, 7.9]];
const BATA = ['#a8604a', '#96523f', '#b56d54', '#84463a'];
const PAKU = ['#5da24a', '#77b552', '#4a9048'];
const TANPA = { garis: false };

let bahanBata = null;
export function bahanCandi(acak) {
  bahanBata ??= toon({ color: '#b06a54', map: teksturBata(acak), rim: 0.22, datar: true, kunci: 'bata', bersama: true });
  return bahanBata;
}

/** Candi bata merah berundak; `rusak` = tinggi yang masih berdiri (8 berarti utuh). */
export function candi(induk, acak, x, z, s, rusak, y0 = -0.6) {
  const G = new T.Group();
  G.position.set(x, y0, z);
  G.scale.setScalar(s);
  G.rotation.y = acak.antara(0, 6);
  induk.add(G);
  const M = bahanAlam();
  const K = new Kumpulan(acak);
  const L = new Kumpulan(acak);
  const profil = PROFIL.filter((p) => p[1] <= rusak);
  if (rusak < 7) profil.push([0, rusak - 0.25]);
  const badan = new T.Mesh(new T.LatheGeometry(profil.map((p) => new T.Vector2(...p)), 28), bahanCandi(acak));
  badan.castShadow = badan.receiveShadow = true;
  badan.add(polos(new T.Mesh(badan.geometry, garis(0.03))));
  G.add(badan);

  const lingkar = (r, y, n, f) => {
    if (y > rusak) return;
    for (let i = 0; i < n; i += 1) { const w = (i / n) * Math.PI * 2; f(w, Math.cos(w), Math.sin(w), r, y, i); }
  };
  lingkar(2.62, 0.41, 40, (w, c, d, r, y) => K.tambah(kotak(0.3, 0.16, 0.2), acak.pilih(BATA), [c * r, y, d * r], [0, -w + 1.571, 0], 1, { garis: false, ragam: 0.14 }));
  lingkar(2.42, 1.07, 34, (w, c, d, r, y) => K.tambah(kotak(0.34, 0.17, 0.24), acak.pilih(BATA), [c * r, y, d * r], [0, -w + 1.571, acak.antara(-0.03, 0.03)], 1, { garis: false, ragam: 0.14 }));
  lingkar(1.88, 2.2, 18, (w, c, d, r, y) => K.tambah(new T.ConeGeometry(0.2, 0.42, 4), '#c47a5c', [c * r, y + 0.18, d * r], [0, -w + 0.785, 0], [1, 1, 0.5]));
  lingkar(1.5, 2.55, 18, (w, c, d, r, y) => K.tambah(new T.SphereGeometry(0.2, 6, 4), '#bd7458', [c * r, y, d * r], [0, -w, 0], [0.45, 1.25, 1], TANPA));
  lingkar(2.36, 0.75, 8, (w, c, d, r, y) => {
    K.tambah(kotak(0.62, 0.44, 0.1), '#5a2f2a', [c * r, y, d * r], [0, -w + 1.571, 0]);
    K.tambah(new T.ConeGeometry(0.34, 0.3, 4), '#c98262', [c * (r + 0.03), y + 0.32, d * (r + 0.03)], [0, -w + 0.785, 0], [1, 1, 0.4]);
    K.tambah(new T.SphereGeometry(0.13, 7, 5), '#d08a68', [c * (r + 0.05), y - 0.02, d * (r + 0.05)], undefined, [1, 1.3, 1], TANPA);
  });
  // batu-bata yang menonjol tidak rata di badan stupa
  for (const [r, y] of [[1.57, 2.8], [1.53, 3.35], [1.38, 3.98]]) {
    if (y > rusak - 0.2) continue;
    lingkar(r, y, 16, (w, c, d, rr, yy, i) => { if ((i * 7) % 5 < 2) K.tambah(kotak(0.36, 0.15, 0.1), acak.pilih(BATA), [c * rr, yy + acak.antara(-0.1, 0.1), d * rr], [0, -w + 1.571, 0], 1, { garis: false, ragam: 0.14 }); });
  }
  for (const [r, y] of [[1.57, 3.05], [1.5, 3.62], [1.02, 4.82], [0.64, 5.3], [0.53, 5.85], [0.4, 6.4]]) if (y < rusak - 0.2) K.tambah(new T.TorusGeometry(r, 0.055, 5, 28), '#c98262', [0, y, 0], [Math.PI / 2, 0, 0], 1, TANPA);
  if (rusak > 7) {
    K.tambah(new T.IcosahedronGeometry(0.14, 1), '#f0b84a', [0, 7.95, 0]);
    K.tambah(new T.ConeGeometry(0.08, 0.4, 6), '#f0b84a', [0, 8.2, 0]);
  } else {
    // tepi patahan: bata miring dan longsoran di kaki
    const rp = profil.at(-2)[0];
    for (let i = 0; i < 16; i += 1) { const w = (i / 16) * 6.28; K.tambah(kotak(0.34, acak.antara(0.12, 0.34), 0.3), acak.pilih(BATA), [Math.cos(w) * rp * 0.9, rusak - acak.antara(-0.06, 0.16), Math.sin(w) * rp * 0.9], [acak.antara(-0.25, 0.25), -w, acak.antara(-0.2, 0.2)], 1, { ragam: 0.14 }); }
    for (let i = 0; i < 18; i += 1) { const w = acak.antara(-0.7, 0.9); const r = acak.antara(2.9, 4); K.tambah(kotak(0.4, 0.22, 0.28), acak.pilih(BATA), [Math.cos(w) * r, 0.1 + acak.antara(0, 0.12), Math.sin(w) * r], [acak.antara(-0.5, 0.5), acak() * 6, acak.antara(-0.5, 0.5)], 1, { ragam: 0.14 }); }
  }

  // lumut, paku, sulur
  for (let i = 0; i < 30; i += 1) {
    const w = acak() * 6.28;
    const [r, y] = acak.pilih([[2.7, 0.32], [2.5, 1.14], [2.25, 1.62], [1.95, 2.36]]);
    if (y < rusak) L.tambah(new T.IcosahedronGeometry(0.16, 1), ['#6f9a4a', '#5a8a48', '#88ad55'][i % 3], [Math.cos(w) * r * 0.96, y, Math.sin(w) * r * 0.96], [0, w, 0], [acak.antara(0.8, 2), 0.35, acak.antara(0.6, 1.2)], TANPA);
  }
  for (let i = 0; i < 11; i += 1) {
    const w = acak() * 6.28;
    const [r, y] = [[2.7, 0.32], [2.5, 1.14], [1.95, 2.36]][i % 3];
    if (y > rusak) continue;
    for (let k = 0; k < 6; k += 1) lembar(L, V([Math.cos(w) * r * 0.95, y, Math.sin(w) * r * 0.95]), w + acak.antara(-1.2, 1.2), acak.antara(0.35, 0.6), 0.07, acak.antara(0.4, 1), 1, PAKU, 0.5);
  }
  for (let i = 0; i < 8; i += 1) {
    const w = acak() * 6.28;
    const y = [2.3, 1.6, 1.1][i % 3];
    if (y > rusak) continue;
    const r = [2, 2.3, 2.55][i % 3];
    const l = acak.antara(0.6, 1.2);
    for (let k = 0; k < 11; k += 1) { const q = k / 11; L.tambah(new T.OctahedronGeometry(0.075), k % 2 ? '#6aa04a' : '#4f8a44', [Math.cos(w + Math.sin(k) * 0.03) * (r + 0.06), y - l * q, Math.sin(w + Math.sin(k) * 0.03) * (r + 0.06)], [k, w, 0], [1, 1.2, 0.5], TANPA); }
  }
  const mk = new T.Mesh(K.geometri(), M.padat);
  mk.castShadow = mk.receiveShadow = true;
  mk.add(polos(new T.Mesh(K.kulit(), M.tepiTipis)));
  const ml = new T.Mesh(L.geometri(), M.daun);
  ml.castShadow = true;
  G.add(mk, ml);
  return G;
}
