import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, saat, test } from './bantu.js';

// Draw call dan segitiga pada tingkat Megah. Tidak ada batas lulus; angkanya dipakai saat meringankan (RENCANA 12.4).
const DAFTAR = {
  judul: 'layar=judul&bingkai=0', 'adegan 1': 'adegan=1&bingkai=4.5', 'adegan 2': 'adegan=2&bingkai=4', 'adegan 3': 'adegan=3&bingkai=5', 'adegan 4': 'adegan=4&bingkai=7.38',
  'adegan 5': 'adegan=5&bingkai=5.5', 'adegan 6': 'adegan=6&bingkai=4.5', 'adegan 7': 'adegan=7&bingkai=4.5', 'adegan 8': 'adegan=8&bingkai=5',
  'fase 1': 'giliran=aruna&fase=1&bingkai=500', 'fase 2': 'giliran=khade&fase=2&bingkai=500', 'fase 3': 'giliran=zabx&fase=3&bingkai=500',
};
test('draw call dan segitiga tiap adegan dan fase', async ({ page }) => {
  const hasil = {};
  for (const [nama, kueri] of Object.entries(DAFTAR)) {
    await saat(page, kueri);
    hasil[nama] = await page.evaluate(() => { const i = window.UJI.dunia.renderer.info; return { panggil: i.render.calls, segitiga: i.render.triangles, geometri: i.memory.geometries, tekstur: i.memory.textures, program: i.programs.length }; });
    expect(hasil[nama].panggil).toBeGreaterThan(20);
    console.log(nama, JSON.stringify(hasil[nama]));
  }
  mkdirSync('hasil-uji', { recursive: true });
  writeFileSync('hasil-uji/ukuran.json', JSON.stringify(hasil, null, 2));
});

test('tingkat Rendah benar-benar meringankan pertarungan dan cerita', async ({ page }) => {
  for (const kueri of ['giliran=aruna&bingkai=500', 'adegan=5&bingkai=5.5']) {
    const isi = {};
    for (const k of ['megah', 'rendah']) {
      await saat(page, `${kueri}&kualitas=${k}`);
      await page.evaluate((q) => window.UJI.gudang().atur({ kualitas: q }), k);
      await saat(page, `${kueri}&kualitas=${k}`);
      isi[k] = await page.evaluate(() => { const { calls, triangles } = window.UJI.dunia.renderer.info.render; return [calls, triangles]; });
    }
    console.log(`${kueri}: ${JSON.stringify(isi)}`);
    expect(isi.rendah[0]).toBeLessThan(isi.megah[0] * 0.65);
    expect(isi.rendah[1]).toBeLessThan(isi.megah[1] * 0.6);
  }
});
