export const TOKOH = ['meer', 'aruna', 'khade', 'zabx'];
export const BAGIAN = ['kepala', 'sayap', 'cakar', 'ekor'];

export const DATA = {
  energiAwal: 2,
  energiMaks: 6,
  terusBagian: 0.5,
  zirahPerBagian: 0.1,
  kaliLemah: 1.5,
  kaliOper: 1.2,
  kaliRapuh: 1.2,
  rondeRapuh: 2,
  kaliBalasan: 1.2,
  acak: [0.92, 1.08],
  jaga: { kaliDamage: 0.75, kaliJendela: 1.4 },
  naga: { nama: 'Naga Kampar', hp: 1900, batasFase: [0.66, 0.33], kaliFase: [1, 1.2, 1.45] },
  urutan: [
    ['meer', 'aruna', 'naga', 'khade', 'zabx'],
    ['meer', 'aruna', 'naga', 'khade', 'zabx', 'naga'],
    ['meer', 'aruna', 'naga', 'khade', 'zabx', 'naga'],
  ],
  break: { maks: 100, dasar: 4, jurus: 9, lemah: 5, tangkis: 4, bagianHancur: 18, kaliDamage: 1.3, seranganBersama: 0.05 },
  tokoh: {
    meer: { nama: 'Meer', hp: 110, daya: 40, elemen: 'api' },
    aruna: { nama: 'Aruna', hp: 150, daya: 36, elemen: 'tebas' },
    khade: { nama: 'Khade', hp: 140, daya: 26, elemen: 'cahaya' },
    zabx: { nama: 'Zabx', hp: 220, daya: 26, elemen: 'hantam' },
  },
  jurus: {
    aruna: [
      { id: 'tebas', nama: 'Tebas', energi: 0, dapat: 1, kali: 1, sasaran: 'naga' },
      { id: 'zirah', nama: 'Belah Zirah', energi: 2, kali: 1.6, rapuh: true, sasaran: 'naga' },
      { id: 'langit', nama: 'Belah Langit', energi: 4, kali: 3.1, sasaran: 'naga' },
    ],
    meer: [
      { id: 'percik', nama: 'Percik', energi: 0, dapat: 1, kali: 1, sasaran: 'naga' },
      { id: 'badai', nama: 'Badai Api', energi: 3, kali: 1, semuaBagian: true, sasaran: 'tanpa' },
      { id: 'meteor', nama: 'Meteor', energi: 4, kali: 3.1, sasaran: 'naga' },
    ],
    khade: [
      { id: 'sinar', nama: 'Sinar', energi: 0, dapat: 1, kali: 1, sasaran: 'naga' },
      { id: 'pulihkan', nama: 'Pulihkan', energi: 2, sembuh: 0.4, sasaran: 'rekan' },
      { id: 'fajar', nama: 'Restu Fajar', energi: 4, sembuhTim: 0.3, bangkit: 0.35, sasaran: 'tanpa' },
    ],
    zabx: [
      { id: 'hantam', nama: 'Hantam', energi: 0, dapat: 1, kali: 1, sasaran: 'naga' },
      { id: 'jaga', nama: 'Jaga Tim', energi: 2, jaga: true, sasaran: 'tanpa' },
      { id: 'guncang', nama: 'Guncang Bumi', energi: 4, kali: 2.4, break: 30, sasaran: 'naga' },
    ],
  },
  bagian: {
    kepala: { nama: 'Kepala', hp: 130, elemen: 'cahaya' },
    sayap: { nama: 'Sayap', hp: 170, elemen: 'api' },
    cakar: { nama: 'Cakar', hp: 130, elemen: 'hantam' },
    ekor: { nama: 'Ekor', hp: 165, elemen: 'tebas' },
  },
  elemen: { api: 'Api', tebas: 'Tebas', cahaya: 'Cahaya', hantam: 'Hantam' },
  serangan: {
    semburan: { nama: 'Semburan Api', bagian: null, semua: false, damage: 34, kena: [900, 1350, 1800] },
    cakaran: { nama: 'Cakaran', bagian: 'cakar', semua: false, damage: 34, kena: [700, 1000, 1450, 1750] },
    gelombang: { nama: 'Gelombang Api', bagian: 'sayap', semua: true, damage: 32, kena: [1200, 1900] },
    sapuan: { nama: 'Sapuan Ekor', bagian: 'ekor', semua: true, damage: 60, kena: [1100] },
    auman: { nama: 'Auman', bagian: 'kepala', semua: false, damage: 38, kena: [1300], bungkam: true },
  },
  tahan: {
    tangkis: [-120, 30],
    hindar: [-250, 50],
    kunciMeleset: 350,
    kunciBerhasil: 100,
    lebarMaks: 2,
  },
};

export const URUTAN_SERANGAN = Object.keys(DATA.serangan);
export const cariJurus = (tokoh, id, data = DATA) => data.jurus[tokoh]?.find((j) => j.id === id) ?? null;
