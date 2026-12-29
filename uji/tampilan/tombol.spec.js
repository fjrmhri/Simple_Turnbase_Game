import { expect, saat, test } from './bantu.js';

const TOKOH = ['aruna', 'meer', 'khade', 'zabx'];
const UKURAN = [[1366, 768], [1600, 1000], [1920, 1080], [1920, 1200]];
const SUDUT = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];

const berpotongan = `(() => {
  const nama = ['.tim', '.bos', '.niat', '.keterangan', '.p', '.tombol-jeda', '.fps', '.petunjuk', '.tanda', '.daftar-sasaran'];
  const kotak = nama.flatMap((n) => [...document.querySelectorAll(n)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e, i) => { const r = e.getBoundingClientRect(); return { n: n + (i || ''), k: r.left, a: r.top, r: r.right, b: r.bottom }; })).filter((q) => q.r - q.k > 1);
  const tabrak = [];
  for (let i = 0; i < kotak.length; i += 1) for (let j = i + 1; j < kotak.length; j += 1) { const [x, y] = [kotak[i], kotak[j]]; const lx = Math.min(x.r, y.r) - Math.max(x.k, y.k); const ly = Math.min(x.b, y.b) - Math.max(x.a, y.a); if (lx > 1.5 && ly > 1.5) tabrak.push(x.n + ' menutupi ' + y.n + ' ' + Math.round(lx) + 'x' + Math.round(ly)); }
  const tepi = Math.min(...kotak.filter((q) => /^\\.(p\\d?$|daftar)/.test(q.n)).flatMap((q) => [q.k, q.a, innerWidth - q.r, innerHeight - q.b]));
  // wajah naga dan tokoh yang aktif tidak boleh tertutup tombol atau panel
  const g = UJI.gudang(); const n = UJI.dunia.naga; const o = UJI.dunia.tokoh[g.tarung.giliran];
  const titik = { mata: n.titik('mata'), mulut: n.titik('mulut'), ...(o ? { kepala: o.titikTulang('head'), dada: o.titikTulang('chest') } : {}) };
  const tertutup = [];
  for (const [t, v] of Object.entries(titik)) { v.project(UJI.kamera); const [x, y] = [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; for (const q of kotak) if (x > q.k && x < q.r && y > q.a && y < q.b) tertutup.push(t + ' di balik ' + q.n); }
  return { tabrak, tepi, tertutup, jumlah: kotak.length };
})()`;

// 4 tokoh x 4 ukuran layar x 5 posisi parallax, ditambah tiga ukuran teks dan keadaan memilih sasaran
for (const [l, t] of UKURAN) {
  test(`antarmuka tidak bertumpuk dan berjarak dari tepi pada ${l}x${t}`, async ({ page }) => {
    await page.setViewportSize({ width: l, height: t });
    let terdekat = Infinity;
    const periksa = async (ket) => {
      const h = await page.evaluate(berpotongan);
      expect.soft(h.tabrak, ket).toEqual([]);
      expect.soft(h.tertutup, ket).toEqual([]);
      terdekat = Math.min(terdekat, h.tepi);
      expect.soft(h.tepi, ket).toBeGreaterThanOrEqual(24);
    };
    await saat(page, 'gambar=0&giliran=aruna&bingkai=500');
    for (const teks of [100, 115, 130]) {
      await page.evaluate((x) => window.UJI.gudang().atur({ teks: x }), teks);
      for (const n of TOKOH) {
        for (const [mx, my] of teks === 100 ? SUDUT : [[0, 0]]) { await saat(page, `gambar=0&giliran=${n}&bingkai=500&mx=${mx}&my=${my}`); await periksa(`${n} teks ${teks} parallax ${mx},${my}`); }
        await saat(page, `gambar=0&giliran=${n}&bingkai=500&sasaran=inti`);
        await periksa(`${n} memilih sasaran, teks ${teks}`);
      }
    }
    if (l === 1920 && t === 1080) {
      await page.evaluate(() => window.UJI.gudang().atur({ teks: 100 }));
      for (const n of TOKOH) {
        await saat(page, `gambar=0&giliran=${n}&bingkai=500`);
        const kecil = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.p span, .p small, .kartu *, .lalu, .niat, .keterangan span, .break span, .papan, .fps')].filter((e) => e.textContent.trim()).map((e) => { const p = e.closest('.p'); return parseFloat(getComputedStyle(e).fontSize) * (p ? p.getBoundingClientRect().height / p.offsetHeight : 1); })));
        expect(kecil, `${n}: teks terkecil`).toBeGreaterThanOrEqual(18);
      }
    }
    console.log(`${l}x${t}: jarak terdekat dari tepi ${terdekat.toFixed(1)} piksel, tidak ada yang bertumpuk`);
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

test('setiap sasaran bisa diklik di naga dan di daftar', async ({ page }) => {
  for (const n of TOKOH) {
    for (const b of ['kepala', 'sayap', 'cakar', 'ekor', 'inti']) {
      await saat(page, `gambar=0&giliran=${n}&bingkai=500&sasaran=${b === 'inti' ? 'kepala' : 'inti'}`);
      const kena = await page.evaluate((q) => [`.tanda[data-letak="${q}"] .papan`, `.daftar-sasaran [data-sasaran="${q}"]`].map((c) => {
        const r = document.querySelector(c).getBoundingClientRect();
        const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return e?.closest('.tanda')?.dataset.letak ?? e?.closest('[data-sasaran]')?.dataset.sasaran;
      }), b);
      expect(kena, `${n} ke ${b}`).toEqual([b, b]);
    }
  }
});
