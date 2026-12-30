import { expect, test, tungguLayar } from './bantu.js';

// permainan pada kecepatan asli: tangkisan memperlambat gim, dan pukulan sesudahnya tetap bisa ditangkis tepat waktu
for (const id of ['cakaran', 'gelombang']) {
  test(`menangkis seluruh ${id} dengan gerak lambat, lalu serangan balik`, async ({ page }) => {
    await page.goto(`./?gambar=0&serangan=${id}&seed=5`);
    await tungguLayar(page, 'tarung');
    await page.waitForFunction(() => window.UJI.tarung.serangan);
    const s = await page.evaluate(() => ({ isyarat: window.UJI.tarung.serangan.isyarat, K: window.UJI.tarung.serangan.K, hp: window.UJI.gudang().tarung.naga.hp }));
    // selisih antara bunyi tanda dan saatnya pada jam permainan, termasuk yang dijadwalkan ulang selama gerak lambat
    await page.evaluate(({ isyarat, K }) => {
      window.SELISIH = [];
      const tunggu = K.map((k) => isyarat + k * 1000 - 250);
      const f = () => {
        while (tunggu.length && window.UJI.waktu.kini() >= tunggu[0]) {
          const { waktu } = window.UJI;
          // saat bunyi seharusnya terdengar, tanpa latensi keluaran dan keterlambatan pemeriksaan ini sendiri
          const lewat = (waktu.kini() - tunggu.shift()) / waktu.laju();
          const tepat = window.AUDIO_KAMPAR.padaPerforma(performance.now() - lewat);
          const saat = (window.UJI.tarung.serangan?.bunyi ?? []).filter((h) => h?.kunci === 'naga-tanda').map((h) => Math.abs(h.saat - tepat) * 1000);
          window.SELISIH.push(Math.round(Math.min(...saat)));
        }
        if (tunggu.length) setTimeout(f, 1);
      };
      f();
    }, s);
    const pelan = [];
    for (const k of s.K) {
      await page.evaluate((t) => new Promise((r) => { const f = () => (window.UJI.waktu.kini() >= t ? r() : setTimeout(f, 1)); f(); }), s.isyarat + k * 1000 - 50);
      await page.keyboard.press(' ');
      pelan.push(await page.evaluate(() => window.UJI.waktu.laju()));
    }
    const hasil = await page.evaluate(() => window.UJI.tarung.serangan?.hasil ?? null);
    console.log(`${id}: laju jam sesudah tiap tangkisan ${pelan.join(', ')}`);
    const selisih = await page.evaluate(() => window.SELISIH);
    console.log(`${id}: selisih bunyi tanda ${selisih.join(', ')} ms`);
    expect(selisih.length).toBe(s.K.length);
    for (const d of selisih) expect(d).toBeLessThanOrEqual(25);
    if (hasil) expect(hasil.every((h) => h === 'tangkis')).toBe(true);
    for (const l of pelan) expect(l).toBeLessThan(0.75);
    expect(Math.min(...pelan)).toBeLessThanOrEqual(0.2);
    // jam kembali ke laju biasa dan naga terkena serangan balik
    await page.waitForFunction(() => window.UJI.waktu.laju() === 1, null, { timeout: 3000 });
    await page.waitForFunction((hp) => window.UJI.gudang().tarung.naga.hp < hp, s.hp, { timeout: 15000 });
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(window.UJI.gudang().tarung.tokoh).map(([n, t]) => [n, t.hp])))).toEqual({ meer: 88, aruna: 126, khade: 140, zabx: 172 });
    await page.waitForFunction(() => window.UJI.gudang().tahap === 'pilihAksi', null, { timeout: 20000 });
  });
}

test('pukulan yang tidak ditangkis tidak memperlambat jam', async ({ page }) => {
  await page.goto('./?gambar=0&serangan=semburan&seed=5');
  await tungguLayar(page, 'tarung');
  await page.waitForFunction(() => window.UJI.tarung.serangan?.hasil[0] === 'kena', null, { timeout: 10000 });
  expect(await page.evaluate(() => window.UJI.waktu.laju())).toBe(1);
});

test('pengukur FPS tampil, berisi angka, dan bisa dimatikan', async ({ page }) => {
  await page.goto('./?gambar=0');
  await tungguLayar(page, 'judul');
  await expect(page.locator('.fps')).toHaveText(/^\d+ FPS$/, { timeout: 5000 });
  await page.getByRole('button', { name: 'Pengaturan' }).click();
  await page.getByRole('radiogroup', { name: 'Pengukur FPS' }).getByRole('radio', { name: 'Mati' }).click();
  await expect(page.locator('.fps')).toHaveCount(0);
  await page.reload();
  await tungguLayar(page, 'judul');
  await expect(page.locator('.fps')).toHaveCount(0);
});
