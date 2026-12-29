import * as T from 'three';
import { V, antara, clamp, denyut, halus, kunci, lerp, terbangkan } from './gerak.js';
import { tinggiAnakTangga } from './tangga.js';
import { pose } from '../adegan/naga/gerak.js';
import { buatAliran, buatKobar, buatSemburan, kedip } from '../adegan/alam/api.js';
import { Kumpulan, kotak, bahanAlam, jadikanMesh } from '../adegan/alam/dasar.js';
import { garis, polos } from '../adegan/bahan.js';
import { TUNGKU } from '../adegan/arena.js';
import { poseGiliran, TEMPAT, naganDi } from '../adegan/kamera/tata.js';

/**
 * Data cutscene. Tiap adegan: durasi, set, palet, kamera [detik, x,y,z, tatap x,y,z, fov], tokoh, warga, naga, efek, teks.
 * Semua gerak adalah fungsi detik sejak adegan mulai (`t`), sehingga satu saat selalu bisa dirender ulang.
 */
const SIANG = { cahaya: { tanah: '#6b7a64', arah: [-9, 12, 9] }, pasca: { terang: -0.035, kontras: 0.07, jenuh: -0.12 } };
const setapak = (x) => 2.7 + Math.sin(x * 0.35) * 0.7;
const ke = (x, y, z) => { const v = V(x, y, z); return () => v; };
const kepada = (c, n, y = 1.4) => () => c.tokoh[n].akar.position.clone().add(V(0, y, 0));

