import * as T from 'three';
import { NOISE, U, garis, sisipkan, toon } from '../bahan.js';
import { loft, matriks } from '../alam/dasar.js';
import { Rakitan, tabung } from '../rakitan.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const { lerp, smoothstep: halus, clamp } = T.MathUtils;
const W = (c, k = 1) => new T.Color(c).multiplyScalar(k);

// ---- titik kendali punggung: ekor (0) sampai pangkal kepala (11); isi [x, y, z, jari-jari] ----
export const N_TITIK = 12;
export const TB = (nb, nk = nb) => [
  [9.2, 0.22, 3.4, 0.05], [10.6, 0.3, 0.2, 0.2], [10, 0.5, -4.2, 0.42], [6.6 + nb * 0.2, 1.2, -8.8, 0.78], [nb + 2.1, 2.7, -10.2, 1.45], [nb + 0.6, 3.3, -8.4, 1.72],
  [nb, 3.9, -6.6, 1.7], [lerp(nb, nk, 0.22) - 0.05, 5.1, -5.95, 1.12], [lerp(nb, nk, 0.5) + 0.25, 6.55, -6.1, 0.86], [lerp(nb, nk, 0.75) + 0.2, 7.05, -5.2, 0.8], [lerp(nb, nk, 0.92) + 0.05, 6, -4.05, 0.78], [nk, 5.2, -3.5, 0.72]];
export const TBF = [[0, 3.2, -15.6, 0.05], [0, 3.45, -13.8, 0.2], [0, 3.75, -12, 0.42], [0, 4, -10.6, 0.74], [0, 4.05, -9.3, 1.25], [0, 4.1, -7.9, 1.6], [0, 4.25, -6.4, 1.6], [0, 4.6, -5.2, 1.08], [0, 5, -4.2, 0.86], [0, 5.35, -3.2, 0.8], [0, 5.45, -2.3, 0.78], [0, 5.35, -1.5, 0.72]];
export const PUSAT = [4.6, -6.5]; // y dan z pusat putar badan saat terbang

// ---- tulang ----
export const N_PUNGGUNG = 14;
export const SISI = ['ki', 'ka'];
export const KAKI = ['dki', 'dka', 'bki', 'bka'];
export const NAMA_TULANG = [
  ...Array.from({ length: N_PUNGGUNG }, (_, i) => `p${i}`), 'kepala', 'rahang',
  ...SISI.flatMap((s) => ['lengan', 'hasta', 'jari1', 'jari2', 'jari3', 'jari4'].map((n) => n + s)),
  ...KAKI.flatMap((k) => ['paha', 'betis', 'telapak'].map((n) => n + k)),
  'tanduk', 'cakarki', 'cakarka',
];
export const B = Object.fromEntries(NAMA_TULANG.map((n, i) => [n, i]));
export const SKALA_KEPALA = 1.66;
export const POROS_RAHANG = [0, -0.26, -0.16];

// ---- kerangka punggung: cuplikan lintasan dengan arah atas yang dijalarkan dari dada ----
export const CUPLIK = 52;
export const DADA = Math.round((6 / 11) * CUPLIK);
const _u = V(0, 1, 0);
const _q = new T.Quaternion();
export function buatKerangka() {
  const kurva = new T.CatmullRomCurve3(Array.from({ length: N_TITIK }, () => V(0, 0, 0)), false, 'centripetal');
  const F = Array.from({ length: CUPLIK + 1 }, () => ({ p: V(0, 0, 0), g: V(0, 0, 0), u: V(0, 0, 0), s: V(0, 0, 0), r: 0 }));
  return {
    F,
    hitung(titik, atas = _u) {
      titik.forEach((q, i) => kurva.points[i].set(q[0], q[1], q[2]));
      F.forEach((f, i) => {
        const t = i / CUPLIK;
        kurva.getPoint(t, f.p);
        kurva.getTangent(t, f.g);
        const q = t * (N_TITIK - 1);
        const n = Math.min(N_TITIK - 2, Math.floor(q));
        const k = q - n;
        f.r = lerp(titik[n][3], titik[n + 1][3], k * k * (3 - 2 * k));
      });
      const d = F[DADA];
      d.u.copy(atas).addScaledVector(d.g, -atas.dot(d.g)).normalize();
      for (const arah of [1, -1]) {
        for (let i = DADA + arah; i >= 0 && i <= CUPLIK; i += arah) {
          const a = F[i - arah];
          const b = F[i];
          _q.setFromUnitVectors(a.g, b.g);
          b.u.copy(a.u).applyQuaternion(_q);
          b.u.addScaledVector(b.g, -b.u.dot(b.g)).normalize();
        }
      }
      for (const f of F) f.s.crossVectors(f.u, f.g).normalize();
      return F;
    },
  };
}

// ---- ruang ikat: punggung diluruskan sepanjang sumbu Z ----
const RUANG_NB = 2.4;
const rehat = buatKerangka();
rehat.hitung(TB(RUANG_NB));
const langkahCuplik = CUPLIK / (N_PUNGGUNG - 1);
const zTulang = [0];
{
  let z = 0;
  for (let i = 1; i <= CUPLIK; i += 1) {
    z += rehat.F[i].p.distanceTo(rehat.F[i - 1].p);
    if (i % langkahCuplik === 0) zTulang.push(z);
  }
}
export const PANJANG_RUAS = zTulang.slice(1).map((z, i) => z - zTulang[i]);
export const JARI_REHAT = Array.from({ length: N_PUNGGUNG }, (_, i) => rehat.F[i * langkahCuplik].r);

const jepit = (i) => clamp(i, 0, N_PUNGGUNG - 1);
/** Bobot B-spline kubik pada parameter u (0..13): badan menikung halus walau tulangnya hanya 14. */
export function bobotPunggung(u) {
  const i = Math.min(N_PUNGGUNG - 2, Math.max(0, Math.floor(u)));
  const f = u - i;
  const w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
  const h = new Map();
  w.forEach((v, k) => { const j = jepit(i - 1 + k); h.set(j, (h.get(j) ?? 0) + v); });
  return [...h];
}
export const zPada = (u) => bobotPunggung(u).reduce((a, [j, w]) => a + zTulang[j] * w, 0);
const uDari = (cuplik) => cuplik / langkahCuplik;

