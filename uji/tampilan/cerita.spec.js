import { buka, expect, test, tungguLayar } from './bantu.js';

test('cutscene pembuka 75 detik, pas dengan musik, lalu menyambung ke pertarungan', async ({ page }) => {
  await buka(page, 'layar=cerita');
  await tungguLayar(page, 'cerita');
  expect(await page.evaluate(() => window.AUDIO_KAMPAR.berjalan())).toBe(true);
  // jam gambar dibandingkan dengan jam audio setiap bingkai, terutama pada detik 70
  const h = await page.evaluate(() => new Promise((selesai) => {
    const { alurCerita, gudang } = window.UJI;
    const a = window.AUDIO_KAMPAR;
    const awal = a.awalCerita();
    const r = { selisih70: null, terbesar: 0, bingkai: 0 };
    const lihat = () => {
      const jam = a.detikCerita();
      if (gudang().layar !== 'cerita' || jam === null) { r.lama = a.konteks.currentTime - awal; r.tarung = a.tarung?.pada - awal; r.lapis = a.tarung?.lapis.map((l) => l.saat); r.musik = a.catatan.findLast((c) => c.kunci === 'musik-pembuka').saat - awal; selesai(r); return; }
      const d = Math.abs(jam - alurCerita.detik) * 1000;
      r.bingkai += 1;
      if (jam > 1) r.terbesar = Math.max(r.terbesar, d);
      if (jam >= 70 && r.selisih70 === null) r.selisih70 = d;
      requestAnimationFrame(lihat);
    };
    requestAnimationFrame(lihat);
  }));
  test.info().annotations.push({ type: 'hasil', description: JSON.stringify(h) });
  console.log('cutscene', JSON.stringify(h));
  expect(Math.abs(h.lama - 75)).toBeLessThanOrEqual(1);
  expect(h.selisih70).toBeLessThanOrEqual(20);
  expect(h.musik).toBeCloseTo(0, 3);
  expect(h.tarung).toBeCloseTo(75, 3);
  expect(new Set(h.lapis).size).toBe(1);
  await page.waitForFunction(() => window.UJI.gudang().tahap === 'pilihAksi', null, { timeout: 10000 });
});