export const PEMBUKA = [
  {
    no: 1, nama: 'Koto siang', durasi: 9, set: 'koto', susunan: 'utama', keadaan: 'siang', palet: 'siang', ...SIANG,
    kamera: [[0, -6.6, 1.15, 15.5, -4.6, 1.9, -6, 44], [3.2, -5.4, 2.1, 13.6, -0.6, 2.6, -8, 44], [6.4, -3.4, 4.2, 12.4, 4, 5.6, -16, 42], [9.2, -1.4, 7.4, 11.4, 8.6, 14.5, -50, 36]],
    teks: { isi: 'Di tepi Sungai Kampar, berdiri sebuah koto yang tak pernah gelap.', dari: 0.5, sampai: 8.6 },
    warga: () => ({
      0: { klip: [[0, 'Walking_A']], jalur: (t) => [-2.2 + t * 0.95, 0.02, setapak(-2.2 + t * 0.95), 1.57] },
      1: { klip: [[0, 'Walking_A']], jalur: (t) => [8.6 - t * 0.85, 0.02, setapak(8.6 - t * 0.85) + 0.5, -1.57] },
      2: { klip: [[0, 'Interact'], [3, 'Idle'], [5, 'Interact']], jalur: () => [5.9, 0.02, 2.6, 3], raut: () => ({ lega: 0.6 }) },
      3: { klip: [[0, 'Use_Item']], jalur: () => [-0.6, 0.18, 4.75, -1.4], pandang: () => ke(-4, 0.4, 5) },
      4: { klip: [[0, 'Running_A']], jalur: (t) => { const a = t * 1.15; return [2.6 + Math.cos(a) * 1.25, 0.02, 4.9 + Math.sin(a) * 0.75, -a]; }, raut: () => ({ lega: 1, naik: 0.5 }) },
      5: { klip: [[0, 'Idle'], [2.4, 'Interact'], [5.6, 'Idle']], jalur: () => [3.7, 0.02, 1.75, -0.9], pandang: () => ke(5.4, 1.3, 2.6) },
    }),
  },
  {
    no: 2, nama: 'Suluh', durasi: 8, set: 'arena', mode: 'upacara', palet: 'siang', cahaya: { tanah: '#6b7a64', arah: [9, 15, -7] }, pasca: { ...SIANG.pasca, berkas: { di: [0, 3.5, -1.2], besar: 0.95, kuat: 0.5 } },
    kamera: [[0, -6.9, 1, 9, 0.3, 2.9, -1.6, 46], [4, -4.4, 1.35, 9.5, 0.2, 3, -1.9, 46], [8.2, -1.2, 2, 9.9, 0.1, 3.7, -2.6, 45]],
    teks: { isi: 'Di puncaknya menyala Suluh, api tua yang menjaga tanah ini.', dari: 0.4, sampai: 7.7 },
    tokoh: () => ({
      khade: {
        klip: [[0, 'Walking_A'], [2.2, 'Interact', { sekali: true }], [3.8, 'Idle']],
        jalur: (t) => { const k = Math.min(1, t / 2.2); return [lerp(-4.9, -2.35, k), 0.02, lerp(2.4, 0.7, k), lerp(1, 2.2, halus(t, 1.7, 2.4))]; },
        pandang: () => ke(0, 3.6, -1.2), raut: (t) => ({ naik: 0.4, lega: halus(t, 3.8, 4.6) }),
      },
    }),
    efek: () => () => ({ suluh: 1 }),
  },
  {
    no: 3, nama: 'Empat bersaudara', durasi: 10, set: 'koto', susunan: 'halaman', keadaan: 'siang', palet: 'siang',
    cahaya: { ...SIANG.cahaya, tebal: 0.034 }, pasca: { ...SIANG.pasca, fokus: { jarak: 4.8, lebar: 4.4, kabur: 1.8 } }, berhenti: true,
    kamera: [[0, -3.7, 1.45, 4.4, -2.75, 1.5, 0.2, 40], [2, -3, 1.5, 4.3, -2.7, 1.5, 0.2, 40], [2.9, -1.7, 1.35, 5.5, -0.8, 1.45, 1.1, 40], [4.5, -0.9, 1.4, 5.6, -0.8, 1.45, 1.1, 40], [5.3, 0.5, 1.35, 5, 1.05, 1.35, 0.5, 40],
      [6.6, 1.1, 1.4, 4.9, 1.1, 1.35, 0.5, 40], [7.3, 2.6, 1.55, 6, 2.7, 1.7, 1.2, 42], [8.3, 2.4, 1.6, 6.2, 2.5, 1.7, 1, 42], [9.7, 0.5, 1.85, 8.9, 0, 1.75, 0, 42]],
    teks: { isi: 'Empat bersaudara tumbuh di bawah cahayanya: Zabx, Aruna, Khade, dan Meer.', dari: 0.4, sampai: 9.6 },
    tokoh: (c) => ({
      zabx: {
        klip: [[0, 'Block_Attack', { sekali: true, laju: 0.9 }], [1.25, 'Blocking'], [2.7, 'Idle'], [8, 'Cheer']], jalur: () => [-2.75, 0.02, 0.2, 0.22],
        // perisai sedikit turun ke samping supaya wajahnya terlihat
        pegang: { l: (t, k) => (k === 'Blocking' ? { p: [0.6, 1.02, 0.4], d: [-0.1, 1, 0.05], n: [0.36, 0.05, 0.93], w: 1, o: 1, g: 1 } : null) },
        pandang: (t) => (t < 2.4 ? ke(-3.2, 1.5, 6) : kepada(c, 'aruna')), raut: (t) => (t < 1.4 ? { sipit: 0.5 } : { lega: 0.5 }),
      },
      aruna: {
        klip: [[0, 'Idle'], [2.4, '1H_Melee_Attack_Slice_Horizontal', { sekali: true }], [3.35, '1H_Melee_Attack_Slice_Diagonal', { sekali: true }], [4.4, 'Idle']], jalur: () => [-0.85, 0.02, 1.1, 0.1],
        pandang: (t) => (t < 4.2 ? ke(-0.6, 1.6, 6) : kepada(c, 'meer', 2)), raut: (t) => (t > 2.2 && t < 4.3 ? { marah: 0.6 } : { naik: 0.3, lega: 0.6 }),
      },
      khade: {
        klip: [[0, 'Idle'], [4.9, 'PickUp', { sekali: true }], [6.25, 'Idle']], jalur: () => [1.05, 0.02, 0.5, -0.12],
        pandang: (t) => (t < 4.8 ? kepada(c, 'aruna') : t < 6.2 ? ke(1.5, 0.4, 1.4) : kepada(c, 'meer', 2.2)), raut: () => ({ naik: 0.4, lega: 0.4 }),
      },
      meer: {
        klip: [[0, 'Idle'], [6.4, 'Spellcast_Raise', { sekali: true, laju: 1.15 }], [8.6, 'Cheer', { sekali: true }]], jalur: () => [2.75, 0.02, 1.2, -0.25],
        pandang: (t) => (t < 6.3 ? kepada(c, 'khade') : t < 8.4 ? ke(3, 3.6, 2.6) : ke(0.4, 1.5, 8)), raut: (t) => ({ naik: t > 6.4 ? 0.9 : 0.3, lega: 0.7, teriak: denyut(t, 8.5, 9.8, 0.2) * 0.6 }),
        nyala: (t) => halus(t, 6.5, 7.3) * (1 - halus(t, 7.4, 8.4)),
      },
    }),
    warga: () => ({ 0: { klip: [[0, 'Walking_A']], jalur: (t) => [12 - t * 0.8, 0.02, -2, -1.57] }, 5: { klip: [[0, 'Interact'], [4, 'Idle']], jalur: () => [6.6, 0.02, -1.2, 2.6] } }),
    // api kecil Meer: butir berkumpul di ujung tongkat lalu meletup
    efek: (c) => {
      const d = Array.from({ length: 70 }, (_, i) => ({ c: i % 3 ? '#ff9a3a' : '#ffe2a0', x: c.acak.antara(-1, 1), y: c.acak.antara(-0.2, 1.3), z: c.acak.antara(-1, 1), f: c.acak() }));
      const letup = V(0, 0, 0);
      return (t) => {
        const a = t - 7.35;
        const q = a > 0 ? letup : letup.copy(c.tokoh.meer.titikSenjata('r'));
        for (const { c: w, x, y, z, f } of d) {
          if (a > 0) { const l = Math.min(1, a / 1.7); c.P.percik.tambah(q.x + x * l * 1.5, q.y + 0.25 + y * l * 2.1 - l * l * 0.7, q.z + z * l * 1.2, 0.24 * (1 - l), w, 2.2); } else {
            const l = (t * 1.6 + f) % 1;
            c.P.percik.tambah(q.x + x * 0.45 * (1 - l), q.y + y * 0.35 * (1 - l), q.z + z * 0.45 * (1 - l), 0.2 * l * halus(t, 6.5, 7.2), w, 2.2);
          }
        }
        const k = halus(t, 6.5, 7.2) * (1 - halus(t, 7.35, 7.8));
        if (k > 0.02) for (let i = 0; i < 3; i += 1) c.P.lidah.tambah(q.x, q.y - 0.1, q.z, 0.16 - i * 0.04, 0.5 - i * 0.12, ['#ff6218', '#ff9a2a', '#ffe07a'][i], 1.1 + i * 0.2, 0.2 * i, k);
        c.lampu.tambah(q.x, q.y + 0.2, q.z + 0.4, '#ffa04a', 9 * k + 16 * Math.exp(-Math.max(0, a) * 4) * (a > 0 ? 1 : 0), 7);
      };
    },
  },
  {
    no: 4, nama: 'Naga datang', durasi: 9, set: 'langit', palet: 'fase1', cahaya: {}, pasca: {},
    kamera: [[0, -2.6, 5, 13, 13.5, 21, -80, 32], [4.2, -2.2, 5, 13, 9.6, 17.4, -48, 36], [6.4, -1.6, 5.1, 13, 4.8, 13.8, -24, 44], [7.8, -1, 5.2, 13, 1.4, 11, -4, 54], [9.2, -0.6, 5.2, 13, 0.2, 12, 2, 58]],
    teks: { isi: 'Lalu dari negeri yang jauh, seekor naga mencium kekuatan itu.', dari: 0.5, sampai: 7.9 },
    bara: { jumlah: 700, pusat: [0, -1, -2], ukur: [30, 16, 22] },
    naga: () => {
      const J = [[-1, 34, 21, -92], [2, 17, 19.5, -66], [4.2, 10, 17.5, -48], [6.2, 5, 14, -26], [7.8, 1.6, 10.4, -4], [9.2, -1.2, 9.4, 14]];
      return {
        pose: (t) => pose({ terbang: 1, nb: 0, nk: 0, sayapA: 0.62, sayapB: -0.42 + 0.3 * halus(t, 7, 8.4), fasa: t * 4.3, rahang: 0.18 + 0.24 * denyut(t, 5.6, 8.8, 0.6), mulut: 0.4 + 0.5 * denyut(t, 5.6, 8.8, 0.8), arahY: -0.1, nyalaDada: 0.4 * denyut(t, 5.8, 8.8, 0.8) }),
        letak: (n, t) => terbangkan(n, J, t, { skala: 1.15 }), cahayaMulut: 4,
      };
    },
    efek: () => (t) => ({ guncang: 0.05 * halus(t, 6.6, 7.8), gelap: halus(t, 8.3, 8.95) }),
  },
  {
    no: 5, nama: 'Koto terbakar', durasi: 11, set: 'koto', susunan: 'utama', keadaan: 'terbakar', palet: 'terbakar', cahaya: { hemisfer: 3.1 }, pasca: { jenuh: 0.04, terang: 0.03 }, panas: true,
    kamera: [[0, -6.4, 1.5, 16, 9, 9.6, -24, 50], [2.4, -6.6, 1.5, 15.8, 7.6, 7.8, -15, 50], [4.6, -6, 1.6, 15.6, 3.4, 6, -7, 53], [6.8, -4.8, 1.8, 15.6, 0.6, 5.8, -6, 54], [9, -3.4, 2.1, 15.6, -1.6, 6, -8, 53], [11.2, -2.4, 2.6, 15.4, -1.4, 5.8, -12, 52]],
    teks: { isi: 'Dalam satu malam, koto menjadi lautan api.', dari: 0.4, sampai: 10.5 },
    bara: { jumlah: 3000, pusat: [0, 0, -2], ukur: [44, 13, 34] },
    warga: () => ({
      0: { klip: [[0, 'Running_A']], jalur: (t) => [6 - t * 2.4, 0.02, 4.5 - 0.1 * t, -1.6], raut: () => ({ sedih: 1, naik: 0.8 }) },
      1: { klip: [[0, 'Running_B']], jalur: (t) => [8.6 - t * 2.4, 0.02, 5.2 - 0.1 * t, -1.6], raut: () => ({ sedih: 1, naik: 0.8 }) },
      2: { klip: [[0, 'Idle'], [1.8, 'Running_A']], jalur: (t) => [4.4 - Math.max(0, t - 1.8) * 2.6, 0.02, 5.9 - 0.05 * t, t < 1.8 ? 2.6 : -1.6], pandang: (t) => (t < 1.8 ? ke(12, 12, -24) : null), raut: () => ({ sedih: 1, naik: 1, teriak: 0.4 }) },
      4: { klip: [[0, 'Running_B']], jalur: (t) => [7.4 - t * 2.35, 0.02, 4.85 - 0.08 * t, -1.6], raut: () => ({ sedih: 1, naik: 1 }) },
      3: { klip: [[0, 'Running_A']], jalur: (t) => [12.5 - t * 2.1, 0.02, 4.2, -1.6], raut: () => ({ sedih: 0.7 }) },
    }),
    naga: () => {
      const J = [[-1, 34, 26, -74], [1.6, 19, 16.5, -38], [3.4, 9.6, 11.6, -18], [5, 4.4, 10.4, -10], [6.6, -1.2, 10.6, -7.5], [8.2, -8.4, 12.4, -9], [10, -15, 17, -20], [11.6, -19, 23, -40]];
      const ap = (t) => denyut(t, 3.2, 8.2, 0.4);
      return {
        pose: (t) => pose({ terbang: 1, nb: 0, nk: 0, sayapA: 0.5, sayapB: -0.3, fasa: t * 3.9, rahang: 0.2 + 0.55 * ap(t), arahY: -0.05 - 0.56 * ap(t), mulut: 0.4 + 0.6 * ap(t), nyalaDada: 0.25 + 0.8 * denyut(t, 2.4, 8.2, 0.7), letakDada: 3 * halus(t, 2.6, 3.4) }),
        letak: (n, t) => terbangkan(n, J, t, { skala: 0.95 }), cahayaMulut: 14,
      };
    },
    efek: (c) => {
      const s = buatSemburan(c.acak, 130);
      const K = [[3, 10.5, 3.8, -4.6], [4.4, 6.4, 3.4, -3.6], [5.2, 2.8, 3.6, -1.9], [6.6, -3.2, 0.3, -4.6], [8.2, -10, 0, -7]];
      return (t) => {
        const ap = denyut(t, 3.2, 8.2, 0.4);
        const x = V(...kunci(K, t));
        s(c.P, t, c.naga.titik('mulut'), x, ap, { laju: 1.7, lebar: 1.35 });
        c.lampu.tambah(x.x, x.y + 1.5, x.z, '#ff7a2a', 60 * ap * (1 + 0.3 * kedip(t * 5)), 30, 1.4, true);
        if (ap > 0.1) for (let i = 0; i < 9; i += 1) { const l = (t * 1.4 + i / 9) % 1; const a = i * 2.4; c.P.kepul.tambah(x.x + Math.cos(a) * l * 2, x.y + l * 1.6, x.z + Math.sin(a) * l * 2, (0.5 + l * 1.3) * ap, 0.12 + l * 0.86, i / 9, '#241c22', '#5c4038', { putar: l, bawah: 1 - l }); }
        return { guncang: 0.012 + 0.045 * ap };
      };
    },
  },
  {
    no: 6, nama: 'Menahan balok', durasi: 9, set: 'koto', susunan: 'balok', keadaan: 'terbakar', palet: 'terbakar', cahaya: { hemisfer: 1.9 }, pasca: { jenuh: -0.14, fokus: { jarak: 7.4, lebar: 7, kabur: 1.6 } }, panas: true,
    kamera: [[0, -2.6, 1.05, 7.6, -1.6, 1.7, 0, 48], [2.7, -1.5, 1.2, 6.9, -0.7, 1.75, 0, 47], [3.4, 0.45, 1.4, 6.3, 0.7, 1.62, 0.4, 44], [4.8, 0.6, 1.42, 6.05, 0.72, 1.62, 0.4, 43], [5.5, -0.9, 1.3, 7, -0.6, 1.8, -0.2, 47], [6.7, -0.7, 1.3, 6.7, -0.1, 1.95, -0.6, 47], [9.2, 0.9, 1.5, 5.3, 1.9, 2.5, -3, 44]],
    teks: { oleh: 'Aruna', isi: 'Ia terbang ke candi. Ia menginginkan Suluh!', dari: 3, sampai: 8.2 },
    bara: { jumlah: 2200, pusat: [0, 0, -3], ukur: [30, 10, 20] },
    tokoh: (c) => {
      const getar = (t) => 0.018 * Math.sin(t * 11) + 0.012 * Math.sin(t * 27);
      const bebas = (s) => (t, k) => (/Dodge/.test(k) ? { w: 0, o: 0, g: 0.3 } : { p: [s * 0.5, 1.05, 0.12], d: [0, 0.2, 1], w: 0.6, o: 0.4, g: 0.8 });
      const puncak = ke(11, 26, -70);
      return {
        zabx: {
          sandang: true,
          klip: [[0, 'Idle'], [5.35, 'Dodge_Backward', { sekali: true }], [5.9, 'Walking_A'], [7.5, 'Idle']],
          jalur: (t) => [lerp(-2.3, -3, antara(t, 5.3, 5.8)) + 2.75 * antara(t, 5.9, 7.6), 0.02, lerp(-0.3, 1.3, antara(t, 5.3, 5.8)) + 0.3 * antara(t, 5.9, 7.6), lerp(lerp(0.35, 1.6, antara(t, 5.4, 6)), 2.95, antara(t, 7, 7.8))],
          pandang: (t) => (t < 5.2 ? kepada(c, 'khade', 0.9) : puncak), raut: (t) => (t < 5.3 ? { marah: 1, sipit: 0.8 } : { naik: 0.4, sedih: 0.4 }),
          pegang: {
            r: (t, k) => (t < 5.35 ? { p: [-0.6, 2.09 + getar(t), -0.2], d: [1, 0, 0], n: [0, -1, 0.15], w: 1, o: 1, g: 0.22 } : bebas(-1)(t, k)),
            l: (t, k) => (t < 5.35 ? { p: [0.6, 1.96 + getar(t + 1), -0.2], d: [-1, 0, 0], n: [0, -1, 0.15], w: 1, o: 1, g: 0.22 } : bebas(1)(t, k)),
          },
        },
        khade: {
          klip: [[0, 'PickUp', { sekali: true, laju: 0.8 }], [1.7, 'Walking_Backwards'], [4.6, 'Idle']],
          jalur: (t) => [lerp(-1, 1, antara(t, 1.5, 4.4)), 0.02, lerp(0.35, 1.5, antara(t, 1.5, 4.4)), t < 5.4 ? lerp(-1.3, -1.9, halus(t, 1, 2)) : lerp(-1.9, -3.05, antara(t, 5.6, 6.8))],
          pandang: (t) => (t < 4.6 ? kepada(c, 'zabx', 1.5) : puncak), raut: () => ({ sedih: 0.8, naik: 0.6 }),
          pegang: { r: (t) => (t > 1.5 && t < 4.5 ? { p: [-0.38, 1.12, 0.52], d: [0, 1, 0], w: 1, o: 0.8, g: 0.7 } : null) },
        },
        aruna: {
          klip: [[0, 'Running_A'], [1.5, 'Idle'], [6, 'Idle']],
          jalur: (t) => [lerp(5.6, 2, Math.min(1, t / 1.5)), 0.02, lerp(3.2, 1.2, Math.min(1, t / 1.5)), t < 1.5 ? -2.05 : lerp(lerp(-2.05, -0.55, antara(t, 2.1, 2.9)), -3.4, antara(t, 5.9, 6.9))],
          pandang: (t) => (t < 2.6 ? kepada(c, 'zabx', 1.8) : t < 5.4 ? ke(0.2, 1.5, 7) : ke(11, 30, -70)),
          raut: (t) => ({ marah: t > 2.4 ? 0.9 : 0.4, bicara: (t > 3 && t < 4.3) || (t > 4.6 && t < 6.2) ? 1 : 0 }),
          // mengangguk mengikuti ucapan sambil menunjuk candi dengan pedang
          pegang: { r: (t) => (t > 2.9 && t < 5.7 ? { p: [-0.62, 1.72 + 0.03 * Math.sin(t * 9), -0.1], d: [-0.6, 0.62, -0.5], w: 1, o: 1, g: 1 } : null) },
        },
        meer: {
          klip: [[0, 'Running_B'], [1.9, 'Idle'], [4.4, 'Spellcast_Raise', { sekali: true }], [6.6, 'Idle']],
          jalur: (t) => [lerp(7.6, 3.6, Math.min(1, t / 1.9)), 0.02, lerp(2.6, 0.7, Math.min(1, t / 1.9)), t < 1.9 ? -2 : lerp(-2, -3.3, antara(t, 5.4, 6.4))],
          pandang: (t) => (t < 5.4 ? kepada(c, 'zabx', 2.6) : ke(11, 30, -70)), raut: () => ({ naik: 1, sedih: 0.6 }),
        },
      };
    },
    warga: () => ({
      0: {
        klip: [[0, 'Lie_Idle'], [0.9, 'Lie_StandUp', { sekali: true, laju: 1.35 }], [2.6, 'Walking_A'], [4.4, 'Hit_A', { sekali: true }], [5, 'Running_A']],
        jalur: (t) => [t < 4.9 ? lerp(-2, 0.1, antara(t, 2.3, 4.4)) : 0.1 - (t - 4.9) * 2.6, 0.02, t < 4.9 ? lerp(0.55, 1.55, antara(t, 2.3, 4.4)) : 1.55 + Math.min(1, t - 4.9) * 1.3, t < 4.9 ? 1.2 : -1.35], raut: () => ({ sedih: 1, naik: 0.8 }),
      },
      2: { klip: [[0, 'Running_A']], jalur: (t) => [6 - t * 2.3, 0.02, -2.6 + 0.1 * t, -1.5], raut: () => ({ sedih: 1 }) },
    }),
    naga: () => ({
      pose: (t) => pose({ terbang: 1, nb: 0, nk: 0, sayapA: 0.6, sayapB: -0.2, fasa: t * 4.2, rahang: 0.2, mulut: 0.4 }),
      letak: (n, t) => terbangkan(n, [[-1, -16, 15, -16], [2, -7, 19, -28], [5, 3, 25, -46], [9.4, 10, 32, -66]], t, { skala: 0.85 }), cahayaMulut: 0,
    }),
    efek: (c) => {
      const { balok, atur, buang } = buatBalok(c);
      return Object.assign((t) => atur(t), { buang, balok });
    },
  },
  {
    no: 7, nama: 'Menaiki tangga', durasi: 9, set: 'tangga', palet: 'fase1', cahaya: { hemisfer: 2.1 }, pasca: {},
    kamera: [[0, -2.4, 1.5, 11.6, 1, 4.6, -10, 48], [3, -1.9, 3.7, 7, 1.1, 8.6, -16, 49], [6, -2.6, 6, 2, 1.2, 13, -24, 50], [9.2, -1.2, 7.6, -2.6, 1.3, 18.6, -34, 46]],
    teks: { oleh: 'Zabx', isi: 'Kita naik berempat. Kita pulang berempat.', dari: 1.55, sampai: 6.5 },
    bara: { jumlah: 700, pusat: [0, 4, -4], ukur: [26, 14, 26] },
    tokoh: (c) => {
      const v = 1.75;
      const Z = { zabx: [-0.5, 4.4, 0.31], aruna: [1.1, 3, 0.78], khade: [2.6, 4.9, 0.12], meer: [0.2, 6.6, 0.55] };
      const naga = ke(1.4, 24, -34);
      return Object.fromEntries(Object.entries(Z).map(([n, [x0, z0, f]]) => [n, {
        klip: [[0, n === 'aruna' || n === 'meer' ? 'Running_B' : 'Running_A', { dari: f * 0.6 }]],
        jalur: (t) => { const z = z0 - t * v; return [x0 + 0.12 * Math.sin(t * 1.3 + f * 9), tinggiAnakTangga(z) + 0.05 * Math.abs(Math.sin(t * 7 + f * 5)), z, Math.PI + 0.06 * Math.sin(t * 1.1 + f * 7)]; },
        pandang: (t) => (n === 'zabx' && t > 1.6 && t < 5 ? kepada(c, 'meer') : n === 'meer' && t > 1.9 && t < 5 ? kepada(c, 'zabx') : naga),
        raut: (t) => ({ marah: 0.7, bicara: n === 'zabx' && t > 1.6 && t < 4.4 ? 1 : 0 }),
      }]));
    },
    naga: () => {
      const J = [[-1, 30, 38, -52], [1.6, 13, 33, -44], [3, 4, 30.5, -39], [4, 1.4, 28.6, -37]];
      const au = (t) => denyut(t, 5.6, 8.6, 0.5);
      return {
        pose: (t) => {
          const udara = 1 - halus(t, 3.4, 4.4);
          const hinggap = Math.exp(-Math.max(0, t - 4.4) * 3.2) * halus(t, 4.1, 4.4);
          const a = au(t);
          return pose({ terbang: udara, nb: 0, nk: 0, sayapA: lerp(0.12, 0.6, udara), sayapB: lerp(0.2 + 0.18 * a, 0.18, udara), bentang: 0.6 * (1 - udara), fasa: t * 4.2, by: -0.75 * hinggap, ky: 1.5 * a - 0.8 * hinggap, kz: -1 * a, arahY: lerp(-0.12, 0.8, a) - 0.25 * hinggap, rahang: 0.2 + 0.72 * a, mulut: 0.4 + 0.6 * a, nyalaDada: 0.35 + denyut(t, 5.2, 8.6, 0.7), letakDada: 4 * halus(t, 5.4, 6.2) });
        },
        letak: (n, t) => { if (t < 3.9) terbangkan(n, J, t, { skala: 1.1, angguk: 0.1 }); else n.letakkan([1.4, lerp(28.4, 26.2, halus(t, 3.9, 4.5)), -37], -0.1, 1.1); },
        cahayaMulut: 3,
      };
    },
    efek: (c) => {
      const s = buatSemburan(c.acak, 110);
      const debu = Array.from({ length: 24 }, (_, i) => ({ n: ['zabx', 'aruna', 'khade', 'meer'][i % 4], f: (i / 24) * 6, b: c.acak() }));
      const Z = { zabx: [-0.5, 4.4], aruna: [1.1, 3], khade: [2.6, 4.9], meer: [0.2, 6.6] };
      return (t) => {
        const au = denyut(t, 6, 8.4, 0.3);
        const m = c.naga.titik('mulut');
        s(c.P, t, m, m.clone().addScaledVector(c.naga.arahMulut(), 13), au, { laju: 1.6, lebar: 2.3 });
        c.lampu.tambah(1.4, 25, -34, '#ffb060', 14 + 60 * au, 40, 1.3, true);
        for (const { n, f, b } of debu) {
          const l = (t * 1.6 + f) % 1;
          const z = Z[n][1] - (t - l / 1.6) * 1.75;
          c.P.kepul.tambah(Z[n][0] + Math.sin(f * 7) * 0.2, tinggiAnakTangga(z) + 0.1 + l * 0.35, z + 0.25, 0.07 + 0.22 * l, 0.1 + 0.85 * l, b, '#5a4650', '#b0988e');
        }
        if (t > 4.35 && t < 6.4) for (let i = 0; i < 22; i += 1) { const l = (t - 4.35) / 2; const a = i * 0.7; c.P.kepul.tambah(1.4 + Math.cos(a) * (2 + l * 6), 23 + l * 1.6 + (i % 3) * 0.3, -33 + Math.sin(a) * (1 + l * 2), 0.9 + l * 1.3, 0.08 + l, i / 22, '#5a4650', '#a8949a'); }
        return { guncang: 0.02 + 0.05 * au + 0.12 * Math.exp(-Math.max(0, t - 4.4) * 5) * (t > 4.4 ? 1 : 0) };
      };
    },
  },
  {
    no: 8, nama: 'Suluh diambil', durasi: 10, set: 'arena', mode: 'suluh', palet: 'fase1', cahaya: {}, pasca: {},
    kamera: () => {
      const a = poseGiliran('meer');
      const akhir = [...a.pos.toArray(), ...a.tatap.toArray(), a.fov];
      return [[0, -5.6, 1, 11.4, 0.6, 3.4, -3, 50], [2.6, -4.2, 1.25, 9.6, 0.2, 3.5, -2.6, 47], [5.2, -3.9, 1.75, 9, 0, 4, -3, 47], [6.6, -4.1, 1.95, 9.2, -0.3, 4, -3, 48], [8.8, ...akhir], [10.4, ...akhir]];
    },
    teks: { oleh: 'Naga Kampar', isi: 'Api ini milikku sekarang.', dari: 6.9, sampai: 9.75 },
    bara: { jumlah: 1200 },
    tokoh: () => {
      const J = { zabx: [0.4, [[2.6, 'Block', { sekali: true }], [3.5, 'Blocking'], [6.35, 'Block_Hit', { sekali: true }], [7.3, 'Blocking']]], aruna: [0, [[2.8, '1H_Melee_Attack_Slice_Horizontal', { sekali: true }], [6.35, 'Dodge_Backward', { sekali: true }], [6.9, 'Idle']]], khade: [0.8, [[6.4, 'Hit_A', { sekali: true }], [7.1, 'Idle']]], meer: [0.3, [[6.3, 'Hit_A', { sekali: true }], [7, 'Spellcasting'], [8.4, 'Idle']]] };
      return Object.fromEntries(Object.entries(J).map(([n, [f, lanjut]]) => {
        const [x, z] = TEMPAT[n];
        const tiba = 1.3 + f;
        return [n, {
          klip: [[0, 'Running_A', { dari: f * 0.5 }], [tiba, 'Idle'], ...lanjut], bertarung: (t) => t > 6.9,
          jalur: (t) => { const k = Math.min(1, t / tiba); return [x - (1 - k) * (1.2 + x * 0.12), 0.02, z + (1 - k) * (tiba * 2.9), Math.atan2(lerp(1.6, -0.6, halus(t, 6, 8)) - x, -3.5 - z)]; },
          pandang: (t) => (t < 6.2 ? ke(-0.6, 2.8, -0.6) : ke(-0.4, 4.8, -2.6)), raut: (t) => ({ marah: 0.7, naik: denyut(t, 6.2, 7.4, 0.2) }),
        }];
      }));
    },
    naga: () => {
      const isap = (t) => denyut(t, 1.4, 5.4, 0.7);
      const au = (t) => denyut(t, 7, 9, 0.35);
      const meer = naganDi('meer');
      return {
        diArena: true, cahayaMulut: 5,
        pose: (t) => {
          const i = isap(t);
          const telan = halus(t, 4.6, 5.4) * (1 - halus(t, 5.3, 6.6));
          const ay = antara(t, 5.5, 6.15) * (1 - antara(t, 6.35, 7.1));
          const pindah = antara(t, 6, 8.4);
          const a = au(t);
          return pose({
            nk: lerp(1.6, meer.nk, pindah), nb: lerp(1.6, meer.nb, pindah), kx: -2.5 * i, ky: -1.35 * i + 0.9 * telan + 1.05 * a, kz: 1.5 * i - 0.4 * a, bz: 1.1 * ay, by: 0.35 * ay,
            arahX: lerp(-0.45, lerp(-0.3, meer.arahX, halus(t, 6, 8.4)), halus(t, 5.4, 6.6)), arahY: lerp(-0.62 * i - 0.1, meer.arahY, halus(t, 5.4, 6.4)) + 0.3 * a,
            rahang: lerp(0.42, 0.72, Math.max(i, a)) - 0.36 * telan, sayapA: 0.1 + 0.12 * a, sayapB: 0.16 * telan + 0.14 * a - 0.1 * i, bentang: 0.7 * a, fasa: t * 2.2,
            cakiX: 0.5 * ay, cakiY: 3.1 * Math.sin(Math.PI * Math.min(1, antara(t, 5.4, 6.3))), cakiZ: 3.4 * ay, miring: 0.12 * Math.sin(t * 1.1) * (1 - i),
            mulut: 0.35 + 0.65 * Math.max(i, a), nyalaDada: 0.9 * halus(t, 3, 5.2) * (1 - 0.65 * halus(t, 7, 9.5)) + 0.25 * i, letakDada: lerp(5, -1, halus(t, 3, 6)), tenang: 1 - 0.5 * i,
          });
        },
        retak: (t) => 0.55 * halus(t, 3, 5.6) * (1 - halus(t, 8, 10)) + 0.05,
      };
    },
    efek: (c) => {
      const aliran = buatAliran(c.acak, 260);
      const { x: tx, z: tz } = TUNGKU.malam;
      const pecah = Array.from({ length: 44 }, () => ({ x: c.acak.antara(-1, 1), y: c.acak.antara(0.8, 2.6), z: c.acak.antara(-0.2, 1.3), r: c.acak.antara(1, 6), p: [tx + c.acak.antara(-0.8, 0.8), c.acak.antara(0.2, 1.6), tz + c.acak.antara(-0.7, 0.7)], s: [c.acak.antara(0.2, 0.5), c.acak.antara(0.15, 0.3), c.acak.antara(0.2, 0.45)] }));
      return (t) => {
        const isap = denyut(t, 1.4, 5.4, 0.7);
        const suluh = (1 - halus(t, 3, 5.2)) * (1 + 0.25 * isap);
        aliran(c.P, t, V(tx, 2.4, tz), c.naga.titik('mulut'), isap * (1 - halus(t, 5, 5.4)), { laju: 1.3, lengkung: 0.55, lebar: 0.34 });
        const s = t - 6.25;
        if (s >= 0) {
          const l = Math.min(s, 1.2);
          const pudar = 1 - halus(t, 8.6, 9.6);
          for (const q of pecah) c.P.serpih.tambah(q.p[0] + q.x * 3.4 * l, Math.max(0.1, q.p[1] + q.y * 3 * s - 4.9 * s * s), q.p[2] + q.z * 3.2 * l, q.s[0] * pudar, q.s[1] * pudar, q.s[2] * pudar, q.r * l, q.r * 0.7 * l, 0);
          for (let i = 0; i < 20; i += 1) { const a = (i / 20) * 6.28; const k = 0.6 + (i % 4) * 0.22; const u = s / 1.5; c.P.kepul.tambah(tx + Math.cos(a) * (0.6 + u * 2.6) * k, 0.3 + u * 0.9, tz + Math.sin(a) * (0.6 + u * 2.2) * k, 1.2 * clamp(u, 0.001, 1) ** 0.4 * k, 0.1 + 0.95 * u * u, i / 20, '#3c3848', '#a59aa2'); }
          for (let i = 0; i < 40; i += 1) { const a = i * 2.4; const u = Math.min(1, s / 1.1); c.P.percik.tambah(tx + Math.cos(a) * u * (1 + (i % 5) * 0.5), 1 + Math.sin(i) * u + 2.2 * u - 3 * u * u, tz + Math.sin(a) * u * (1 + (i % 7) * 0.4), 0.14 * (1 - u), i % 2 ? '#ffd98a' : '#ff9a3a', 2.4); }
        }
        c.lampu.tambah(tx, 1.8, tz + 0.6, '#ffc870', 26 * Math.exp(-Math.max(0, s) * 5) * (s > 0 ? 1 : 0), 14);
        const au = denyut(t, 7, 9, 0.35);
        return {
          suluh, tungkuUtuh: t < 6.25, pecahan: t >= 6.25,
          guncang: 0.01 + 0.02 * isap + 0.2 * Math.exp(-Math.max(0, s) * 4.5) * (s > 0 ? 1 : 0) + 0.05 * au * (1 - halus(t, 8.2, 8.8)),
          berkas: suluh > 0.05 ? { di: [tx, 2.5, tz], besar: 0.75 * suluh, kuat: 0.34 * suluh } : null,
        };
      };
    },
  },
];

