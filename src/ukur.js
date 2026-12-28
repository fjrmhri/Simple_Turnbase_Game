// Pengumpul waktu frame untuk ?ukur=1. Hasil dipisah per layar dan tingkat kualitas supaya bisa disalin sekaligus.
const persentil = (d, p) => (d.length ? d[Math.min(d.length - 1, Math.floor((p / 100) * d.length))] : 0);
const MAKS = 36000;

function buatUkuran() {
  let renderer = null;
  let kunci = '';
  let lalu = null;
  const data = new Map();
  let jendela = [];
  return {
    aktif: false,
    pasang(r) { renderer = r; },
    catat(kini, bagian) {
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
          jendela.push([kini, ms]);
          while (jendela.length && kini - jendela[0][0] > 5000) jendela.shift();
        }
      }
      lalu = kini;
    },
    /** p95 lima detik terakhir, dipakai penurunan otomatis bila diaktifkan. */
    p95Jendela: () => persentil(jendela.map((x) => x[1]).sort((a, b) => a - b), 95),
    ulang() { data.clear(); jendela = []; lalu = null; },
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
      return [...kepala, ...baris].join('\n');
    },
  };
}
export const ukuran = buatUkuran();
