import * as T from 'three';
import { U, garis, polos, tekstur, toon } from '../bahan.js';
import { Kumpulan, W, batang, kotak, lerp, silinder } from '../alam/dasar.js';
import { kain } from '../alam/kain.js';
import { kedip } from '../alam/api.js';

const EMAS = '#f0b84a';
const EMAS2 = '#d9a441';
const TANPA = { garis: false };
let bahan = null;
const bahanSenjata = () => (bahan ??= toon({ vertexColors: true, side: T.DoubleSide, rim: 0.45, datar: true, kunci: 'senjata', bersama: true }));

function jadikan(K, induk, tebal = 0.012) {
  const m = new T.Mesh(K.geometri(), bahanSenjata());
  m.castShadow = m.receiveShadow = true;
  if (tebal && K.tepi.length) m.add(polos(new T.Mesh(K.kulit(), garis(tebal))));
  induk.add(m);
  return m;
}
const permata = (K, w, p, s = 1) => K.tambah(new T.OctahedronGeometry(0.034), w, p, undefined, s, TANPA);

// Semua senjata: sumbu +Y arah senjata, titik nol di pusat genggaman, +X sisi tajam.
export function pedang(induk, acak) {
  const K = new Kumpulan(acak);
  K.tambah(silinder(0.03, 0.034, 0.27), '#5a2a22', [0, -0.01, 0]);
  for (let i = 0; i < 7; i += 1) K.tambah(new T.TorusGeometry(0.035, 0.0085, 5, 9), i % 2 ? '#c9973f' : '#7a3a2a', [0, -0.125 + i * 0.038, 0], [Math.PI / 2, 0.16, 0], 1, TANPA);
  K.tambah(new T.IcosahedronGeometry(0.056, 1), EMAS, [0, -0.18, 0], undefined, [1, 0.85, 1]);
  permata(K, '#d8342a', [0, -0.18, 0.045]);
  permata(K, '#d8342a', [0, -0.18, -0.045]);
  for (const s of [-1, 1]) {
    batang(K, [[0, 0.14, 0], [s * 0.1, 0.13, 0], [s * 0.185, 0.165, 0], [s * 0.215, 0.225, 0]], 0.036, 0.02, EMAS, 8, 6, { alur: 0 });
    K.tambah(new T.IcosahedronGeometry(0.03, 1), '#ffd879', [s * 0.217, 0.235, 0], undefined, 1, TANPA);
  }
  K.tambah(silinder(0.06, 0.05, 0.07, 6), EMAS, [0, 0.145, 0], [0, 0.5, 0], [1, 1, 0.7]);
  for (const z of [0.04, -0.04]) K.tambah(new T.OctahedronGeometry(0.04), '#ff5a4a', [0, 0.15, z], undefined, [1, 1.2, 0.5], TANPA);
  const pn = [[0.18, 0.074, 0.02], [0.3, 0.082, 0.022], [0.8, 0.075, 0.019], [1.15, 0.066, 0.016], [1.36, 0.045, 0.012], [1.5, 0.001, 0.001]];
  const [c1, c2, c3, ce] = ['#e9eef4', '#aab6c6', '#7e8ba0', '#ffffff'].map(W);
  for (let i = 0; i < pn.length - 1; i += 1) {
    const [a, w, d] = pn[i];
    const [b, v, e] = pn[i + 1];
    for (const z of [1, -1]) {
      for (const s of [1, -1]) {
        const [A, B, D, E] = [[0, a, z * d * 0.55], [s * w * 0.3, a, z * d], [s * w * 0.82, a, z * d * 0.42], [s * w, a, 0]];
        const [A2, B2, D2, E2] = [[0, b, z * e * 0.55], [s * v * 0.3, b, z * e], [s * v * 0.82, b, z * e * 0.42], [s * v, b, 0]];
        K.segi([A, B, B2, A, B2, A2], [c3], 0, null, true);
        K.segi([B, D, D2, B, D2, B2], [s * z > 0 ? c1 : c2], 0, null, true);
        K.segi([D, E, E2, D, E2, D2], [ce], 0, null, true);
      }
    }
  }
  for (const z of [1, -1]) for (let i = 0; i < 5; i += 1) { const y = 0.27 + i * 0.085; K.segi([[-0.016, y, z * 0.0245], [0.016, y, z * 0.0245], [0, y + 0.06, z * 0.0245]], [W(EMAS)]); }
  jadikan(K, induk, 0.011);
  return { ujung: new T.Vector3(0, 1.46, 0), pangkal: new T.Vector3(0, 0.42, 0) };
}

