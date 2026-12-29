// Pengumpul waktu frame untuk ?ukur=1. Hasil dipisah per layar dan tingkat kualitas supaya bisa disalin sekaligus.
import { buatUkurGpu } from './ukurGpu.js';

const persentil = (d, p) => (d.length ? d[Math.min(d.length - 1, Math.floor((p / 100) * d.length))] : 0);
const MAKS = 36000;

function buatUkuran() {
  let renderer = null;
  let gpu = null;
  let ditahan = false;
  let rinci = null; // { nama, hasil: [[nama, ms]] } selama dan sesudah uji rinci
  let kunci = '';
  let lalu = null;
  const data = new Map();
  return {
    aktif: false,
    pasang(r) { renderer = r; },
    pasangGpu(tahap) { gpu = buatUkurGpu(renderer, tahap); },
    /** Menghentikan pencatatan sementara, misalnya selama shader dikompilasi sesudah kualitas berganti. */
    tahan(ya) { ditahan = ya; lalu = null; },
    mulai(bagian) { gpu?.mulai(ditahan ? '' : rinci?.nama ?? bagian); },
    adaGpu: () => !!gpu,
    /** Mengukur waktu GPU seluruh frame selama satu percobaan; tanpa nama berarti selesai. */
    percobaan(nama) {
      if (rinci?.nama) { const [[, ms] = []] = gpu.ringkas(rinci.nama) ?? []; if (ms !== undefined) rinci.hasil.push([rinci.nama, ms]); }
      rinci = { nama: nama ?? null, hasil: rinci?.hasil ?? [] };
      gpu.utuh(!!nama);
    },
    catat(kini, bagian) {
      gpu?.selesai();
      if (ditahan || rinci?.nama) return;
      if (lalu !== null) {
        const ms = kini - lalu;
        if (ms < 1000) {
          kunci = bagian;
          if (!data.has(kunci)) data.set(kunci, { ms: [], panggil: 0, segitiga: 0, mulai: kini });
          const d = data.get(kunci);
          if (d.ms.length < MAKS) d.ms.push(ms);
          const i = renderer.info.render;
          d.panggil = Math.max(d.panggil, i.calls);
          d.segitiga = Math.max(d.segitiga, i.triangles);
          d.akhir = kini;
        }
      }
      lalu = kini;
    },
    ulang() { data.clear(); rinci = null; gpu?.ulang(); lalu = null; },
    teks(g) {
      const d = data.get(kunci);
      if (!d) return 'Mengukur…';
      const u = [...d.ms].sort((a, b) => a - b);
      const i = renderer.info;
      return [`${kunci}`, `frame ${d.ms.length}`, `p50 ${persentil(u, 50).toFixed(1)} ms`, `p95 ${persentil(u, 95).toFixed(1)} ms`, `p99 ${persentil(u, 99).toFixed(1)} ms`, `FPS ${(1000 / Math.max(0.1, persentil(u, 50))).toFixed(0)}`,
        `draw call ${i.render.calls}`, `segitiga ${i.render.triangles.toLocaleString('id')}`, `geometri ${i.memory.geometries}, tekstur ${i.memory.textures}`, `layar ${renderer.domElement.width}x${renderer.domElement.height}`, `kualitas ${g.pengaturan.kualitas}`].join('\n');
    },
    laporan() {
      const gl = renderer.getContext();
      const x = gl.getExtension('WEBGL_debug_renderer_info');
      const kepala = [`Kampar Clash 3D, hasil ukur ${new Date().toISOString()}`, `GPU: ${x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'tidak diketahui'}`, `Browser: ${navigator.userAgent}`, `Kanvas: ${renderer.domElement.width}x${renderer.domElement.height}, DPR ${window.devicePixelRatio}`, '', 'bagian | frame | lama (dtk) | p50 | p95 | p99 | draw call maks | segitiga maks'];
      const baris = [...data].map(([k, d]) => { const u = [...d.ms].sort((a, b) => a - b); return [k, d.ms.length, ((d.akhir - d.mulai) / 1000).toFixed(0), ...[50, 95, 99].map((p) => persentil(u, p).toFixed(1)), d.panggil, d.segitiga].join(' | '); });
      const dasar = rinci?.hasil[0]?.[1];
      const uraian = dasar ? ['', 'uji rinci pada Tinggi: waktu GPU seluruh frame (ms) bila satu hal dimatikan', ...rinci.hasil.map(([n, ms], i) => (i ? `${n}: ${ms.toFixed(1)} (${(ms - dasar).toFixed(1)})` : `${n}: ${ms.toFixed(1)}`))] : [];
      const waktuGpu = [...data.keys()].map((k) => [k, gpu?.ringkas(k)]).filter(([, r]) => r).map(([k, r]) => `${k}: total ${r.reduce((a, [, ms]) => a + ms, 0).toFixed(1)} | ${r.map(([n, ms]) => `${n} ${ms.toFixed(1)}`).join(' | ')}`);
      return [...kepala, ...baris, '', gpu ? 'waktu GPU per tahap (ms, median)' : 'waktu GPU: tidak disediakan browser ini', ...waktuGpu, ...uraian].join('\n');
    },
  };
}
export const ukuran = buatUkuran();