function buatBalok(c) {
  const { acak } = c;
  const K = new Kumpulan(acak);
  for (let i = 0; i < 4; i += 1) K.tambah(kotak(5.8, 0.225, 0.225), ['#6a3f2c', '#5a3222', '#74462f', '#4c2a20'][i], [acak.antara(-0.05, 0.05), (i % 2 ? 1 : -1) * 0.115, (i < 2 ? 1 : -1) * 0.115]);
  for (const x of [-2.5, -1.1, 0.55, 2.2]) K.tambah(kotak(0.13, 0.5, 0.5), '#7d7a86', [x, 0, 0]);
  for (let i = 0; i < 18; i += 1) K.tambah(new T.ConeGeometry(0.05, acak.antara(0.2, 0.5), 4), '#3a221c', [(i % 2 ? 1 : -1) * (2.95 + acak.antara(0, 0.1)), acak.antara(-0.18, 0.18), acak.antara(-0.18, 0.18)], [0, 0, (i % 2 ? -1 : 1) * 1.57]);
  const balok = jadikanMesh(K, bahanAlam().padat, null);
  balok.add(polos(new T.Mesh(K.kulit(), garis(0.025))));
  const R = new Kumpulan(acak);
  for (let i = 0; i < 34; i += 1) R.tambah(kotak(acak.antara(0.12, 0.4), 0.018, 0.02), '#ffffff', [acak.antara(-0.8, 2.8), acak.antara(-0.2, 0.2), 0.232], [0, 0, acak.antara(-0.5, 0.5)], 1, { ragam: 0 });
  balok.add(new T.Mesh(R.geometri({ seras: false }), new T.MeshBasicMaterial({ color: new T.Color('#ff7a2a').multiplyScalar(1.7) })));
  c.tambahBenda(balok);
  const kobar = buatKobar(acak, -4.7, 2.75, -0.2, 0.4);
  const bara = Array.from({ length: 80 }, (_, i) => ({ c: i % 3 ? '#ff8a2a' : '#ffd890', x: acak.antara(-2.6, 2.6), v: acak.antara(0.4, 2.2), z: acak.antara(-1, 1), k: acak.antara(0.6, 1) }));
  const debu = Array.from({ length: 26 }, () => ({ x: acak.antara(-2.6, 2.2), z: acak.antara(-0.7, 0.9), f: acak() }));
  return {
    balok,
    buang: () => c.buangBenda(balok),
    atur(t) {
      const j = Math.max(0, t - 5.5);
      const jatuh = 2.44 - 6.5 * j * j;
      const mendarat = jatuh < 0.24;
      const getar = t < 5.5 ? 0.03 * Math.sin(t * 9) + 0.02 * Math.sin(t * 23) : 0;
      const pantul = mendarat ? Math.max(0, 0.16 * Math.sin((t - 6.08) * 9) * Math.exp(-(t - 6.08) * 5)) : 0;
      balok.position.set(-2.41, Math.max(0.24, jatuh) + getar + pantul, -0.62);
      balok.rotation.set(0, 0.35, lerp(-0.16, 0, mendarat ? 1 : Math.min(1, j * 2)) + getar * 0.4);
      kobar(c.P, t, 1, c.lampu, 8);
      const y = balok.position.y + 0.2;
      for (const [i, x, turun, r, h] of [[0, 1.6, 0.27, 0.32, 0.9], [1, 1.75, 0.3, 0.2, 0.55], [2, 2.4, 0.4, 0.26, 0.7]]) c.P.lidah.tambah(-2.41 + x, y - turun * (mendarat ? 0 : 1), -1.2 - i * 0.12, r, h, i === 1 ? '#ffc24a' : '#ff5a14', i === 1 ? 1.4 : 1.1, 0.3 * i, 1);
      const s = t - 6.1;
      if (s > 0) {
        for (const q of bara) { const l = (s / 1.5) * q.k; if (l < 1) c.P.percik.tambah(-2.3 + q.x * (1 + l * 0.3), 0.3 + q.v * l * 2 - 2.4 * l * l, 0.1 + q.z * (1 + l), 0.2 * (1 - l), q.c, 2.2); }
        for (const q of debu) { const l = Math.max(0, s - 0.02) / 2.2; if (l < 1) c.P.kepul.tambah(-2.3 + q.x * (1 + l * 0.5), 0.2 + l * 1.3, -0.2 + q.z * (1 + l), Math.max(0.001, 1.1 * Math.min(1, l) ** 0.4 * (0.6 + q.f * 0.6)), 0.1 + 0.9 * l * l, q.f, '#4a3840', '#b98a72', { putar: l, bawah: 0.5 * (1 - l) }); }
      }
      return { guncang: 0.012 + (s > 0 ? 0.16 * Math.exp(-s * 5) : 0) };
    },
  };
}

