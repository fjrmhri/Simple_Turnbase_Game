import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kumpulan, V, W, arahkan, bahanAlam, batang, halus, lembar, lerp, pasang, rumpun, silinder } from './dasar.js';

const HIJAU = [
  ['#4a8a48', '#589750', '#66a357', '#508f4b', '#75ad5e'],
  ['#3d7f52', '#4a8c5a', '#5a9a62', '#438554', '#68a66c'],
  ['#6f9a4c', '#7ea656', '#8cb060', '#76a051', '#9aba6a'],
];
const PAKU = ['#5da24a', '#77b552', '#4a9048'];
const KAYU = '#7a5238';

function pohon(acak, j) {
  const D = new Kumpulan(acak);
  const B = new Kumpulan(acak);
  const H = HIJAU[j];
  const t = [4.4, 5.4, 3.6][j];
  const m = acak.antara(-0.3, 0.3);
  batang(B, [[0, -0.3, 0], [m * 0.3, t * 0.35, 0.1], [m, t * 0.72, -0.1], [m * 1.2, t * 0.95, 0]], 0.34, 0.13, KAYU, 10, 8);
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.05 + acak.antara(-0.2, 0.2);
    const l = acak.antara(0.68, 0.95);
    batang(B, [[Math.cos(a) * 0.16, 0.46, Math.sin(a) * 0.16], [Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.42], [Math.cos(a) * l, -0.14, Math.sin(a) * l]], 0.16, 0.035, KAYU, 5, 5);
  }
  const cabang = [];
  const nb = j === 1 ? 7 : 6;
  for (let i = 0; i < nb; i += 1) {
    const a = (i / nb) * 6.28 + acak.antara(-0.3, 0.3);
    const l = acak.antara(1, 1.7);
    const y0 = t * acak.antara(0.5, 0.78);
    const y1 = y0 + acak.antara(0.55, 1.25);
    batang(B, [[m * 0.8, y0, 0], [m * 0.8 + Math.cos(a) * l * 0.5, y0 + 0.32, Math.sin(a) * l * 0.5], [m * 0.8 + Math.cos(a) * l, y1, Math.sin(a) * l]], 0.12, 0.04, KAYU, 5, 5);
    batang(B, [[m * 0.8 + Math.cos(a) * l * 0.55, y0 + 0.36, Math.sin(a) * l * 0.55], [m * 0.8 + Math.cos(a + 0.5) * l * 0.85, y1 - 0.1, Math.sin(a + 0.5) * l * 0.85]], 0.05, 0.015, KAYU, 3, 4, { garis: false });
    cabang.push([[m * 0.8 + Math.cos(a) * l * 1.12, y1 + 0.3, Math.sin(a) * l * 1.12], acak.antara(0.72, 0.98)]);
  }
  for (const [p, r] of cabang) rumpun(D, p, r, 72, H, 0.8);
  rumpun(D, [m, t + 0.75, 0], 1.18, 104, H, 1);
  rumpun(D, [m + 0.5, t + 0.2, 0.62], 0.86, 66, H, 0.9);
  rumpun(D, [m - 0.55, t + 0.25, -0.55], 0.9, 66, H, 0.9);
  return { daun: D.geometri(), kayu: B.geometri(), tepi: B.kulit() };
}

function pohonJauh(acak, j) {
  const D = new Kumpulan(acak);
  D.tambah(silinder(0.08, 0.17, 1.5, 5), '#6a4a36', [0, 0.6, 0]);
  for (const [x, y, z, r] of [[0, 2.2, 0, 1.05], [0.62, 1.65, 0.3, 0.72], [-0.6, 1.7, -0.2, 0.76], [0.05, 1.6, 0.65, 0.66]]) rumpun(D, [x, y, z], r, 26, HIJAU[j], 0.6, 0.85, 1.25);
  return { daun: D.geometri() };
}

