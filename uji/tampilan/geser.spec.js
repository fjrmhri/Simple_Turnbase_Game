import { expect, saat, test } from './bantu.js';

const HUD = ['.tim', '.bos', '.niat', '.tombol-jeda', '.fps'];
const letak = (page) => page.evaluate((d) => Object.fromEntries(d.map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [q, [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom]]; })), HUD);
const beda = (a, b) => HUD.map((q) => [b[q][0] - a[q][0], b[q][1] - a[q][1]]);

test('HUD bergeser paling banyak 6 piksel berlawanan arah mouse dan tetap di dalam layar', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const di = async (mx, my, tambahan = 'giliran=aruna') => { await saat(page, `gambar=0&${tambahan}&bingkai=500&mx=${mx}&my=${my}`); return letak(page); };
  const tengah = await di(0, 0);
  for (const [mx, my] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const kini = await di(mx, my);
    for (const [x, y] of beda(tengah, kini)) { expect(x).toBeCloseTo(-6 * mx, 0); expect(y).toBeCloseTo(-6 * my, 0); }
    for (const q of HUD) for (const jarak of kini[q]) expect(jarak, `${q} pada ${mx},${my}`).toBeGreaterThanOrEqual(6);
  }
  // pengaturan parallax ikut berlaku
  await page.evaluate(() => window.UJI.gudang().atur({ parallax: 'setengah' }));
  for (const [x, y] of beda(tengah, await di(1, 1))) { expect(x).toBeCloseTo(-3, 0); expect(y).toBeCloseTo(-3, 0); }
  await page.evaluate(() => window.UJI.gudang().atur({ parallax: 'mati' }));
  for (const [x, y] of beda(tengah, await di(1, 1))) { expect(Math.abs(x)).toBeLessThan(0.1); expect(Math.abs(y)).toBeLessThan(0.1); }
  await page.evaluate(() => window.UJI.gudang().atur({ parallax: 'penuh' }));
  // saat naga menyerang HUD diam supaya tidak mengganggu tangkisan; yang dibandingkan hanya elemen yang isinya tidak berubah
  const serang = await di(1, 1, 'serangan=semburan');
  for (const q of ['.tim', '.bos', '.tombol-jeda']) for (const i of [0, 1]) expect(Math.abs(serang[q][i] - tengah[q][i]), q).toBeLessThan(0.1);
});
