import { expect, mainkan, test, tungguLayar } from './bantu.js';

// permainan biasa dengan gambar menyala: memastikan tidak ada galat shader atau penyusunan set saat berpindah layar
test('judul, cutscene, pertarungan, dan penutup digambar tanpa galat', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.goto('./?kualitas=rendah&seed=4&cepat=2&ukur=1');
  await tungguLayar(page, 'judul');
  await page.waitForTimeout(1500);
  await page.keyboard.press('Enter');
  await tungguLayar(page, 'cerita');
  for (let i = 0; i < 7; i += 1) { await page.waitForTimeout(1200); await page.keyboard.press(' '); }
  await page.waitForFunction(() => window.UJI.alurCerita.adegan === 8);
  await page.waitForTimeout(1200);
  await page.keyboard.press('Escape');
  await tungguLayar(page, 'tarung');
  const main = mainkan(page, { cara: 'keyboard', cepat: 2 }).catch(() => {});
  await page.waitForFunction(() => window.UJI.gudang().tarung.naga.hp < 1700, null, { timeout: 100000 });
  // lompat ke akhir lewat jalur kemenangan yang sama
  await page.evaluate(() => window.UJI.gudang().ubah({ layar: 'uji' }));
  await main;
  await page.goto('./?kualitas=rendah&layar=menang&cepat=2');
  await tungguLayar(page, 'hasil', 100000);
  expect(await page.evaluate(() => window.UJI.dunia.renderer.info.render.calls)).toBeGreaterThan(20);
});

test('panel ukur menampilkan angka dan laporan bisa disalin', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./?gambar=0&ukur=1&layar=tarung');
  await tungguLayar(page, 'tarung');
  await expect(page.locator('.ukur pre')).toContainText('p95', { timeout: 10000 });
  await page.getByRole('button', { name: 'Salin hasil' }).click();
  await expect(page.getByRole('button', { name: 'Tersalin' })).toBeVisible();
  const isi = await page.evaluate(() => navigator.clipboard.readText());
  expect(isi).toContain('Kampar Clash 3D, hasil ukur');
  expect(isi).toMatch(/sedang, tarung fase 1 \| \d+/);
});

test('uji empat tingkat berjalan sendiri dan mengembalikan tingkat semula', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./?gambar=0&ukur=1&layar=tarung');
  await tungguLayar(page, 'tarung');
  await page.getByRole('button', { name: 'Uji 4 tingkat' }).click();
  await expect(page.getByText('Selesai. Tekan Salin hasil')).toBeVisible({ timeout: 90000 });
  await page.getByRole('button', { name: 'Salin hasil' }).click();
  await expect(page.getByRole('button', { name: 'Tersalin' })).toBeVisible();
  const isi = await page.evaluate(() => navigator.clipboard.readText());
  for (const k of ['rendah', 'sedang', 'tinggi', 'megah']) expect(isi).toMatch(new RegExp(`${k}, tarung fase 1 \\| \\d+`));
  expect(await page.evaluate(() => window.UJI.gudang().pengaturan.kualitas)).toBe('sedang');
});
