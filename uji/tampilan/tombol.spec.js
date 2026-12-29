import { expect, saat, test } from './bantu.js';

const TOKOH = ['aruna', 'meer', 'khade', 'zabx'];
const UKURAN = [[1366, 768], [1600, 1000], [1920, 1080], [1920, 1200]];
const SUDUT = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];

// 80 keadaan: 4 tokoh x 4 ukuran layar x 5 posisi parallax
for (const [l, t] of UKURAN) {
  test(`tombol melayang berjarak 24 piksel dari tepi pada ${l}x${t}`, async ({ page }) => {
    await page.setViewportSize({ width: l, height: t });
    let terdekat = Infinity;
    for (const n of TOKOH) for (const [mx, my] of SUDUT) {
      await saat(page, `gambar=0&giliran=${n}&bingkai=500&mx=${mx}&my=${my}`);
      const h = await page.evaluate(() => {
        const kotak = [...document.querySelectorAll('.p, .stat')].map((e) => { const r = e.getBoundingClientRect(); return { n: e.className, k: r.left, a: r.top, r: window.innerWidth - r.right, b: window.innerHeight - r.bottom }; });
        const teks = Math.min(...[...document.querySelectorAll('.p span, .p small, .stat span, .hud b, .hud li, .papan')].filter((e) => e.offsetParent).map((e) => { const s = parseFloat(getComputedStyle(e).fontSize); const p = e.closest('.p, .stat'); return p ? (s * p.getBoundingClientRect().height) / p.offsetHeight : s; }));
        return { jarak: Math.min(...kotak.flatMap((q) => [q.k, q.a, q.r, q.b])), jumlah: kotak.length, teks };
      });
      expect(h.jumlah).toBe(5);
      terdekat = Math.min(terdekat, h.jarak);
      expect(h.jarak, `${n} parallax ${mx},${my}`).toBeGreaterThanOrEqual(24);
      if (l === 1920 && t === 1080) expect(h.teks, `${n}: teks terkecil`).toBeGreaterThanOrEqual(18);
    }
    console.log(`${l}x${t}: jarak terdekat ${terdekat.toFixed(1)} piksel`);
  });
}

test('klik mengenai tombol yang benar pada 48 keadaan', async ({ page }) => {
  let klik = 0;
  for (const n of TOKOH) for (const mx of [-1, 0, 1]) {
    for (let i = 0; i < 4; i += 1) {
      await saat(page, `gambar=0&giliran=${n}&bingkai=500&mx=${mx}&my=${mx}`);
      const [x, y] = await page.evaluate((k) => {
        window.KENA = null;
        document.querySelectorAll('.p').forEach((e) => e.addEventListener('click', () => { window.KENA = +e.dataset.nomor; }, { capture: true }));
        // titik di dalam bentuk tombol yang tidak tertutup tetangganya
        const e = document.querySelector(`.p[data-nomor="${k}"] kbd`).getBoundingClientRect();
        return [e.x + e.width / 2, e.y + e.height / 2];
      }, i + 1);
      await page.mouse.click(x, y);
      expect(await page.evaluate(() => window.KENA), `${n} tombol ${i + 1} parallax ${mx}`).toBe(i + 1);
      klik += 1;
    }
  }
  console.log(`klik benar ${klik} dari 48`);
});

for (const n of TOKOH) {
  test(`urutan Tab mengikuti nomor dan Enter memilih: ${n}`, async ({ page }) => {
    await saat(page, `gambar=0&giliran=${n}&bingkai=500`);
    const urut = [];
    for (let i = 0; i < 4; i += 1) { await page.keyboard.press('Tab'); urut.push(await page.evaluate(() => +document.activeElement.dataset.nomor)); }
    expect(urut, n).toEqual([1, 2, 3, 4]);
    // tombol yang terfokus ikut disorot dan Enter memilihnya
    expect(await page.evaluate(() => window.UJI.gudang().sorot)).toBe(3);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => window.UJI.gudang().pilihan?.aksi)).toBeTruthy();
  });
}

test('setiap penanda sasaran bisa diklik pada keempat tokoh', async ({ page }) => {
  for (const n of TOKOH) {
    for (const b of ['kepala', 'sayap', 'cakar', 'ekor', 'inti']) {
      await saat(page, `gambar=0&giliran=${n}&bingkai=500&sasaran=${b === 'inti' ? 'kepala' : 'inti'}`);
      const [x, y] = await page.evaluate((q) => { const r = document.querySelector(`.tanda[data-letak="${q}"] .papan`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, b);
      const kena = await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('.tanda')?.dataset.letak, [x, y]);
      expect(kena, `${n} ke ${b}`).toBe(b);
    }
  }
});
