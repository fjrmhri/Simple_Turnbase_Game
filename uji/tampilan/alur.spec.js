import { buka, expect, mainkan, test, tungguLayar } from './bantu.js';

test('hanya keyboard: judul, cerita dilewati, pertarungan, menang, penutup, hasil, judul', async ({ page }) => {
  await buka(page, 'cepat=3&seed=11');
  await tungguLayar(page, 'judul');
  await expect(page.getByRole('button', { name: 'Mulai' })).toBeFocused();
  await page.keyboard.press('Enter');
  await tungguLayar(page, 'cerita');
  await page.keyboard.press('Escape');
  await tungguLayar(page, 'tarung');
  const c = await mainkan(page, { cara: 'keyboard', cepat: 3 });
  test.info().annotations.push({ type: 'catatan', description: `aksi ${c.aksi}, serangan naga ${c.serangan}, fase ${[...c.fase].join(',')}` });
  expect([...c.fase]).toEqual([1, 2, 3]);
  expect(await page.evaluate(() => window.UJI.gudang().layar)).toBe('penutup');
  await tungguLayar(page, 'hasil');
  await expect(page.getByRole('heading', { name: 'Kampar kembali terang' })).toBeVisible();
  const h = await page.evaluate(() => window.UJI.gudang().hasil);
  expect(h.menang).toBe(true);
  expect(h.pukulan).toBeGreaterThan(5);
  await expect(page.getByRole('button', { name: 'Main lagi' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await tungguLayar(page, 'judul');
});

test('hanya mouse: judul, cerita dilewati, pertarungan, menang', async ({ page }) => {
  await buka(page, 'cepat=3&seed=23');
  await tungguLayar(page, 'judul');
  await page.getByRole('button', { name: 'Mulai' }).click();
  await tungguLayar(page, 'cerita');
  await page.getByRole('button', { name: /Lewati/ }).click();
  await tungguLayar(page, 'tarung');
  await mainkan(page, { cara: 'mouse', cepat: 3 });
  await tungguLayar(page, 'hasil');
});

test('kalah lalu coba lagi memulai pertarungan baru', async ({ page }) => {
  await buka(page, 'layar=kalah&cepat=3');
  await tungguLayar(page, 'tarung');
  await tungguLayar(page, 'kalah');
  await expect(page.getByRole('heading', { name: 'Suluh padam' })).toBeVisible({ timeout: 20000 });
  await expect(page.getByText(/masih menyimpan \d+ HP/)).toBeVisible();
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => window.UJI.gudang().tahap === 'pilihAksi');
  const t = await page.evaluate(() => window.UJI.gudang().tarung);
  expect(t.naga.hp).toBe(1900);
  expect(Object.values(t.tokoh).every((x) => x.hp > 0)).toBe(true);
});

test('cerita bisa dilewati pada setiap adegan', async ({ page }) => {
  await buka(page, 'layar=cerita');
  for (let i = 0; i < 8; i += 1) {
    await tungguLayar(page, 'cerita');
    for (let k = 0; k < i; k += 1) { await page.keyboard.press(' '); await page.waitForTimeout(40); }
    await page.waitForFunction((n) => window.UJI.alurCerita.adegan === n, i + 1);
    await page.waitForTimeout(80);
    await page.keyboard.press('Escape');
    await tungguLayar(page, 'tarung');
    await page.waitForFunction(() => window.UJI.gudang().tahap === 'pilihAksi');
    // kembali ke judul lewat jeda, lalu tonton lagi
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Layar judul' }).click();
    await page.getByRole('button', { name: 'Layar judul' }).click();
    await tungguLayar(page, 'judul');
    if (i < 7) await page.getByRole('button', { name: 'Tonton cerita' }).click();
  }
});

test('jeda pada serangan naga mengulang serangan dari isyarat', async ({ page }) => {
  await buka(page, 'serangan=semburan&seed=3');
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => { const s = window.UJI.tarung.serangan; return s && window.UJI.waktu.kini() > s.isyarat + 300; });
  const awal = await page.evaluate(() => ({ i: window.UJI.tarung.serangan.isyarat, hp: window.UJI.gudang().tarung.tokoh.zabx.hp }));
  await page.keyboard.press('p');
  await expect(page.getByRole('dialog', { name: 'Jeda' })).toBeVisible();
  const beku = await page.evaluate(() => window.UJI.waktu.kini());
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.UJI.waktu.kini())).toBe(beku);
  await page.keyboard.press('Escape');
  await page.waitForFunction((i) => window.UJI.tarung.serangan && window.UJI.tarung.serangan.isyarat > i, awal.i);
  expect(await page.evaluate(() => window.UJI.gudang().tarung.tokoh.zabx.hp)).toBe(awal.hp);
});