const TINGGI_KELAPA = 6.6;
function kelapa(acak, miring) {
  const h = TINGGI_KELAPA;
  const D = new Kumpulan(acak);
  const B = new Kumpulan(acak);
  const c = new T.CatmullRomCurve3([V([0, -0.3, 0]), V([miring * 0.12, h * 0.3, 0]), V([miring * 0.5, h * 0.68, 0.05]), V([miring, h, 0])]);
  const n = Math.round(h * 4.2);
  for (let i = 0; i < n; i += 1) {
    const r = lerp(0.23, 0.105, (i / n) ** 0.55) + (i < 2 ? 0.09 - 0.04 * i : 0);
    const q = arahkan(c.getPointAt(i / n), c.getPointAt((i + 1) / n));
    B.tambah(new T.CylinderGeometry(r * 1.13, r * 0.93, q.panjang * 1.04, 8), i % 2 ? '#a17a58' : '#8b6648', q.tengah, q.rot, 1, { ragam: 0.06 });
  }
  const u = c.getPoint(1);
  for (let i = 0; i < 7; i += 1) {
    const a = i * 0.9;
    const q = i < 4 ? 0.25 : 0.17;
    D.tambah(new T.IcosahedronGeometry(0.155, 1), i % 3 ? '#8f9a3c' : '#b98a3e', [u.x + Math.cos(a) * q, u.y - 0.16 - (i > 3 ? 0.17 : 0), u.z + Math.sin(a) * q], [0, a, 0], [1, 1.2, 1], { goyang: 0.1 });
  }
  const pelepah = (az, L, dongak, jatuh, corak, goyang) => {
    const N1 = 18;
    const ca = Math.cos(az);
    const sa = Math.sin(az);
    const pt = (k) => { const x = L * (k - 0.12 * k * k); return new T.Vector3(ca * x, Math.sin(dongak) * L * k - jatuh * k * k * k * L, sa * x); };
    const sm = new T.Vector3(-sa, 0, ca);
    let lalu = pt(0);
    for (let i = 0; i < N1; i += 1) {
      const k = (i + 0.6) / N1;
      const p = pt(k);
      const tg = pt(Math.min(1, k + 0.05)).sub(p).normalize();
      const nm = new T.Vector3().crossVectors(tg, sm).normalize();
      if (nm.y < 0) nm.negate();
      const w = 0.036 * (1 - k) + 0.008;
      const A = lalu.clone().add(u);
      const B2 = p.clone().add(u);
      const q = (v, s) => v.clone().addScaledVector(sm, s * w).toArray();
      D.segi([q(A, -1), q(A, 1), q(B2, 1), q(A, -1), q(B2, 1), q(B2, -1)], [W('#b9b25a')], goyang * k, Array(6).fill(nm.toArray()));
      lalu = p;
      if (i < 1) continue;
      const ln = L * 0.36 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.13)) ** 0.7;
      for (const s of [-1, 1]) {
        const dr = sm.clone().multiplyScalar(s).addScaledVector(tg, 0.62).addScaledVector(nm, -0.32 - 0.4 * k).normalize();
        const wd = tg.clone().multiplyScalar(ln * 0.105);
        const b0 = p.clone().add(u);
        const m = b0.clone().addScaledVector(dr, ln * 0.5).addScaledVector(nm, ln * 0.07);
        const e = b0.clone().addScaledVector(dr, ln).addScaledVector(nm, -ln * 0.2);
        const c1 = W(acak.pilih(corak)).multiplyScalar(acak.antara(0.88, 1.12));
        const c2 = c1.clone().multiplyScalar(1.18);
        const N = nm.clone().addScaledVector(sm, s * 0.35).normalize().toArray();
        const t = (v) => v.toArray();
        const g = goyang * k;
        D.segi([t(b0.clone().sub(wd)), t(b0.clone().add(wd)), t(m.clone().add(wd)), t(b0.clone().sub(wd)), t(m.clone().add(wd)), t(m.clone().sub(wd)), t(m.clone().sub(wd)), t(m.clone().add(wd)), t(e)],
          [c1, c1, c2, c1, c2, c1, c1, c2, c2], [g, g, g * 1.25, g, g * 1.25, g * 1.25, g * 1.25, g * 1.25, g * 1.6], Array(9).fill(N));
      }
    }
  };
  for (let i = 0; i < 10; i += 1) pelepah((i / 10) * 6.28 + acak.antara(-0.15, 0.15), acak.antara(2.3, 2.8), acak.antara(0.28, 0.55), acak.antara(0.75, 1), ['#4f9a42', '#66ad48', '#3f8a3f'], 1.5);
  for (let i = 0; i < 6; i += 1) pelepah((i / 6) * 6.28 + 0.4, acak.antara(1.8, 2.3), acak.antara(0.95, 1.25), acak.antara(0.6, 0.8), ['#7dbb4c', '#93c955', '#66ad48'], 1.4);
  for (let i = 0; i < 4; i += 1) pelepah((i / 4) * 6.28 + acak.antara(0, 0.8), acak.antara(1.6, 2), -0.35, 0.72, ['#b9924e', '#a57c42', '#c9a860'], 1);
  return { daun: D.geometri(), kayu: B.geometri(), tepi: B.kulit() };
}

