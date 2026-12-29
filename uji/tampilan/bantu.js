import { test as dasar, expect } from 'playwright/test';

const ABAI = /THREE\.Clock|GPU stall|Automatic fallback|toNonIndexed/;
/** Setiap uji gagal bila ada galat di konsol, kecuali uji itu sendiri yang mengosongkan daftar `galat`. */
export const test = dasar.extend({
  galat: [async ({ page }, pakai) => {
    const galat = [];
    page.on('pageerror', (e) => galat.push(String(e.stack ?? e)));
    page.on('console', (m) => { if (m.type() === 'error' && !ABAI.test(m.text())) galat.push(m.text()); });
    await pakai(galat);
    expect(galat, 'galat di konsol').toEqual([]);
  }, { auto: true }],
});
export { expect };

export const buka = (page, kueri = '') => page.goto(`./?gambar=0${kueri ? `&${kueri}` : ''}`);
export const tungguSiap = (page) => page.waitForFunction('window.SIAP===1', null, { timeout: 60000 });
/** Membuka keadaan beku; halaman yang sama dipakai ulang untuk saat berikutnya. */
export async function saat(page, kueri) {
  if (await page.evaluate(() => !!window.UJI?.saat).catch(() => false)) await page.evaluate((q) => window.UJI.saat(q), kueri);
  else { await page.goto(`./?${kueri}`); await tungguSiap(page); }
}
export const tungguLayar = (page, layar, lama = 60000) => page.waitForFunction((l) => window.UJI?.gudang().layar === l, layar, { timeout: lama });

const baca = (page) => page.evaluate(() => {
  const g = window.UJI.gudang();
  const s = window.UJI.tarung.serangan;
  const t = g.tarung;
  return { layar: g.layar, menu: g.menu, tahap: g.tahap, sorot: g.sorot, giliran: t?.giliran, ekstra: t?.ekstra, tokoh: t?.tokoh, naga: t?.naga, fase: t?.fase, kini: window.UJI.waktu.kini(), serangan: s && { isyarat: s.isyarat, K: s.K } };
});
const LEMAH = { meer: 'sayap', aruna: 'ekor', khade: 'kepala', zabx: 'cakar' };

/** Nomor tombol yang dipilih pemain uji. */
function pilihNomor(s) {
  const t = s.tokoh[s.giliran];
  if (t.bungkam) return 1;
  if (s.giliran === 'khade') {
    const hidup = Object.values(s.tokoh);
    if (t.energi >= 4 && hidup.some((x) => x.hp <= 0)) return 3;
    if (t.energi >= 2 && hidup.some((x) => x.hp > 0 && x.hp < 70)) return 2;
    return 1;
  }
  if (t.energi >= 4) return 3;
  return 1;
}

/** Memainkan pertarungan hanya dengan keyboard atau hanya dengan mouse sampai layar berganti. */
export async function mainkan(page, { cara, cepat = 1, tangkis = true, batas = 600 }) {
  const papan = cara === 'keyboard';
  const klikEl = async (pilih) => {
    const k = await page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, pilih);
    if (k) await page.mouse.click(...k);
  };
  let terakhir = null;
  const catatan = { aksi: 0, serangan: 0, fase: new Set() };
  for (let i = 0; i < batas * 20; i += 1) {
    const s = await baca(page);
    if (s.layar !== 'tarung') return catatan;
    catatan.fase.add(s.fase);
    if (s.tahap === 'pilihAksi') {
      const n = pilihNomor(s);
      if (papan) await page.keyboard.press(String(n)); else await klikEl(`.p[data-nomor="${n}"]`);
      catatan.aksi += 1;
      await page.waitForTimeout(40);
    } else if (s.tahap === 'pilihSasaran') {
      if (papan) await page.keyboard.press('Enter'); else {
        const b = LEMAH[s.giliran];
        const rekan = await page.evaluate(() => window.UJI.gudang().pilihan?.jenis === 'rekan' && window.UJI.gudang().pilihan.sorot);
        await klikEl(`.daftar-sasaran [data-sasaran="${rekan || (s.naga.bagian[b] > 0 ? b : 'inti')}"]`);
      }
      await page.waitForTimeout(40);
    } else if (s.serangan && s.serangan.isyarat !== terakhir) {
      terakhir = s.serangan.isyarat;
      catatan.serangan += 1;
      if (tangkis) {
        for (const k of s.serangan.K) {
          // menunggu pada jam permainan, bukan jam nyata, karena tangkisan sebelumnya memperlambat gim sebentar
          await page.evaluate((t) => new Promise((r) => { const f = () => (window.UJI.waktu.kini() >= t ? r() : setTimeout(f, 1)); f(); }), s.serangan.isyarat + k * 1000 - 45 - 4 * cepat);
          if (papan) await page.keyboard.press(' '); else await page.mouse.click(640, 640);
        }
      }
    } else {
      // jurus yang sudah pernah dilihat dipercepat
      if (s.tahap === 'mainkan') { if (papan) await page.keyboard.press(' '); else await page.mouse.click(640, 640); }
      await page.waitForTimeout(60);
    }
  }
  throw new Error('pertarungan tidak selesai');
}
