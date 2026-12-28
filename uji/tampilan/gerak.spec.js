import { expect, test } from './bantu.js';

const DURASI = [9, 8, 10, 9, 11, 9, 9, 10];

/**
 * Setiap adegan dilangkahkan tanpa merender, 40 langkah per detik, sambil mencatat tulang, telapak naga, tangan, dan kepala.
 */
async function periksaAdegan(page, no) {
  await page.goto(`./?gambar=0&adegan=${no}&bingkai=0`);
  await page.waitForFunction('window.SIAP===1', null, { timeout: 60000 });
  return page.evaluate(async ([adegan, lama]) => {
    const { dunia, bingkai } = window.UJI;
    const h = { diam: [], kepala: 0, telapak: 0, genggam: 0, tembus: 0 };
    const hidup = () => [...Object.entries(dunia.tokoh), ...dunia.warga.map((w, i) => [`warga${i}`, w])].filter(([, o]) => o.akar.visible);
    const T = Object.values(dunia.tokoh)[0].akar.position.constructor;
    const sampel = new Map();
    const catat = (n, titik, t) => {
      const s = sampel.get(n) ?? sampel.set(n, []).get(n);
      s.push({ t, titik });
      // diam total 0,5 detik: tidak satu pun titik bergeser lebih dari 0,4 mm di antara tiga sampel berurutan
      if (s.length < 3) return;
      const [a, b, c] = s.slice(-3);
      if (c.t - a.t > 0.51) return;
      const beda = (p, q) => Math.max(...p.titik.map((v, i) => v.distanceTo(q.titik[i])));
      if (Math.max(beda(a, b), beda(b, c), beda(a, c)) < 0.0004) h.diam.push(`${n} ${a.t.toFixed(2)}`);
    };
    const TULANG = ['hips', 'chest', 'head', 'handr', 'handl', 'footr', 'footl'];
    const tapak = {};
    const n = Math.round(lama * 40);
    await window.UJI.mulaiAdegan(adegan);
    for (let k = 1; k <= n; k += 1) {
      const t = k / 40;
      window.UJI.keAdegan(t, 1 / 40);
      if (dunia.naga.akar.visible && dunia.naga.gerak.tapak) {
        for (const [kaki, g] of Object.entries(dunia.naga.gerak.tapak)) {
          const q = dunia.naga.gerak.poseBadan();
          const angkat = Math.abs({ dki: q.cakiY + q.cakiZ + q.cakiX, dka: q.cakaY + q.cakaZ + q.cakaX }[kaki] ?? 0) > 1e-3 || q.tegak > 0.1;
          if (!g.menapak || angkat || q.terbang > 0) { delete tapak[kaki]; continue; }
          const p = dunia.naga.titik(`telapak${kaki}`, new T());
          if (tapak[kaki]) h.telapak = Math.max(h.telapak, Math.hypot(p.x - tapak[kaki].x, p.z - tapak[kaki].z)); else tapak[kaki] = p.clone();
        }
      }
      for (const [nama, o] of hidup()) {
        h.kepala = Math.max(h.kepala, (Math.abs(o.sudutKepala) * 180) / Math.PI);
        if (!dunia.tokoh[nama] || o.punggung || !o.kelompok) continue;
        for (const s of ['r', 'l']) {
          if (!o.senjata[s] || o.genggam[s] < 0.97) continue;
          h.genggam = Math.max(h.genggam, o.jarakGenggam(s));
          if (s === 'r' && t > 0.5) { const d = o.bilahMenembus(s); if (d > h.tembus) { h.tembus = d; h.siapa = `${nama} ${t}`; } }
        }
      }
      if (k % 10 === 0) {
        for (const [nama, o] of hidup()) catat(nama, TULANG.filter((b) => o.tulang[b]).map((b) => o.titikTulang(b, new T())), t);
        if (dunia.naga.akar.visible) catat('naga', ['kepala', 'rahang', 'p0', 'p6', 'p12', 'hastaki'].map((b) => dunia.naga.titik(b, new T())), t);
        catat('kamera', [window.UJI.kamera.position.clone(), new T(0, 0, -8).applyMatrix4(window.UJI.kamera.matrixWorld)], t);
      }
    }
    bingkai(0, false);
    return h;
  }, [no, DURASI[no - 1]]);
}

for (let no = 1; no <= 8; no += 1) {
  test(`gerak, telapak, genggaman, dan wajah pada adegan ${no}`, async ({ page }) => {
    const h = await periksaAdegan(page, no);
    console.log(`adegan ${no}: kepala ${h.kepala.toFixed(1)} derajat, telapak ${h.telapak.toFixed(4)}, genggam ${h.genggam.toFixed(4)}, bilah menembus ${h.tembus.toFixed(3)} ${h.siapa ?? ''}, diam ${h.diam.length}`);
    expect(h.diam).toEqual([]);
    expect(h.kepala).toBeLessThanOrEqual(63);
    expect(h.telapak).toBeLessThanOrEqual(0.05);
    expect(h.genggam).toBeLessThanOrEqual(0.03);
    expect(h.tembus, h.siapa).toBeLessThanOrEqual(0.02);
  });
}
