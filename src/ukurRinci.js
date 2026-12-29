import { dunia } from './adegan/dunia.js';
import { scene } from './adegan/panggung.js';
import { partikel, pasca } from './adegan/putaran.js';

/** Golongan satu benda, supaya pengukuran bisa mematikan satu jenis saja. */
function golongan(o) {
  const m = [o.material].flat()[0];
  if (m.isMeshBasicMaterial && m.side === 1) return 'garis tepi';
  for (let q = o; q; q = q.parent) {
    if (q === dunia.naga?.akar) return 'naga';
    if (q.name === 'motif') return 'cincin lantai';
    if (q.name === 'awan' || q === dunia.langit?.akar) return 'langit dan awan';
    if (q === partikel.akar) return 'partikel';
    if (Object.values(dunia.tokoh).some((t) => t.akar === q)) return 'tokoh';
  }
  return String(m.customProgramCacheKey()).includes('daun') ? 'tumbuhan' : 'bangunan dan lantai';
}

/** Daftar percobaan: tiap `matikan` mengembalikan fungsi pemulih. Benda disembunyikan lewat lapisan supaya geraknya tetap dihitung. */
export function daftarRinci(renderer) {
  const kelompok = new Map();
  scene.traverseVisible((o) => {
    if (!o.material) return;
    const k = golongan(o);
    if (!kelompok.has(k)) kelompok.set(k, []);
    kelompok.get(k).push(o);
  });
  const lewat = Object.fromEntries(pasca.tahap);
  const matikanLewat = (...n) => () => { const nyala = n.filter((k) => lewat[k].enabled); for (const k of nyala) lewat[k].enabled = false; return () => { for (const k of nyala) lewat[k].enabled = true; }; };
  return [
    ['tanpa apa pun yang dimatikan', () => () => {}],
    ...[...kelompok].map(([nama, isi]) => [nama, () => { const lama = isi.map((o) => o.layers.mask); for (const o of isi) o.layers.mask = 0; return () => isi.forEach((o, i) => { o.layers.mask = lama[i]; }); }]),
    ['bayangan', () => { renderer.shadowMap.autoUpdate = false; return () => { renderer.shadowMap.autoUpdate = true; }; }],
    ['ssao', matikanLewat('normal', 'ssao')],
    ['bloom dan warna akhir', matikanLewat('akhir')],
    ['separuh resolusi', () => {
      const r = renderer.getPixelRatio();
      const ukur = (p) => { renderer.setPixelRatio(p); pasca.ukur(window.innerWidth, window.innerHeight); };
      ukur(r / 2);
      return () => ukur(r);
    }],
    ['tanpa apa pun yang dimatikan (ulang)', () => () => {}],
  ];
}
