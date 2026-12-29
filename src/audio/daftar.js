// Kunci sama dengan nama berkas di public/audio. `db` keras bawaan, `utama` boleh menggeser bunyi lain saat penuh.
const musik = (db = 0, putar = null) => ({ jalur: 'musik', db, putar });
const suasana = (db, putar) => ({ jalur: 'suasana', db, putar });
const efek = (db = 0, utama = 1) => ({ jalur: 'efek', db, utama });
const antarmuka = (db = 0) => ({ jalur: 'antarmuka', db, utama: 1 });

export const DURASI_TARUNG = 83.478271;
export const DAFTAR = {
  'musik-judul': musik(0, 57.142854), 'musik-pembuka': musik(), 'musik-menang': musik(), 'musik-kalah': musik(),
  'musik-tarung-dasar': musik(0, DURASI_TARUNG), 'musik-tarung-tegang': musik(0, DURASI_TARUNG), 'musik-tarung-puncak': musik(0, DURASI_TARUNG),
  'suasana-sungai': suasana(-6, 14), 'suasana-api': suasana(-6, 11), 'suasana-angin': suasana(-6, 13),
  'ui-sorot': antarmuka(-4), 'ui-pilih': antarmuka(0), 'ui-batal': antarmuka(0),
  'naga-isyarat': efek(2, 2), 'naga-tanda': efek(4, 3), 'naga-sayap': efek(0), 'naga-sembur': efek(2, 2), 'naga-cakar': efek(1, 2), 'naga-ekor': efek(2, 2),
  'naga-auman': efek(1, 2), 'naga-langkah': efek(-3), 'naga-hinggap': efek(0, 2), 'naga-ambruk': efek(2, 2), 'naga-hisap': efek(0, 2),
  'tokoh-tebas': efek(0), 'tokoh-api': efek(0), 'tokoh-cahaya': efek(0), 'tokoh-hantam': efek(0), 'tokoh-langkah': efek(3, 0),
  'tahan-tangkis': efek(3, 3), 'tahan-hindar': efek(0, 2), 'tahan-kena': efek(2, 2),
  'tempur-hancur': efek(2, 2), 'tempur-break': efek(3, 3), 'tempur-pulih': efek(0), 'tempur-tambahan': efek(0, 2), 'tempur-balok': efek(2, 2),
};
export const LAPISAN = ['musik-tarung-dasar', 'musik-tarung-tegang', 'musik-tarung-puncak'];
export const VOLUME_FASE = { 1: [1.25, 0, 0], 2: [1.1, 1, 0], 3: [1, 1, 1] };

export const MUAT = {
  awal: ['ui-sorot', 'ui-pilih', 'ui-batal'],
  judul: ['musik-judul', 'musik-pembuka', 'suasana-sungai', 'suasana-angin', 'suasana-api'],
  efek: Object.keys(DAFTAR).filter((k) => /^(naga|tokoh|tahan|tempur)-/.test(k)),
  tarung: [...LAPISAN, 'musik-menang', 'musik-kalah'],
};

/** Bunyi cutscene pembuka: [kunci, detik, db, kiri-kanan, laju, potong]. Sama dengan tabel 11.4 dan campuran acuan. */
const L = [];
const B = (...a) => L.push(a);
B('tokoh-api', 9.1, -12); B('tempur-pulih', 12.8, -3);
for (let k = 0; k < 5; k += 1) B('tokoh-langkah', 9.1 + k * 0.45, 3, 0.2);
B('tokoh-hantam', 17.5, -9, -0.3); B('tahan-tangkis', 18.6, -15, -0.3);
B('tokoh-tebas', 19.45, -3); B('tokoh-tebas', 20.3, -3, 0.1, 1.08);
B('ui-pilih', 22.1, 0, 0.1); B('tokoh-api', 24.3, -3, 0.3); B('tempur-tambahan', 25, -7);
for (const [x, g, p] of [[27.6, -10, -0.5], [28.7, -8, -0.4], [29.8, -6, -0.3], [30.8, -4, -0.1], [31.7, -2, 0.1], [32.6, 0, 0.2], [33.5, 2, 0.1], [34.35, 4, 0]]) B('naga-sayap', x, g, p);
B('naga-auman', 32.55, -5, 0.1, 1.05, 2.3); B('naga-ekor', 34.3, 1);
B('naga-sayap', 36.3, -1, 0.3); B('naga-sayap', 37.4, 0, 0.4);
B('naga-isyarat', 38.7, -6, 0.4); B('naga-sembur', 39.2, 3, 0.35); B('naga-sembur', 41.5, 3, -0.3, 0.94);
for (const [x, p] of [[40.1, 0.4], [41.4, 0.1], [42.7, -0.2], [44, -0.4]]) B('tokoh-api', x, -2, p, 0.8);
for (const x of [45.2, 46.1]) B('naga-sayap', x, -3, -0.5);
for (let k = 0; k < 9; k += 1) B('tokoh-langkah', 48 + k * 0.24, 6, 0.5 - 0.08 * k);
for (let k = 0; k < 5; k += 1) B('tokoh-langkah', 52 + k * 0.24, 4, -0.2 - 0.1 * k);
B('tahan-hindar', 52.3, 0); B('tempur-balok', 53.1, 2); B('naga-sayap', 54.6, -9, 0.4); B('naga-sayap', 55.4, -12, 0.5);
for (let k = 0; 56 + k * 0.235 < 64.6; k += 1) B('tokoh-langkah', 56.05 + k * 0.235, k < 18 ? 8 : 5, (k % 2 ? -1 : 1) * 0.25, 1 + 0.05 * (((k * 7) % 5) - 2));
for (const [x, g] of [[57.6, -4], [58.5, -2], [59.4, 0]]) B('naga-sayap', x, g, 0.2);
B('naga-hinggap', 60.4, 2); B('naga-auman', 62, 2); B('naga-sembur', 62.6, -3, 0, 0.9, 2);
B('naga-hisap', 66.4, 1); B('naga-isyarat', 70.5, -3); B('naga-cakar', 71.1, 2); B('tempur-hancur', 71.25, 4); B('naga-hinggap', 71.25, -3);
B('naga-auman', 71.95, -9, 0, 0.72, 1.9); B('ui-sorot', 74.4, 4);
export const BUNYI_PEMBUKA = L;
/** Suasana cutscene: [kunci, dari, sampai, db, lama masuk, lama keluar]. */
export const SUASANA_PEMBUKA = [
  ['suasana-sungai', 0, 9.6, 6, 0.6, 1.2], ['suasana-angin', 6.2, 17.4, 4, 1.5, 1], ['suasana-api', 9, 17.3, -4, 0.8, 0.8], ['suasana-sungai', 16.7, 27.3, 1, 0.6, 0.6], ['suasana-angin', 26.7, 36, 10, 0.6, 0.3],
  ['suasana-api', 36, 47.6, 5, 0.3, 0.6], ['suasana-api', 47, 56.4, 1, 0.5, 1.2], ['suasana-angin', 55.6, 65.4, 8, 0.8, 0.8], ['suasana-angin', 65, 75, 6, 0.6, 0.3]];
/** Musik mereda saat dialog. */
export const DIALOG_PEMBUKA = [[50, 53], [57.6, 60.2], [71.9, 74]];
export const BUNYI_PENUTUP = [['naga-ambruk', 0, 2, 0.2], ['naga-hinggap', 0.85, -4, 0.2], ['tokoh-cahaya', 1.6, -8, 0], ['tempur-pulih', 3.4, 0, -0.2], ['tokoh-api', 3.4, -8, -0.2, 0.8]];