// ---- penutup ----
export const PENUTUP = [
  {
    no: 1, nama: 'Naga ambruk', durasi: 6, set: 'arena', mode: 'tarung', palet: ['fase3', 'fase1', (t) => halus(t, 1.4, 4.2)], cahaya: {}, pasca: {}, hancurTetap: true,
    kamera: [[0, -3.9, 2.0, 13.6, 0.9, 2.4, -1.6, 48], [6.2, -2.4, 2.6, 12.4, 0.5, 2.1, -1.4, 46]],
    teks: { oleh: 'Zabx', isi: 'Pulang.', dari: 2.2, sampai: 5.7 },
    bara: { jumlah: 600 },
    tokoh: (c) => {
      const L = { zabx: [4.6, 4.9], aruna: [0.4, 5.6], khade: [2.6, 6.1], meer: [-4.3, 3.6] };
      return Object.fromEntries(Object.entries(L).map(([n, [x, z]], i) => {
        const jatuh = c.tumbang?.includes(n);
        return [n, {
          klip: jatuh ? [[0, 'Hit_A', { sekali: true, laju: 0.3 }], [2.4 + i * 0.2, 'Idle']] : [[0, n === 'zabx' ? 'Blocking' : 'Idle'], [1 + i * 0.35, 'Idle']],
          bertarung: (t) => t < 1 + i * 0.35 && !jatuh, jalur: () => [x, 0.02, z, Math.atan2(-0.6 - x, -1 - z)],
          pandang: (t) => (t < 3 ? ke(2.6, 1.2, -1) : ke(-1.1, 2.2, 0.2)), raut: (t) => ({ naik: 0.5, sedih: 0.3 * (1 - halus(t, 3, 4)), lega: halus(t, 3.2, 4.4), bicara: n === 'zabx' && t > 2.3 && t < 3.1 ? 1 : 0 }),
        }];
      }));
    },
    naga: () => {
      const j = (t) => lerp(0, 1, halus(t, 0, 0.85)) ** 1.4;
      return {
        diArena: true, cahayaMulut: 0,
        pose: (t) => {
          const m = j(t);
          const pantul = Math.exp(-Math.max(0, t - 0.95) * 4) * Math.max(0, Math.sin((t - 0.95) * 9)) * 0.22 * (t > 0.95 ? 1 : 0);
          return pose({ nb: 1.6, nk: 1.6, mati: m, terkulai: 0.92 * m, sayapB: -0.1 * m, ky: pantul, rahang: 0.24 + 0.2 * denyut(t, 1.6, 5.2, 0.6), mata: 1 - halus(t, 1.6, 3.2), mulut: 0.9 * denyut(t, 1.4, 5.4, 0.7), nyalaDada: 0.6 * (1 - halus(t, 1.2, 3.6)), letakDada: 4, tenang: 0.25, miring: 0.1 * m });
        },
        retak: (t) => 1 - halus(t, 1, 3.6),
      };
    },
    efek: (c) => {
      const aliran = buatAliran(c.acak, 200);
      const { x, z } = TUNGKU.malam;
      return (t) => {
        const k = denyut(t, 1.5, 5.6, 0.7);
        aliran(c.P, t, c.naga.titik('mulut'), V(x, 1.5, z), k, { laju: 0.5, lengkung: 1.6, lebar: 0.42 });
        const nyala = 0.62 * halus(t, 3.1, 4) * (1 + 0.5 * Math.exp(-Math.max(0, t - 3.4) * 3) * (t > 3.4 ? 1 : 0));
        if (t < 1.6) for (let i = 0; i < 26; i += 1) { const a = i * 0.9; const l = Math.max(0, t - 0.75) / 1.2; if (l > 0 && l < 1) c.P.kepul.tambah(3 + Math.cos(a) * (2 + l * 4), 0.4 + l * 1.4, -1.5 + Math.sin(a) * (1.4 + l * 3), 0.8 + l * 1.3, 0.1 + l * 0.9, i / 26, '#3c3040', '#a08c94'); }
        return { suluh: nyala, pecahan: true, tungkuUtuh: false, guncang: t > 0.85 ? 0.16 * Math.exp(-(t - 0.85) * 4.5) : 0.02, retakLantai: 1 - halus(t, 1, 4), berkas: nyala > 0.05 ? { di: [x, 1.9, z], besar: 0.7, kuat: 0.4 * nyala } : null };
      };
    },
  },
  {
    no: 2, nama: 'Fajar', durasi: 6, set: 'koto', susunan: 'utama', keadaan: 'fajar', palet: 'fajar', cahaya: { tanah: '#6b7a64' }, menyambung: true,
    pasca: { ...SIANG.pasca, berkas: { di: [11, 31, -72], besar: 2.6, kuat: 0.4, warna: '#ffe0a0' } },
    kamera: [[0, -0.6, 2.5, 17.6, 3.2, 2.9, -6, 44], [6, -0.2, 2.8, 17.2, 3.2, 3.1, -6, 44], [8.4, 3.5, 2.75, 15.4, 5.2, 3.0, -6, 46]],
    teks: { isi: 'Suluh kembali menyala. Koto akan dibangun lagi.', dari: 0.4, sampai: 5.8 },
    tokoh: () => {
      const L = { zabx: [3.3, 10.6, 3.3], aruna: [1.75, 10.2, 3.2], khade: [0.35, 10.7, 3], meer: [-1, 10.3, 2.9] };
      return Object.fromEntries(Object.entries(L).map(([n, [x, z, h]]) => [n, { klip: [[0, 'Idle']], jalur: () => [x, 0.02, z, h], pandang: (t) => (n === 'khade' && t > 2 && t < 4 ? ke(11, 26, -70) : ke(4, 4, -8)), raut: () => ({ lega: 1 }) }]));
    },
  },
];

