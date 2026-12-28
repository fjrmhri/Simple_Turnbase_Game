import { describe, expect, it } from 'vitest';
import { DATA } from '../../src/tempur/data.js';
import { buatAcak } from '../../src/tempur/acak.js';
import { mesinBaru, paksaSerangan } from './bantu.js';

// peluang menangkis semua pukulan dengan galat waktu acak, dijalankan pada mesin asli
function peluang(id, sigma, lebar, n = 400) {
  const r = buatAcak(9);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  const m = mesinBaru(1);
  let penuh = 0;
  for (let i = 0; i < n; i += 1) {
    const kena = paksaSerangan(m, id, ['zabx'], 1000, { lebar });
    const ok = kena.filter((k) => m.kirim({ jenis: 'tahan', cara: 'tangkis', waktu: k - 45 * lebar + gauss() * sigma }).some((e) => e.jenis === 'ditahan')).length;
    if (ok === kena.length) penuh += 1;
    if (m.lihat().status !== 'seranganNaga' || !m.lihat().serangan) m.mulai(1);
    else { m.kirim({ jenis: 'lewat', waktu: 1e7 }); m.mulai(1); }
  }
  return penuh / n;
}

describe('waktu tangkis dengan galat manusia', () => {
  it.each([[15, 0.99], [30, 0.88], [45, 0.6]])('Cakaran, galat %s ms: peluang penuh minimal %s', (sigma, batas) => {
    expect(peluang('cakaran', sigma, 1)).toBeGreaterThanOrEqual(batas);
  });
  it('jendela lebih lebar tidak pernah lebih sulit', () => {
    for (const id of Object.keys(DATA.serangan)) expect(peluang(id, 45, 2, 200)).toBeGreaterThanOrEqual(peluang(id, 45, 1, 200) - 0.02);
  });
});
