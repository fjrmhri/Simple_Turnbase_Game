import { parameter } from './parameter.js';

// Satu jam permainan: performance.now() dikurangi lama jeda. Semua penilaian tangkis memakai jam ini.
const laju = parameter.cepat ?? 1; // hanya untuk pengujian
const nyata = () => performance.now() * laju;
let lamaJeda = 0;
let mulaiJeda = null;
let beku = null;

export const waktu = {
  kini: () => beku ?? (mulaiJeda ?? nyata()) - lamaJeda,
  /** Mengubah timeStamp peristiwa masukan (jam performance) menjadi jam permainan. */
  dari: (stempel) => beku ?? stempel * laju - lamaJeda,
  dijeda: () => mulaiJeda !== null,
  jeda() { mulaiJeda ??= nyata(); },
  lanjut() {
    if (mulaiJeda === null) return;
    lamaJeda += nyata() - mulaiJeda;
    mulaiJeda = null;
  },
  /** Membekukan jam pada satu nilai untuk merender satu bingkai; null melepasnya. */
  bekukan(nilai) { beku = nilai; },
};
