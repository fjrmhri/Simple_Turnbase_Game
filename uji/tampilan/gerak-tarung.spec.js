import { expect, saat, test } from './bantu.js';

// serangan naga dan giliran: telapak, wajah, genggaman, dan bilah pada keadaan diam dan siaga
const SAAT = ['semburan', 'cakaran', 'gelombang', 'sapuan', 'auman'];
for (const id of SAAT) {
  test(`telapak naga dan wajah tokoh selama ${id}`, async ({ page }) => {
    await saat(page, `gambar=0&serangan=${id}&bingkai=1&tahan=tangkis`);
    const h = await page.evaluate(() => {
      const { dunia, tarung, bingkai, waktu } = window.UJI;
      const T = dunia.naga.akar.position.constructor;
      const r = { telapak: 0, kepala: 0, genggam: 0, tembus: 0, siapa: '' };
      const tapak = {};
      let jam = waktu.kini();
      for (let k = 0; k < 150; k += 1) {
        jam += 20;
        waktu.bekukan(jam);
        bingkai(0.02, false);
        const q = dunia.naga.gerak.poseBadan();
        for (const [kaki, g] of Object.entries(dunia.naga.gerak.tapak)) {
          const angkat = Math.abs({ dki: Math.abs(q.cakiY) + Math.abs(q.cakiZ), dka: Math.abs(q.cakaY) + Math.abs(q.cakaZ) }[kaki] ?? 0) > 1e-3;
          if (!g.menapak || angkat) { delete tapak[kaki]; continue; }
          const p = dunia.naga.titik(`telapak${kaki}`, new T());
          if (tapak[kaki]) r.telapak = Math.max(r.telapak, Math.hypot(p.x - tapak[kaki].x, p.z - tapak[kaki].z)); else tapak[kaki] = p.clone();
        }
        for (const [n, o] of Object.entries(dunia.tokoh)) {
          r.kepala = Math.max(r.kepala, (Math.abs(o.sudutKepala) * 180) / Math.PI);
          if (!o.kelompok) continue;
          for (const s of ['r', 'l']) if (o.senjata[s] && o.genggam[s] >= 0.97) r.genggam = Math.max(r.genggam, o.jarakGenggam(s));
          if (o.senjata.r && o.genggam.r >= 0.97) { const d = o.bilahMenembus('r'); if (d > r.tembus) { r.tembus = d; r.siapa = `${n} ${k * 20} ms`; } }
        }
        if (!tarung.serangan && k > 60 && window.UJI.gudang().tahap === 'pilihAksi') break;
      }
      return r;
    });
    console.log(`${id}: telapak ${h.telapak.toFixed(4)}, kepala ${h.kepala.toFixed(1)}, genggam ${h.genggam.toFixed(4)}, bilah menembus ${h.tembus.toFixed(3)} ${h.siapa}`);
    expect(h.telapak).toBeLessThanOrEqual(0.05);
    expect(h.kepala).toBeLessThanOrEqual(63);
    expect(h.genggam).toBeLessThanOrEqual(0.03);
    expect(h.tembus, h.siapa).toBeLessThanOrEqual(0.02);
  });
}