/** Matriks dari ruang naga pada pose rehat ke ruang ikat, menumpang pada satu cuplikan punggung. */
function keIkat(cuplik) {
  const f = rehat.F[cuplik];
  const m = new T.Matrix4().makeBasis(f.s, f.u, f.g).setPosition(f.p).invert();
  return new T.Matrix4().makeTranslation(0, 0, zPada(uDari(cuplik))).multiply(m);
}
export function cuplikTerdekat(p) {
  let pilih = 0;
  let d = Infinity;
  rehat.F.forEach((f, i) => { const q = f.p.distanceToSquared(p); if (q < d) { d = q; pilih = i; } });
  return pilih;
}
export function kePangkal(cuplik, p) {
  const f = rehat.F[cuplik];
  const d = p.clone().sub(f.p);
  return V(d.dot(f.s), d.dot(f.u), d.dot(f.g));
}

const _y = V(0, 0, 0);
const _z = V(0, 0, 0);
const _x = V(0, 0, 0);
/** Kerangka satu tulang: asal di a, sumbu Y ke b, sumbu Z mendekati `hadap`. */
export function kerangkaTulang(a, b, hadap, keluar = new T.Matrix4(), regang = 1) {
  _y.subVectors(b, a).normalize();
  _z.copy(hadap).addScaledVector(_y, -hadap.dot(_y));
  if (_z.lengthSq() < 1e-6) _z.set(_y.z, _y.x, _y.y).addScaledVector(_y, -(_y.z * _y.x + _y.x * _y.y + _y.y * _y.z));
  _z.normalize();
  _x.crossVectors(_y, _z);
  return keluar.makeBasis(_x, _y.multiplyScalar(regang), _z).setPosition(a);
}

// ---- anggota badan pada pose rehat ----
const px = RUANG_NB + 0.3;
const PUSAT_KAKI_DEPAN = px.toFixed(3);
export const SAYAP = (s) => ({
  bahu: V(px + s * 1.1, 5, -7.4), siku: V(px + s * 2.9, 7.1, -8.5), pergelangan: V(px + s * 4.9, 8.9, -8),
  ujung: [V(px + s * 9.9, 10.1, -9.3), V(px + s * 10.9, 7, -9.7), V(px + s * 9.2, 4.3, -9.6), V(px + s * 6.3, 2.9, -9.3)], pangkal: V(px + s * 1.5, 3.2, -9.6),
});
const nx = RUANG_NB;
export const ANGGOTA = {
  dki: { s: -1, depan: true }, dka: { s: 1, depan: true }, bki: { s: -1, depan: false }, bka: { s: 1, depan: false },
};
for (const k of Object.values(ANGGOTA)) {
  const { s, depan } = k;
  Object.assign(k, depan ? {
    pinggul: V(px + s * 1.35, 3.75, -6.5), lutut: V(px + s * 2.75, 2.7, -7.15), kaki: V(px + s * 2.95, 0.42, -5.3), hadap: s * 0.22, skala: 1.35, r0: 0.76, r1: 0.37,
  } : {
    pinggul: V(nx + 1.7 + s * 1.2, 2.75, -9.6), lutut: V(nx + 1.3 + s * 2.85, 2.35, -8.3), kaki: V(nx + 1.3 + s * 3.2, 0.35, -8.4), hadap: s * 0.3, skala: 1.2, r0: 0.9, r1: 0.37,
  });
  k.cuplik = cuplikTerdekat(k.pinggul);
  k.lokal = kePangkal(k.cuplik, k.pinggul);
  k.paha = k.pinggul.distanceTo(k.lutut);
  k.betis = k.lutut.distanceTo(k.kaki);
}
export const HADAP_KAKI = V(0, 0.15, 1);

const KULIT = '#26977f';
const KULIT2 = '#186e6c';
const TUANG = '#d8c8a4';
const JENIS = { aS: 3, aN: 2, aB: 1 };

const bilah = (a, b, k) => a.clone().lerp(b, k);