export function sarung(K) {
  K.tambah(kotak(0.13, 1, 0.055), '#7a2a24', [0, -0.5, 0]);
  for (const y of [-0.02, -0.5, -0.95]) K.tambah(kotak(0.15, 0.07, 0.075), EMAS, [0, y, 0]);
  K.tambah(new T.ConeGeometry(0.075, 0.12, 4), EMAS, [0, -1.05, 0], [Math.PI, 0.78, 0]);
  for (let i = 0; i < 5; i += 1) K.tambah(new T.OctahedronGeometry(0.03), EMAS, [0, -0.14 - i * 0.07, 0.03], undefined, [1, 1.3, 0.4], TANPA);
}

export function kapak(induk, acak) {
  const K = new Kumpulan(acak);
  K.tambah(silinder(0.034, 0.04, 1.32), '#8a5a38', [0, 0.24, 0]);
  for (let i = 0; i < 9; i += 1) K.tambah(new T.TorusGeometry(0.043, 0.011, 5, 9), i % 2 ? '#6a3a28' : '#9a5a3a', [0, -0.16 + i * 0.038, 0], [Math.PI / 2, 0.2, 0], 1, TANPA);
  K.tambah(silinder(0.055, 0.048, 0.09), EMAS2, [0, -0.42, 0]);
  K.tambah(new T.TorusGeometry(0.045, 0.012, 5, 10), EMAS2, [0, -0.5, 0]);
  for (const y of [0.42, 0.56, 0.88]) K.tambah(silinder(0.05, 0.05, 0.045), EMAS2, [0, y, 0]);
  K.tambah(kotak(0.15, 0.24, 0.1), '#6d7684', [0, 0.72, 0]);
  K.tambah(new T.ConeGeometry(0.05, 0.17, 5), EMAS2, [0, 0.98, 0]);
  // bilah bulan sabit
  const n = 14;
  const luar = [];
  const tengah = [];
  const dalam = [];
  for (let i = 0; i <= n; i += 1) {
    const k = (i / n) * 2 - 1;
    luar.push([0.44 - 0.16 * k * k, 0.72 + k * 0.39 + 0.05 * k ** 3]);
    tengah.push([0.375 - 0.17 * k * k, 0.72 + k * 0.345]);
    dalam.push([0.07 + 0.06 * k * k, 0.72 + k * (0.11 + 0.2 * k * k)]);
  }
  const [cS, cS2, cE, cG] = ['#8d98a8', '#a9b4c2', '#f4f8fc', EMAS].map(W);
  for (let i = 0; i < n; i += 1) {
    for (const z of [1, -1]) {
      const p = (q, d) => [q[0], q[1], z * d];
      K.segi([p(dalam[i], 0.036), p(tengah[i], 0.026), p(tengah[i + 1], 0.026), p(dalam[i], 0.036), p(tengah[i + 1], 0.026), p(dalam[i + 1], 0.036)], [i % 2 ? cS : cS2], 0, null, true);
      K.segi([p(tengah[i], 0.026), p(luar[i], 0.001), p(luar[i + 1], 0.001), p(tengah[i], 0.026), p(luar[i + 1], 0.001), p(tengah[i + 1], 0.026)], [cE], 0, null, true);
      if (i > 2 && i < n - 3) {
        const m0 = lerp(dalam[i][0], tengah[i][0], 0.45);
        const m1 = lerp(dalam[i][0], tengah[i][0], 0.86);
        K.segi([[m0, dalam[i][1] * 0.6 + tengah[i][1] * 0.4, z * 0.038], [m0, dalam[i + 1][1] * 0.6 + tengah[i + 1][1] * 0.4, z * 0.038], [m1, (tengah[i][1] + tengah[i + 1][1]) / 2, z * 0.034]], [cG]);
      }
    }
  }
  batang(K, [[-0.06, 0.72, 0], [-0.2, 0.74, 0], [-0.32, 0.68, 0]], 0.06, 0.008, '#8d98a8', 5, 5, { alur: 0 });
  jadikan(K, induk, 0.013);
  return { ujung: new T.Vector3(0.42, 0.95, 0), pangkal: new T.Vector3(0.36, 0.42, 0) };
}

const lukisPerisai = (acak) => tekstur(512, 512, (g) => {
  g.fillStyle = '#8a5534';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9; i += 1) {
    g.fillStyle = `rgb(${128 + acak.antara(-16, 18)},${78 + acak.antara(-10, 10)},${48 + acak.antara(-6, 6)})`;
    g.fillRect(i * 57, 0, 55, 512);
    g.fillStyle = '#4a2a1c';
    g.fillRect(i * 57 + 54, 0, 4, 512);
  }
  g.translate(256, 256);
  g.fillStyle = '#2a5454';
  g.beginPath(); g.arc(0, 0, 196, 0, 7); g.fill();
  g.strokeStyle = g.fillStyle = '#c9a263';
  g.lineWidth = 7;
  g.beginPath(); g.arc(0, 0, 196, 0, 7); g.stroke();
  const tiga = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.fill(); };
  for (let i = 0; i < 16; i += 1) {
    g.save();
    g.rotate((i / 16) * 6.283);
    tiga(-34, -190, 0, -118, 34, -190);
    g.fillStyle = '#7d2f30';
    tiga(-15, -186, 0, -152, 15, -186);
    g.restore();
    g.fillStyle = '#c9a263';
  }
  for (let i = 0; i < 8; i += 1) {
    g.save();
    g.rotate((i / 8) * 6.283);
    g.beginPath(); g.moveTo(0, -108); g.lineTo(20, -60); g.lineTo(0, -34); g.lineTo(-20, -60); g.fill();
    g.restore();
  }
});

