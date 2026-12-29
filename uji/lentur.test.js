import { describe, expect, test } from 'vitest';
import { busur, poseDi } from '../src/adegan/tokoh/lentur.js';
import { AYUN, BADAN, PIJAK } from '../src/koreografi/ayunan.js';

const nol = { condong: 0, miring: 0, putar: 0, turun: 0, geser: 0, regang: 0, kr: [0, 0, 0], kl: [0, 0, 0] };
describe('lapisan gerak badan', () => {
  test('pose berangkat dari keadaan awal, melewati tiap kunci, dan menahan yang terakhir', () => {
    const a = { ...nol, condong: 0.4 };
    const kunci = [[100, { ...nol, turun: 0.2, kl: [0, 0, 0.3] }], [200, { ...nol, turun: 0.1 }, 'tarik']];
    expect(poseDi(kunci, a, 0)).toMatchObject({ condong: 0.4, turun: 0 });
    expect(poseDi(kunci, a, 50).condong).toBeCloseTo(0.2);
    expect(poseDi(kunci, a, 100)).toMatchObject({ condong: 0, turun: 0.2, kl: [0, 0, 0.3] });
    expect(poseDi(kunci, a, 900)).toMatchObject({ turun: 0.1, kl: [0, 0, 0] });
  });
  test('arah senjata berpindah lewat busur, bukan menembus titik tengah', () => {
    const t = busur([0, 0, -1], [0, 0.2, 1], 0.5);
    expect(Math.hypot(...t)).toBeCloseTo(1);
    expect(t[1]).toBeGreaterThan(0.9);
  });
  test('setiap jalur berurutan menurut waktu dan setiap arah bukan nol', () => {
    const semua = [...Object.values(AYUN), ...Object.values(BADAN)].map((j) => (typeof j === 'function' ? j(500) : j)).filter(Array.isArray);
    semua.push(PIJAK.menolak(545, BADAN.silangUdara), PIJAK.pulang(450, 1), PIJAK.pulangUdara(620, 1), PIJAK.tersentak, PIJAK.menahan);
    for (const j of semua) {
      j.forEach(([ms, k], i) => {
        expect(Number.isFinite(ms)).toBe(true);
        if (i) expect(ms).toBeGreaterThan(j[i - 1][0]);
        if (k.d) expect(Math.hypot(...k.d)).toBeGreaterThan(0.5);
        if (k.turun) expect(k.turun).toBeLessThanOrEqual(0.3);
      });
    }
  });
});