/** Lempeng berpenampang wajik mengikuti lintasan: alis dan sirip kepala, bukan pipa. */
function lempeng(titik, lebar, tebal, condong, ruas = 12) {
  const c = new T.CatmullRomCurve3(titik.map((p) => V(...p)));
  const p = [];
  const ix = [];
  const L = (d, k) => { const q = k * (d.length - 1); const i = Math.min(d.length - 2, Math.floor(q)); return lerp(d[i], d[i + 1], q - i); };
  for (let i = 0; i <= ruas; i += 1) {
    const k = i / ruas;
    const o = c.getPoint(k);
    const g = c.getTangent(k);
    const luar = V(...condong).addScaledVector(g, -V(...condong).dot(g)).normalize();
    const atas = V(0, 0, 0).crossVectors(g, luar).normalize();
    const w = L(lebar, k);
    const h = L(tebal, k);
    for (const [a, b] of [[1, 0.1], [0.05, 1], [-0.75, 0.25], [0.1, -0.7]]) p.push(...o.clone().addScaledVector(luar, a * w).addScaledVector(atas, b * h).toArray());
  }
  for (let i = 0; i < ruas; i += 1) for (let j = 0; j < 4; j += 1) { const a = i * 4 + j; const b = i * 4 + ((j + 1) % 4); ix.push(a, a + 4, b, b, a + 4, b + 4); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex([...ix, 0, 1, 2, 0, 2, 3, ...[0, 2, 1, 0, 3, 2].map((k) => k + ruas * 4)]);
  return arahLuar(g);
}
// memastikan muka menghadap ke luar dari sumbu benda
function arahLuar(g) {
  g.computeVertexNormals();
  g.computeBoundingBox();
  const a = g.attributes.position;
  const ix = g.index.array;
  let isi = 0;
  const [p, q, r] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  for (let i = 0; i < ix.length; i += 3) isi += p.fromBufferAttribute(a, ix[i]).dot(q.fromBufferAttribute(a, ix[i + 1]).cross(r.fromBufferAttribute(a, ix[i + 2])));
  if (isi < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  g.computeVertexNormals();
  return g;
}

function kepala(R, zKepala) {
  const S = new T.Matrix4().makeTranslation(0, 0, zKepala).multiply(new T.Matrix4().makeScale(SKALA_KEPALA, SKALA_KEPALA, SKALA_KEPALA));
  const di = (p, r, s) => S.clone().multiply(matriks(p, r, s));
  const bk = [[B.kepala, 1]];
  const br = [[B.rahang, 1]];
  const leher = (p) => { const z = (p.z - zKepala) / SKALA_KEPALA; const k = halus(z, -1.15, -0.45); return k >= 1 ? bk : [[B.kepala, k], [B.p13, (1 - k) * 0.6], [B.p12, (1 - k) * 0.4]]; };
  const kulitH = { datar: true, tebal: 0.048, bagian: 1, isi: { aN: [0, 1], aB: 1 } };

  // tengkorak: penampang dipahat supaya ada rongga mata, tulang pipi, dan punggung moncong
  const tengkorak = loft([[-1.32, 0.42, 0.42, -0.02], [-1.02, 0.66, 0.58, 0.0], [-0.62, 0.86, 0.68, 0.06], [-0.2, 0.94, 0.7, 0.11], [0.16, 0.88, 0.66, 0.14], [0.48, 0.76, 0.56, 0.15], [0.8, 0.6, 0.43, 0.11], [1.12, 0.49, 0.33, 0.06],
    [1.5, 0.42, 0.275, 0.03], [1.88, 0.42, 0.28, 0.045], [2.2, 0.38, 0.26, 0.05], [2.42, 0.28, 0.19, 0.03], [2.56, 0.13, 0.09, -0.03]], 16);
  const a = tengkorak.attributes.position;
  const gundu = (x, m, l) => Math.exp(-(((x - m) / l) ** 2));
  for (let i = 0; i < a.count; i += 1) {
    let [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)];
    const s = Math.sign(x);
    const sudut = Math.atan2(y - 0.1, Math.abs(x) + 1e-6);
    const alis = gundu(sudut, 0.95, 0.28) * gundu(z, 0.42, 0.5);
    x += s * alis * 0.1;
    y += alis * 0.13;
    const rongga = gundu(sudut, 0.36, 0.24) * gundu(z, 0.72, 0.3);
    x -= s * rongga * 0.1;
    const pipi = gundu(sudut, -0.35, 0.4) * gundu(z, -0.25, 0.42);
    x += s * pipi * 0.12;
    y -= pipi * 0.05;
    const punggung = gundu(sudut, 1.57, 0.3) * gundu(z, 1.45, 0.62);
    y += punggung * 0.07;
    const lubang = gundu(sudut, 0.95, 0.3) * gundu(z, 2.24, 0.16);
    y += lubang * 0.055;
    a.setXYZ(i, x, y, z);
  }
  R.tambah(tengkorak, { ...kulitH, matriks: S, bobot: leher, warna: (p) => W(KULIT2).lerp(W(KULIT), halus((p.y / SKALA_KEPALA), -0.5, 0.1)).multiplyScalar(0.96 + 0.08 * Math.sin(p.z * 9)) });

  // kerah sisik menutup sambungan leher
  for (let baris = 0; baris < 2; baris += 1) {
    const n = 11 - baris * 2;
    for (let i = 0; i < n; i += 1) {
      const w = lerp(-2.35, 2.35, i / (n - 1));
      const r = 0.8 - baris * 0.06;
      const g = new T.ConeGeometry(0.24 - baris * 0.03, 0.72 - baris * 0.1, 4);
      R.tambah(g, { ...kulitH, tebal: 0.03, matriks: di([Math.sin(w) * r * 1.02, Math.cos(w) * r * 0.84 + 0.05, -0.98 - baris * 0.2], [-1.38 + 0.3 * Math.cos(w), 0, 0].map((v, k) => (k === 0 ? v : v)), [1, 1, 0.42]), bobot: leher, warna: baris ? KULIT2 : '#1b7568' });
    }
  }
  // sirip pipi: tanduk samping
  const tanduk = { datar: true, tebal: 0.036, bagian: 1, isi: { aB: 1 }, matriks: S, bobot: bk };
  const gading = (r0, z0) => (p) => W(TUANG).lerp(W('#8f7f66'), halus(Math.abs((p.z - zKepala) / SKALA_KEPALA - z0), 0.35 * r0, r0));
  for (const s of [-1, 1]) {
    const jalur = [[s * 0.44, 0.44, -0.36], [s * 0.86, 0.92, -0.95], [s * 1.42, 1.18, -1.8], [s * 1.92, 1.7, -2.55], [s * 1.95, 2.55, -2.98]];
    const jari = (k) => lerp(0.29, 0.014, k ** 0.85);
    if (s < 0) R.tambah(tabung(jalur, jari, 26, 8, { ulir: 0.045 }), { ...tanduk, warna: gading(2.6, -0.36) });
    else {
      // tanduk kanan dua potong: ujungnya memakai tulang sendiri supaya bisa patah
      const c = new T.CatmullRomCurve3(jalur.map((p) => V(...p)));
      const bagi = (k0, k1) => Array.from({ length: 6 }, (_, i) => c.getPointAt(lerp(k0, k1, i / 5)));
      R.tambah(tabung(bagi(0, 0.36), (k) => jari(k * 0.36), 10, 8, { ulir: 0.045 }), { ...tanduk, warna: gading(2.6, -0.36) });
      R.tambah(tabung(bagi(0.34, 1), (k) => jari(0.34 + k * 0.66) * 1.01, 18, 8, { ulir: 0.045 }), { ...tanduk, bobot: [[B.tanduk, 1]], warna: gading(2.6, -0.36) });
    }
    R.tambah(tabung([[s * 0.72, 0.24, -0.62], [s * 1.28, 0.32, -1.22], [s * 1.74, 0.66, -1.72]], [0.17, 0.01], 14, 7, { ulir: 0.04 }), { ...tanduk, tebal: 0.03, warna: gading(1.4, -0.6) });
    R.tambah(tabung([[s * 0.78, -0.08, -0.52], [s * 1.22, -0.2, -1.0], [s * 1.52, -0.06, -1.48]], [0.13, 0.01], 12, 7, { ulir: 0.04 }), { ...tanduk, tebal: 0.028, warna: gading(1.2, -0.5) });
    R.tambah(tabung([[s * 0.55, -0.4, -0.1], [s * 0.8, -0.68, -0.42], [s * 0.96, -0.74, -0.94]], [0.11, 0.01], 10, 6), { ...tanduk, tebal: 0.026, warna: gading(1, -0.1) });
    // alis: lempeng tulang tebal yang menyatu dengan tengkorak dan berakhir runcing di belakang
    R.tambah(lempeng([[s * 0.2, 0.36, 1.26], [s * 0.42, 0.55, 0.92], [s * 0.7, 0.72, 0.42], [s * 0.93, 0.83, -0.12], [s * 1.1, 0.98, -0.62]], [0.05, 0.16, 0.24, 0.19, 0.015], [0.05, 0.11, 0.15, 0.11, 0.01], [s * 0.9, 0.12, 0.25], 14), { ...kulitH, tebal: 0.034, matriks: S, bobot: bk, warna: (p) => W('#0f4f52').lerp(W('#2c9a86'), halus(p.y / SKALA_KEPALA, 0.5, 0.95)) });
    // kelopak bawah
    R.tambah(lempeng([[s * 0.36, 0.2, 1.12], [s * 0.6, 0.2, 0.86], [s * 0.76, 0.24, 0.5]], [0.03, 0.07, 0.02], [0.03, 0.05, 0.02], [s, 0.1, 0.4], 7), { ...kulitH, tebal: 0, matriks: S, bobot: bk, warna: KULIT2 });
    // mata menyala dan pupil celah
    const nyala = { matriks: null, bobot: bk, isi: { aN: [3, 0], aB: 1 } };
    R.tambah(new T.SphereGeometry(0.17, 14, 10), { ...nyala, matriks: di([s * 0.545, 0.4, 0.8], [0.1, s * 0.62, s * 0.5], [1.5, 0.66, 0.6]), warna: '#ffffff' });
    R.tambah(new T.SphereGeometry(0.06, 8, 6), { ...nyala, matriks: di([s * 0.592, 0.405, 0.895], [0.1, s * 0.62, s * 0.12], [0.42, 1.65, 0.7]), warna: '#1a0205', isi: { aN: [1, 0], aB: 1 } });
    // lubang hidung kecil
    R.tambah(new T.SphereGeometry(0.036, 8, 6), { matriks: di([s * 0.175, 0.245, 2.36], [0.35, s * 0.5, s * 0.85], [1.5, 0.5, 0.8]), bobot: bk, warna: '#1a0c10', isi: { aN: [1, 0], aB: 1 } });
    // duri kecil di moncong
    for (let i = 0; i < 4; i += 1) R.tambah(new T.ConeGeometry(0.1, 0.4, 4), { ...tanduk, tebal: 0.018, matriks: di([s * 0.15, 0.43 - i * 0.065, 1 + i * 0.3], [-0.7, 0, 0], (1 - i * 0.13) * 0.58), warna: TUANG });
  }
  R.tambah(tabung([[0, 0.28, 1.72], [0, 0.52, 1.82], [0, 0.78, 1.66]], [0.1, 0.008], 8, 6), { ...tanduk, tebal: 0.026, warna: TUANG });
  for (let i = 0; i < 5; i += 1) R.tambah(new T.ConeGeometry(0.13, 0.62, 4), { ...tanduk, tebal: 0.028, matriks: di([0, 0.8 - i * 0.012, -0.95 + i * 0.3], [-0.8, 0, 0], 1.05 - i * 0.15), warna: '#d98a4a' });

  // langit-langit, rahang, lidah, gigi
  const mulut = { bobot: bk, matriks: S, warna: '#5a1020', isi: { aN: [1, 0], aB: 1 } };
  R.tambah(loft([[-0.4, 0.5, 0.05, -0.2], [0.6, 0.5, 0.05, -0.22], [1.5, 0.35, 0.05, -0.205], [2.2, 0.29, 0.05, -0.185], [2.42, 0.13, 0.04, -0.14]], 10), mulut);
  const J = S.clone().multiply(new T.Matrix4().makeTranslation(...POROS_RAHANG));
  const dj = (p, r, s) => J.clone().multiply(matriks(p, r, s));
  R.tambah(loft([[-0.5, 0.5, 0.2, -0.02], [-0.1, 0.68, 0.27, -0.07], [0.35, 0.65, 0.26, -0.1], [0.85, 0.47, 0.2, -0.08], [1.3, 0.38, 0.175, -0.055], [1.75, 0.355, 0.175, -0.025], [2.12, 0.28, 0.15, 0.03], [2.36, 0.12, 0.075, 0.09]], 14),
    { ...kulitH, tebal: 0.046, matriks: J, bobot: (p) => { const z = (p.z - zKepala) / SKALA_KEPALA - POROS_RAHANG[2]; const k = halus(z, -0.45, 0.05); return [[B.rahang, k], [B.kepala, 1 - k]]; }, warna: (p) => W(KULIT2).lerp(W('#c9a56a'), halus(-p.y / SKALA_KEPALA, 0.42, 0.58) * 0.55) });
  R.tambah(loft([[-0.2, 0.42, 0.05, 0.12], [0.6, 0.45, 0.05, 0.1], [1.2, 0.33, 0.05, 0.12], [1.75, 0.3, 0.05, 0.15], [2.1, 0.23, 0.045, 0.175], [2.3, 0.09, 0.03, 0.165]], 8), { ...mulut, matriks: J, bobot: br, warna: '#7a1420' });
  R.tambah(loft([[-0.2, 0.14, 0.06, 0.17], [0.4, 0.19, 0.07, 0.22], [0.9, 0.18, 0.06, 0.29], [1.35, 0.13, 0.05, 0.33], [1.75, 0.03, 0.025, 0.42]], 10), { matriks: J, bobot: br, warna: '#cf4650', tebal: 0.014, bagian: 1, isi: { aN: [0, 0], aB: 1 } });
  const gigi = new T.ConeGeometry(0.075, 0.34, 5);
  const email = { datar: true, warna: '#efe3c8', tebal: 0.012, bagian: 1, isi: { aB: 1 } };
  const tepiAtas = (z) => (z < 0.85 ? lerp(0.58, 0.47, (z - 0.4) / 0.45) : z < 1.5 ? lerp(0.47, 0.375, (z - 0.85) / 0.65) : z < 2.15 ? 0.375 : lerp(0.375, 0.2, (z - 2.15) / 0.3));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) {
      const z = 0.55 + i * 0.215;
      const taring = i === 7 ? 1.7 : i === 3 ? 1.1 : i % 2 ? 0.56 : 0.8;
      R.tambah(gigi, { ...email, bobot: bk, matriks: di([s * tepiAtas(z), -0.24 - 0.1 * taring, z], [Math.PI, 0, s * 0.14], [0.78 + 0.14 * taring, taring, 0.78 + 0.14 * taring]) });
      if (i > 7) continue;
      const zb = 0.62 + i * 0.205;
      const bawah = i === 6 ? 1.4 : i % 2 ? 0.8 : 0.54;
      R.tambah(gigi, { ...email, bobot: br, matriks: dj([s * (tepiAtas(zb) - 0.045), 0.13 + 0.12 * bawah, zb], [0, 0, -s * 0.12], [0.74, bawah, 0.74]) });
    }
    R.tambah(gigi, { ...email, bobot: bk, matriks: di([s * 0.09, -0.24, 2.46], [Math.PI + 0.2, 0, 0], [0.6, 0.6, 0.6]) });
    R.tambah(tabung([[s * 0.3, -0.24, 0.3], [s * 0.36, -0.44, 0.0], [s * 0.34, -0.56, -0.42]], [0.09, 0.008], 8, 6), { ...tanduk, tebal: 0.022, matriks: J, bobot: br, warna: TUANG });
  }
  R.tambah(tabung([[0, -0.1, 1.9], [0, -0.3, 1.95], [0, -0.5, 1.72]], [0.1, 0.008], 8, 6), { ...tanduk, tebal: 0.022, matriks: J, bobot: br, warna: TUANG });
}