export function perisai(induk, acak) {
  const g = new T.Group();
  induk.add(g);
  g.position.set(0, 0, 0.12);
  const r = 0.56;
  const q = new T.SphereGeometry(1.15, 30, 8, 0, 6.2832, 0, Math.asin(r / 1.15));
  q.rotateX(Math.PI / 2);
  q.translate(0, 0, -1.15 * Math.cos(Math.asin(r / 1.15)));
  const a = q.attributes.position;
  const u = q.attributes.uv;
  for (let i = 0; i < a.count; i += 1) u.setXY(i, 0.5 + (a.getX(i) / r) * 0.5, 0.5 + (a.getY(i) / r) * 0.5);
  const m = new T.Mesh(q, toon({ map: lukisPerisai(acak), rim: 0.3, kunci: 'perisai' }));
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  const K = new Kumpulan(acak);
  K.tambah(silinder(r * 0.99, r * 0.99, 0.03, 30), '#6a4029', [0, 0, -0.005], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i += 1) K.tambah(kotak(0.16, 0.98 - 0.18 * Math.abs(i - 2) * 0.9, 0.02), i % 2 ? '#7a4a30' : '#8a5638', [-0.36 + i * 0.18, 0, -0.026], undefined, 1, TANPA);
  K.tambah(new T.TorusGeometry(r, 0.042, 7, 32), '#a4aebb', [0, 0, 0]);
  for (let i = 0; i < 12; i += 1) { const w = (i / 12) * 6.283; K.tambah(new T.IcosahedronGeometry(0.026, 0), EMAS, [Math.cos(w) * r, Math.sin(w) * r, 0.045], undefined, 1, TANPA); }
  K.tambah(new T.SphereGeometry(0.13, 12, 6, 0, 6.2832, 0, 1.45), '#c4ccd6', [0, 0, 0.125], [Math.PI / 2, 0, 0]);
  K.tambah(new T.TorusGeometry(0.135, 0.022, 6, 16), EMAS, [0, 0, 0.135]);
  K.tambah(new T.ConeGeometry(0.035, 0.09, 6), EMAS, [0, 0, 0.27], [Math.PI / 2, 0, 0]);
  K.tambah(silinder(0.026, 0.026, 0.34, 7), '#5a3422', [0, 0, -0.115]);
  for (const s of [-1, 1]) K.tambah(kotak(0.05, 0.05, 0.11), '#a4aebb', [0, s * 0.17, -0.07]);
  jadikan(K, g, 0.012);
  return { ujung: new T.Vector3(0, 0, 0.3), pangkal: new T.Vector3(0, 0, 0) };
}

