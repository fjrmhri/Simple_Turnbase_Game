const KUNCI = 'kampar-clash-3d';
export const BAWAAN = { musik: 80, efek: 80, jendela: 1, parallax: 'penuh', guncangan: 'penuh', kualitas: 'sedang', otomatis: true, teks: 100, fps: true, penunjuk: true, sudahMain: false, sudahCerita: false, petunjuk: {}, jurusDilihat: {} };
const BOLEH = { jendela: [1, 1.5, 2], parallax: ['mati', 'setengah', 'penuh'], guncangan: ['mati', 'setengah', 'penuh'], kualitas: ['rendah', 'sedang', 'tinggi', 'megah'], teks: [100, 115, 130], otomatis: [true, false], fps: [true, false], penunjuk: [true, false] };
export const KEKUATAN = { mati: 0, setengah: 0.5, penuh: 1 };

export const gerakDikurangi = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function bersihkan(isi, kurangiGerak = false) {
  const awal = { ...BAWAAN, ...(kurangiGerak ? { parallax: 'mati', guncangan: 'mati' } : {}) };
  if (!isi || typeof isi !== 'object') return awal;
  const hasil = { ...awal };
  for (const k of ['musik', 'efek']) if (Number.isFinite(isi[k])) hasil[k] = Math.min(100, Math.max(0, Math.round(isi[k])));
  for (const [k, d] of Object.entries(BOLEH)) if (d.includes(isi[k])) hasil[k] = isi[k];
  for (const k of ['sudahMain', 'sudahCerita']) hasil[k] = isi[k] === true;
  for (const k of ['petunjuk', 'jurusDilihat']) if (isi[k] && typeof isi[k] === 'object') hasil[k] = Object.fromEntries(Object.entries(isi[k]).filter(([, v]) => v === true));
  return hasil;
}

export function bacaPengaturan(gudang = globalThis.localStorage) {
  let isi = null;
  try { isi = JSON.parse(gudang.getItem(KUNCI)); } catch { /* penyimpanan ditolak atau rusak: pakai nilai awal */ }
  return bersihkan(isi, gerakDikurangi());
}
export function simpanPengaturan(isi, gudang = globalThis.localStorage) {
  try { gudang.setItem(KUNCI, JSON.stringify(isi)); return true; } catch { return false; }
}
