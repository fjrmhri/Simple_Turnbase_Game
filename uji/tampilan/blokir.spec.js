import { buka, expect, test, tungguLayar } from './bantu.js';

test('suara diblokir browser: gim tetap jalan sampai pertarungan', async ({ page }) => {
  // evaluate milik Playwright dihitung browser sebagai sentuhan pemain, jadi pemblokiran ditegaskan di sini
  await page.addInitScript(() => {
    const Asli = window.AudioContext;
    window.AudioContext = class extends Asli {
      constructor(...a) { super(...a); super.suspend(); }

      get state() { return 'suspended'; }

      resume() { return new Promise(() => {}); }
    };
  });
  await buka(page, 'layar=cerita');
  await tungguLayar(page, 'cerita');
  expect(await page.evaluate(() => window.AUDIO_KAMPAR.berjalan())).toBe(false);
  await page.waitForFunction(() => window.UJI.alurCerita.detik > 2.5, null, { timeout: 15000 });
  await page.evaluate(() => window.UJI.alurCerita.lewati());
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => window.UJI.gudang().tahap === 'pilihAksi');
});
