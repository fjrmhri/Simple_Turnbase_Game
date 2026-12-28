// Satu jam permainan: performance.now() dikurangi lama jeda. Semua penilaian tangkis memakai jam ini.
let lamaJeda = 0;
let mulaiJeda = null;
let beku = null;

export const waktu = {
  kini: () => beku ?? (mulaiJeda ?? performance.now()) - lamaJeda,
  /** Mengubah timeStamp peristiwa masukan (jam performance) menjadi jam permainan. */
  dari: (stempel) => beku ?? stempel - lamaJeda,
  dijeda: () => mulaiJeda !== null,
  jeda() { mulaiJeda ??= performance.now(); },
  lanjut() {
    if (mulaiJeda === null) return;
    lamaJeda += performance.now() - mulaiJeda;
    mulaiJeda = null;
  },
  /** Membekukan jam pada satu nilai untuk merender satu bingkai; null melepasnya. */
  bekukan(nilai) { beku = nilai; },
};
