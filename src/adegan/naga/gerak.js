import * as T from 'three';
import {
  ANGGOTA, B, CAKAR_LOKAL, DADA, JARI_REHAT, KAKI, N_PUNGGUNG, PANJANG_RUAS, POROS_RAHANG, PUSAT, SAYAP, SISI, SKALA_KEPALA, TB, TBF,
  buatKerangka, CUPLIK, kePangkal, matriksSayap, tulangKaki, tulangSayap,
} from './bentuk.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const { lerp, smoothstep: halus, clamp } = T.MathUtils;

/**
 * Pose naga adalah kumpulan angka. Setiap gerak ditulis sebagai fungsi waktu yang mengembalikan pose,
 * lalu ekor, leher, dan ujung sayap membaca waktu yang sedikit lebih lampau sehingga selalu menyusul badan.
 */
export const POSE = {
  nb: 1.6, nk: 1.6, // sumbu X badan dan kepala
  kx: 0, ky: 0, kz: 0, // geser kepala
  bx: 0, by: 0, bz: 0, // geser badan
  arahX: 0, arahY: 0, miring: 0, // arah pandang: ke samping, ke atas, dan kemiringan kepala
  rahang: 0.42, dada: 0, tenang: 1,
  sayapA: 0.08, sayapB: 0, fasa: 0, lipat: 0, terkulai: 0, bentang: 0, sayapDepan: 0,
  ekorNaik: 0, ekorSapu: 0, ekorKuat: 0,
  putar: 0, tegak: 0, rebah: 0, mati: 0, terbang: 0,
  cakiX: 0, cakiY: 0, cakiZ: 0, cakaX: 0, cakaY: 0, cakaZ: 0, // telapak depan kiri dan kanan
  mata: 1, mulut: 0.4, nyalaDada: 0, letakDada: 0,
  getar: 0,
};
const KUNCI = Object.keys(POSE);
export const pose = (ubah = {}) => ({ ...POSE, ...ubah });
export function campurPose(a, b, k, keluar = {}) {
  if (k <= 0) return Object.assign(keluar, a);
  for (const n of KUNCI) keluar[n] = a[n] + (b[n] - a[n]) * k;
  return keluar;
}

const rehatDada = (() => {
  const k = {};
  for (const [i, n] of SISI.entries()) {
    const w = SAYAP(i ? 1 : -1);
    k[n] = { bahu: kePangkal(DADA, w.bahu), siku: kePangkal(DADA, w.siku), pergelangan: kePangkal(DADA, w.pergelangan), ujung: w.ujung.map((u) => kePangkal(DADA, u)) };
  }
  return k;
})();
// sayap terkulai di lantai, dalam ruang naga terhadap sumbu badan
const LUNGLAI = (s) => ({ siku: V(s * 3.3, 3.1, -8.3), pergelangan: V(s * 6.1, 1.15, -7.0), ujung: [V(s * 11, 0.2, -5.6), V(s * 10.6, 0.14, -8.2), V(s * 8.4, 0.12, -10), V(s * 5.4, 0.2, -10.4)] });

const ruas = CUPLIK / (N_PUNGGUNG - 1);
const _v = V(0, 0, 0);
const _w = V(0, 0, 0);
const _m = new T.Matrix4();
const _q = new T.Quaternion();
const _e = new T.Euler();
const ATAS = V(0, 1, 0);

