import { expect, saat, test } from './bantu.js';

// Setiap jurus dimainkan 20 ms demi 20 ms: tokoh tidak boleh melayang diam, badannya harus benar-benar bergerak, bilah tidak menembus pemiliknya, dan semuanya kembali seperti semula.
const JURUS = {
  aruna: [['tebas', 'kepala'], ['tebas', 'sayap'], ['tebas', 'cakar'], ['tebas', 'ekor'], ['tebas', 'inti'], ['zirah', 'sayap'], ['zirah', 'cakar'], ['langit', 'kepala']],
  zabx: [['hantam', 'sayap'], ['hantam', 'cakar'], ['guncang', 'cakar'], ['jaga', null]],
  meer: [['percik', 'sayap'], ['badai', null], ['meteor', 'sayap']],
  khade: [['sinar', 'kepala'], ['pulihkan', null], ['fajar', null]],
};
for (const [nama, daftar] of Object.entries(JURUS)) {
  test(`gerak seluruh jurus ${nama}`, async ({ page }) => {
    for (const [jurus, sasaran] of daftar) {
      await saat(page, `gambar=0&serangan=${jurus}&bingkai=1${sasaran ? `&sasaran=${sasaran}` : ''}`);
      const h = await page.evaluate(([n, s]) => {
        const { dunia, bingkai, waktu, gudang, titikBagian } = window.UJI;
        const o = dunia.tokoh[n];
        const V = o.akar.position.constructor;
        const [rumah, hp] = [o.akar.position.clone(), gudang().tarung.naga.hp];
        const r = { melayang: 0, pinggul: [9, -9], condong: [9, -9], tembus: 0, dekat: null, kakiTembus: 0, rusak: false, lama: 0, selesai: false };
        let jam = waktu.kini();
        let gantung = 0;
        let lalu = o.akar.position.clone();
        for (let k = 1; k < 260; k += 1) {
          jam += 20;
          waktu.bekukan(jam);
          bingkai(0.02, false);
          const p = o.akar.position;
          const pinggul = o.titikTulang('hips').y - p.y;
          const dada = o.titikTulang('head').sub(o.titikTulang('hips')).applyAxisAngle(new V(0, 1, 0), -o.akar.rotation.y);
          const condong = Math.atan2(dada.z, dada.y);
          if (!Number.isFinite(pinggul + condong)) r.rusak = true;
          r.pinggul = [Math.min(r.pinggul[0], pinggul), Math.max(r.pinggul[1], pinggul)];
          if (!o.lentur.berputar) r.condong = [Math.min(r.condong[0], condong), Math.max(r.condong[1], condong)];
          // melayang: di udara tetapi hampir tidak berpindah; henti pukulan ikut terhitung
          const laju = p.distanceTo(lalu) / 0.02;
          gantung = p.y > 0.4 && laju < 0.6 ? gantung + 20 : 0;
          r.melayang = Math.max(r.melayang, gantung);
          lalu = p.clone();
          if (p.y < 0.05) for (const q of ['footr', 'footl']) r.kakiTembus = Math.max(r.kakiTembus, 0.1 - o.titikTulang(q).y);
          if (o.senjata.r) r.tembus = Math.max(r.tembus, o.bilahMenembus('r'));
          if (r.dekat === null && gudang().tarung.naga.hp < hp && s) r.dekat = Math.min(...['r', 'l'].filter((x) => o.senjata[x]).map((x) => o.titikSenjata(x, 'ujung').distanceTo(titikBagian(s))));
          r.lama = k * 20;
          if (k > 20 && gudang().tahap === 'pilihAksi') { r.selesai = true; break; }
        }
        // sisa gerak mendarat boleh berjalan sesudah giliran berganti, lalu harus habis
        for (let k = 0; k < 40; k += 1) { jam += 20; waktu.bekukan(jam); bingkai(0.02, false); }
        r.sisa = Object.values(o.lentur.kini).flat().reduce((a, x) => a + Math.abs(x), 0);
        r.jauh = Math.hypot(o.akar.position.x - rumah.x, o.akar.position.y - rumah.y, o.akar.position.z - rumah.z);
        return r;
      }, [nama, sasaran]);
      const naik = h.pinggul[1] - h.pinggul[0];
      const ayun = h.condong[1] - h.condong[0];
      const ket = `${jurus}${sasaran ? ` ke ${sasaran}` : ''}`;
      console.log(`${ket}: melayang ${h.melayang} ms, pinggul ${naik.toFixed(2)}, condong ${((ayun * 180) / Math.PI).toFixed(0)} derajat, bilah menembus ${h.tembus.toFixed(3)}, ujung senjata ke sasaran ${h.dekat?.toFixed(2) ?? '-'}, selesai ${h.lama} ms`);
      expect.soft(h.rusak, ket).toBe(false);
      // badai: Meer memang terangkat dan terapung selama pusaran
      if (jurus !== 'badai') expect.soft(h.melayang, ket).toBeLessThanOrEqual(200);
      expect.soft(h.tembus, ket).toBeLessThanOrEqual(0.03);
      expect.soft(naik, ket).toBeGreaterThan(0.1);
      expect.soft(ayun, ket).toBeGreaterThan(0.3);
      expect.soft(h.kakiTembus, ket).toBeLessThanOrEqual(0.12);
      expect.soft(h.sisa, ket).toBeLessThan(0.02);
      expect.soft(h.jauh, ket).toBeLessThan(0.05);
    }
  });
}
