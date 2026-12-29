import { describe, expect, test } from 'vitest';
import { buatWaktu } from '../src/waktu.js';
import { PULIH_LAMBAT, lajuLambat, nyataUntuk } from '../src/koreografi/lambat.js';

function jamPalsu() { const j = { n: 1000 }; return { j, w: buatWaktu(() => j.n) }; }

describe('jam permainan', () => {
  test('berhenti saat dijeda dan melanjutkan tanpa lompatan', () => {
    const { j, w } = jamPalsu();
    const a = w.kini();
    j.n += 100; expect(w.kini() - a).toBeCloseTo(100);
    w.jeda(); j.n += 5000; expect(w.kini() - a).toBeCloseTo(100);
    w.lanjut(); j.n += 40; expect(w.kini() - a).toBeCloseTo(140);
  });
  test('melambat dan kembali tanpa lompatan', () => {
    const { j, w } = jamPalsu();
    const a = w.kini();
    j.n += 100; w.lajukan(0.25); j.n += 200; w.lajukan(1); j.n += 50;
    expect(w.kini() - a).toBeCloseTo(100 + 50 + 50);
  });
  test('stempel masukan dinilai pada ruas laju tempat ia terjadi', () => {
    const { j, w } = jamPalsu();
    const a = w.kini();
    j.n += 100; w.lajukan(0.2); j.n += 100;
    expect(w.dari(1050) - a).toBeCloseTo(50);
    expect(w.dari(1150) - a).toBeCloseTo(110);
  });
  test('jeda di tengah gerak lambat tidak memajukan jam', () => {
    const { j, w } = jamPalsu();
    w.lajukan(0.2); j.n += 100; const b = w.kini(); w.jeda(); j.n += 900; expect(w.kini()).toBeCloseTo(b); w.lanjut(); j.n += 100; expect(w.kini() - b).toBeCloseTo(20);
  });
});

describe('gerak lambat tangkisan', () => {
  const bentuk = { dalam: 0.2, tahan: 150 };
  test('ditahan lalu kembali ke laju biasa', () => {
    expect(lajuLambat(bentuk, 10)).toBe(0.2);
    expect(lajuLambat(bentuk, 150 + PULIH_LAMBAT)).toBe(1);
    expect(lajuLambat(bentuk, 150 + PULIH_LAMBAT / 2)).toBeCloseTo(0.6);
  });
  test('perkiraan waktu nyata sama dengan jam yang dijalankan per frame', () => {
    for (const main of [20, 80, 300, 900]) {
      const { j, w } = jamPalsu();
      const a = w.kini();
      const mulai = j.n;
      while (w.kini() - a < main) { w.lajukan(lajuLambat(bentuk, j.n - mulai)); j.n += 1; }
      expect(Math.abs(j.n - mulai - nyataUntuk(bentuk, 0, main))).toBeLessThan(6);
    }
  });
});
