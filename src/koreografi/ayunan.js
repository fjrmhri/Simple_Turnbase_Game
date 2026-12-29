// Jalur tangan dan gerak badan tiap serangan, dalam ruang tokoh (hadap +z, tangan kanan di -x, satuan sebelum skala).
// AYUN: deret [ms, { p letak tangan, d arah senjata }, irama]. BADAN dan PIJAK: deret [ms, pose, irama] untuk lapisan lentur.
// `t` adalah milidetik dari awal deret sampai pukulan kena. Ancang-ancang pelan, ayunan 60-90 ms, lalu ikutan yang ditahan.

const ATAS = { p: [-0.34, 1.86, 0.02], d: [-0.16, 0.62, -0.77] };
const ATAS_KIRI = { p: [-0.08, 1.74, -0.06], d: [0, 0, 1], o: 0 };
const DEPAN = { p: [-0.22, 1.62, 0.44], d: [0, 0.6, 0.8] };
const DEPAN_KIRI = { p: [0.0, 1.5, 0.42], d: [0, 0, 1], o: 0 };
const BAWAH = { p: [-0.1, 0.92, 0.5], d: [0.02, -0.55, 0.83] };
const BAWAH_KIRI = { p: [0.08, 0.92, 0.46], d: [0, 0, 1], o: 0 };

