import { readdirSync } from 'node:fs';
import { buka, expect, test, tungguLayar } from './bantu.js';

const berkas = readdirSync('public/audio').filter((n) => /\.(webm|mp3)$/.test(n));

test('semua berkas audio terbaca lewat decodeAudioData', async ({ page }) => {
  expect(berkas.length).toBe(74);
  await buka(page);
  const gagal = await page.evaluate(async (daftar) => {
    const k = new OfflineAudioContext(2, 48000, 48000);
    const buruk = [];
    await Promise.all(daftar.map(async (n) => { try { const b = await k.decodeAudioData(await (await fetch(`./audio/${n}`)).arrayBuffer()); if (!(b.duration > 0.02)) buruk.push(n); } catch { buruk.push(n); } }));
    return buruk;
  }, berkas);
  expect(gagal).toEqual([]);
});

test('tiga lapisan pertarungan mulai bersamaan dan volumenya mengikuti fase', async ({ page }) => {
  await buka(page, 'layar=tarung');
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => window.AUDIO_KAMPAR.tarung);
  const h = await page.evaluate(async () => {
    const a = window.AUDIO_KAMPAR;
    const mulai = a.tarung.lapis.map((l) => l.saat);
    a.faseTarung(3, 0.1);
    await new Promise((r) => setTimeout(r, 350));
    return { mulai, volume: a.tarung.lapis.map((l) => l.g.gain.value) };
  });
  expect(new Set(h.mulai).size).toBe(1);
  for (const v of h.volume) expect(v).toBeCloseTo(1, 2);
});

test('bunyi naga-tanda tepat 250 ms sebelum setiap pukulan', async ({ page }) => {
  await buka(page, 'serangan=cakaran&seed=5');
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => window.UJI.tarung.serangan);
  const h = await page.evaluate(() => {
    const a = window.AUDIO_KAMPAR;
    const s = window.UJI.tarung.serangan;
    const isyarat = a.catatan.findLast((c) => c.kunci === 'naga-isyarat').saat;
    return { K: s.K, tanda: a.catatan.filter((c) => c.kunci === 'naga-tanda').slice(-s.K.length).map((c) => c.saat - isyarat) };
  });
  expect(h.tanda.length).toBe(h.K.length);
  h.K.forEach((k, i) => expect(Math.abs(h.tanda[i] - (k - 0.25))).toBeLessThan(0.004));
});
