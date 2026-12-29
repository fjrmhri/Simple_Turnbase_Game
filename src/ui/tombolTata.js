// Letak tombol dalam piksel rancangan (layar 1600x1000), diukur dari sudut kanan bawah ke tengah tombol.
export const LEBAR_MENU = 450;
const TEPI = 62;
const baris = (i, tinggi, sela) => TEPI + tinggi / 2 + (3 - i) * (tinggi + sela);
const deret = (f) => [0, 1, 2, 3].map(f);
export const TATA = {
  // bilah pedang menyebar tipis dari gagang
  aruna: deret((i) => ({ kanan: TEPI + LEBAR_MENU / 2 + [0, 12, 12, 0][i], bawah: baris(i, 76, 20), putar: [0, -0.1, [0.016, 0.006, -0.006, -0.016][i]] })),
  // bola sihir tersusun melengkung mengikuti tongkat
  meer: deret((i) => ({ kanan: TEPI + LEBAR_MENU / 2 + [0, 16, 16, 0][i], bawah: baris(i, 80, 16), putar: [0, -0.08, 0] })),
  // berkas sinar memancar dari pelita
  khade: deret((i) => ({ kanan: TEPI + LEBAR_MENU / 2, bawah: baris(i, 76, 20), putar: [0, -0.1, [0.014, 0.005, -0.005, -0.014][i]] })),
  // lempeng perisai dua kali dua
  zabx: deret((i) => ({ kanan: TEPI + 108 + (i % 2 ? 0 : 232), bawah: TEPI + 78 + (i < 2 ? 172 : 0), putar: [0, -0.08, 0] })),
};
