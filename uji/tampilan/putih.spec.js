import { expect, test } from './bantu.js';

// Poligon yang dilihat tepat dari sisinya pernah menghasilkan piksel NaN, lalu bloom menjadikan satu layar penuh putih.
const SAAT = { 3: [1.8, 7, 7.5, 8.5], 6: [3, 6.5, 7.4], 1: [3.2, 6], 5: [5.5] };
const hitungPutih = () => {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 100;
  const x = c.getContext('2d');
  x.drawImage(document.querySelector('canvas'), 0, 0, 160, 100);
  const d = x.getImageData(0, 0, 160, 100).data;
  let n = 0;
  for (let j = 0; j < d.length; j += 4) if (Math.min(d[j], d[j + 1], d[j + 2]) > 212) n += 1;
  return n / 160;
};
for (const [no, daftar] of Object.entries(SAAT)) {
  test(`tidak ada piksel rusak atau layar putih pada adegan ${no}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 640 });
    await page.goto(`./?adegan=${no}&bingkai=0&kualitas=rendah`);
    await page.waitForFunction('window.SIAP===1', null, { timeout: 60000 });
    await page.evaluate((n) => window.UJI.mulaiAdegan(n), +no);
    let t = 0;
    for (const s of daftar) {
      const rusak = await page.evaluate(([a, b]) => { const n = Math.round((b - a) * 12); for (let i = 1; i <= n; i += 1) window.UJI.keAdegan(a + ((b - a) * i) / n, (b - a) / n); window.UJI.bingkai(1e-5, true); return window.UJI.pikselRusak(); }, [t, s]);
      t = s;
      expect(rusak, `adegan ${no} detik ${s}`).toBe(0);
      expect(await page.evaluate(hitungPutih), `putih pada adegan ${no} detik ${s}`).toBeLessThan(5);
    }
  });
}
test('tanda serangan naga tidak memutihkan badannya', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  for (const [id, ms] of [['semburan', 670], ['gelombang', 970], ['cakaran', 470], ['sapuan', 880]]) {
    const q = `serangan=${id}&bingkai=${ms}&kualitas=rendah&sasaran=zabx`;
    if (id === 'semburan') { await page.goto(`./?${q}`); await page.waitForFunction('window.SIAP===1', null, { timeout: 60000 }); } else await page.evaluate((x) => window.UJI.saat(x), q);
    const p = await page.evaluate(hitungPutih);
    console.log(`${id}: putih ${p.toFixed(1)}% layar`);
    expect(p, id).toBeLessThan(5);
  }
});
