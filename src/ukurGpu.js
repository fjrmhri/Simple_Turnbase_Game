// Waktu GPU tiap tahap gambar lewat EXT_disjoint_timer_query_webgl2. Dipakai hanya pada ?ukur=1.
const SELANG = 6; // satu dari enam frame, supaya pengukuran tidak ikut membebani
const MAKS = 400;

export function buatUkurGpu(renderer, tahap) {
  const gl = renderer.getContext();
  const x = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!x) return null;
  const tunggu = [];
  const data = new Map();
  let kunci = '';
  let berjalan = false;
  let bingkaiKe = 0;
  let mengukur = false;
  let utuh = false; // satu kueri untuk seluruh frame, tanpa pembagian tahap
  const tutup = () => { if (berjalan) { gl.endQuery(x.TIME_ELAPSED_EXT); berjalan = false; } };
  const buka = (nama) => {
    tutup();
    const q = gl.createQuery();
    gl.beginQuery(x.TIME_ELAPSED_EXT, q);
    berjalan = true;
    tunggu.push({ q, nama, kunci, bingkai: bingkaiKe });
  };
  const tanda = (nama) => { if (mengukur && !utuh) buka(nama); };
  const panen = () => {
    if (gl.getParameter(x.GPU_DISJOINT_EXT)) { for (const t of tunggu) gl.deleteQuery(t.q); tunggu.length = 0; return; }
    while (tunggu.length && gl.getQueryParameter(tunggu[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const t = tunggu.shift();
      const ms = gl.getQueryParameter(t.q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(t.q);
      if (!data.has(t.kunci)) data.set(t.kunci, new Map());
      const d = data.get(t.kunci);
      if (!d.has(t.nama)) d.set(t.nama, new Map());
      const b = d.get(t.nama);
      if (b.size < MAKS) b.set(t.bingkai, (b.get(t.bingkai) ?? 0) + ms);
    }
  };
  for (const [nama, p] of tahap) {
    const asli = p.render.bind(p);
    p.render = (...a) => { tanda(nama); asli(...a); };
  }
  const peta = renderer.shadowMap;
  const bayang = peta.render.bind(peta);
  // lampu api dipisah dari bulan karena digambar ke enam arah; hasil gambarnya sama
  peta.render = (l, s, c) => {
    if (!mengukur || (!peta.autoUpdate && !peta.needsUpdate)) { bayang(l, s, c); return; }
    const api = l.filter((k) => k.isPointLight);
    const arah = l.filter((k) => !k.isPointLight);
    if (arah.length) { tanda('bayangan bulan'); bayang(arah, s, c); }
    if (api.length) { tanda('bayangan api'); bayang(api, s, c); }
    tanda('benda');
  };
  return {
    utuh(ya) { utuh = ya; },
    mulai(k) { bingkaiKe += 1; kunci = k; mengukur = !!k && bingkaiKe % (utuh ? 2 : SELANG) === 0; if (mengukur && utuh) buka('utuh'); },
    selesai() { tutup(); mengukur = false; if (tunggu.length) panen(); },
    ulang() { data.clear(); },
    /** Median waktu tiap tahap dalam milidetik untuk satu kunci. */
    ringkas(k) {
      const d = data.get(k);
      if (!d) return null;
      return [...d].map(([nama, b]) => { const u = [...b.values()].sort((p, q) => p - q); return [nama, u[u.length >> 1]]; });
    },
  };
}