function badan(R) {
  const SG = 170;
  const RD = 24;
  const p = [];
  const ix = [];
  const data = [];
  const gundu = (x, m, l) => Math.exp(-(((x - m) / l) ** 2));
  for (let i = 0; i <= SG; i += 1) {
    const t = i / SG;
    const c = t * CUPLIK;
    const k = Math.min(CUPLIK - 1, Math.floor(c));
    const r = lerp(rehat.F[k].r, rehat.F[k + 1].r, c - k);
    const u = t * (N_PUNGGUNG - 1);
    const z = zPada(u);
    for (let j = 0; j <= RD; j += 1) {
      const w = (j / RD) * Math.PI * 2;
      const cs = Math.cos(w);
      const sn = Math.sin(w);
      const bahu = gundu(t, 0.53, 0.06);
      const panggul = gundu(t, 0.375, 0.05);
      const rx = r * (1 + 0.1 * bahu * halus(cs, -0.4, 0.6) + 0.1 * panggul);
      const ry = r * (cs < 0 ? 0.9 + 0.12 * gundu(t, 0.6, 0.06) : 1.06 + 0.06 * bahu);
      // leher agak bersudut: urat di sisi atas
      const urat = 1 + 0.05 * halus(t, 0.66, 0.74) * Math.cos(w * 3);
      p.push(sn * rx * urat, cs * ry * urat, z);
      data.push([w, t, u]);
    }
  }
  for (let i = 0; i < SG; i += 1) for (let j = 0; j < RD; j += 1) { const a = i * (RD + 1) + j; const b = a + RD + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const [k1, k2] = [W(KULIT), W('#10505a')];
  R.tambah(g, {
    bobot: (_, i) => bobotPunggung(data[i][2]),
    warna: (_, i) => k2.clone().lerp(k1, clamp(0.55 + Math.cos(data[i][0]) * 0.6, 0, 1)),
    tebal: 0.055,
    isi: { aS: (_, i) => [(data[i][0] / (Math.PI * 2)) * 16, data[i][1] * 124, 1], aN: [0, 1], aB: (_, i) => (data[i][1] < 0.3 ? 4 : 0) },
  });

  // sirip punggung dua ukuran, rebah mengikuti arah gerak
  const n = 66;
  for (let i = 0; i < n; i += 1) {
    const t = 0.035 + (0.93 * i) / n;
    const c = t * CUPLIK;
    const k = Math.min(CUPLIK - 1, Math.floor(c));
    const r = lerp(rehat.F[k].r, rehat.F[k + 1].r, c - k);
    const u = t * (N_PUNGGUNG - 1);
    const s = r * (0.52 + 0.5 * Math.sin(i * 1.9) ** 2) * 1.08 + 0.05;
    const kerucut = new T.ConeGeometry(0.26, 1, 4);
    kerucut.translate(0, 0.42, 0);
    const m = new T.Matrix4().makeTranslation(0, r * 1.0, zPada(u)).multiply(new T.Matrix4().makeRotationX(-0.55)).multiply(new T.Matrix4().makeScale(s * 0.46, s * 1.2, s * 1.65));
    R.tambah(kerucut, { matriks: m, bobot: bobotPunggung(u), warna: W('#b63a2a').lerp(W('#ffb347'), i / n), datar: true, tebal: 0.022, isi: { aN: [0, 0], aB: t < 0.3 ? 4 : 0 } });
  }
}

function sayap(R, s, sisi) {
  const w = SAYAP(s);
  const M = keIkat(DADA);
  const dada = bobotPunggung(uDari(DADA));
  const i = (n) => B[n + sisi];
  const kulit = { datar: true, matriks: M, bagian: 2, isi: { aN: [0, 1], aB: 2 } };
  // lengan menerus dari dalam badan ke siku lalu pergelangan
  const dalam = V(px + s * 0.35, 4.3, -7.1);
  const jalur = [dalam, w.bahu, bilah(w.bahu, w.siku, 0.5).add(V(0, 0.22, 0)), w.siku, bilah(w.siku, w.pergelangan, 0.5).add(V(0, 0.18, 0)), w.pergelangan];
  const R0 = [0.95, 0.82, 0.56, 0.42, 0.33, 0.27];
  const jari = (k) => { const q = k * 5; const n = Math.min(4, Math.floor(q)); return lerp(R0[n], R0[n + 1], q - n); };
  const g = tabung(jalur, jari, 26, 9);
  const kb = M.clone().invert();
  const tb = V(0, 0, 0);
  R.tambah(g, {
    ...kulit, tebal: 0.05,
    warna: (p) => W(KULIT2).lerp(W('#2b9684'), halus(p.y, 1.5, 6)),
    bobot: (p) => {
      tb.copy(p).applyMatrix4(kb);
      const kx = s * (tb.x - px);
      const kBahu = halus(kx, 0.5, 1.9);
      const kSiku = halus(kx, 2.55, 3.3);
      return [[i('lengan'), kBahu * (1 - kSiku)], [i('hasta'), kBahu * kSiku], ...dada.map(([j, v]) => [j, v * (1 - kBahu)])];
    },
  });
  // siku bertaji
  R.tambah(tabung([w.siku.clone(), w.siku.clone().add(V(s * 0.1, 0.55, -0.35)), w.siku.clone().add(V(-s * 0.1, 0.95, -0.95))], [0.17, 0.01], 8, 6), { ...kulit, warna: TUANG, tebal: 0.026, bobot: [[i('hasta'), 1]], isi: { aB: 2 } });
  w.ujung.forEach((q, k) => {
    const o = w.pergelangan;
    R.tambah(tabung([o, bilah(o, q, 0.5).add(V(0, 0.28, 0.1)), bilah(o, q, 1.05)], (z) => lerp(0.18, 0.018, z ** 0.8), 16, 7), { ...kulit, warna: KULIT2, tebal: 0.034, bobot: [[i(`jari${k + 1}`), 1]] });
  });
  const o = w.pergelangan;
  R.tambah(tabung([o, o.clone().add(V(s * 0.1, 0.75, 0.3)), o.clone().add(V(s * 0.65, 1.35, 0.6))], [0.19, 0.01], 10, 7, { ulir: 0.04 }), { ...kulit, warna: TUANG, tebal: 0.03, bobot: [[i('hasta'), 1]], isi: { aB: 2 } });

  // membran: gradasi merah tua ke jingga, tepi melekuk di antara jari
  const N1 = 12;
  const N2 = 6;
  const p = [];
  const c = [];
  const bb = [];
  const sr = [];
  const [c0, c1] = [W('#5a1830'), W('#f08038')];
  const bidang = (oa, a, b, lekuk, ob, bobot, awalQ) => {
    const titik = (q, r) => {
      const pangkal = bilah(oa, ob, q);
      const tepi = bilah(a, b, q).lerp(pangkal, lekuk * Math.sin(q * Math.PI));
      const h = pangkal.lerp(tepi, r);
      h.z -= Math.sin(q * Math.PI) * r * 0.55;
      return [h, q, r];
    };
    for (let x = 0; x < N1; x += 1) {
      for (let y = 0; y < N2; y += 1) {
        const [q0, q1, r0, r1] = [x / N1, (x + 1) / N1, y / N2, (y + 1) / N2];
        for (const t of [[titik(q0, r0), titik(q1, r0), titik(q1, r1)], [titik(q0, r0), titik(q1, r1), titik(q0, r1)]]) {
          for (const [h, q, r] of t) {
            p.push(h.x, h.y, h.z);
            const k = c0.clone().lerp(c1, r ** 1.15);
            c.push(k.r, k.g, k.b);
            bb.push(bobot(q, r));
            sr.push([awalQ + q, r, -1]);
          }
        }
      }
    }
  };
  for (let k = 0; k < 3; k += 1) bidang(o, w.ujung[k], w.ujung[k + 1], 0.2, o, (q) => [[i(`jari${k + 1}`), 1 - q], [i(`jari${k + 2}`), q]], k);
  bidang(o, w.ujung[3], w.pangkal, 0.24, w.siku, (q, r) => [[i('jari4'), 1 - q], [i('hasta'), q * (1 - r)], ...dada.map(([j, v]) => [j, v * q * r])], 3);
  bidang(w.bahu, w.siku, w.pangkal, 0, w.bahu, (q, r) => [[i('lengan'), r * (1 - q)], ...dada.map(([j, v]) => [j, v * (1 - r * (1 - q))])], 4);
  const mg = new T.BufferGeometry();
  mg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  R.tambah(mg, { matriks: M, bobot: (_, n) => bb[n], warna: (_, n) => new T.Color(c[n * 3], c[n * 3 + 1], c[n * 3 + 2]), datar: true, isi: { aS: (_, n) => sr[n], aB: 2 } });
}

/** Matriks tiga tulang kaki dari letak pinggul, lutut, dan telapak. */
export function tulangKaki(k, pinggul, lutut, kaki, hadap, keluar) {
  kerangkaTulang(pinggul, lutut, HADAP_KAKI, keluar[0], pinggul.distanceTo(lutut) / k.paha);
  kerangkaTulang(lutut, kaki, HADAP_KAKI, keluar[1], lutut.distanceTo(kaki) / k.betis);
  keluar[2].makeRotationY(hadap).setPosition(kaki);
}

function kaki(R, nama) {
  const k = ANGGOTA[nama];
  const { s, depan } = k;
  const M = keIkat(k.cuplik);
  const panggul = bobotPunggung(uDari(k.cuplik));
  const i = (n) => B[n + nama];
  const pusat = rehat.F[k.cuplik].p.clone();
  const dalam = bilah(k.pinggul, pusat, 0.55);
  const paha = bilah(k.pinggul, k.lutut, 0.55).add(V(s * 0.1, 0.12, 0.05));
  const betis = depan ? V(px + s * 3.05, 1.5, -6.2) : V(nx + 1.5 + s * 3.2, 1.2, -9.25);
  const jalur = [dalam, k.pinggul, paha, k.lutut, betis, k.kaki.clone().add(V(0, 0.05, 0))];
  const R0 = [1.05, 1.32, 1.18, 0.86, 0.66, 0.5].map((v, n) => (n < 5 ? v * k.r0 : k.r1 * 1.05));
  const jari = (q0) => { const q = q0 * 5; const n = Math.min(4, Math.floor(q)); const f = q - n; return lerp(R0[n], R0[n + 1], f * f * (3 - 2 * f)); };
  const c = new T.CatmullRomCurve3(jalur);
  const ruas = 24;
  const sisi = 10;
  const g = tabung(jalur, jari, ruas, sisi, { gepeng: 1 });
  // parameter sepanjang kaki dihitung dari nomor cincin supaya bobotnya halus di lutut
  const kDi = (n) => (n < (ruas + 1) * (sisi + 1) ? Math.floor(n / (sisi + 1)) / ruas : n === (ruas + 1) * (sisi + 1) ? 0 : 1);
  const uLutut = (() => { let t = 0; let d = 1e9; for (let q = 0; q <= 100; q += 1) { const e = c.getPointAt(q / 100).distanceTo(k.lutut); if (e < d) { d = e; t = q / 100; } } return t; })();
  const uPinggul = (() => { let t = 0; let d = 1e9; for (let q = 0; q <= 60; q += 1) { const e = c.getPointAt(q / 100).distanceTo(k.pinggul); if (e < d) { d = e; t = q / 100; } } return t; })();
  const nol = g.toNonIndexed();
  const asal = g.index.array;
  R.tambah(nol, {
    matriks: M, datar: true, tebal: 0.052, bagian: depan ? 3 : 0,
    isi: { aN: [0, 1], aB: depan ? 3 : 0 },
    warna: (_, n) => { const q = kDi(asal[n]); return W(KULIT).lerp(W(KULIT2), halus(q, 0.35, 0.9)); },
    bobot: (_, n) => {
      const q = kDi(asal[n]);
      const masuk = halus(q, uPinggul * 0.35, uPinggul + 0.16);
      const lutut = halus(q, uLutut - 0.12, uLutut + 0.12);
      const bawah = halus(q, 0.93, 1);
      return [[i('paha'), masuk * (1 - lutut)], [i('betis'), masuk * lutut * (1 - bawah)], [i('telapak'), bawah], ...panggul.map(([j, v]) => [j, v * (1 - masuk)])];
    },
  });
  // taji di siku
  R.tambah(tabung([k.lutut.clone(), k.lutut.clone().add(V(s * 0.25, 0.15, -0.55)), k.lutut.clone().add(V(s * 0.3, 0.5, -0.95))], [0.2, 0.01], 8, 6), { matriks: M, bobot: [[i('betis'), 0.6], [i('paha'), 0.4]], warna: TUANG, datar: true, tebal: 0.026, isi: { aB: depan ? 3 : 0 } });

  // telapak, empat jari berbuku, dan cakar
  const Tl = M.clone().multiply(new T.Matrix4().makeRotationY(k.hadap).setPosition(k.kaki)).multiply(new T.Matrix4().makeScale(k.skala, k.skala, k.skala));
  const tl = { datar: true, matriks: Tl, bobot: [[i('telapak'), 1]], bagian: depan ? 3 : 0, isi: { aN: [0, 1], aB: depan ? 3 : 0 } };
  R.tambah(loft([[-0.42, 0.2, 0.17, -0.06], [-0.2, 0.34, 0.27, 0.0], [0.08, 0.42, 0.3, 0.02], [0.36, 0.42, 0.22, -0.04], [0.56, 0.3, 0.12, -0.1]], 10), { ...tl, warna: KULIT2, tebal: 0.042 });
  const bCakar = depan ? [[B[`cakar${s < 0 ? 'ki' : 'ka'}`], 1]] : tl.bobot;
  for (let j = -1.5; j <= 1.5; j += 1) {
    R.tambah(tabung([[j * 0.21, 0.02, 0.18], [j * 0.35, 0.3, 0.6], [j * 0.42, 0.0, 1.02]], (q) => 0.15 - 0.045 * q + 0.03 * Math.exp(-(((q - 0.5) / 0.16) ** 2)), 9, 7), { ...tl, warna: KULIT2, tebal: 0.03 });
    R.tambah(tabung([[j * 0.415, 0.05, 0.96], [j * 0.45, 0.02, 1.3], [j * 0.46, -0.235, 1.58]], [0.125, 0.008], 9, 7), { ...tl, bobot: bCakar, warna: (p, n) => W(TUANG).lerp(W('#9a8a70'), (n % 9) / 14), tebal: 0.022, isi: { aB: depan ? 3 : 0 } });
  }
  R.tambah(tabung([[0, 0.05, -0.3], [0, 0.1, -0.6], [0, -0.2, -0.85]], [0.12, 0.008], 7, 6), { ...tl, warna: TUANG, tebal: 0.022, isi: { aB: 0 } });
}

const kaitSisik = (u) => (s) => {
  Object.assign(s.uniforms, u, { uW: U.waktu, uNyala: U.nyala });
  s.vertexShader = `attribute vec3 aS;attribute vec2 aN;attribute float aB;varying vec3 vS,vPb;varying vec2 vN2;varying float vB;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;vN2=aN;vB=aB;vPb=position;')}`;
  s.fragmentShader = `varying vec3 vS,vPb;varying vec2 vN2;varying float vB;uniform float uW,uMata,uMulut,uRetak,uRobek,uRapuh;uniform vec2 uDada;uniform vec3 uNyala,uKenaWarna;uniform float uKilat[5],uSorot[5],uSisiCakar;\n${NOISE}
float sisikTepi;float sisik(vec2 p){float j=floor(p.y);float g=1.;for(int k=1;k>=0;k--){float b=j-float(k);float x=fract(p.x+.5*mod(b,2.))-.5;float y=p.y-b;float batas=.78+.62*sqrt(max(0.,1.-4.*x*x));if(y<batas){float d=batas-y;sisikTepi=smoothstep(.0,.16,d);return .74+.26*(y/batas);}}sisikTepi=1.;return g;}
${s.fragmentShader}`;
  s.fragmentShader = sisipkan(s.fragmentShader, '#include <color_fragment>', /* glsl */`#include <color_fragment>
int wil=int(vB+.5);bool membran=vS.z<-.5;float lapisRetak=0.;float kilatan=uKilat[wil]*(wil==3?step(0.,uSisiCakar*(vPb.x-${PUSAT_KAKI_DEPAN})):1.);
if(membran){float q=fract(vS.x),r=vS.y;float urat=abs(fract(vS.x*3.+.08*sin(r*9.))-.5);diffuseColor.rgb*=1.-.20*(1.-smoothstep(.02,.07,urat))*smoothstep(.1,.5,r);diffuseColor.rgb*=.93+.12*fb(vec2(vS.x*6.,r*5.));
if(uRobek>0.){float n=fb(vec2(vS.x*3.1+4.,r*2.6)),n2=fb(vec2(vS.x*9.,r*7.+3.));float sobek=smoothstep(.45,1.,r)*(.42+.58*n)+.22*(n2-.5);float lubang=smoothstep(.66,.7,n+.1*(n2-.5))*step(.18,r);if(sobek>1.06-.62*uRobek||lubang*uRobek>.5)discard;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.03,.03),smoothstep(.84-.62*uRobek,1.06-.62*uRobek,sobek)*.8);}}
else if(vS.z>.5){float cs=cos(vS.x*.3926991);float perut=1.-smoothstep(-.47,-.42,cs);
float w=max(fwidth(vS.y),fwidth(vS.x)*.5);float jauh=1.-smoothstep(.45,1.5,w);
float t1=sisik(vec2(vS.x,vS.y));float g1=mix(1.,t1*mix(.56,1.,sisikTepi),jauh);
float py=vS.y*.55;float lem=fract(py);float g2=mix(1.,(.80+.20*lem)*mix(.52,1.,smoothstep(0.,.10,lem)*smoothstep(1.,.94,lem)),1.-smoothstep(.25,.8,fwidth(py)));
vec3 emasP=vec3(.807,.539,.194)*(.90+.12*sin(vS.y*.55*6.2832));diffuseColor.rgb=mix(diffuseColor.rgb*g1,emasP*g2,perut);}
if((uRetak>0.||uRapuh>0.)&&vN2.y>.5&&!membran){vec2 s2=vec2(vPb.z*1.25+vPb.x*.6,vPb.y*1.25-vPb.x*.75);s2+=.35*vec2(fb(s2*1.7),fb(s2*1.7+5.));vec2 v2=vor(s2);float g3=v2.y-v2.x;float sebar=fb(vPb.zy*.55+vPb.x*.4);
float ambang=smoothstep(.0,.16,uRetak*1.05-sebar);lapisRetak=(1.-smoothstep(.02,.075,g3))*ambang;diffuseColor.rgb*=1.-.55*(1.-smoothstep(.0,.2,g3))*ambang;
if(uRapuh>0.)lapisRetak=max(lapisRetak,(1.-smoothstep(.015,.06,abs(g3-.22)))*step(.62,fb(vPb.yz*.8+9.))*uRapuh);}`);
  s.fragmentShader = sisipkan(s.fragmentShader, '#include <opaque_fragment>', /* glsl */`
if(membran){vec3 tembus=vColor.rgb*(.62+.10*sin(uW*.8+vS.x))*(1.+.35*uMulut);outgoingLight=mix(outgoingLight,tembus*diffuseColor.rgb/max(vColor.rgb,vec3(.02)),.72);}
if(vN2.x>.01){float mata=step(2.,vN2.x);vec3 redupM=vec3(.05,.045,.05);outgoingLight=mata>.5?mix(redupM,uNyala*3.,uMata):vColor.rgb*(1.+uMulut*1.6)+uNyala*uMulut*.9*step(.2,vColor.r);}
float den=.75+.25*sin(uW*3.1+vPb.z*.8);outgoingLight+=uNyala*lapisRetak*(1.5+1.6*uRetak)*den;
if(uDada.x>0.&&vN2.y>.5){float cs=vS.z>.5?cos(vS.x*.3926991):.2;float k=exp(-pow((vPb.z-uDada.y)/2.1,2.))*(vS.z>.5?mix(.35,1.35,1.-smoothstep(-.5,.3,cs)):.1);k*=wil==3?.06:smoothstep(2.6,1.7,abs(vPb.x-${RUANG_NB.toFixed(1)}));outgoingLight+=uNyala*k*uDada.x*(1.05+.2*sin(uW*21.));}
// tanda serangan dan pukulan menyala di tepi badan dengan warna api; bidangnya hanya menghangat, tidak memutih
outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.15,.9,.8)+vec3(.26,.055,.006),kilatan*.8);outgoingLight+=vec3(1.15,.33,.035)*kilatan*smoothstep(.42,.95,rm);outgoingLight+=uKenaWarna*uSorot[wil]*(.16+.84*smoothstep(.45,.8,rm));
#include <opaque_fragment>`);
};

let simpanan = null;
/** Geometri dan tulang ikat naga; dibuat sekali. */
export function rakitNaga() {
  if (simpanan) return simpanan;
  const R = new Rakitan(JENIS);
  badan(R);
  kepala(R, zTulang[N_PUNGGUNG - 1]);
  SISI.forEach((n, i) => sayap(R, i ? 1 : -1, n));
  for (const k of KAKI) kaki(R, k);

  // matriks ikat setiap tulang pada ruang yang diluruskan
  const ikat = NAMA_TULANG.map(() => new T.Matrix4());
  for (let i = 0; i < N_PUNGGUNG; i += 1) ikat[i].makeTranslation(0, 0, zTulang[i]);
  const zk = zTulang[N_PUNGGUNG - 1];
  ikat[B.kepala].makeTranslation(0, 0, zk);
  ikat[B.rahang].makeTranslation(...POROS_RAHANG.map((v, i) => v * SKALA_KEPALA + (i === 2 ? zk : 0)));
  const pangkalTanduk = V(0.96, 0.98, -1.12).multiplyScalar(SKALA_KEPALA);
  ikat[B.tanduk].makeTranslation(pangkalTanduk.x, pangkalTanduk.y, pangkalTanduk.z + zk);
  const M = keIkat(DADA);
  SISI.forEach((n, i) => {
    const w = SAYAP(i ? 1 : -1);
    tulangSayap(w, matriksSayap(ikat, n));
    for (const j of ['lengan', 'hasta', 'jari1', 'jari2', 'jari3', 'jari4']) ikat[B[j + n]].premultiply(M);
  });
  for (const k of KAKI) {
    const a = ANGGOTA[k];
    const isi = ['paha', 'betis', 'telapak'].map((n) => ikat[B[n + k]]);
    tulangKaki(a, a.pinggul, a.lutut, a.kaki, a.hadap, isi);
    const Mk = keIkat(a.cuplik);
    for (const m of isi) m.premultiply(Mk);
  }
  for (const [n, k] of [['cakarki', 'dki'], ['cakarka', 'dka']]) ikat[B[n]].copy(ikat[B[`telapak${k}`]]).multiply(CAKAR_LOKAL);
  simpanan = { geo: R.geometri(), tepi: R.garis(), ikat, balik: ikat.map((m) => m.clone().invert()), pangkalTanduk, zKepala: zk, zDada: zPada(uDari(DADA)) };
  return simpanan;
}
export const CAKAR_LOKAL = new T.Matrix4().makeTranslation(0, 0, 0.96 * 1.35);

export const matriksSayap = (daftar, n) => ['lengan', 'hasta', 'jari1', 'jari2', 'jari3', 'jari4'].map((j) => daftar[B[j + n]]);
const HADAP_SAYAP = V(0, 0.2, 1);
const panjangSayap = (() => { const w = SAYAP(1); return [w.bahu.distanceTo(w.siku), w.siku.distanceTo(w.pergelangan), ...w.ujung.map((u) => u.distanceTo(w.pergelangan))]; })();
export function tulangSayap(w, m) {
  kerangkaTulang(w.bahu, w.siku, HADAP_SAYAP, m[0], w.bahu.distanceTo(w.siku) / panjangSayap[0]);
  kerangkaTulang(w.siku, w.pergelangan, HADAP_SAYAP, m[1], w.siku.distanceTo(w.pergelangan) / panjangSayap[1]);
  w.ujung.forEach((u, i) => kerangkaTulang(w.pergelangan, u, HADAP_SAYAP, m[2 + i], u.distanceTo(w.pergelangan) / panjangSayap[2 + i]));
}

export function buatBahanNaga() {
  const u = {
    uMata: { value: 1 }, uMulut: { value: 0.4 }, uRetak: { value: 0 }, uRobek: { value: 0 }, uRapuh: { value: 0 }, uDada: { value: new T.Vector2(0, 0) },
    uKilat: { value: [0, 0, 0, 0, 0] }, uSisiCakar: { value: 0 }, uSorot: { value: [0, 0, 0, 0, 0] }, uKenaWarna: { value: new T.Color('#ffffff') },
  };
  return {
    u,
    kulit: toon({ vertexColors: true, side: T.DoubleSide, rim: 0.75, kunci: 'naga', kait: [kaitSisik(u)] }),
    tepi: garis(1, { atribut: true, kunci: 'naga' }),
  };
}