export const AYUN = {
  // dari atas bahu kanan menyilang ke kiri bawah
  silang: (t) => [
    [t - 210, { p: [-0.5, 1.6, -0.1], d: [-0.35, 0.62, -0.7] }, 'cepat'],
    [t - 85, { p: [-0.48, 1.68, -0.2], d: [-0.3, 0.45, -0.84] }],
    [t - 45, { p: [-0.5, 1.55, 0.16], d: [-0.72, 0.62, 0.3] }, 'tarik'],
    [t, { p: [-0.08, 1.3, 0.52], d: [0.12, 0.1, 0.98] }, 'rata'],
    [t + 50, { p: [0.28, 1.0, 0.32], d: [0.84, -0.48, 0.26] }, 'rata'],
    [t + 170, { p: [0.3, 0.96, 0.14], d: [0.76, -0.42, -0.5] }, 'cepat'],
  ],
  // sabetan balik kiri ke kanan, lalu tebasan silang
  ganda: (t) => [
    [t - 315, { p: [-0.18, 1.2, 0.52], d: [0.1, 0.25, 0.96] }],
    [t - 255, { p: [0.26, 1.2, 0.36], d: [0.97, 0.12, 0.2] }, 'cepat'],
    [t - 215, { p: [-0.05, 1.2, 0.54], d: [0.3, 0.05, 0.95] }, 'tarik'],
    [t - 165, { p: [-0.54, 1.3, 0.2], d: [-0.94, 0.22, 0.25] }, 'rata'],
    [t - 90, { p: [-0.5, 1.66, -0.16], d: [-0.36, 0.55, -0.75] }, 'cepat'],
    [t - 45, { p: [-0.5, 1.52, 0.18], d: [-0.72, 0.6, 0.34] }, 'tarik'],
    [t, { p: [-0.08, 1.28, 0.52], d: [0.12, 0.05, 0.99] }, 'rata'],
    [t + 50, { p: [0.28, 0.98, 0.32], d: [0.84, -0.48, 0.26] }, 'rata'],
    [t + 180, { p: [0.3, 0.94, 0.14], d: [0.76, -0.42, -0.5] }, 'cepat'],
  ],
  // belahan dua tangan dari atas kepala
  belah: (t) => [[t - 200, ATAS, 'lunak'], [t - 85, { ...ATAS, p: [-0.34, 1.88, -0.04] }], [t - 30, DEPAN, 'tarik'], [t + 15, BAWAH, 'rata'], [t + 160, { p: [-0.1, 0.86, 0.44], d: [0.03, -0.68, 0.73] }, 'cepat']],
  belahKiri: (t) => [[t - 200, ATAS_KIRI, 'lunak'], [t - 85, ATAS_KIRI], [t - 30, DEPAN_KIRI, 'tarik'], [t + 15, BAWAH_KIRI, 'rata']],
  langit: [
    [230, { p: [-0.5, 0.92, -0.2], d: [-0.25, -0.12, -0.96] }, 'cepat'], [560, { p: [-0.54, 1.12, -0.24], d: [-0.35, -0.4, -0.85] }],
    [1130, ATAS, 'lunak'], [1370, { ...ATAS, p: [-0.34, 1.88, -0.05] }], [1445, DEPAN, 'tarik'], [1490, BAWAH, 'rata'], [1700, { p: [-0.1, 0.84, 0.46], d: [0.03, -0.66, 0.75] }, 'cepat'],
  ],
  langitKiri: [[230, { p: [0.42, 1.0, 0.3], d: [0, 0, 1], o: 0 }, 'cepat'], [560, { p: [0.5, 1.3, 0.1], d: [0, 0, 1], o: 0 }], [1130, ATAS_KIRI], [1370, ATAS_KIRI], [1445, DEPAN_KIRI, 'tarik'], [1490, BAWAH_KIRI, 'rata']],
  // perisai ditarik ke samping badan, lalu ditumbukkan
  perisai: (t) => [
    [t - 200, { p: [0.5, 1.12, 0.12], d: [-0.1, 1, -0.05], n: [0.75, 0.04, 0.65] }, 'cepat'], [t - 90, { p: [0.52, 1.1, 0.02], d: [-0.12, 0.98, -0.1], n: [0.85, 0.04, 0.5] }],
    [t, { p: [0.12, 1.28, 0.68], d: [-0.04, 0.99, 0.1], n: [0.02, 0.02, 1] }, 'tarik'], [t + 160, { p: [0.14, 1.26, 0.64], d: [-0.04, 0.99, 0.06], n: [0.04, 0.02, 1] }],
  ],
  kapakBelakang: (t) => [[t - 180, { p: [-0.58, 1.3, 0.1], d: [-0.4, 0.8, -0.45] }, 'cepat'], [t, { p: [-0.56, 1.15, -0.2], d: [-0.6, 0.35, -0.72] }, 'cepat'], [t + 200, { p: [-0.58, 1.2, -0.12], d: [-0.5, 0.5, -0.7] }]],
  guncang: [
    [220, { p: [-0.56, 1.0, -0.1], d: [-0.7, -0.1, -0.7] }, 'cepat'], [420, { p: [-0.62, 1.36, 0.08], d: [-0.98, 0.12, 0.1] }], [960, { p: [-0.6, 1.42, 0.02], d: [-0.95, 0.25, -0.15] }],
    [1150, ATAS, 'cepat'], [1290, { ...ATAS, p: [-0.34, 1.88, -0.04] }], [1365, DEPAN, 'tarik'], [1405, { p: [-0.1, 0.86, 0.5], d: [0.02, -0.4, 0.92] }, 'rata'],
  ],
  guncangKiri: [[220, { p: [0.45, 1.05, 0.3], d: [-0.1, 1, 0.05], n: [0.4, 0.05, 0.9] }, 'cepat'], [960, { p: [0.55, 1.3, 0.05], d: [-0.2, 0.98, 0], n: [0.9, 0.05, 0.4] }], [1400, { p: [0.5, 1.0, -0.05], d: [-0.3, 0.95, -0.1], n: [0.9, 0.05, 0.3] }, 'cepat']],
  tongkat: (t) => [
    [t - 180, { p: [-0.56, 1.28, -0.12], d: [-0.2, 0.86, -0.46] }, 'cepat'], [t - 70, { p: [-0.56, 1.26, -0.2], d: [-0.22, 0.8, -0.56] }],
    [t, { p: [-0.2, 1.36, 0.6], d: [0.03, 0.42, 0.9] }, 'tarik'], [t + 90, { p: [-0.26, 1.46, 0.44], d: [0, 0.62, 0.78] }, 'cepat'], [t + 330, { p: [-0.34, 1.36, 0.48], d: [0, 0.7, 0.7] }],
  ],
  badai: [
    [200, { p: [-0.5, 1.05, 0.2], d: [-0.2, 0.95, 0.2] }, 'cepat'], [700, { p: [-0.36, 1.84, 0.12], d: [-0.12, 0.98, 0.1] }], [1000, { p: [-0.3, 1.88, 0.16], d: [0.3, 0.92, 0.2] }], [1300, { p: [-0.36, 1.88, 0.06], d: [-0.35, 0.92, -0.1] }],
    [1600, { p: [-0.3, 1.88, 0.16], d: [0.3, 0.92, 0.2] }], [1880, { p: [-0.34, 1.9, 0.08], d: [-0.1, 0.98, -0.1] }], [2080, { p: [-0.36, 1.12, 0.46], d: [0, 0.94, 0.32] }, 'tarik'],
  ],
  meteor: [
    [350, { p: [-0.5, 1.2, 0.1], d: [-0.25, 0.92, -0.25] }], [1100, { p: [-0.36, 1.86, 0.06], d: [-0.1, 0.98, -0.1] }], [1780, { p: [-0.36, 1.88, -0.04], d: [-0.12, 0.88, -0.45] }],
    [2060, { p: [-0.2, 1.24, 0.56], d: [0.04, 0.2, 0.98] }, 'tarik'], [2500, { p: [-0.22, 1.2, 0.54], d: [0.04, 0.24, 0.97] }],
  ],
  pelita: (t) => [
    [t - 200, { p: [0.5, 1.2, 0.1], d: [0.1, 0.1, 1] }, 'cepat'], [t - 80, { p: [0.52, 1.18, 0.02], d: [0.15, 0.1, 0.98] }],
    [t, { p: [0.2, 1.58, 0.7], d: [0, 0.1, 1] }, 'tarik'], [t + 90, { p: [0.26, 1.62, 0.56], d: [0, 0.16, 0.99] }, 'cepat'], [t + 500, { p: [0.28, 1.56, 0.6], d: [0, 0.12, 0.99] }],
  ],
};

