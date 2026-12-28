// Pembaca parameter alamat untuk pengujian (RENCANA bagian 13). Tidak mengubah permainan biasa.
const q = new URLSearchParams(globalThis.location?.search ?? '');
const angka = (n) => (q.has(n) && q.get(n) !== '' && Number.isFinite(+q.get(n)) ? +q.get(n) : null);
const salahSatu = (n, daftar) => (daftar.includes(q.get(n)) ? q.get(n) : null);

export const parameter = {
  ukur: q.get('ukur') === '1',
  layar: salahSatu('layar', ['judul', 'cerita', 'tarung', 'menang', 'kalah', 'hasil']),
  adegan: angka('adegan'),
  bingkai: angka('bingkai'),
  giliran: salahSatu('giliran', ['aruna', 'meer', 'khade', 'zabx']),
  fase: angka('fase'),
  hancur: (q.get('hancur') ?? '').split(',').filter((b) => ['kepala', 'sayap', 'cakar', 'ekor'].includes(b)),
  serangan: q.get('serangan'),
  sasaran: q.get('sasaran'),
  hasil: q.get('tahan'),
  seed: angka('seed'),
  mx: angka('mx'),
  my: angka('my'),
  kualitas: salahSatu('kualitas', ['megah', 'tinggi', 'sedang', 'rendah']),
  uji: q.get('uji') === '1',
  tanpaGambar: q.get('gambar') === '0',
  cepat: angka('cepat'),
  kamera: q.get('kamera')?.split(',').map(Number) ?? null,
};
parameter.beku = parameter.bingkai !== null;
