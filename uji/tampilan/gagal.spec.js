import { buka, expect, mainkan, test, tungguLayar } from './bantu.js';

test('satu model gagal dimuat: pesan jelas dan tombol Muat ulang', async ({ page, galat }) => {
  await page.route('**/model/khade.glb', (r) => r.abort());
  await buka(page, 'layar=tarung');
  await expect(page.getByRole('heading', { name: 'Gagal memuat' })).toBeVisible({ timeout: 60000 });
  await expect(page.getByText('Sebagian berkas gim gagal dimuat')).toBeVisible();
  await page.unroute('**/model/khade.glb');
  await page.getByRole('button', { name: 'Muat ulang' }).click();
  await tungguLayar(page, 'tarung');
  expect(galat.every((g) => /ERR_FAILED|Failed to load/.test(g))).toBe(true);
  galat.length = 0;
});

test('seluruh audio gagal dimuat: gim tetap bisa dimainkan tanpa suara', async ({ page, galat }) => {
  await page.route('**/audio/**', (r) => r.abort());
  await buka(page, 'layar=tarung&cepat=3&giliran=khade&fase=3');
  await tungguLayar(page, 'tarung');
  await page.evaluate(() => { window.UJI.awalHp = window.UJI.gudang().tarung.naga.hp; });
  const main = mainkan(page, { cara: 'keyboard', cepat: 3 }).catch(() => {});
  await page.waitForFunction(() => window.UJI.gudang().tarung.naga.hp < window.UJI.awalHp - 60, null, { timeout: 60000 });
  await page.close();
  await main;
  // diperiksa sesudah halaman ditutup, karena pemuatan ulang audio masih bisa menambah pesan sampai saat itu
  expect(galat.filter((g) => !/ERR_FAILED|Failed to load/.test(g))).toEqual([]);
  galat.length = 0;
});

test('layar sempit mendapat penjelasan, bukan gim yang rusak', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await buka(page);
  await expect(page.getByText(/paling sedikit 1024 piksel/)).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  await tungguLayar(page, 'judul');
});