const LEPAS = [{ condong: 0 }, 'lunak'];
const KUDA = { kr: [-0.06, 0, -0.26], kl: [0.05, 0, 0.3] };

export const BADAN = {
  // pose saat menggantung dan saat memukul di udara
  silangUdara: { siap: { putar: -0.95, condong: -0.22, miring: 0.18, kr: [0, 0.2, -0.22], kl: [0, 0.3, 0.1] }, pukul: { putar: 0.85, condong: 0.5, miring: -0.12, kr: [-0.05, 0.1, -0.4], kl: [0, 0.24, 0.12] } },
  belahUdara: { siap: { condong: -0.35, putar: -0.2, kr: [0, 0.3, -0.2], kl: [0, 0.34, -0.05] }, pukul: { condong: 0.75, putar: 0.15, kr: [0, 0.14, -0.36], kl: [0, 0.2, -0.16] } },
  perisaiUdara: { siap: { putar: 0.7, condong: -0.1, kr: [0, 0.26, 0.05], kl: [0, 0.16, -0.2] }, pukul: { putar: -0.65, condong: 0.45, miring: 0.1, kr: [0, 0.12, -0.32], kl: [0, 0.3, 0.16] } },
  // sesudah mengerem: t = saat kena
  gandaTanah: (t) => [
    [90, { turun: 0.16, putar: 0.7, condong: 0.12, kr: [0, 0, -0.08], kl: [0, 0, 0.16], regang: -0.04 }, 'cepat'],
    [t - 165, { turun: 0.14, putar: -0.6, condong: 0.25, miring: 0.1, ...KUDA }, 'cepat'],
    [t - 85, { turun: 0.1, putar: -0.95, condong: -0.05, miring: 0.18, kr: [-0.04, 0, -0.2], kl: [0.04, 0.05, 0.16] }],
    [t + 10, { turun: 0.2, putar: 0.85, condong: 0.48, miring: -0.12, geser: 0.08, ...KUDA }, 'tarik'],
    [t + 130, { turun: 0.22, putar: 1.0, condong: 0.52, miring: -0.14, geser: 0.1, ...KUDA }, 'cepat'],
    [t + 260, { turun: 0.2, putar: 0.9, condong: 0.45, geser: 0.08, ...KUDA }],
  ],
  belahTanah: (t) => [
    [80, { turun: 0.2, condong: 0.3, regang: -0.08 }, 'cepat'], [170, { condong: -0.3, regang: 0.08, kr: [0, 0.14, -0.2], kl: [0, 0.26, 0.08] }, 'cepat'],
    [t - 80, { condong: -0.42, kr: [0, 0.28, -0.2], kl: [0, 0.32, 0.05] }], [t, { turun: 0.2, condong: 0.72, regang: -0.08, geser: 0.05, ...KUDA }, 'tarik'],
    [t + 90, { turun: 0.25, condong: 0.8, regang: -0.12, geser: 0.06, ...KUDA }, 'cepat'], [t + 320, { turun: 0.2, condong: 0.6, ...KUDA }],
  ],
  perisaiTanah: (t) => [
    [90, { turun: 0.18, putar: 0.55, condong: 0.1, kr: [0, 0, 0.1], kl: [0, 0, -0.12] }, 'cepat'], [t - 95, { turun: 0.2, putar: 0.8, condong: 0.02, miring: -0.08, kr: [0, 0, 0.12], kl: [0, 0, -0.16] }],
    [t, { turun: 0.14, putar: -0.7, condong: 0.5, geser: 0.12, regang: 0.04, kr: [0, 0, -0.3], kl: [0, 0, 0.34] }, 'tarik'], [t + 120, { turun: 0.2, putar: -0.75, condong: 0.55, geser: 0.12, kr: [0, 0, -0.3], kl: [0, 0, 0.34] }, 'cepat'],
    [t + 280, { turun: 0.16, putar: -0.55, condong: 0.35, geser: 0.06, kr: [0, 0, -0.28], kl: [0, 0, 0.3] }],
  ],
  langit: [
    [210, { turun: 0.27, condong: 0.42, putar: -0.6, regang: -0.12, kr: [-0.05, 0, -0.16], kl: [0.05, 0, 0.12] }, 'cepat'], [245, { turun: 0.27, condong: 0.4, putar: -0.6, regang: -0.12, kr: [-0.05, 0, -0.16], kl: [0.05, 0, 0.12] }],
    [330, { condong: -0.12, putar: -0.25, regang: 0.16 }, 'cepat'], [620, { condong: 0.2, putar: -0.3, kr: [0, 0.3, 0.05], kl: [0, 0.36, 0.14] }], [1080, { condong: 0.1, kr: [0, 0.34, 0], kl: [0, 0.38, 0.1] }],
    [1350, { condong: -0.45, regang: 0.05, kr: [0, 0.3, -0.34], kl: [0, 0.28, -0.24] }], [1470, { condong: 0.6, regang: 0.08, kr: [0, 0.08, -0.24], kl: [0, 0.1, 0.12] }, 'tarik'],
    [1530, { turun: 0.28, condong: 0.72, regang: -0.18, ...KUDA }, 'cepat'], [1900, { turun: 0.26, condong: 0.62, regang: -0.02, ...KUDA }], [2060, { turun: 0.14, condong: 0.3, ...KUDA }],
  ],
  guncang: [
    [200, { turun: 0.27, condong: 0.35, putar: -0.8, regang: -0.12, kr: [-0.06, 0, -0.14], kl: [0.06, 0, 0.12] }, 'cepat'], [240, { turun: 0.27, condong: 0.35, putar: -0.8, regang: -0.12, kr: [-0.06, 0, -0.14], kl: [0.06, 0, 0.12] }],
    [330, { condong: -0.05, putar: -0.4, regang: 0.14 }, 'cepat'], [560, { condong: 0.3, putar: -0.45, miring: 0.22, kr: [-0.08, 0.26, -0.2], kl: [0.06, 0.38, 0.16] }], [960, { condong: 0.2, putar: -0.3, miring: 0.18, kr: [-0.08, 0.3, -0.18], kl: [0.06, 0.38, 0.14] }],
    [1280, { condong: -0.45, kr: [0, 0.3, -0.32], kl: [0, 0.3, -0.18] }], [1390, { condong: 0.65, regang: 0.06, kr: [0, 0.08, -0.2], kl: [0, 0.1, 0.12] }, 'tarik'],
    [1450, { turun: 0.28, condong: 0.75, regang: -0.2, ...KUDA }, 'cepat'], [1800, { turun: 0.25, condong: 0.6, ...KUDA }], [1930, { turun: 0.14, condong: 0.3, ...KUDA }],
  ],
  lontar: (t) => [
    [t - 190, { turun: 0.08, putar: -0.6, condong: -0.16, miring: 0.08, kr: [0, 0, -0.18], kl: [0, 0.04, 0.02] }, 'cepat'], [t - 70, { turun: 0.1, putar: -0.75, condong: -0.22, miring: 0.1, kr: [0, 0, -0.2], kl: [0, 0.08, 0.06] }],
    [t, { turun: 0.12, putar: 0.55, condong: 0.38, geser: 0.1, kr: [0, 0, -0.2], kl: [0, 0, 0.34] }, 'tarik'], [t + 90, { turun: 0.1, putar: 0.2, condong: -0.05, geser: 0, kr: [0, 0, -0.2], kl: [0, 0, 0.3] }, 'cepat'],
    [t + 420, { turun: 0.08, putar: 0.25, condong: 0.12, kr: [0, 0, -0.16], kl: [0, 0, 0.24] }],
  ],
  pelita: (t) => [
    [t - 190, { turun: 0.08, putar: 0.5, condong: -0.12, kr: [0, 0.03, 0], kl: [0, 0, -0.16] }, 'cepat'], [t - 70, { turun: 0.1, putar: 0.62, condong: -0.18, kr: [0, 0.07, 0.04], kl: [0, 0, -0.18] }],
    [t, { turun: 0.1, putar: -0.45, condong: 0.3, geser: 0.08, kr: [0, 0, 0.3], kl: [0, 0, -0.2] }, 'tarik'], [t + 90, { turun: 0.1, putar: -0.25, condong: -0.08, kr: [0, 0, 0.28], kl: [0, 0, -0.2] }, 'cepat'],
    [t + 520, { turun: 0.08, putar: -0.25, condong: 0.02, kr: [0, 0, 0.24], kl: [0, 0, -0.16] }],
  ],
  badai: [
    [190, { turun: 0.2, condong: 0.25, regang: -0.06 }, 'cepat'], [420, { condong: -0.18, regang: 0.06, kr: [0, -0.02, -0.12], kl: [0, 0.1, 0] }, 'cepat'], [900, { condong: -0.22, putar: 0.25, kr: [0, 0, -0.18], kl: [0, 0.14, -0.04] }],
    [1250, { condong: -0.2, putar: -0.3, kr: [0, 0.04, -0.16], kl: [0, 0.1, -0.08] }], [1650, { condong: -0.22, putar: 0.3, kr: [0, 0, -0.18], kl: [0, 0.14, -0.04] }], [1880, { condong: -0.3, regang: 0.05, kr: [0, 0.1, -0.16], kl: [0, 0.18, 0] }],
    [2090, { turun: 0.22, condong: 0.4, regang: -0.12, ...KUDA }, 'tarik'], [2300, { turun: 0.12, condong: 0.18, ...KUDA }],
  ],
  meteor: [
    [350, { turun: 0.12, condong: 0.15, putar: -0.2 }], [1100, { condong: -0.28, regang: 0.05, kr: [0, 0, -0.1], kl: [0, 0, 0.08] }], [1780, { turun: 0.04, condong: -0.42, putar: -0.35, kr: [0, 0, -0.2], kl: [0, 0.06, 0.1] }],
    [2060, { turun: 0.18, condong: 0.5, putar: 0.4, geser: 0.1, kr: [0, 0, -0.24], kl: [0, 0, 0.36] }, 'tarik'], [2180, { turun: 0.22, condong: 0.2, putar: 0.2, kr: [0, 0, -0.26], kl: [0, 0, 0.34] }, 'cepat'], [2700, { turun: 0.12, condong: 0.15, putar: 0.15, kr: [0, 0, -0.18], kl: [0, 0, 0.24] }],
  ],
  berkah: [[260, { turun: 0.12, condong: 0.22 }, 'cepat'], [700, { condong: -0.18, regang: 0.04, kr: [0, 0, -0.1], kl: [0, 0, 0.12] }], [1150, { condong: -0.12, kr: [0, 0, -0.1], kl: [0, 0, 0.12] }], [1480, ...LEPAS]],
  fajar: [[500, { turun: 0.2, condong: 0.38 }], [1250, { condong: -0.32, regang: 0.06, kr: [0, 0, -0.12], kl: [0, 0, 0.1] }], [1800, { condong: -0.36, regang: 0.07, kr: [0, 0, -0.12], kl: [0, 0, 0.1] }], [2100, { turun: 0.06, condong: 0.08, kr: [0, 0, -0.12], kl: [0, 0, 0.1] }], [2600, ...LEPAS]],
  jaga: [[240, { condong: -0.2, regang: 0.05, kl: [0, 0.2, 0.05], kr: [0, 0, -0.08] }, 'cepat'], [430, { condong: -0.26, regang: 0.06, kl: [0, 0.26, 0.08], kr: [0, 0, -0.08] }], [590, { turun: 0.22, condong: 0.28, regang: -0.12, kr: [-0.1, 0, -0.18], kl: [0.1, 0, 0.24] }, 'tarik'], [820, { turun: 0.16, condong: 0.14, kr: [-0.1, 0, -0.18], kl: [0.1, 0, 0.24] }], [1120, ...LEPAS]],
};