function pisang(acak) {
  const D = new Kumpulan(acak);
  const B = new Kumpulan(acak);
  for (const [x, z, h] of [[0, 0, 2.4], [0.5, 0.35, 1.7], [-0.42, 0.3, 1.35]]) {
    batang(B, [[x, -0.1, z], [x + 0.04, h * 0.5, z], [x + 0.1, h, z]], 0.17, 0.09, '#93a65a', 5, 7, { alur: 0.06 });
    const o = V([x + 0.1, h - 0.05, z]);
    for (let i = 0; i < 8; i += 1) lembar(D, o, i * 2.4 + acak.antara(-0.2, 0.2), h * acak.antara(0.62, 0.85), (0.27 * h) / 2, acak.antara(0.55, 1.25), acak.antara(0.5, 1), ['#6fb04a', '#84c052', '#5c9f45'], 1.4, 0.35);
  }
  for (let i = 0; i < 12; i += 1) {
    D.tambah(new T.CapsuleGeometry(0.045, 0.16, 2, 5), i % 4 ? '#d9c64a' : '#a9bf4c', [0.32 + Math.cos(i * 1.05) * 0.13, 1.98 - Math.floor(i / 6) * 0.17, 0.05 + Math.sin(i * 1.05) * 0.13], [0.5, i, 0.4], 1, { goyang: 0.3 });
  }
  return { daun: D.geometri(), kayu: B.geometri(), tepiTipis: B.kulit() };
}

function bambu(acak) {
  const D = new Kumpulan(acak);
  const B = new Kumpulan(acak);
  for (let i = 0; i < 13; i += 1) {
    const a = acak() * 6.28;
    const d = acak.antara(0.1, 0.62);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = acak.antara(4.2, 6.6);
    const bx = Math.cos(a) * acak.antara(0.5, 1.5);
    const bz = Math.sin(a) * acak.antara(0.5, 1.5);
    const pt = (k) => V([x + bx * k * k, h * k - 0.35 * k * k * h * 0.3, z + bz * k * k]);
    for (let j = 0; j < 9; j += 1) {
      const q = pt((j + 1) / 9);
      const r = arahkan(pt(j / 9), q);
      B.tambah(silinder(0.058 - 0.004 * j, 0.05 - 0.004 * j, r.panjang * 0.97, 6), j % 2 ? '#a3b65a' : '#8fa64e', r.tengah, r.rot, 1, { garis: i < 6 });
      if (j > 3) for (let m = 0; m < 6; m += 1) lembar(D, q, acak() * 6.28, acak.antara(0.5, 0.85), 0.06, acak.antara(-0.2, 0.6), 0.5, ['#8fbf4e', '#76ad48', '#a9cf5c'], 1.6);
    }
  }
  return { daun: D.geometri(), kayu: B.geometri() };
}

