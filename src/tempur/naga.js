import { URUTAN_SERANGAN } from './data.js';

export function faseDari(data, hp) {
  const sisa = hp / data.naga.hp;
  if (sisa <= data.naga.batasFase[1]) return 3;
  if (sisa <= data.naga.batasFase[0]) return 2;
  return 1;
}

export function seranganTersedia(data, naga) {
  return URUTAN_SERANGAN.filter((id) => {
    const bagian = data.serangan[id].bagian;
    return !bagian || naga.bagian[bagian].hp > 0;
  });
}

export function pilihSerangan(data, naga, riwayat, acak) {
  const sedia = seranganTersedia(data, naga);
  const n = riwayat.length;
  const berulang = n > 1 && riwayat[n - 1] === riwayat[n - 2] ? riwayat[n - 1] : null;
  const boleh = sedia.filter((id) => id !== berulang);
  const daftar = boleh.length ? boleh : sedia;
  return daftar[Math.floor(acak * daftar.length)];
}
