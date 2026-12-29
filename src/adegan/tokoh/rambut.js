import * as T from 'three';
import { Kumpulan, V, W, halus, lerp } from '../alam/dasar.js';

/** Satu helai pipih meruncing: 9 ruas, punggung terang dan sisi dalam gelap. */
function helai(K, titik, w0, w1, tebal, warna) {
  const { acak } = K;
  const c = new T.CatmullRomCurve3(titik.map(V));
  const n = 9;
  const di = (k) => {
    const p = c.getPoint(k);
    const t = c.getTangent(k);
    const luar = p.clone().setY(p.y * 0.8).normalize();
    const sisi = new T.Vector3().crossVectors(t, luar).normalize();
    const nn = new T.Vector3().crossVectors(sisi, t).normalize();
    const w = k < 0.5 ? lerp(w0 * 0.75, w0, k * 2) : lerp(w0, w1, ((k - 0.5) * 2) ** 1.5);
    return [p.clone().addScaledVector(sisi, -w), p.clone().addScaledVector(nn, tebal * (1 - k * 0.6)), p.clone().addScaledVector(sisi, w), p.clone().addScaledVector(nn, -tebal * 0.55)].map((v) => v.toArray());
  };
  const a = W(warna).multiplyScalar(acak.antara(0.9, 1.12));
  const [a2, a3] = [a.clone().multiplyScalar(1.35), a.clone().multiplyScalar(0.7)];
  let q = di(0);
  for (let i = 1; i <= n; i += 1) {
    const r = di(i / n);
    const [L, M, R, B] = q;
    const [l, m, s, b] = r;
    K.segi([L, l, m, L, m, M], [a], 0, null, true);
    K.segi([M, m, s, M, s, R], [a2], 0, null, true);
    K.segi([L, B, b, L, b, l], [a3], 0, null, true);
    K.segi([B, R, s, B, s, b], [a3], 0, null, true);
    q = r;
  }
}

function batok(K, warna, tepiDepan, tepiBelakang = -0.72) {
  const g = new T.SphereGeometry(1.05, 24, 18).toNonIndexed();
  const a = g.attributes.position;
  const o = [];
  for (let i = 0; i < a.count; i += 3) {
    let y = 0;
    let z = 0;
    for (let j = 0; j < 3; j += 1) { y += a.getY(i + j) / 3; z += a.getZ(i + j) / 3; }
    if (y > (z > 0.05 ? tepiDepan(z) : tepiBelakang)) for (let j = 0; j < 3; j += 1) o.push(a.getX(i + j), a.getY(i + j), a.getZ(i + j) - 0.02);
  }
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.Float32BufferAttribute(o, 3));
  q.computeVertexNormals();
  K.tambah(q, warna, undefined, undefined, 1, { ragam: 0.03 });
}
const bola = (th, ph, r) => [Math.sin(ph) * Math.sin(th) * r, Math.cos(ph) * r, Math.sin(ph) * Math.cos(th) * r];

/**
 * Rambut dalam satuan setengah ukuran kepala. Mengembalikan kumpulan untuk kepala dan, bila ada, untuk kuncir.
 * gaya: kuncir (Aruna), gondrong (Zabx), pendek, sanggul, cepol
 */