function semak(acak) {
  const D = new Kumpulan(acak);
  for (const [x, y, z, r] of [[0, 0.32, 0, 0.5], [0.42, 0.24, 0.2, 0.36], [-0.4, 0.26, 0.12, 0.38]]) rumpun(D, [x, y, z], r, 42, HIJAU[1], 0.35, 0.85, 1.1);
  for (let i = 0; i < 12; i += 1) {
    const a = acak() * 6.28;
    const q = acak.antara(0.3, 0.6);
    D.tambah(new T.OctahedronGeometry(0.055), ['#c9806a', '#d9b070', '#e8dcc4'][i % 3], [Math.cos(a) * q, acak.antara(0.4, 0.75), Math.sin(a) * q], [acak(), acak(), 0], 1, { goyang: 0.4 });
  }
  return { daun: D.geometri() };
}

function pakis(acak) {
  const D = new Kumpulan(acak);
  for (let i = 0; i < 11; i += 1) lembar(D, V([0, 0, 0]), i * 0.57 + acak.antara(-0.1, 0.1), acak.antara(0.6, 0.85), 0.1, acak.antara(0.7, 1.1), acak.antara(0.7, 1), PAKU, 1);
  return { daun: D.geometri() };
}

function alang(acak) {
  const D = new Kumpulan(acak);
  for (let i = 0; i < 14; i += 1) {
    const a = acak() * 6.28;
    const h = acak.antara(0.8, 1.35);
    const x = acak.antara(-0.16, 0.16);
    const z = acak.antara(-0.16, 0.16);
    lembar(D, V([x, -0.05, z]), a, h * 0.9, 0.035, 1.35, acak.antara(0.35, 0.75), ['#9dbb5a', '#86aa50', '#b7c96a'], 0.9);
    if (i % 4 === 0) {
      const h2 = h * 1.15;
      D.tambah(silinder(0.008, 0.014, h2, 4), '#a9a860', [x, h2 / 2, z], [0, 0, 0.08], 1, { goyang: 0.8 });
      D.tambah(new T.CapsuleGeometry(0.032, 0.17, 2, 5), '#8a5a34', [x - 0.04 * h2, h2, z], [0, 0, 0.08], 1, { goyang: 1 });
    }
  }
  return { daun: D.geometri() };
}

export const HELAI_PER_RUMPUN = 8;
function rumput(acak) {
  const D = new Kumpulan(acak);
  const c0 = W('#4f8f3c');
  const c1 = W('#74a552');
  const c2 = W('#9dbb6a');
  for (let i = 0; i < HELAI_PER_RUMPUN; i += 1) {
    const a = acak() * 6.28;
    const h = acak.antara(0.2, 0.42);
    const b = acak.antara(0.1, 0.24);
    const x = acak.antara(-0.13, 0.13);
    const z = acak.antara(-0.13, 0.13);
    const w = acak.antara(0.022, 0.034);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const A = [x - sa * w, 0, z + ca * w];
    const B = [x + sa * w, 0, z - ca * w];
    const M1 = [x + ca * b * 0.3 - sa * w * 0.75, h * 0.58, z + sa * b * 0.3 + ca * w * 0.75];
    const M2 = [x + ca * b * 0.3 + sa * w * 0.75, h * 0.58, z + sa * b * 0.3 - ca * w * 0.75];
    const E = [x + ca * b, h, z + sa * b];
    D.segi([A, B, M2, A, M2, M1, M1, M2, E], [c0, c0, c1, c0, c1, c1, c1, c1, c2], [0, 0, 0.9, 0, 0.9, 0.9, 0.9, 0.9, 2.2], Array(9).fill([ca * 0.2, 0.95, sa * 0.2]));
  }
  return { daun: D.geometri() };
}