export function tongkat(induk, acak) {
  const K = new Kumpulan(acak);
  batang(K, [[0, -1.22, 0], [0.02, -0.7, 0.012], [-0.015, -0.2, -0.01], [0.012, 0.3, 0.01], [0, 0.8, 0]], 0.036, 0.047, '#8a5a3c', 22, 7, { alur: 0.16 });
  for (let i = 0; i < 26; i += 1) { const w = i * 0.62; K.tambah(new T.IcosahedronGeometry(0.016, 0), '#c98a4e', [Math.cos(w) * 0.05, 0.36 + i * 0.017, Math.sin(w) * 0.05], undefined, 1, TANPA); }
  for (let i = 0; i < 8; i += 1) K.tambah(new T.TorusGeometry(0.049, 0.011, 5, 9), i % 2 ? '#5a37b0' : '#3f2682', [0, -0.14 + i * 0.04, 0], [Math.PI / 2, 0.15, 0], 1, TANPA);
  for (const y of [-1.2, -0.22, 0.22, 0.8]) K.tambah(silinder(0.066, 0.058, 0.06), EMAS, [0, y, 0]);
  for (let i = 0; i < 4; i += 1) {
    const w = i * 1.571 + 0.4;
    const [c, s] = [Math.cos(w), Math.sin(w)];
    batang(K, [[c * 0.03, 0.8, s * 0.03], [c * 0.17, 0.92, s * 0.17], [c * 0.2, 1.08, s * 0.2], [c * 0.1, 1.28, s * 0.1], [c * 0.12, 1.36, s * 0.12]], 0.034, 0.008, i % 2 ? '#8a5a3c' : '#a06a44', 9, 5, { alur: 0.1 });
  }
  jadikan(K, induk, 0.012);
  const kristal = new T.Mesh(new T.OctahedronGeometry(0.115, 0), new T.MeshBasicMaterial({ color: W('#62c8b4').multiplyScalar(1.05) }));
  kristal.scale.set(1, 1.5, 1);
  const inti = new T.Mesh(new T.OctahedronGeometry(0.07, 0), new T.MeshBasicMaterial({ color: W('#e6fff0').multiplyScalar(1.25) }));
  inti.scale.set(1, 1.5, 1);
  inti.position.set(-0.02, 0.01, 0.05);
  kristal.add(inti, polos(new T.Mesh(kristal.geometry, garis(0.012))));
  induk.add(kristal);
  for (const s of [-1, 1]) {
    const k = kain(induk, [s * 0.045, 0.76, s * 0.05], 0.13, 0.46, { warna: 0, ulang: 0.25 });
    k.rotation.y = s * 0.4;
  }
  const f = acak() * 6;
  const dasar = kristal.material.color.clone();
  return {
    ujung: new T.Vector3(0, 1.08, 0), pangkal: new T.Vector3(0, 0.8, 0), nyala: 0,
    tik(t) {
      kristal.rotation.y = t * 1.1 + f;
      kristal.position.y = 1.07 + 0.015 * Math.sin(t * 2.2 + f);
      kristal.material.color.copy(dasar).multiplyScalar(1 + this.nyala * 2.2).lerp(W('#ff9a3a').multiplyScalar(2.4), Math.min(0.75, this.nyala * 0.75));
    },
  };
}

export function pelita(induk, acak) {
  const K = new Kumpulan(acak);
  K.tambah(new T.TorusGeometry(0.07, 0.012, 5, 14), EMAS2, [0, 0, 0], [0, Math.PI / 2, 0]);
  jadikan(K, induk, 0.01);
  const gantung = new T.Group();
  gantung.position.y = -0.06;
  induk.add(gantung);
  const Q = new Kumpulan(acak);
  Q.tambah(silinder(0.008, 0.008, 0.12, 4), EMAS2, [0, -0.05, 0]);
  Q.tambah(new T.ConeGeometry(0.12, 0.1, 6), EMAS2, [0, -0.14, 0]);
  Q.tambah(silinder(0.105, 0.09, 0.04, 6), EMAS2, [0, -0.41, 0]);
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.283; Q.tambah(silinder(0.01, 0.01, 0.22, 4), '#b07a2e', [Math.cos(a) * 0.092, -0.3, Math.sin(a) * 0.092]); }
  jadikan(Q, gantung, 0.01);
  const e = new T.Mesh(silinder(0.078, 0.07, 0.2, 6), new T.MeshBasicMaterial({ color: '#ffdc8a' }));
  e.position.y = -0.3;
  gantung.add(e);
  const dasar = W('#ffdc8a').multiplyScalar(1.35);
  const f = acak() * 6;
  const _p = new T.Vector3();
  return {
    gantung, ujung: new T.Vector3(0, -0.36, 0), pangkal: new T.Vector3(0, -0.1, 0), nyala: 0,
    tik(t, lampu) {
      e.material.color.copy(dasar).multiplyScalar(1 + this.nyala * 2.5);
      if (!lampu) return;
      e.getWorldPosition(_p);
      lampu.tambah(_p.x, _p.y, _p.z, '#ffc870', (1.4 + this.nyala * 12) * (0.55 + 0.45 * Math.max(U.gelap.value, U.corak.value.r < 0.9 ? 1 : 0)) * (1 + 0.2 * kedip(t * 3, f)), 5 + this.nyala * 6, 1.6);
    },
  };
}

export function keris(K) {
  batang(K, [[0, 0, 0], [0.02, -0.2, 0], [0, -0.42, 0.02]], 0.045, 0.02, '#8a4a2a', 7, 6, { alur: 0.05 });
  K.tambah(kotak(0.2, 0.06, 0.055), EMAS2, [0.02, 0.02, 0], [0, 0, 0.12]);
  batang(K, [[0, 0.04, 0], [0.01, 0.12, 0], [0.06, 0.19, 0], [0.1, 0.19, 0]], 0.03, 0.024, '#5a2f20', 6, 6, { alur: 0.1 });
  K.tambah(silinder(0.036, 0.036, 0.025), EMAS, [0, 0.06, 0]);
  K.tambah(silinder(0.034, 0.03, 0.03), EMAS, [0.012, -0.24, 0]);
}