export function buatGerak() {
  const kerangka = buatKerangka();
  const matriks = Object.values(B).map(() => new T.Matrix4());
  const P = Array.from({ length: 12 }, () => ({ ...POSE }));
  const titik = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
  const sayap = { ki: { bahu: V(0, 0, 0), siku: V(0, 0, 0), pergelangan: V(0, 0, 0), ujung: Array.from({ length: 4 }, () => V(0, 0, 0)) } };
  sayap.ka = { bahu: V(0, 0, 0), siku: V(0, 0, 0), pergelangan: V(0, 0, 0), ujung: Array.from({ length: 4 }, () => V(0, 0, 0)) };
  const tapak = Object.fromEntries(KAKI.map((k) => [k, { p: V(0, 0, 0), dari: V(0, 0, 0), ke: V(0, 0, 0), hadap: 0, hadapDari: 0, hadapKe: 0, mulai: -9, langkah: false, siap: false, menapak: true }]));
  const patah = { kepala: 0, sayap: 0, cakar: 0, ekor: 0 };
  let kabari = () => {};
  const bingkaiSayap = { p: V(0, 0, 0), s: V(1, 0, 0), u: V(0, 1, 0), g: V(0, 0, 1) };

  // letak telapak yang diinginkan badan saat ini
  function tujuanTapak(nama, q, keluar) {
    const { s, depan } = ANGGOTA[nama];
    const x = q.nb + q.bx * 0.6;
    if (depan) keluar.set(x + 0.3 + s * 2.95, 0.42, -5.3 + q.bz * 0.6);
    else keluar.set(x + 1.3 + s * 3.2, 0.35, -8.4 + q.bz * 0.3);
    if (q.putar) {
      const c = Math.cos(q.putar);
      const d = Math.sin(q.putar);
      const [dx, dz] = [keluar.x - q.nb, keluar.z + 7.4];
      keluar.x = q.nb + dx * c + dz * d;
      keluar.z = -7.4 - dx * d + dz * c;
    }
    return ANGGOTA[nama].hadap + q.putar;
  }

  function langkahkan(t, q) {
    const LAMA = 0.3;
    for (const k of KAKI) {
      const g = tapak[k];
      const hadap = tujuanTapak(k, q, _v);
      if (!g.siap) { g.p.copy(_v); g.hadap = hadap; g.siap = true; }
      if (q.terbang > 0.02) { g.p.copy(_v); g.hadap = hadap; g.langkah = false; g.menapak = false; continue; }
      if (g.langkah) {
        const a = clamp((t - g.mulai) / LAMA, 0, 1);
        const h = a * a * (3 - 2 * a);
        g.p.lerpVectors(g.dari, g.ke, h);
        g.p.y += Math.sin(Math.PI * a) * 0.75;
        g.hadap = lerp(g.hadapDari, g.hadapKe, h);
        g.menapak = false;
        if (a >= 1) { g.langkah = false; g.menapak = true; kabari('langkah', g.p); }
        continue;
      }
      g.menapak = true;
      const jauh = Math.hypot(g.p.x - _v.x, g.p.z - _v.z) + Math.abs(g.hadap - hadap) * 1.6;
      const lawan = { dki: ['dka', 'bki'], dka: ['dki', 'bka'], bki: ['bka', 'dki'], bka: ['bki', 'dka'] }[k];
      if (jauh > 0.55 && lawan.every((l) => !tapak[l].langkah)) {
        g.dari.copy(g.p);
        g.ke.copy(_v);
        g.hadapDari = g.hadap;
        g.hadapKe = hadap;
        g.mulai = t;
        g.langkah = true;
      }
    }
  }

  function susunTitik(t, f) {
    for (let i = 0; i < 12; i += 1) {
      const tunda = i < 5 ? (5 - i) * 0.085 : i > 6 ? (i - 6) * 0.03 : 0;
      Object.assign(P[i], f(t - tunda));
    }
    const q0 = P[6];
    for (let i = 0; i < 12; i += 1) {
      const q = P[i];
      const a = TB(q.nb, q.nk)[i];
      const nk = Math.max(0, (i - 6) / 5);
      const ek = Math.max(0, (4 - i) / 4);
      const nkh = nk * (0.55 + 0.45 * nk);
      let [x, y, z, r] = a;
      const ten = q.tenang;
      x += (0.34 * Math.sin(t * 0.95 + i * 0.45) * nk + 0.95 * Math.sin(t * 1.25 - i * 0.95) * ek) * ten;
      y += (0.2 * Math.sin(t * 1.35 + i * 0.4) * nk + 0.16 * (1 + Math.sin(t * 1.25 - i * 0.95)) * ek + (i > 3 && i < 8 ? 0.07 * Math.sin(t * 1.35) : 0)) * ten;
      if (i === 5 || i === 6) r *= 1 + 0.035 * Math.sin(t * 1.35) + q.dada * (i === 6 ? 1 : 0.6);
      if (i === 7) r *= 1 + q.dada * 0.7;
      const badan = i < 4 ? 0.25 * (i / 4) : 1;
      x += q.kx * nkh + q.bx * badan;
      y += q.ky * nkh + q.by * badan;
      z += q.kz * nkh + q.bz * badan;

      // ekor menyapu: titik ekor diputar mengelilingi pangkalnya setinggi lutut, ujungnya menyusul 0,14 detik
      if (q0.ekorKuat > 0 && i < 5) {
        const pj = (4 - i) / 4;
        const w = f(t - (4 - i) * 0.035).ekorSapu;
        const jari = [0, 4.6, 8.8, 12.6, 15.8][4 - i];
        const px = q.nb + 1.1 + Math.sin(w) * jari;
        const pz = -8.6 + Math.cos(w) * jari;
        const py = lerp(2.4, 0.62, Math.min(1, pj * 1.7)) + q.ekorNaik * pj;
        if (i < 4) { x = lerp(x, px, q0.ekorKuat); y = lerp(y, py, q0.ekorKuat); z = lerp(z, pz, q0.ekorKuat); }
      } else if (i < 4) y += q.ekorNaik * ek;

      // berdiri dengan dua kaki: bagian depan berputar naik terhadap pinggul
      if (q.tegak > 0 && i > 4) {
        const w = q.tegak * (i === 5 ? 0.42 : i === 6 ? 0.82 : 1) * 0.92;
        const [dy, dz] = [y - 2.7, z + 9.6];
        const [c, d] = [Math.cos(w), Math.sin(w)];
        y = 2.7 + dy * c + dz * d + q.tegak * 0.4;
        z = -9.6 + dz * c - dy * d * 0.55;
      }
      // jatuh (Break) dan ambruk (kalah)
      const jatuh = Math.max(q.rebah, q.mati);
      if (jatuh > 0) {
        const n = Math.max(0, i - 7);
        const datar = i < 4 ? y : r * 0.93;
        const mx = q.mati >= q.rebah ? [0, 0.55, 1.3, 2.1, 2.9][n] : [0, 0.05, 0.1, 0.05, 0][n];
        const mz = q.mati >= q.rebah ? [0, 0.25, 0.9, 1.75, 2.7][n] : [0.1, 0.7, 1.7, 2.8, 4][n];
        const ty = i === 4 ? Math.max(datar, y * 0.72) : i > 9 ? r * 0.8 : datar;
        y = lerp(y, ty, jatuh);
        if (i > 6) { x = lerp(x, q.nk + mx, jatuh); z = lerp(z, -5.6 + mz + (i - 7) * 0.12, jatuh); }
      }
      if (q.putar && i > 0) {
        const w = q.putar * (i < 4 ? 1 - q0.ekorKuat : 1);
        const [c, d] = [Math.cos(w), Math.sin(w)];
        const [dx, dz] = [x - q.nb, z + 7.4];
        x = q.nb + dx * c + dz * d;
        z = -7.4 - dx * d + dz * c;
      }
      if (q.terbang > 0) {
        const b = TBF[i];
        const fx = q.nb + 0.55 * Math.sin(t * 1.7 - i * 0.5) * Math.max(0, (5 - i) / 5) + 0.2 * Math.sin(t * 1.2 + i * 0.4) * Math.max(0, (i - 7) / 4) + q.kx * nkh;
        const fy = b[1] + 0.32 * Math.sin(q.fasa + 1.2 + (5 - i) * 0.33) * (Math.abs(i - 5.5) / 5.5) - 0.18 * Math.cos(q.fasa) + q.ky * nkh;
        x = lerp(x, fx, q.terbang);
        y = lerp(y, fy, q.terbang);
        z = lerp(z, b[2] + q.kz * nkh, q.terbang);
        r = lerp(r, b[3], q.terbang);
      }
      if (q0.getar) { x += q0.getar * Math.sin(t * 47 + i) * 0.5; y += q0.getar * Math.sin(t * 53 + i * 2) * 0.4; }
      if (q.terbang < 0.5) y = Math.max(y, r * 0.9);
      const g = titik[i];
      g[0] = x; g[1] = y; g[2] = z; g[3] = r;
    }
  }

  function susunSayap(t, q, F) {
    // saat berdiri, sayap tetap terbentang ke samping dan tidak ikut rebah ke belakang bersama dada
    const f = bingkaiSayap;
    f.p.copy(F[DADA].p);
    _q.setFromAxisAngle(F[DADA].s, q.tegak * 1.05);
    f.s.copy(F[DADA].s);
    f.u.copy(F[DADA].u).applyQuaternion(_q);
    f.g.copy(F[DADA].g).applyQuaternion(_q);
    const ke = (l, o) => o.copy(f.p).addScaledVector(f.s, l.x).addScaledVector(f.u, l.y).addScaledVector(f.g, l.z);
    SISI.forEach((n, i) => {
      const s = i ? 1 : -1;
      const R = rehatDada[n];
      const W = sayap[n];
      const dasar = q.sayapB + q.bentang * 0.2;
      const gerak = (l, tunda, o) => {
        const a = s * l.x - 1;
        const b = l.y - 1;
        if (a <= 0) return ke(l, o);
        const fs = q.fasa - 0.17 * a - tunda;
        const th = (dasar + q.sayapA * Math.sin(fs) + 0.035 * Math.sin(t * 1.35 - a * 0.2 + i) * q.tenang) * (a / (a + 1.4)) * 1.35;
        const [c, d] = [Math.cos(th), Math.sin(th)];
        const a2 = (a * c - b * d) * (1 - 0.45 * q.lipat) * (1 + 0.07 * q.bentang);
        const b2 = a * d + b * c;
        const c2 = l.z - 0.16 * a * q.sayapA * Math.cos(fs) - q.lipat * a * 0.35 + q.sayapDepan * a * 0.42;
        return ke(_w.set(s * (1 + a2), 1 + b2, c2), o);
      };
      gerak(R.bahu, 0, W.bahu);
      gerak(R.siku, 0, W.siku);
      gerak(R.pergelangan, 0.05, W.pergelangan);
      R.ujung.forEach((u, k) => gerak(u, 0.12 + k * 0.05, W.ujung[k]));
      const lunglai = Math.max(q.terkulai, patah.sayap * 0.42 * (1 - q.terbang));
      if (lunglai > 0) {
        const L = LUNGLAI(s);
        const geser = (a, b) => { _w.copy(b); _w.x += q.nb + q.bx; _w.z += q.bz; a.lerp(_w, lunglai); };
        geser(W.siku, L.siku);
        geser(W.pergelangan, L.pergelangan);
        L.ujung.forEach((u, k) => geser(W.ujung[k], u));
      }
      tulangSayap(W, matriksSayap(matriks, n));
    });
  }

  function susunKaki(t, q, F) {
    for (const nama of KAKI) {
      const k = ANGGOTA[nama];
      const g = tapak[nama];
      const f = F[k.cuplik];
      const pinggul = _v.copy(f.p).addScaledVector(f.s, k.lokal.x).addScaledVector(f.u, k.lokal.y).addScaledVector(f.g, k.lokal.z).clone();
      const kaki = g.p.clone();
      let hadap = g.hadap;
      if (k.depan) {
        const [x, y, z] = k.s < 0 ? [q.cakiX, q.cakiY, q.cakiZ] : [q.cakaX, q.cakaY, q.cakaZ];
        // telapak yang memukul mengikuti badan, bukan tempat menapaknya yang lama
        if (y > 0) { tujuanTapak(nama, q, _w); kaki.lerp(_w, halus(y, 0, 0.8)); }
        kaki.x += x;
        kaki.y += y;
        kaki.z += z;
        if (q.tegak > 0) kaki.lerp(_w.set(pinggul.x + k.s * 0.9, pinggul.y - 1.7 + 0.12 * Math.sin(t * 3 + k.s), pinggul.z + 1.9), halus(q.tegak, 0.12, 0.8));
      }
      if (q.terbang > 0) {
        const ayun = 0.16 * Math.sin(q.fasa * 0.5 + k.s);
        _w.set(k.s * 0.45, k.depan ? -1.9 : -1.3, k.depan ? -0.7 + ayun : -2.3 + ayun);
        const lipat = _w.applyQuaternion(_q.setFromRotationMatrix(_m.makeBasis(f.s, f.u, f.g))).add(pinggul);
        kaki.lerp(lipat, q.terbang);
      }
      const L = k.paha + k.betis - 0.02;
      const d = kaki.clone().sub(pinggul);
      if (d.length() > L) { d.setLength(L); if (q.terbang > 0.5 || (k.depan && q.tegak > 0.1)) kaki.copy(pinggul).add(d); else pinggul.copy(kaki).sub(d); }
      const c = Math.min(L, pinggul.distanceTo(kaki));
      const x = kaki.clone().sub(pinggul).normalize();
      const ca = (k.paha ** 2 + c * c - k.betis ** 2) / (2 * k.paha * c);
      const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
      const jatuh = Math.max(q.rebah, q.mati);
      const kutub = _w.set(k.s * (0.95 + jatuh * 0.9), 0.42 + jatuh * 0.4, k.depan ? -0.75 : 0.85);
      kutub.addScaledVector(x, -kutub.dot(x)).normalize();
      const lutut = pinggul.clone().addScaledVector(x, k.paha * ca).addScaledVector(kutub, k.paha * sa);
      const isi = [`paha${nama}`, `betis${nama}`, `telapak${nama}`].map((n) => matriks[B[n]]);
      tulangKaki(k, pinggul, lutut, kaki, hadap, isi);
      const angkat = Math.max(0, kaki.y - (k.depan ? 0.42 : 0.35));
      const tunduk = Math.max(q.terbang * 1.15, k.depan ? Math.min(0.9, angkat * 0.26) + q.tegak * 0.5 : Math.min(0.5, angkat * 0.4));
      if (tunduk > 0.001) isi[2].multiply(_m.makeRotationX(tunduk));
      if (k.depan) {
        const c1 = k.s < 0 ? matriks[B.cakarki] : matriks[B.cakarka];
        c1.copy(isi[2]).multiply(CAKAR_LOKAL);
        if (patah.cakar > 0) c1.multiply(_m.makeScale(1 - 0.25 * patah.cakar, 1 - 0.25 * patah.cakar, 1 - 0.68 * patah.cakar));
      }
    }
  }

  function susunKepala(q, F) {
    const f = F[CUPLIK];
    const jatuh = Math.max(q.rebah, q.mati);
    const arah = _v.set(Math.sin(q.arahX) * Math.cos(q.arahY), Math.sin(q.arahY), Math.cos(q.arahX) * Math.cos(q.arahY));
    if (q.putar) arah.applyAxisAngle(ATAS, q.putar);
    if (jatuh > 0) arah.lerp(_w.set(q.mati > q.rebah ? 0.62 : 0.04, -0.05, 1).normalize(), jatuh).normalize();
    _m.lookAt(arah, _w.set(0, 0, 0), ATAS);
    _q.setFromRotationMatrix(_m).multiply(new T.Quaternion().setFromEuler(_e.set(0, 0, q.miring)));
    const K = matriks[B.kepala];
    K.compose(f.p, _q, _w.set(1, 1, 1));
    const [px, py, pz] = POROS_RAHANG;
    matriks[B.rahang].copy(K).multiply(_m.makeTranslation(px * SKALA_KEPALA, py * SKALA_KEPALA, pz * SKALA_KEPALA)).multiply(new T.Matrix4().makeRotationX(q.rahang));
    matriks[B.tanduk].copy(K).multiply(_m.makeTranslation(0.96 * SKALA_KEPALA, 0.98 * SKALA_KEPALA, -1.12 * SKALA_KEPALA));
    if (patah.kepala > 0) matriks[B.tanduk].multiply(_m.makeScale(1 - patah.kepala, 1 - patah.kepala, 1 - patah.kepala));
  }

  return {
    matriks, tapak, patah, kerangka,
    saatLangkah: (f) => { kabari = f; },
    ulangTapak() { for (const g of Object.values(tapak)) { g.siap = false; g.langkah = false; } },
    /** f(t) mengembalikan pose; t dalam detik. */
    pakai(t, f) {
      susunTitik(t, f);
      const q = P[6];
      const F = kerangka.hitung(titik, q.tegak > 0 ? _w.set(0, Math.cos(q.tegak * 0.5), -Math.sin(q.tegak * 0.5)).clone() : ATAS);
      for (let i = 0; i < N_PUNGGUNG; i += 1) {
        const c = F[i * ruas];
        let k = c.r / JARI_REHAT[i];
        if (patah.ekor > 0 && i < 3) k *= i < 2 ? 1 - patah.ekor : 1 - 0.35 * patah.ekor;
        let z = 0;
        let n = 0;
        if (i > 0) { z += c.p.distanceTo(F[(i - 1) * ruas].p) / PANJANG_RUAS[i - 1]; n += 1; }
        if (i < N_PUNGGUNG - 1) { z += c.p.distanceTo(F[(i + 1) * ruas].p) / PANJANG_RUAS[i]; n += 1; }
        z = clamp(z / n, 0.6, 1.5);
        const asal = patah.ekor > 0 && i < 2 ? _w.copy(c.p).lerp(F[2 * ruas].p, patah.ekor) : c.p;
        if (patah.ekor > 0 && i < 2) z *= 1 - patah.ekor * 0.96;
        matriks[i].makeBasis(_v.copy(c.s).multiplyScalar(k), new T.Vector3().copy(c.u).multiplyScalar(k), new T.Vector3().copy(c.g).multiplyScalar(z)).setPosition(asal);
      }
      langkahkan(t, q);
      susunSayap(t, P[6], F);
      susunKaki(t, q, F);
      susunKepala(P[11], F);
      return P[11];
    },
    pose: () => P[11],
    poseBadan: () => P[6],
  };
}
export { PUSAT };