function bunga(acak) {
  const D = new Kumpulan(acak);
  const putih = W('#fff');
  for (let q = 0; q < 3; q += 1) {
    const x = acak.antara(-0.12, 0.12);
    const z = acak.antara(-0.12, 0.12);
    const h = acak.antara(0.26, 0.44);
    D.tambah(silinder(0.008, 0.01, h, 3), '#5f9a44', [x, h / 2, z], undefined, 1, { goyang: 0.8 });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * 6.28;
      const r = 0.082;
      const p = (s, k, y) => [x + Math.cos(a + s) * r * k, h + y, z + Math.sin(a + s) * r * k];
      D.segi([[x, h, z], p(-0.5, 0.75, 0.03), p(0, 1.25, 0.045), [x, h, z], p(0, 1.25, 0.045), p(0.5, 0.75, 0.03)], [putih], 1.2);
    }
    D.tambah(new T.IcosahedronGeometry(0.026, 0), '#ffd24a', [x, h + 0.03, z], undefined, 1, { goyang: 1.2 });
  }
  return { daun: D.geometri() };
}

function teratai(acak) {
  const D = new Kumpulan(acak);
  for (let i = 0; i < 5; i += 1) {
    const a = i * 1.4;
    const r = acak.antara(0.18, 0.3);
    const x = i ? Math.cos(a) * 0.42 : 0;
    const z = i ? Math.sin(a) * 0.42 : 0;
    const n = 11;
    const c = W(i % 2 ? '#5fa05a' : '#79b562');
    for (let j = 0; j < n; j += 1) {
      const p = 0.35 + (j / n) * 5.7;
      const q = 0.35 + ((j + 1) / n) * 5.7;
      D.segi([[x, 0.012, z], [x + Math.cos(q) * r, 0.03, z + Math.sin(q) * r], [x + Math.cos(p) * r, 0.03, z + Math.sin(p) * r]], [c.clone().multiplyScalar(j % 2 ? 1 : 1.1)]);
    }
  }
  for (let k = 0; k < 2; k += 1) {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * 6.28 + k * 0.4;
      const r = 0.13 - 0.04 * k;
      const p = (s, f, y) => [0.05 + Math.cos(a + s) * r * f, y + k * 0.045, 0.05 + Math.sin(a + s) * r * f];
      D.segi([[0.05, 0.04, 0.05], p(-0.35, 0.8, 0.1), p(0, 1.3, 0.19), [0.05, 0.04, 0.05], p(0, 1.3, 0.19), p(0.35, 0.8, 0.1)], [W(k ? '#f3e3d4' : '#e0b49c')]);
    }
  }
  return { kayu: D.geometri() };
}

function batu(acak) {
  const D = new Kumpulan(acak);
  const q0 = new T.IcosahedronGeometry(0.42, 2);
  q0.deleteAttribute('normal');
  q0.deleteAttribute('uv');
  const g = mergeVertices(q0);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i += 1) {
    const x = a.getX(i);
    const y = a.getY(i);
    const z = a.getZ(i);
    const q = 1 + 0.2 * Math.sin(x * 7 + 1) * Math.cos(z * 6) + 0.1 * Math.sin(y * 11);
    a.setXYZ(i, x * q, Math.max(-0.2, y * q * 0.72), z * q);
  }
  const h = g.toNonIndexed();
  h.computeVertexNormals();
  D.tambah(h, '#ffffff');
  for (let i = 0; i < D.p.length; i += 3) {
    const lumut = halus(D.p[i + 1], 0.05, 0.25) * (Math.sin(D.p[i] * 9) > 0.1 ? 1 : 0.3);
    const c = W('#c9c3b4').lerp(W('#86a862'), lumut * 0.65);
    D.c[i] = c.r;
    D.c[i + 1] = c.g;
    D.c[i + 2] = c.b;
  }
  return { kayu: D.geometri(), tepiTipis: D.kulit() };
}

const terang = (acak, a, b) => () => W('#fff').multiplyScalar(acak.antara(a, b));

