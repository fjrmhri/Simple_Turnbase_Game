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

test('uji lengkap berjalan sendiri, menguraikan beban GPU, dan mengembalikan semuanya', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // Chrome uji tidak menyediakan pengukur waktu GPU, jadi diganti tiruan yang memakai jam biasa
  await page.addInitScript(() => {
    const p = WebGL2RenderingContext.prototype;
    const asli = { getExtension: p.getExtension, getParameter: p.getParameter, getQueryParameter: p.getQueryParameter };
    const [LAMA, TERPUTUS] = [0x88bf, 0x8fbb];
    let kini = null;
    p.getExtension = function ext(n) { return n === 'EXT_disjoint_timer_query_webgl2' ? { TIME_ELAPSED_EXT: LAMA, GPU_DISJOINT_EXT: TERPUTUS } : asli.getExtension.call(this, n); };
    p.getParameter = function par(n) { return n === TERPUTUS ? false : asli.getParameter.call(this, n); };
    p.createQuery = () => ({ a: 0, b: 0 });
    p.deleteQuery = () => {};
    p.beginQuery = (_, q) => { if (kini) throw new Error('kueri bertumpuk'); kini = q; q.a = performance.now(); };
    p.endQuery = () => { kini.b = performance.now(); kini = null; };
    p.getQueryParameter = function hasil(q, n) { return n === this.QUERY_RESULT_AVAILABLE ? true : (q.b - q.a) * 1e6; };
  });
  await page.goto('./?gambar=0&ukur=1&layar=tarung');
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => window.UJI.gudang().tahap === 'pilihAksi');
  const keadaan = () => page.evaluate(() => { const topeng = []; window.UJI.dunia.arena.akar.traverse((o) => topeng.push(o.layers.mask)); window.UJI.dunia.naga.akar.traverse((o) => topeng.push(o.layers.mask)); const r = window.UJI.dunia.renderer; return { topeng: topeng.join(), bayangan: r.shadowMap.autoUpdate, piksel: r.getPixelRatio(), kualitas: window.UJI.gudang().pengaturan.kualitas }; });
  const awal = await keadaan();
  await page.getByRole('button', { name: 'Uji lengkap' }).click();
  await expect(page.getByText('Selesai. Tekan Salin hasil')).toBeVisible({ timeout: 150000 });
  await page.getByRole('button', { name: 'Salin hasil' }).click();
  await expect(page.getByRole('button', { name: 'Tersalin' })).toBeVisible();
  const isi = await page.evaluate(() => navigator.clipboard.readText());
  for (const k of ['rendah', 'sedang', 'tinggi', 'megah']) expect(isi).toMatch(new RegExp(`${k}, tarung fase 1 \\| \\d+`));
  for (const n of ['naga', 'tokoh', 'tumbuhan', 'bangunan dan lantai', 'cincin lantai', 'langit dan awan', 'partikel', 'garis tepi', 'bayangan', 'ssao', 'bloom dan warna akhir', 'separuh resolusi']) expect(isi, n).toMatch(new RegExp(`\\n${n}: [\\d.]+ \\(-?[\\d.]+\\)`));
  expect(await keadaan()).toEqual(awal);
  expect(awal.kualitas).toBe('sedang');
});
