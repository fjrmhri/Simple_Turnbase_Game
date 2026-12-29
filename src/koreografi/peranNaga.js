import * as T from 'three';
import { DATA } from '../tempur/data.js';
import { pose } from '../adegan/naga/gerak.js';
import { TEMPAT, naganDi } from '../adegan/kamera/tata.js';
import { dunia } from '../adegan/dunia.js';
import { jam } from '../adegan/putaran.js';

const { lerp, clamp } = T.MathUtils;
const lunak = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const gundu = (t, m, l) => Math.exp(-(((t - m) / l) ** 2));
/** Naik cepat menuju `k` lalu turun: hantaman. */
const hantam = (t, k, naik, turun) => (t < k ? lunak((t - (k - naik)) / naik) : 1 - lunak((t - k) / turun));
const TANDA = 0.25;
const LAMA_TANDA = 0.08;
export const WILAYAH = { inti: 0, kepala: 1, sayap: 2, cakar: 3, ekor: 4 };
const PENYERANG = { semburan: 1, cakaran: 3, gelombang: 2, sapuan: 4, auman: 1 };
export const PULIH = { semburan: 0.7, cakaran: 0.6, gelombang: 0.8, sapuan: 0.7, auman: 0.9 };

// Setiap serangan: fungsi t (detik sejak isyarat), K (waktu kena), s (sasaran) -> tambahan pose. Ancang-ancang, tahan, hantam, pulih.
const SERANGAN = {
  semburan(t, K, s) {
    const [k1] = K;
    const akhir = K.at(-1);
    const mundur = lunak(t / 0.55) * (1 - lunak((t - (k1 - 0.2)) / 0.16));
    const embus = Math.max(...K.map((k) => hantam(t, k - 0.04, 0.13, 0.24)));
    const badan = lunak(t / 0.5) * (1 - lunak((t - akhir - 0.1) / 0.6));
    return {
      kz: -1.7 * mundur + 1.35 * embus * badan, ky: 0.75 * mundur - 0.55 * badan * (1 - mundur), kx: s.dx * 0.18 * badan, bz: -0.35 * mundur + 0.3 * embus,
      dada: 0.26 * mundur + 0.05 * badan, nyalaDada: 1.5 * lunak(t / 0.7) * (1 - lunak((t - akhir) / 0.35)), letakDada: 6.5 * lunak((t - 0.25) / Math.max(0.2, k1 - 0.35)),
      rahang: -0.3 * mundur + 0.62 * embus, mulut: 0.5 * badan + 0.4 * embus, arahX: s.ax * badan, arahY: (s.ay + 0.1) * badan + 0.34 * mundur, tenang: -0.8 * badan, sayapB: 0.12 * mundur - 0.05 * embus, tegak: 0.05 * mundur,
    };
  },
  cakaran(t, K, s) {
    const akhir = K.at(-1);
    const maju = lunak((t - K[0] + 0.42) / 0.34) * (1 - lunak((t - akhir - 0.16) / 0.5));
    const o = { tenang: -0.8 * lunak(t / 0.3) * (1 - lunak((t - akhir - 0.2) / 0.4)) };
    const siaga = lunak(t / 0.36) * (1 - lunak((t - akhir - 0.14) / 0.46));
    o.bz = 5.2 * maju; o.nb = s.dx * 0.8 * maju; o.by = -0.12 * siaga; o.kz = -1.9 * maju - 0.6 * siaga * (1 - maju); o.ky = 0.5 * maju + 0.35 * siaga; o.kx = s.dx * 0.3 * maju;
    o.arahX = s.ax * siaga; o.arahY = (s.ay + 0.05) * siaga; o.rahang = 0.12 * siaga; o.sayapB = 0.24 * siaga; o.sayapA = 0.05 * siaga; o.miring = 0;
    const kaki = { cakiX: 0, cakiY: 0, cakiZ: 0, cakaX: 0, cakaY: 0, cakaZ: 0 };
    // kiri, kanan, jeda lebih panjang, lalu ganda cepat
    K.forEach((k, i) => {
      const kiri = i % 2 === 0;
      const awal = i === 0 ? 0 : K[i - 1] + 0.02;
      const angkat = lunak((t - awal) / Math.min(0.3, k - awal - 0.12)) * (1 - lunak((t - k + 0.1) / 0.1));
      const pukul = hantam(t, k, 0.11, i === K.length - 1 ? 0.34 : 0.2);
      const h = kiri ? 1 : -1;
      const n = kiri ? 'caki' : 'caka';
      kaki[`${n}X`] += -0.9 * angkat * h + (s.dx * 0.2 - 0.3 + 2.7 * h) * pukul;
      kaki[`${n}Y`] += 3.1 * angkat + 0.95 * pukul;
      kaki[`${n}Z`] += 0.4 * angkat + 4.7 * pukul;
      o.miring += h * (0.16 * angkat - 0.2 * pukul);
      o.kx += h * (-0.35 * angkat + 0.45 * pukul);
    });
    return Object.assign(o, kaki);
  },
  gelombang(t, K) {
    const akhir = K.at(-1);
    const siaga = lunak(t / 0.5) * (1 - lunak((t - akhir - 0.12) / 0.62));
    let naik = 0;
    let turun = 0;
    K.forEach((k, i) => {
      const awal = i ? K[i - 1] - 0.05 : 0.05;
      naik += lunak((t - awal) / Math.min(0.75, k - 0.42 - awal)) * (1 - lunak((t - (k - 0.4)) / 0.18));
      turun += hantam(t, k - 0.2, 0.2, 0.42);
    });
    return { sayapB: 0.72 * naik - 0.72 * turun, sayapDepan: 0.35 * turun - 0.1 * naik, bentang: siaga, tegak: 0.2 * naik, by: 0.4 * naik - 0.35 * turun, ky: 0.9 * naik - 0.6 * turun, kz: -0.7 * naik + 0.9 * turun, arahY: 0.16 * naik + 0.05 * turun, rahang: 0.1 * naik + 0.32 * turun, nyalaDada: 0.7 * naik, letakDada: 2 * siaga, mulut: 0.4 * siaga, tenang: -0.85 * siaga };
  },
  sapuan(t, K) {
    const [k] = K;
    const pilin = lunak((t - 0.08) / (k * 0.55)) * (1 - lunak((t - (k - 0.3)) / 0.22));
    const sapu = lunak((t - (k - 0.45)) / 0.62);
    const pulih = lunak((t - k - 0.42) / 0.62);
    const kuat = lunak((t - 0.06) / 0.4) * (1 - pulih);
    const siaga = lunak(t / 0.3) * (1 - pulih);
    return {
      ekorKuat: kuat, ekorSapu: lerp(lerp(1.05, 2.35, lunak(t / (k * 0.6))), -2.0, sapu), ekorNaik: 0.35 * pilin,
      putar: 0.42 * pilin - 0.95 * sapu * (1 - pulih), by: -0.5 * pilin, tegak: 0.16 * hantam(t, k, 0.24, 0.4), ky: -0.8 * pilin + 0.5 * sapu * (1 - pulih), arahX: -0.5 * pilin + 0.55 * sapu * (1 - pulih), arahY: 0.05 * siaga, rahang: 0.16 * siaga, sayapB: 0.3 * hantam(t, k, 0.3, 0.45), lipat: 0.28 * pilin, tenang: -0.9 * siaga, miring: 0.12 * pilin - 0.14 * sapu * (1 - pulih),
    };
  },
  auman(t, K, s) {
    const [k] = K;
    const tarik = lunak(t / (k * 0.6)) * (1 - lunak((t - (k - 0.24)) / 0.17));
    const lepas = lunak((t - (k - 0.2)) / 0.16) * (1 - lunak((t - k - 0.45) / 0.45));
    return { ky: 2.1 * tarik - 0.5 * lepas, kz: -1.3 * tarik + 1.7 * lepas, tegak: 0.2 * tarik, arahY: 0.95 * tarik + (s.ay + 0.1) * lepas, arahX: s.ax * lepas, rahang: -0.22 * tarik + 0.72 * lepas, dada: 0.2 * tarik, nyalaDada: 0.6 * tarik + 0.5 * lepas, letakDada: 5 * lunak(t / k), mulut: 0.6 * lepas, bentang: tarik + lepas, sayapB: 0.28 * tarik + 0.2 * lepas, getar: 0.07 * lepas, tenang: -0.9 * Math.min(1, tarik + lepas) };
  },
};

