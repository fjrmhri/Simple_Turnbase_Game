import { create } from 'zustand';
import { audio } from './audio/pemutar.js';
import { parameter } from './parameter.js';
import { bacaPengaturan, simpanPengaturan } from './pengaturan.js';

const awal = bacaPengaturan();
if (parameter.kualitas) awal.kualitas = parameter.kualitas;
else if (parameter.beku) awal.kualitas = 'megah';

/**
 * Status aplikasi. Hanya diubah oleh kejadian (giliran, damage, layar), tidak pernah setiap frame.
 * layar: muat, judul, cerita, tarung, penutup, hasil, kalah, galat
 */
export const useGudang = create((set, get) => ({
  layar: 'muat',
  kemajuan: 0,
  galat: null,
  menu: null, // jeda, pengaturan, kredit, pastikan
  pastikan: null,
  pengaturan: awal,
  teks: null,
  bilah: false,
  tarung: null, // salinan status mesin untuk antarmuka
  tahap: 'mainkan', // pilihAksi, pilihSasaran, mainkan, seranganNaga
  sorot: 0,
  pilihan: null, // { jurus, daftar, sorot } saat memilih sasaran
  petunjuk: null,
  kabar: null, // pemberitahuan singkat di luar alur permainan
  kalimat: null,
  tulisan: null,
  hasil: null,
  ubah: (x) => set(x),
  atur: (x) => {
    const p = { ...get().pengaturan, ...x };
    set({ pengaturan: p });
    simpanPengaturan(p);
    audio.aturVolume(p.musik / 100, p.efek / 100);
  },
}));
export const gudang = useGudang.getState;
export const ubah = (x) => useGudang.setState(x);
audio.aturVolume(awal.musik / 100, awal.efek / 100);
