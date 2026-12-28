import { DATA } from '../../src/tempur/data.js';
import { buatMesin } from '../../src/tempur/mesin.js';

export const DATA_UJI = { ...DATA, uji: true };

export function mesinBaru(seed = 1, ubah) {
  const m = buatMesin(DATA_UJI);
  const awal = m.mulai(seed);
  if (ubah) m.ubah(ubah);
  return Object.assign(m, { awal });
}

export const jenis = (ev) => ev.map((e) => e.jenis);
export const cari = (ev, j) => ev.find((e) => e.jenis === j);
export const semua = (ev, j) => ev.filter((e) => e.jenis === j);

// melewati giliran sampai siapa pun yang diminta, tanpa menahan serangan naga
export function sampaiGiliran(m, siapa, batas = 40) {
  let jam = 1e6;
  for (let i = 0; i < batas; i += 1) {
    const s = m.lihat();
    if (s.giliran === siapa && s.status !== 'aksiTambahan') return s;
    if (s.status === 'seranganNaga') {
      m.kirim({ jenis: 'mulaiSerangan', waktu: jam });
      m.kirim({ jenis: 'lewat', waktu: jam + 5000 });
      jam += 10000;
    } else {
      m.kirim({ jenis: 'aksi', tokoh: s.giliran, jurus: DATA.jurus[s.giliran][0].id, sasaran: 'inti' });
    }
  }
  throw new Error(`giliran ${siapa} tidak tercapai`);
}

// memaksa serangan naga tertentu lalu memulainya
export function paksaSerangan(m, serangan, sasaran, waktu = 10000, opsi = {}) {
  sampaiGiliran(m, 'naga');
  m.ubah((s) => { s.niat = { serangan, sasaran }; });
  m.kirim({ jenis: 'mulaiSerangan', waktu, ...opsi });
  return DATA.serangan[serangan].kena.map((k) => waktu + k / (opsi.laju ?? 1));
}
