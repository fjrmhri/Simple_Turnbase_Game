import * as T from 'three';
import { LEMBUT, garis, kaitFragmen, toon } from '../bahan.js';
import { Kumpulan, W, batang, kotak, lerp, pasang, putaran, silinder } from './dasar.js';

const KY = '#96654a';
const KY2 = '#a06f54';
const KG = '#5e3f33';
const KT = '#7a5242';
const EM = '#c4955a';
const MR = '#80382f';
const BATU = '#a9a398';
const TANPA = { garis: false };

/** Rumah Lontiok: rumah panggung, atap melengkung ke atas di kedua ujung, dinding miring ke luar. */
export function bangunRumah(acak) {
  const K = new Kumpulan(acak);
  const E = new Kumpulan(acak);
  const b = (w, h, d, c, p, r, o) => K.tambah(kotak(w, h, d), c, p, r, 1, o);
  const miring = (y) => lerp(0.97, 1.13, (y - 1.25) / 1.6);
  const zf = (y) => 1.15 * miring(y);

  // umpak batu, tiang, balok
  for (const x of [-2.1, -1.05, 0, 1.05, 2.1]) {
    for (const z of [-0.98, 0, 0.98]) {
      K.tambah(silinder(0.13, 0.2, 0.2), BATU, [x, 0.06, z]);
      K.tambah(silinder(0.095, 0.115, 1.16), KG, [x, 0.68, z]);
      K.tambah(silinder(0.125, 0.125, 0.07), EM, [x, 1.1, z], undefined, 1, TANPA);
    }
  }
  for (const z of [-0.98, 0, 0.98]) b(4.9, 0.13, 0.13, KT, [0, 1.2, z]);
  for (const x of [-2.1, 0, 2.1]) b(0.12, 0.12, 2.4, KT, [x, 1.13, 0]);
  for (const x of [-1.58, 1.58]) for (const s of [-1, 1]) b(1.3, 0.06, 0.05, KT, [x, 0.66, 0.98], [0, 0, s * 0.78], TANPA);
  b(5.05, 0.12, 2.72, KG, [0, 1.31, 0]);
  for (let i = 0; i < 9; i += 1) {
    for (let j = 0; j < 3; j += 1) if (i + j * 1.5 < 8) K.tambah(silinder(0.07, 0.07, 0.7, 6), i % 2 ? '#9a7350' : '#83603f', [-1.95 + i * 0.15 + j * 0.07, 0.13 + j * 0.12, -0.35], [Math.PI / 2, 0, 0], 1, TANPA);
  }

  // dinding papan miring
  const jendela = [[-1.62, 0.44], [1.62, 0.44]];
  const lebarPintu = 0.43;
  const papan = (x, w, y0, y1, samping, dep, warna) => {
    const v = (X, Y, dz) => (samping ? [(2.35 * miring(Y) + dz) * dep, Y, X * miring(Y)] : [X * miring(Y), Y, (zf(Y) + dz) * dep]);
    const [x0, x1] = [x - w / 2, x + w / 2];
    const A = v(x0, y0, 0.035);
    const B = v(x1, y0, 0.035);
    const D = v(x1, y1, 0.035);
    const E2 = v(x0, y1, 0.035);
    const A2 = v(x0, y0, 0);
    const B2 = v(x1, y0, 0);
    const D2 = v(x1, y1, 0);
    const E3 = v(x0, y1, 0);
    K.segi([A, B, D, A, D, E2, B, B2, D2, B, D2, D, A2, A, E2, A2, E2, E3], [W(warna).multiplyScalar(acak.antara(0.84, 1.1))]);
  };
  const inti = kotak(4.7, 1.6, 2.3).toNonIndexed();
  const ai = inti.attributes.position;
  for (let i = 0; i < ai.count; i += 1) { const m = miring(ai.getY(i) + 2.05); ai.setXYZ(i, ai.getX(i) * m, ai.getY(i), ai.getZ(i) * m); }
  K.tambah(inti, '#4a2a1e', [0, 2.05, 0], undefined, 1, { ragam: 0 });
  for (const dep of [1, -1]) {
    for (let i = 0; i < 21; i += 1) {
      const w = 4.7 / 21;
      const x = -2.35 + w * (i + 0.5);
      let ruas = [[1.27, 2.86]];
      if (dep > 0) {
        for (const [jx, jw] of jendela) if (Math.abs(x - jx) < jw + 0.03) ruas = [[1.27, 1.66], [2.53, 2.86]];
        if (Math.abs(x) < lebarPintu + 0.05) ruas = [[2.62, 2.86]];
      }
      for (const s of ruas) papan(x, w * 0.95, s[0], s[1], false, dep, i % 3 ? KY : KY2);
    }
    for (let i = 0; i < 10; i += 1) papan(-1.15 + 0.23 * (i + 0.5), 0.23 * 0.95, 1.27, 2.86, true, dep, i % 2 ? KY : KY2);
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const p0 = [x * 2.37 * miring(1.25), 1.22, z * zf(1.25) * 1.02];
      const p1 = [x * 2.37 * miring(2.9), 2.92, z * zf(2.9) * 1.02];
      batang(K, [p0, p0.map((v, i) => (v + p1[i]) / 2), p1], 0.085, 0.085, KG, 3, 6, { alur: 0 });
    }
  }
  for (const z of [1, -1]) {
    for (let i = 0; i < 26; i += 1) { const x = -2.32 + i * 0.186; K.segi([[x - 0.09, 1.36, z * 1.21], [x + 0.09, 1.36, z * 1.21], [x, 1.55, z * 1.225]], [W(EM)]); }
    b(4.78, 0.12, 0.06, MR, [0, 1.31, z * 1.2]);
  }

  // pita ukir dan tumpal di bawah atap
  b(5.42, 0.34, 2.76, MR, [0, 2.98, 0]);
  for (const [y, h] of [[2.83, 0.05], [3.13, 0.05]]) b(5.5, h, 2.84, EM, [0, y, 0], undefined, TANPA);
  for (const z of [1, -1]) {
    for (let i = 0; i < 24; i += 1) {
      const x = -2.6 + i * 0.226;
      const zz = z * 1.392;
      K.segi([[x - 0.1, 2.86, zz], [x + 0.1, 2.86, zz], [x, 3.07, zz]], [W(EM)]);
      K.segi([[x - 0.045, 2.875, zz * 1.003], [x + 0.045, 2.875, zz * 1.003], [x, 2.97, zz * 1.003]], [W(MR)]);
      K.segi([[x + 0.063, 3.1, zz], [x + 0.113, 3.04, zz], [x + 0.163, 3.1, zz]], [W('#3c5c56')]);
    }
  }
  for (const x of [1, -1]) for (let i = 0; i < 12; i += 1) { const z = -1.25 + i * 0.227; K.segi([[x * 2.722, 2.86, z - 0.1], [x * 2.722, 2.86, z + 0.1], [x * 2.722, 3.07, z]], [W(EM)]); }

  // jendela berdaun kisi
  for (const [jx, jw] of jendela) {
    const y0 = 1.66;
    const y1 = 2.53;
    const z = zf(2.1) + 0.02;
    E.tambah(kotak(jw * 2, y1 - y0, 0.03), '#ffffff', [jx, (y0 + y1) / 2, z - 0.05], [0.09, 0, 0], 1, { ragam: 0 });
    b(jw * 2 + 0.16, 0.09, 0.16, EM, [jx, y0 - 0.02, z + 0.03]);
    b(jw * 2 + 0.16, 0.09, 0.14, KG, [jx, y1 + 0.02, z + 0.09]);
    for (const s of [-1, 1]) b(0.08, y1 - y0 + 0.06, 0.13, KG, [jx + s * (jw + 0.03), (y0 + y1) / 2, z + 0.05], [0.09, 0, 0]);
    for (let i = 0; i < 8; i += 1) {
      const x = jx - jw + ((i + 0.5) * jw) / 4;
      K.tambah(silinder(0.018, 0.026, 0.36, 6), EM, [x, y0 + 0.2, z + 0.05], undefined, 1, TANPA);
      K.tambah(new T.IcosahedronGeometry(0.032, 0), EM, [x, y0 + 0.2, z + 0.05], undefined, 1, TANPA);
    }
    b(jw * 2, 0.045, 0.07, KG, [jx, y0 + 0.4, z + 0.06]);
    for (const s of [-1, 1]) {
      const Q = new T.Object3D();
      Q.position.set(jx + s * (jw + 0.05), (y0 + y1) / 2, z + 0.1);
      Q.rotation.set(0.09, s * -1.02, 0, 'YXZ');
      Q.updateMatrix();
      const daun = (w, h, d, c, p) => { const g = kotak(w, h, d); g.translate(...p); g.applyMatrix4(Q.matrix); K.tambah(g, c); };
      const L = jw * 0.92;
      const H = y1 - y0;
      daun(0.05, H, 0.04, KG, [s * 0.02, 0, 0]);
      daun(0.05, H, 0.04, KG, [s * L, 0, 0]);
      for (const yy of [-H / 2 + 0.03, 0, H / 2 - 0.03]) daun(L, 0.06, 0.04, KG, [(s * L) / 2, yy, 0]);
      for (let i = 0; i < 9; i += 1) daun(L * 0.86, 0.022, 0.05, '#a87a5a', [(s * L) / 2, -H / 2 + 0.09 + (i * (H - 0.18)) / 8, 0.006]);
    }
    for (let i = 0; i < 7; i += 1) { const a = (i - 3) * 0.36; b(0.05, 0.24, 0.025, i % 2 ? EM : MR, [jx + Math.sin(a) * 0.26, y1 + 0.06 + Math.cos(a) * 0.13, z + 0.13], [0.09, 0, -a], TANPA); }
  }

  // pintu berpanel
  const zp = zf(2);
  b(0.92, 1.3, 0.05, '#4a2417', [0, 1.98, zp - 0.03]);
  for (const s of [-1, 1]) {
    b(0.39, 1.2, 0.05, '#8f4a2a', [s * 0.205, 1.95, zp + 0.02], [0.08, 0, 0]);
    for (const [y, h] of [[1.62, 0.36], [2.1, 0.42]]) {
      b(0.27, h, 0.03, '#b3663a', [s * 0.205, y, zp + 0.05], [0.08, 0, 0]);
      K.tambah(new T.OctahedronGeometry(0.075), EM, [s * 0.205, y, zp + 0.075], undefined, [1, 1.5, 0.35], TANPA);
    }
    K.tambah(new T.TorusGeometry(0.035, 0.011, 5, 10), EM, [s * 0.05, 1.9, zp + 0.08], undefined, 1, TANPA);
    b(0.1, 1.42, 0.14, KG, [s * 0.49, 1.98, zp + 0.05], [0.08, 0, 0]);
    K.tambah(new T.ConeGeometry(0.05, 0.16, 4), EM, [s * 0.49, 2.77, zp + 0.13], undefined, 1, TANPA);
  }
  b(1.16, 0.14, 0.16, EM, [0, 2.64, zp + 0.11]);
  for (let i = 0; i < 9; i += 1) { const a = (i - 4) * 0.33; b(0.055, 0.27, 0.03, i % 2 ? EM : MR, [Math.sin(a) * 0.32, 2.7 + Math.cos(a) * 0.1, zp + 0.18], [0.1, 0, -a], TANPA); }

  // serambi, pagar bubut, tangga
  b(2.7, 0.09, 1.05, KT, [0, 1.33, 1.78]);
  for (let i = 0; i < 13; i += 1) b(0.19, 0.03, 1.05, i % 2 ? '#8a604a' : '#7f5540', [-1.24 + i * 0.207, 1.385, 1.78], undefined, TANPA);
  b(2.8, 0.14, 0.07, MR, [0, 1.28, 2.33]);
  for (let i = 0; i < 15; i += 1) { const x = -1.3 + i * 0.186; K.segi([[x - 0.08, 1.22, 2.372], [x + 0.08, 1.22, 2.372], [x, 1.34, 2.372]], [W(EM)]); }
  for (const x of [-1.28, -0.56, 0.56, 1.28]) {
    K.tambah(silinder(0.07, 0.085, 1.24), KG, [x, 0.66, 2.2]);
    K.tambah(silinder(0.12, 0.17, 0.16), BATU, [x, 0.06, 2.2]);
    b(0.09, 0.66, 0.09, KG, [x, 1.7, 2.24]);
    K.tambah(new T.IcosahedronGeometry(0.07, 1), EM, [x, 2.08, 2.24], undefined, 1, TANPA);
  }
  const bubut = (p) => { K.tambah(silinder(0.02, 0.03, 0.4, 6), '#a87a5a', p, undefined, 1, TANPA); };
  for (const s of [-1, 1]) {
    b(0.72, 0.06, 0.08, KG, [s * 0.92, 1.96, 2.24]);
    b(0.72, 0.045, 0.06, KG, [s * 0.92, 1.5, 2.24]);
    for (let i = 0; i < 5; i += 1) {
      const x = s * (0.66 + i * 0.13);
      bubut([x, 1.73, 2.24]);
      K.tambah(new T.IcosahedronGeometry(0.038, 0), EM, [x, 1.73, 2.24], undefined, 1, TANPA);
    }
    b(0.07, 0.06, 0.95, KG, [s * 1.28, 1.96, 1.78]);
    b(0.05, 0.045, 0.95, KG, [s * 1.28, 1.5, 1.78]);
    for (let i = 0; i < 6; i += 1) bubut([s * 1.28, 1.73, 1.4 + i * 0.15]);
  }
  for (let i = 0; i < 6; i += 1) b(0.98, 0.06, 0.25, i % 2 ? '#8a604a' : '#7f5540', [0, 0.18 + i * 0.205, 3.5 - i * 0.225]);
  for (const s of [-1, 1]) {
    const l = Math.hypot(1.25, 1.35);
    b(0.07, 0.17, l, KG, [s * 0.52, 0.67, 2.95], [0.735, 0, 0]);
    b(0.055, 0.06, l * 0.96, KG, [s * 0.54, 1.32, 2.93], [0.735, 0, 0]);
    for (let i = 0; i < 4; i += 1) K.tambah(silinder(0.022, 0.022, 0.6, 5), KT, [s * 0.54, 0.62 + i * 0.29, 3.42 - i * 0.32], undefined, 1, TANPA);
    K.tambah(silinder(0.05, 0.06, 1, 7), KG, [s * 0.54, 0.5, 3.62]);
    K.tambah(new T.IcosahedronGeometry(0.075, 1), EM, [s * 0.54, 1.04, 3.62], undefined, 1, TANPA);
  }
  b(1.3, 0.07, 0.42, BATU, [0, 0.03, 3.72]);

  // atap sirap berlapis pada lengkung lontiok
  const Lx = 3.35;
  const bubungan = (t) => { const a = Math.abs(t); return { x: t * Lx * (1 + 0.05 * a), y: 4.12 + 1.25 * a ** 2.3, e: 2.74 + 0.44 * a ** 2.3, z: 1.98 - 0.1 * a }; };
  const atap = (t, s, q, naik = 0) => {
    const w = bubungan(t);
    const dy = w.y - w.e;
    const l = Math.hypot(dy, w.z);
    const lk = -0.13 * Math.sin(Math.PI * s);
    return [lerp(w.x, w.x * 0.95, s), lerp(w.y, w.e, s) + ((naik + lk) * w.z) / l, q * (w.z * s + ((naik + lk) * dy) / l)];
  };
  for (let i = 0; i < 20; i += 1) {
    for (const q of [1, -1]) {
      for (let j = 0; j < 5; j += 1) {
        const a = i / 10 - 1;
        const c = (i + 1) / 10 - 1;
        const [A, B, D, E3] = [atap(a, j / 5, q), atap(c, j / 5, q), atap(c, (j + 1) / 5, q), atap(a, (j + 1) / 5, q)];
        K.segi(q > 0 ? [A, E3, D, A, D, B] : [A, D, E3, A, B, D], [W('#4a2f27')], 0, null, true);
      }
    }
  }
  const SIRAP = ['#8a6350', '#82594a', '#926a56', '#7c5446', '#987060'];
  const baris = 11;
  const kolom = 42;
  for (const q of [1, -1]) {
    for (let j = 0; j < baris; j += 1) {
      const s0 = j / baris;
      const s1 = Math.min(1.03, (j + 1.35) / baris);
      for (let i = 0; i < kolom; i += 1) {
        const o = (j % 2) * 0.5;
        const t0 = Math.max(-1, ((i + o) / kolom) * 2 - 1 + 0.004);
        const t1 = Math.min(1, ((i + 1 + o) / kolom) * 2 - 1 - 0.004);
        if (t1 <= t0) continue;
        const e = acak.antara(-0.012, 0.012);
        const u1 = 0.075 + acak.antara(-0.012, 0.022);
        const A = atap(t0, s0, q, 0.018);
        const B = atap(t1, s0, q, 0.018);
        const D = atap(t1, s1 + e, q, u1);
        const E3 = atap(t0, s1 + e, q, u1);
        const D0 = atap(t1, s1 + e, q, u1 - 0.06);
        const E0 = atap(t0, s1 + e, q, u1 - 0.06);
        const c = W(acak.pilih(SIRAP)).multiplyScalar(acak.antara(0.93, 1.06));
        if (acak() < 0.015) c.lerp(W('#6f8a60'), 0.5);
        K.segi(q > 0 ? [A, E3, D, A, D, B] : [A, D, E3, A, B, D], [c]);
        K.segi(q > 0 ? [E3, E0, D0, E3, D0, D] : [E3, D0, E0, E3, D, D0], [c.clone().multiplyScalar(0.7)]);
      }
    }
  }
  // bubungan, lisplang, tanduk silang, singok berukir
  const garisAtap = (f) => Array.from({ length: 13 }, (_, i) => f(bubungan(i / 6 - 1)));
  batang(K, garisAtap((w) => [w.x, w.y + 0.1, 0]), 0.12, 0.12, KG, 26, 7, { alur: 0 });
  for (let i = 0; i < 27; i += 1) { const w = bubungan((i + 0.5) / 13.5 - 1); K.tambah(new T.ConeGeometry(0.07, 0.2, 4), EM, [w.x, w.y + 0.27, 0], [0, 0.78, 0], 1, TANPA); }
  for (const q of [1, -1]) {
    batang(K, garisAtap((w) => [w.x * 0.955, w.e - 0.03, q * (w.z + 0.05)]), 0.06, 0.06, EM, 26, 6, { alur: 0 });
    for (let i = 0; i < 40; i += 1) {
      const w = bubungan((i + 0.5) / 20 - 1);
      const x = w.x * 0.955;
      const y = w.e - 0.06;
      const z = q * (w.z + 0.06);
      K.segi([[x - 0.075, y, z], [x + 0.075, y, z], [x, y - 0.2, z]], [W(i % 2 ? MR : '#a5764c')]);
    }
  }
  for (const s of [-1, 1]) {
    const w = bubungan(s * 0.985);
    const X0 = w.x * 0.93;
    const n = 9;
    const h = (k) => lerp(w.y - 0.12, w.e + 0.02, k);
    for (const q of [1, -1]) {
      for (let i = 0; i < n; i += 1) {
        const [a, c] = [i / n, (i + 1) / n];
        const [z0, z1] = [w.z * 0.93 * a, w.z * 0.93 * c];
        K.segi([[X0, w.e - 0.02, q * z0], [X0, w.e - 0.02, q * z1], [X0 + s * 0.05, h(c), q * z1], [X0, w.e - 0.02, q * z0], [X0 + s * 0.05, h(c), q * z1], [X0 + s * 0.05, h(a), q * z0]], [W(i % 2 ? KY : KY2).multiplyScalar(acak.antara(0.9, 1.05))]);
      }
    }
    for (let i = 0; i < 9; i += 1) { const a = (i - 4) * 0.33; b(0.04, 0.62 - 0.05 * Math.abs(i - 4), 0.07, i % 2 ? EM : MR, [X0 + s * 0.09, w.e + 0.3 + Math.cos(a) * 0.3, Math.sin(a) * 0.42], [a, 0, 0], TANPA); }
    K.tambah(silinder(0.13, 0.13, 0.06, 10), EM, [X0 + s * 0.11, w.e + 0.22, 0], [0, 0, Math.PI / 2], 1, TANPA);
    for (const q of [1, -1]) {
      batang(K, [[w.x, w.y + 0.12, -q * 0.08], [w.x * 0.99, lerp(w.y, w.e, 0.5) - 0.06, q * w.z * 0.5], [w.x * 0.965, w.e - 0.06, q * (w.z + 0.06)]], 0.07, 0.07, KG, 7, 6, { alur: 0 });
      batang(K, [[w.x, w.y - 0.05, -q * 0.1], [w.x + s * 0.16, w.y + 0.42, q * 0.12], [w.x + s * 0.12, w.y + 0.86, q * 0.42], [w.x - s * 0.1, w.y + 1.12, q * 0.5]], 0.1, 0.015, EM, 10, 6, { alur: 0 });
      batang(K, [[w.x + s * 0.13, w.y + 0.5, q * 0.2], [w.x + s * 0.32, w.y + 0.62, q * 0.12], [w.x + s * 0.34, w.y + 0.8, q * 0.2]], 0.05, 0.01, EM, 6, 5, { alur: 0 });
    }
  }
  // tempayan, cabai kering, lampu gantung
  K.tambah(putaran([[0, 0], [0.13, 0], [0.22, 0.16], [0.2, 0.32], [0.11, 0.42], [0.15, 0.48], [0, 0.46]], 9), '#b0603c', [-1, 1.4, 1.55]);
  for (let i = 0; i < 5; i += 1) K.tambah(new T.CapsuleGeometry(0.028, 0.1, 2, 4), i % 2 ? '#d8342a' : '#e8a33a', [0.92 + i * 0.05, 1.88 - 0.03 * (i % 2), 2.3], [0, 0, 0.2 * i], 1, TANPA);
  for (const s of [-1, 1]) {
    K.tambah(silinder(0.007, 0.007, 0.36, 3), '#3a2a20', [s * 0.98, 2.62, 2], undefined, 1, TANPA);
    K.tambah(new T.ConeGeometry(0.15, 0.11, 6), EM, [s * 0.98, 2.44, 2]);
    K.tambah(silinder(0.11, 0.08, 0.05, 6), EM, [s * 0.98, 2.19, 2]);
    E.tambah(silinder(0.095, 0.075, 0.18, 6), '#ffffff', [s * 0.98, 2.3, 2], undefined, 1, { ragam: 0 });
  }
  return { badan: K.geometri(), tepi: K.kulit(), lampu: E.geometri() };
}

