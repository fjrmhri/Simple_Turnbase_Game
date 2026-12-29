export const lebarJendela = (data, pengaturan, jaga) =>
  Math.min(data.tahan.lebarMaks, pengaturan * (jaga ? data.jaga.kaliJendela : 1));

export const batasJendela = (data, cara, lebar) => data.tahan[cara].map((v) => v * lebar);

// selisih = waktu tekan dikurangi waktu kena; negatif berarti menekan lebih awal
export function nilaiTekanan(data, cara, selisih, lebar) {
  const [awal, akhir] = batasJendela(data, cara, lebar);
  if (selisih < awal) return 'terlaluCepat';
  if (selisih > akhir) return 'terlambat';
  return 'berhasil';
}

export const batasAkhir = (data, lebar) =>
  Math.max(data.tahan.tangkis[1], data.tahan.hindar[1]) * lebar;

export function pukulanTerdekat(pukulan, waktu) {
  let pilih = -1;
  let jarak = Infinity;
  pukulan.forEach((p, i) => {
    if (p.hasil) return;
    const d = Math.abs(waktu - p.waktu);
    if (d < jarak) { jarak = d; pilih = i; }
  });
  return pilih;
}