export const KALAH = {
  no: 0, nama: 'Kalah', durasi: 4, set: 'arena', mode: 'tarung', palet: 'fase3', cahaya: { kunci: 1.4 }, pasca: { kontras: 0.16 }, hancurTetap: true, biarkanTokoh: true,
  kamera: [[0, -4.6, 2.1, 10.6, -0.6, 1.6, -0.6, 46], [4.2, -3.1, 1.5, 6.9, -0.9, 0.9, 0, 40]],
  teks: { isi: 'Kampar menjadi gelap.', dari: 0.9, sampai: 3.95 },
  bara: { jumlah: 500 },
  naga: () => ({ diArena: true, cahayaMulut: 6, pose: (t) => pose({ nb: 1.6, nk: 1.6, ky: 0.6 + 0.8 * denyut(t, 0.2, 2.2, 0.5), kz: -0.6, arahY: 0.25 * denyut(t, 0.2, 2.2, 0.5) - 0.2, arahX: -0.3, rahang: 0.3 + 0.55 * denyut(t, 0.2, 2.2, 0.4), bentang: 0.8, sayapB: 0.15, mulut: 0.9 }), retak: () => 1 }),
  efek: () => (t) => ({ suluh: 0.3 * (1 - halus(t, 0.8, 2.6)) * (0.8 + 0.3 * kedip(t * 6, 2)), pecahan: true, gelap: 0.76 * halus(t, 1.8, 3.8), guncang: 0.03 * denyut(t, 0.2, 2.2, 0.4), retakLantai: 1 }),
};

export const MULAI = PEMBUKA.reduce((a, d) => [...a, a.at(-1) + d.durasi], [0]);
export const DURASI_PEMBUKA = MULAI.at(-1);
export const adeganPada = (detik) => Math.min(PEMBUKA.length - 1, Math.max(0, MULAI.findIndex((m, i) => detik < (MULAI[i + 1] ?? Infinity) && detik >= m)));