let bahan = null;
function bahanRumah() {
  const redup = W('#8c9ca6');
  bahan ??= {
    badan: toon({
      vertexColors: true, side: T.DoubleSide, rim: 0.16, datar: true, kunci: 'rumah', bersama: true,
      kait: [kaitFragmen('', [['#include <normal_fragment_begin>', `diffuseColor.rgb*=mix(vec3(1.),vec3(${redup.r.toFixed(3)},${redup.g.toFixed(3)},${redup.b.toFixed(3)}),uGelap);\n#include <normal_fragment_begin>`]])],
    }),
    tepi: Object.assign(garis(0.021, { warna: LEMBUT }), { userData: { bersama: true } }),
    lampu: Object.assign(new T.MeshBasicMaterial(), { userData: { bersama: true } }),
  };
  return bahan;
}
export function nyalakanLampu(gelap) {
  bahanRumah().lampu.color.copy(W('#f0c388').multiplyScalar(0.92)).lerp(W('#ff9a3c').multiplyScalar(1.5), gelap);
}

/** daftar: [x, z, putar, skala]. Mengembalikan pengatur keadaan hangus. */
export function pasangRumah(induk, bentuk, daftar) {
  const M = daftar.map(([x, z, p, s]) => [x, -0.05, z, p, s]);
  const B = bahanRumah();
  const badan = pasang(induk, bentuk.badan, B.badan, M, { warna: (i) => W('#fff').multiplyScalar([1, 0.94, 1.05, 0.9][i % 4]) });
  pasang(induk, bentuk.tepi, B.tepi, M, { bayang: false, terima: false, polosan: true });
  pasang(induk, bentuk.lampu, B.lampu, M, { bayang: false, terima: false });
  return {
    hanguskan(yang) {
      M.forEach((_, i) => badan.setColorAt(i, yang[i] ? W('#6a6a70') : W('#fff').multiplyScalar([1, 0.94, 1.05, 0.9][i % 4])));
      badan.instanceColor.needsUpdate = true;
    },
  };
}