/** Kebun: bibit dibuat sekali lalu dipakai ulang oleh semua susunan koto, arena, dan tangga. */
export function buatKebun(acak) {
  const simpanan = new Map();
  const bibit = (kunci, buat) => {
    if (!simpanan.has(kunci)) simpanan.set(kunci, buat());
    return simpanan.get(kunci);
  };
  const tanam = (induk, b, daftar, { bayang = true, warna = null, jauh = false, nama = '' } = {}) => {
    const M = bahanAlam();
    if (!daftar.length) return;
    if (b.daun) pasang(induk, b.daun, jauh ? M.daunJauh : M.daun, daftar, { bayang, warna }).name = nama;
    if (b.kayu) pasang(induk, b.kayu, M.padat, daftar, { bayang }).name = nama;
    if (b.tepi) pasang(induk, b.tepi, M.tepi, daftar, { bayang: false, terima: false, polosan: true });
    if (b.tepiTipis) pasang(induk, b.tepiTipis, M.tepiTipis, daftar, { bayang: false, terima: false, polosan: true });
  };
  const bagi = (daftar, n) => Array.from({ length: n }, (_, j) => daftar.filter((_x, i) => i % n === j));
  return {
    pohon: (induk, daftar) => bagi(daftar, 3).forEach((l, j) => l.length && tanam(induk, bibit(`pohon${j}`, () => pohon(acak, j)), l)),
    hutan: (induk, daftar) => bagi(daftar, 3).forEach((l, j) => l.length && tanam(induk, bibit(`jauh${j}`, () => pohonJauh(acak, j)), l, { bayang: false, warna: terang(acak, 0.84, 1.12) })),
    // daftar kelapa: [x, z, tinggi]
    kelapa: (induk, daftar) => bagi(daftar, 4).forEach((l, j) => l.length && tanam(induk, bibit(`kelapa${j}`, () => kelapa(acak, [0.9, -1.1, 0.5, 1.5][j])),
      l.map(([x, z, h]) => [x, -0.05, z, acak.antara(0, 6.28), h / TINGGI_KELAPA]))),
    pisang: (induk, daftar) => tanam(induk, bibit('pisang', () => pisang(acak)), daftar),
    bambu: (induk, daftar) => tanam(induk, bibit('bambu', () => bambu(acak)), daftar),
    semak: (induk, daftar) => tanam(induk, bibit('semak', () => semak(acak)), daftar, { nama: 'kecil', warna: terang(acak, 0.86, 1.12) }),
    pakis: (induk, daftar) => tanam(induk, bibit('pakis', () => pakis(acak)), daftar, { nama: 'kecil' }),
    alang: (induk, daftar) => tanam(induk, bibit('alang', () => alang(acak)), daftar, { nama: 'kecil', warna: terang(acak, 0.88, 1.1) }),
    // rumput dipecah per petak supaya yang di luar pandangan tidak dikirim ke GPU
    rumput: (induk, daftar, redup = 0.86, petak = 12) => {
      const kotak = new Map();
      for (const l of daftar) {
        const k = `${Math.floor(l[0] / petak)}|${Math.floor(l[2] / petak)}`;
        if (!kotak.has(k)) kotak.set(k, []);
        kotak.get(k).push(l);
      }
      for (const l of kotak.values()) tanam(induk, bibit('rumput', () => rumput(acak)), l, { nama: 'rumput', bayang: false, warna: terang(acak, 0.8 * redup, 1.14 * redup) });
    },
    bunga: (induk, daftar) => tanam(induk, bibit('bunga', () => bunga(acak)), daftar, { nama: 'kecil', bayang: false, warna: (i) => W(['#e8c890', '#d99a7c', '#efe2cc'][i % 3]) }),
    teratai: (induk, daftar) => tanam(induk, bibit('teratai', () => teratai(acak)), daftar),
    batu: (induk, daftar) => {
      const b = bibit('batu', () => batu(acak));
      const M = bahanAlam();
      if (!daftar.length) return;
      pasang(induk, b.kayu, M.padat, daftar, { warna: () => W(acak.pilih(['#f2eee4', '#d5d6d4', '#e6d8c2'])).multiplyScalar(acak.antara(0.8, 1)) });
      pasang(induk, b.tepiTipis, M.tepiTipis, daftar, { bayang: false, terima: false, polosan: true });
    },
    buang: () => { for (const b of simpanan.values()) for (const g of Object.values(b)) g.dispose(); simpanan.clear(); },
  };
}
