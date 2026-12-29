import { describe, expect, test } from 'vitest';
import { TINGKAT } from '../src/adegan/kualitas.js';
import { LAMA_JENDELA, LAMA_TENANG, buatPenjaga, turunkan } from '../src/otomatis.js';

// menjalankan penjaga dengan waktu frame tetap; mengembalikan saat pertama ia meminta turun
function jalankan(ms, lama, { boleh = () => true, kunci = () => 'tarung' } = {}) {
  const p = buatPenjaga();
  for (let t = 0; t < lama; t += typeof ms === 'function' ? ms(t) : ms) if (p.catat(t, kunci(t), boleh(t))) return t;
  return null;
}
describe('penurunan kualitas otomatis', () => {
  test('45 FPS diturunkan sesudah masa tenang dan satu jendela penuh', () => {
    const t = jalankan((x) => (Math.round(x) % 3 ? 16.7 : 33.4), 20000);
    expect(t).toBeGreaterThanOrEqual(LAMA_TENANG + LAMA_JENDELA - 50);
    expect(t).toBeLessThan(LAMA_TENANG + LAMA_JENDELA + 200);
  });
  test('60 FPS tidak diturunkan, juga bila sesekali tersendat', () => {
    expect(jalankan(16.7, 60000)).toBe(null);
    let n = 0;
    expect(jalankan(() => { n += 1; return n % 60 ? 16.7 : 60; }, 60000)).toBe(null);
  });
  test('tidak mencatat selama serangan naga, dan mulai lagi saat layar berganti', () => {
    expect(jalankan(30, 60000, { boleh: () => false })).toBe(null);
    expect(jalankan(30, 60000, { kunci: (t) => Math.floor(t / 6000) })).toBe(null);
  });
  test('tab yang disembunyikan bukan beban gambar', () => { expect(jalankan(1000, 120000)).toBe(null); });
  test('turun satu tingkat dan berhenti di Rendah', () => {
    expect(turunkan('megah', TINGKAT)).toBe('tinggi');
    expect(turunkan('sedang', TINGKAT)).toBe('rendah');
    expect(turunkan('rendah', TINGKAT)).toBe('rendah');
  });
});
