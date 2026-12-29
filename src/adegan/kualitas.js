// Empat tingkat mutu. Megah = seluruh target RENCANA 12.1; tingkat lain mengikuti langkah 12.4 dan hasil ukur di laptop.
// jenjangSelang: tiap jenjang bayangan digambar ulang setiap sekian frame.
// api: bayangan lampu api, digambar ke enam arah. `pelaku` = hanya tokoh dan naga yang membayang; null = tanpa bayangan.
export const KUALITAS = {
  megah: { nama: 'Megah', skala: 2, msaa: 8, ssao: 1, bayangan: [2048, 2048, 2048], jenjangSelang: [1, 1, 1], api: { peta: 1024, selang: 1, pelaku: false }, lampu: 10, pantulan: 1, sederhana: false, butir: 1, rumput: 1, efek: true },
  tinggi: { nama: 'Tinggi', skala: 1, msaa: 4, ssao: 0.5, bayangan: [2048, 2048, 2048], jenjangSelang: [1, 1, 2], api: { peta: 1024, selang: 2, pelaku: true }, lampu: 10, pantulan: 1, sederhana: false, butir: 1, rumput: 1, efek: true },
  sedang: { nama: 'Sedang', skala: 0.85, msaa: 2, ssao: 0.5, bayangan: [2048, 2048, 1024], jenjangSelang: [1, 2, 4], api: { peta: 512, selang: 2, pelaku: true }, lampu: 6, pantulan: 0.5, sederhana: true, butir: 0.67, rumput: 0.67, efek: true },
  rendah: { nama: 'Rendah', skala: 0.75, msaa: 0, ssao: 0, bayangan: [1024, 1024, 512], jenjangSelang: [1, 2, 4], api: null, lampu: 4, pantulan: 0.5, sederhana: true, butir: 0.5, rumput: 0.5, efek: false },
};
export const TINGKAT = ['rendah', 'sedang', 'tinggi', 'megah'];
