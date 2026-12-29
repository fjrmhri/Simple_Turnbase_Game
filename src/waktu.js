import { parameter } from './parameter.js';

/**
 * Satu jam permainan untuk seluruh gim: berhenti saat dijeda dan boleh melambat sebentar setelah tangkisan.
 * Gerak, jadwal pukulan naga, dan penilaian tangkis membaca jam yang sama, jadi gerak lambat tidak pernah membuatnya selisih.
 */
export function buatWaktu(nyata = () => performance.now(), cepat = 1) {
  let kini = { nyata: 0, main: 0, laju: 1 }; // ruas yang sedang berjalan
  let lalu = kini; // ruas sebelumnya, untuk stempel masukan yang terjadi tepat sebelum laju berganti
  let dijeda = false;
  let beku = null;
  const pada = (r, n) => r.main + (n - r.nyata) * r.laju * cepat;
  const ganti = (laju) => { const n = nyata(); lalu = kini; kini = { nyata: n, main: dijeda ? kini.main : pada(kini, n), laju }; };
  return {
    kini: () => beku ?? (dijeda ? kini.main : pada(kini, nyata())),
    /** Mengubah timeStamp peristiwa masukan (jam performance) menjadi jam permainan. */
    dari(stempel) { if (beku !== null) return beku; if (dijeda) return kini.main; return stempel >= kini.nyata ? pada(kini, stempel) : Math.min(kini.main, pada(lalu, stempel)); },
    dijeda: () => dijeda,
    laju: () => kini.laju,
    lajukan(laju) { if (laju !== kini.laju) ganti(laju); },
    jeda() { if (dijeda) return; ganti(kini.laju); dijeda = true; },
    lanjut() { if (!dijeda) return; dijeda = false; kini = { ...kini, nyata: nyata() }; lalu = kini; },
    /** Membekukan jam pada satu nilai untuk merender satu bingkai; null melepasnya. */
    bekukan(nilai) { beku = nilai; },
  };
}
export const waktu = buatWaktu(undefined, parameter.cepat ?? 1);