export const PIJAK = {
  /** Menekuk, menolak, menggantung dengan ancang-ancang, lalu memukul pada `t`. */
  menolak: (t, { siap, pukul }) => [
    [65, { turun: 0.24, condong: 0.36, regang: -0.1 }, 'cepat'], [140, { ...siap, regang: 0.12 }, 'cepat'], [t - 85, siap], [t + 10, pukul, 'tarik'], [t + 140, pukul],
  ],
  pulang: (ms, berat) => [
    [60, { turun: 0.18 + 0.06 * berat, condong: 0.28, regang: -0.06 }, 'cepat'], [150, { condong: -0.24, regang: 0.06, kr: [0, 0.1, 0.18], kl: [0, 0.22, 0.24] }, 'cepat'], [ms - 70, { condong: -0.08, kr: [0, 0.16, 0.12], kl: [0, 0.12, 0.2] }],
    [ms + 45, { turun: 0.16 + 0.1 * berat, condong: 0.34, regang: -0.06 - 0.06 * berat, kr: [-0.05, 0, -0.14], kl: [0.05, 0, 0.12] }, 'cepat'], [ms + 330, ...LEPAS],
  ],
  pulangUdara: (ms, berat) => [
    [90, { condong: 0.3, kr: [0, 0.3, 0.2], kl: [0, 0.34, 0.24] }, 'cepat'], [ms - 150, { condong: 0.35, kr: [0, 0.34, 0.14], kl: [0, 0.38, 0.18] }], [ms - 40, { condong: 0.05, kr: [0, 0.02, 0], kl: [0, 0, 0.06] }],
    [ms + 45, { turun: 0.18 + 0.1 * berat, condong: 0.42, regang: -0.08 - 0.06 * berat, kr: [-0.06, 0, -0.18], kl: [0.06, 0, 0.14] }, 'cepat'], [ms + 340, ...LEPAS],
  ],
  // terkena pukulan dan menahan tangkisan
  tersentak: [[70, { condong: -0.42, turun: 0.06, putar: 0.3, kr: [0, 0, -0.2], kl: [0, 0.08, 0.06] }, 'cepat'], [220, { turun: 0.18, condong: 0.22, putar: 0.1, kr: [0, 0, -0.2] }], [560, ...LEPAS]],
  menahan: [[50, { turun: 0.18, condong: 0.24, geser: 0.06, regang: -0.05, kr: [-0.04, 0, -0.24], kl: [0.04, 0, 0.18] }, 'cepat'], [170, { turun: 0.2, condong: 0.08, kr: [-0.04, 0, -0.28], kl: [0.04, 0, 0.16] }], [460, ...LEPAS]],
};
