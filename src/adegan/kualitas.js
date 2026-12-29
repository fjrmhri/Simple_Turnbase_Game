// Empat tingkat mutu. Megah = seluruh target RENCANA 12.1; tingkat lain mengikuti langkah 12.4.
export const KUALITAS = {
  megah: { nama: 'Megah', skala: 2, msaa: 8, ssao: 1, bayangan: [2048, 2048, 2048], bayanganSelang: 1, pantulan: 1, sederhana: false, butir: 1, efek: true },
  tinggi: { nama: 'Tinggi', skala: 1, msaa: 4, ssao: 0.5, bayangan: [2048, 2048, 2048], bayanganSelang: 1, pantulan: 1, sederhana: false, butir: 1, efek: true },
  sedang: { nama: 'Sedang', skala: 0.85, msaa: 2, ssao: 0.5, bayangan: [2048, 2048, 1024], bayanganSelang: 2, pantulan: 0.5, sederhana: true, butir: 1, efek: true },
  rendah: { nama: 'Rendah', skala: 0.6, msaa: 0, ssao: 0.5, bayangan: [1024, 1024, 512], bayanganSelang: 2, pantulan: 0.5, sederhana: true, butir: 0.5, efek: false },
};
export const TINGKAT = ['rendah', 'sedang', 'tinggi', 'megah'];
