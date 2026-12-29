import { expect, test } from 'vitest';
import { buatUkurGpu } from '../src/ukurGpu.js';

// GL tiruan: tiap kueri selesai seketika dan lamanya sama dengan jumlah kerja yang dicatat selama kueri itu berjalan
function tiruan() {
  let kini = null;
  const kerja = (ms) => { if (kini) kini.ns += ms * 1e6; };
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    getExtension: () => ({ TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 }), getParameter: () => false,
    createQuery: () => ({ ns: 0 }), deleteQuery: () => {},
    beginQuery: (_, q) => { if (kini) throw new Error('kueri bertumpuk'); kini = q; },
    endQuery: () => { if (!kini) throw new Error('tidak ada kueri'); kini = null; },
    getQueryParameter: (q, apa) => (apa === 1 ? true : q.ns),
  };
  const shadowMap = { autoUpdate: true, needsUpdate: false, render: (l) => kerja(l.some((x) => x.isPointLight) ? 5 : 2) };
  return { renderer: { getContext: () => gl, shadowMap }, kerja };
}
test('waktu GPU dipisah per tahap tanpa kueri bertumpuk', () => {
  const { renderer, kerja } = tiruan();
  const benda = { render: () => { renderer.shadowMap.render([{ isPointLight: true }, {}]); kerja(7); } };
  const akhir = { render: () => kerja(3) };
  const g = buatUkurGpu(renderer, [['benda', benda], ['akhir', akhir]]);
  for (let i = 0; i < 30; i += 1) { g.mulai('rendah'); benda.render(); akhir.render(); g.selesai(); }
  expect(Object.fromEntries(g.ringkas('rendah'))).toEqual({ benda: 7, 'bayangan bulan': 2, 'bayangan api': 5, akhir: 3 });
  g.ulang();
  g.mulai(''); benda.render(); g.selesai();
  expect(g.ringkas('rendah')).toBe(null);
});
test('mode utuh memakai satu kueri untuk seluruh frame', () => {
  const { renderer, kerja } = tiruan();
  const benda = { render: () => { renderer.shadowMap.render([{ isPointLight: true }, {}]); kerja(7); } };
  const g = buatUkurGpu(renderer, [['benda', benda]]);
  g.utuh(true);
  for (let i = 0; i < 10; i += 1) { g.mulai('naga'); benda.render(); g.selesai(); }
  expect(g.ringkas('naga')).toEqual([['utuh', 14]]);
});