/** Mengatur seluruh gerak naga selama pertarungan. Semua lapisan adalah fungsi waktu, jadi ekor dan leher bisa menyusul. */
export function buatPeranNaga() {
  const st = { siapa: 'meer', dari: naganDi('meer'), ke: naganDi('meer'), mulai: -9, rebah: [0, 0, -9], retak: 0.1, retakKe: 0.1, serangan: null, kalah: null };
  let lapis = [];
  const kini = () => jam.lingkungan;

  function letak(te) {
    const k = lunak((te - st.mulai) / 0.5);
    const kb = lunak((te - st.mulai) / 0.9);
    const o = {};
    for (const n of ['nk', 'arahX', 'arahY']) o[n] = lerp(st.dari[n], st.ke[n], k);
    o.nb = lerp(st.dari.nb, st.ke.nb, kb);
    return o;
  }
  function rebahPada(te) {
    const [a, b, m] = st.rebah;
    const u = clamp((te - m) / (b > a ? 0.55 : 0.75), 0, 1);
    const pantul = b > a ? 0.1 * Math.sin(Math.max(0, te - m - 0.55) * 10) * Math.exp(-Math.max(0, te - m - 0.55) * 4) : 0;
    return lerp(a, b, b > a ? u ** 2 : lunak(u)) - pantul * (u >= 1 ? 1 : 0);
  }
  const tambah = (p, d, k = 1) => { for (const n in d) p[n] += d[n] * k; };

  function poseDi(te) {
    const l = letak(te);
    const r = rebahPada(te);
    const p = pose({ ...l, sayapA: 0.08, fasa: te * 2, mulut: 0.4, rahang: 0.4 + 0.05 * Math.sin(te * 0.9) });
    // sesekali naga menggeram pelan supaya diamnya tidak seperti patung
    const geram = gundu((te % 7.3), 3.2, 0.5);
    p.rahang += 0.14 * geram;
    p.ky += 0.18 * geram;
    for (const x of lapis) tambah(p, x.f(te - x.mulai));
    if (st.serangan) {
      const { id, K, mulai, s } = st.serangan;
      const t = te - mulai;
      if (t > 0 && t < K.at(-1) + 1.4) tambah(p, SERANGAN[id](t, K, s));
    }
    if (r > 0.001) { p.rebah = Math.max(0, r); p.terkulai = Math.max(0, r) * 0.95; p.rahang = lerp(p.rahang, 0.24, r); p.mata = 1 - 0.55 * r; p.tenang *= 1 - 0.75 * r; }
    p.tenang = Math.max(0.05, p.tenang);
    p.rahang = clamp(p.rahang, 0.03, 1.12);
    return p;
  }

  const isi = {
    st, poseDi,
    /** Kepala dan leher menoleh ke tokoh yang aktif dalam 0,5 detik; badan menyusul dengan langkah kaki. */
    hadapi(siapa, segera = false) {
      if (siapa === st.siapa && !segera) return;
      const te = kini();
      st.dari = segera ? naganDi(siapa) : { ...st.ke, ...letak(te) };
      st.ke = naganDi(siapa);
      st.siapa = siapa;
      st.mulai = segera ? -9 : te;
    },
    lapisan(lama, f) {
      const x = { mulai: kini(), lama, f: (t) => (t < 0 || t > lama ? {} : f(t, t / lama)) };
      lapis.push(x);
      return () => { lapis = lapis.filter((y) => y !== x); };
    },
    serang(id, mulai, K, sasaran) {
      const l = letak(kini());
      let [x, z] = [0, 4];
      if (sasaran.length === 1) [x, z] = TEMPAT[sasaran[0]];
      const jauh = Math.hypot(x - l.nk, z + 3.5);
      st.serangan = { id, mulai, K, s: { x, z, dx: x - l.nb, ax: Math.atan2(x - l.nk, z + 3.5) - l.arahX, ay: Math.atan2(1.2 - 4.9, jauh) - l.arahY } };
    },
    hentikanSerangan() { st.serangan = null; dunia.naga.u.uSisiCakar.value = 0; },
    /** Sentakan ke arah pukulan, 0,25 detik. */
    kena(bagian, kuat = 1, dari = 0) {
      const s = Math.sign(dari) || 1;
      isi.lapisan(0.34, (t) => {
        const k = kuat * Math.sin(Math.min(1, t / 0.07) * 1.57) * Math.exp(-Math.max(0, t - 0.07) * 13);
        if (bagian === 'sayap') return { sayapB: -0.32 * k, miring: 0.08 * k, bx: 0.25 * s * k };
        if (bagian === 'cakar') return { cakiZ: -0.5 * k, cakiY: 0.7 * k, by: -0.25 * k, kz: -0.3 * k };
        if (bagian === 'ekor') return { ekorNaik: 1.1 * k, bx: -0.3 * s * k, kz: 0.3 * k };
        return { kx: 0.6 * s * k, ky: 0.35 * k, kz: -0.7 * k, miring: 0.22 * s * k, arahY: 0.22 * k, rahang: 0.2 * k };
      });
    },
    /** Bagian hancur: raungan, tubuh terhuyung. */
    hancur(bagian) {
      const g = dunia.naga.gerak;
      const te = kini();
      isi.lapisan(1.5, (t) => {
        g.patah[bagian] = Math.max(g.patah[bagian], lunak((jam.lingkungan - te) / 0.14));
        const r = lunak(t / 0.2) * (1 - lunak((t - 0.85) / 0.6));
        return { ky: 1.1 * r, arahY: 0.5 * r, rahang: 0.6 * r, bx: 0.7 * Math.sin(t * 8) * Math.exp(-t * 2.4), miring: 0.2 * Math.sin(t * 9) * Math.exp(-t * 2.2), bz: -0.6 * r, sayapB: 0.3 * r, getar: 0.04 * r, tenang: -0.7 * r, mulut: 0.4 * r };
      });
    },
    /** Terhuyung setelah seluruh pukulannya ditangkis; tidak ada bagian yang patah. */
    hancurRingan() {
      isi.lapisan(1.6, (t) => {
        const r = lunak(t / 0.16) * (1 - lunak((t - 0.9) / 0.65));
        return { ky: 0.8 * r, kz: -1.2 * r, arahY: 0.4 * r, bx: 0.5 * Math.sin(t * 9) * Math.exp(-t * 2.4), miring: 0.18 * Math.sin(t * 9) * Math.exp(-t * 2.2), bz: -0.9 * r, rahang: 0.35 * r, sayapB: 0.26 * r, tenang: -0.7 * r };
      });
    },
    jatuh() { st.rebah = [rebahPada(kini()), 1, kini()]; },
    bangkit() { st.rebah = [rebahPada(kini()), 0, kini()]; },
    segeraRebah(ya) { st.rebah = [ya ? 1 : 0, ya ? 1 : 0, -9]; },
    /** Ganti fase: berdiri dengan dua kaki, sayap terbentang penuh, menyembur ke langit. */
    gantiFase(fase) {
      st.retakKe = [0.1, 0.1, 0.55, 1][fase];
      isi.lapisan(3.1, (t) => {
        const b = lunak(t / 0.65) * (1 - lunak((t - 2.25) / 0.75));
        const e = lunak((t - 0.75) / 0.22) * (1 - lunak((t - 2.1) / 0.3));
        return { tegak: b, bentang: 1.4 * b, sayapB: 0.26 * b + 0.08 * Math.sin(t * 9) * e, arahY: 1.15 * b, arahX: -st.ke.arahX * b, rahang: 0.62 * e, dada: 0.16 * b, nyalaDada: 1.3 * lunak((t - 0.2) / 0.5) * (1 - lunak((t - 2.1) / 0.5)), letakDada: 7 * lunak((t - 0.2) / 0.6), mulut: 0.6 * e, getar: 0.05 * e, tenang: -0.9 * b };
      });
    },
    raung(lama = 1.2) { isi.lapisan(lama, (t, u) => { const r = lunak(u * 5) * (1 - lunak((u - 0.65) * 3)); return { ky: 0.9 * r, arahY: 0.4 * r, rahang: 0.6 * r, bentang: r, sayapB: 0.18 * r, getar: 0.04 * r, tenang: -0.7 * r, mulut: 0.5 * r }; }); },
    /** Dipanggil setiap bingkai: kilatan tanda, retakan, dan pembersihan lapisan lama. */
    langkah(dt) {
      const te = kini();
      lapis = lapis.filter((x) => te - x.mulai < x.lama + 0.6);
      st.retak += (st.retakKe - st.retak) * Math.min(1, dt * 2.2);
      const u = dunia.naga.u;
      u.uRetak.value = st.retak;
      const k = u.uKilat.value;
      k.fill(0);
      if (st.serangan) {
        const t = te - st.serangan.mulai;
        const w = PENYERANG[st.serangan.id];
        u.uSisiCakar.value = 0;
        for (const [i, q] of st.serangan.K.entries()) if (t >= q - TANDA && t < q - TANDA + LAMA_TANDA) { k[w] = w === 3 ? 0.8 : 1; if (w === 3) u.uSisiCakar.value = i % 2 ? 1 : -1; }
        if (st.serangan.id === 'cakaran' && k[3] === 0) k[3] = 0.025 * lunak(t / 0.3) * (1 - lunak((t - st.serangan.K.at(-1)) / 0.3));
        if (t > st.serangan.K.at(-1) + 1.4) { st.serangan = null; u.uSisiCakar.value = 0; }
      }
      for (const [w, sisa] of Object.entries(isi.kedip)) { k[w] = Math.max(k[w], sisa); isi.kedip[w] = sisa > 0.02 ? sisa * Math.exp(-dt * 22) : 0; }
    },
    kedip: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 },
    ulang(fase = 1) {
      lapis = [];
      Object.assign(st, { serangan: null, rebah: [0, 0, -9], retak: [0.1, 0.1, 0.55, 1][fase], retakKe: [0.1, 0.1, 0.55, 1][fase] });
    },
  };
  return isi;
}
export const waktuKena = (id, laju = 1) => DATA.serangan[id].kena.map((ms) => ms / laju / 1000);