export function buatRambut(acak, gaya, warna) {
  const K = new Kumpulan(acak);
  const L = (p, w0, w1, t) => helai(K, p, w0, w1, t, warna);
  let kuncir = null;
  if (gaya === 'kuncir' || gaya === 'sanggul') {
    batok(K, warna, (z) => lerp(-0.1, 0.62, halus(z, 0.05, 0.75)));
    const pucuk = [0, 0.72, -0.92];
    for (let i = 0; i < 15; i += 1) {
      const a = (i / 14 - 0.5) * 4.6;
      const s = bola(a, 1.32 + 0.12 * Math.cos(a * 2), 1.07);
      const m = bola(a * 0.92, 0.72, 1.17);
      if (s[2] > 0.55) s[1] = 0.6;
      L([s, m, [m[0] * 0.12, pucuk[1] + 0.12, pucuk[2] + 0.12], pucuk], 0.21, 0.06, 0.075);
    }
    if (gaya === 'kuncir') {
      // poni belah samping yang menyapu dahi, dengan untaian panjang membingkai wajah
      const poni = [
        [[0.3, 1.08, 0.36], [0.02, 0.98, 1.02], [-0.42, 0.62, 1.16], [-0.86, 0.12, 0.96]],
        [[0.34, 1.08, 0.36], [0.12, 0.96, 1.06], [-0.2, 0.62, 1.22], [-0.56, 0.24, 1.13]],
        [[0.36, 1.08, 0.36], [0.24, 0.96, 1.06], [0.02, 0.68, 1.23], [-0.22, 0.36, 1.2]],
        [[0.4, 1.08, 0.36], [0.52, 0.96, 0.98], [0.76, 0.6, 1.05], [0.96, 0.1, 0.86]],
        [[0.38, 1.08, 0.36], [0.42, 0.98, 1.04], [0.54, 0.7, 1.16], [0.7, 0.36, 1.08]],
      ];
      for (const p of poni) L(p, 0.2, 0.014, 0.085);
      for (const s of [-1, 1]) {
        L([[s * 0.72, 0.72, 0.55], [s * 1.08, 0.3, 0.62], [s * 1.13, -0.42, 0.62], [s * 0.98, -1.18, 0.66], [s * 1.02, -1.62, 0.6]], 0.17, 0.012, 0.08);
        L([[s * 0.8, 0.6, 0.34], [s * 1.13, 0.1, 0.36], [s * 1.18, -0.55, 0.34], [s * 1.1, -1.3, 0.4]], 0.16, 0.012, 0.075);
        L([[s * 0.86, 0.5, 0.12], [s * 1.13, 0.0, 0.08], [s * 1.12, -0.42, 0.02], [s * 1.02, -0.74, -0.02]], 0.15, 0.02, 0.07);
      }
      const Q = new Kumpulan(acak);
      Q.tambah(new T.TorusGeometry(0.21, 0.07, 6, 14), '#f0b84a', [0, 0.02, -0.1], [0.35, 0, 0]);
      for (const s of [-1, 1]) {
        helai(Q, [[0, 0.02, -0.2], [s * 0.34, 0.26, -0.28], [s * 0.58, 0.02, -0.34]], 0.14, 0.12, 0.035, '#c8323a');
        helai(Q, [[0, 0, -0.22], [s * 0.22, -0.4, -0.4], [s * 0.38, -0.95, -0.36]], 0.09, 0.1, 0.03, '#c8323a');
      }
      for (let i = 0; i < 11; i += 1) {
        const a = (i / 11) * 6.283;
        const x = Math.cos(a) * 0.17;
        const z = Math.sin(a) * 0.14;
        const l = acak.antara(0.88, 1.18);
        helai(Q, [[x * 0.5, 0.02 + z * 0.3, -0.08], [x * 1.6, 0.16 + z, -0.52], [x * 2.3, -0.55 * l, -0.82 + z], [x * 1.9 + 0.05, -1.5 * l, -0.7 + z], [x * 0.8, -2.45 * l, -0.84 + z * 0.5]], 0.17, 0.012, 0.075, warna);
      }
      kuncir = Q;
    } else {
      for (const [x, y, l, b] of [[-0.62, 0.62, 0.62, -0.16], [-0.36, 0.72, 0.5, -0.12], [-0.08, 0.77, 0.42, -0.1], [0.22, 0.76, 0.5, 0.12], [0.5, 0.68, 0.62, 0.16]]) L([[x * 0.35, 1.06, 0.32], [x * 0.85, y + 0.24, 0.98], [x + b * 0.4, y - 0.1, 1.17], [x + b * 1.7, y - l * 0.82, 1.13]], 0.21, 0.012, 0.085);
      for (const s of [-1, 1]) L([[s * 0.72, 0.66, 0.5], [s * 1.03, 0.3, 0.42], [s * 1.1, -0.2, 0.44], [s, -0.78, 0.52]], 0.15, 0.012, 0.07);
      K.tambah(new T.IcosahedronGeometry(0.42, 2), warna, [0, 0.75, -1.2], undefined, [1.1, 0.95, 0.85]);
      for (let i = 0; i < 6; i += 1) { const a = i * 1.05; L([[Math.cos(a) * 0.1, 0.75 + Math.sin(a) * 0.1, -1.6], [Math.cos(a + 0.6) * 0.36, 0.75 + Math.sin(a + 0.6) * 0.33, -1.46], [Math.cos(a + 1.3) * 0.48, 0.75 + Math.sin(a + 1.3) * 0.42, -1.18]], 0.13, 0.05, 0.06); }
      for (let i = 0; i < 5; i += 1) { const a = (i / 5) * 6.28; K.tambah(new T.ConeGeometry(0.1, 0.26, 4), '#fff3e0', [0.5 + Math.cos(a) * 0.13, 0.78 + Math.sin(a) * 0.13, -1], [0, 0, a - 1.57], [1, 1, 0.4], { garis: false }); }
      K.tambah(new T.IcosahedronGeometry(0.07, 0), '#ffd24a', [0.52, 0.78, -0.95], undefined, 1, { garis: false });
    }
    return { K, kuncir };
  }
  batok(K, warna, (z) => lerp(-0.1, 0.6, halus(z, 0.05, 0.75)));
  const panjang = gaya === 'gondrong' ? 1 : gaya === 'cepol' ? 0.1 : 0.45;
  const n = 17;
  for (let i = 0; i < n; i += 1) {
    // gondrong: helai samping dimulai di belakang telinga supaya wajah tetap terbuka saat menoleh
    const a = gaya === 'gondrong' ? 1.42 + (i / (n - 1)) * 3.44 : 0.92 + (i / (n - 1)) * 4.44;
    const s = Math.sin(a);
    const c = Math.cos(a);
    const j = i % 2;
    const tepi = gaya === 'gondrong' ? 0.55 + 0.45 * Math.sin((i / (n - 1)) * Math.PI) : 1;
    L([[s * 0.25, 1.05, c * 0.25], [s * 0.92, 0.72, c * 0.92], [s * 1.16, 0.02 - 0.1 * j, c * 1.13], [s * (1.12 + 0.12 * j), -0.42 - 0.62 * panjang * tepi - (j ? 0.18 : 0) * panjang, c * 1.12 - 0.08]], 0.24, 0.02, 0.085);
  }
  if (gaya === 'gondrong') {
    // rambut depan disisir ke belakang dua lapis dan ditahan ikat kepala tipis
    for (let lapis = 0; lapis < 2; lapis += 1) {
      const m = 7 - lapis;
      for (let i = 0; i < m; i += 1) {
        const a = (i / (m - 1) - 0.5) * 2.5 + acak.antara(-0.07, 0.07);
        const s = Math.sin(a);
        const c = Math.cos(a);
        const h = 0.06 * lapis + acak.antara(-0.02, 0.04);
        const geser = acak.antara(-0.12, 0.12);
        L([[s * 0.99, 0.58, c * 0.99], [s * 0.88 + geser * 0.3, 0.98 + h, c * 0.82], [s * 0.46 + geser, 1.2 + h, c * 0.2 - 0.1], [s * 0.4 + geser, 1.02 + h, -0.72 - 0.12 * lapis], [s * 0.45, 0.5, -1.16]], acak.antara(0.17, 0.25), 0.03, 0.09);
      }
    }
    for (const [x, l] of [[-0.34, 0.26], [0.18, 0.2], [0.5, 0.3]]) L([[x * 0.8, 0.86, 0.86], [x * 1.05, 0.78, 1.16], [x * 1.25, 0.6 - l * 0.4, 1.24], [x * 1.3 + 0.06, 0.52 - l, 1.18]], 0.07, 0.01, 0.045);
    for (const s of [-1, 1]) {
      L([[s * 0.98, 0.42, 0.36], [s * 1.12, 0.02, 0.36], [s * 1.14, -0.36, 0.3], [s * 1.08, -0.74, 0.34]], 0.11, 0.014, 0.06);
      L([[s * 0.96, 0.46, 0.12], [s * 1.16, 0.02, 0.12], [s * 1.18, -0.5, 0.06], [s * 1.12, -0.98, 0.1]], 0.15, 0.016, 0.07);
    }
    K.tambah(new T.TorusGeometry(1.07, 0.062, 6, 28), '#7d2f30', [0, 0.52, -0.02], [Math.PI / 2 + 0.14, 0, 0], [1.02, 1.04, 1.3]);
    for (let i = 0; i < 7; i += 1) { const a = (i / 6 - 0.5) * 1.7; K.tambah(new T.OctahedronGeometry(0.06), '#e0b25a', [Math.sin(a) * 1.13, 0.67 - 0.14 * Math.cos(a), Math.cos(a) * 1.16], [0, a, 0], [0.8, 1.2, 0.4], { garis: false }); }
    for (const s of [-1, 1]) helai(K, [[s * 0.1, 0.42, -1.12], [s * 0.3, 0.05, -1.34], [s * 0.36, -0.45, -1.28]], 0.09, 0.08, 0.03, '#7d2f30');
  } else {
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 8 - 0.5) * 2.1;
      const s = Math.sin(a);
      const c = Math.cos(a);
      const j = (i % 3) * 0.05;
      L([[s * 0.12, 1.06, 0], [s * 0.62, 1.02, c * 0.62], [s * 0.95, 0.8 - j, c * 0.98], [s * 1.05 + 0.1, 0.5 - j * 2, c * 1.05]], 0.18, 0.015, 0.08);
    }
  }
  for (let i = 0; i < 8; i += 1) {
    const a = i * 0.78;
    L([[Math.sin(a) * 0.1, 1, Math.cos(a) * 0.1 - 0.1], [Math.sin(a) * 0.4, 1.17, Math.cos(a) * 0.4 - 0.12], [Math.sin(a) * 0.78, 1.13, Math.cos(a) * 0.72 - 0.2]], 0.16, 0.01, 0.08);
  }
  if (gaya === 'cepol') {
    K.tambah(new T.IcosahedronGeometry(0.36, 2), warna, [0, 1.28, -0.25], undefined, [1, 0.9, 1]);
    K.tambah(new T.TorusGeometry(0.24, 0.06, 6, 14), '#c9a263', [0, 1.06, -0.22], [Math.PI / 2 - 0.2, 0, 0]);
  }
  return { K, kuncir };
}
