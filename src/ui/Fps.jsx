import { useEffect, useRef } from 'react';
import { useGudang } from '../gudang.js';

const JENDELA = 500;
/** Pengukur FPS: rata-rata setengah detik terakhir, ditulis langsung ke elemen tanpa melewati React. */
export function Fps() {
  const el = useRef(null);
  const nyala = useGudang((s) => s.pengaturan.fps);
  const layar = useGudang((s) => s.layar);
  useEffect(() => {
    if (!nyala) return undefined;
    let id = 0;
    let mulai = performance.now();
    let n = 0;
    let lalu = mulai;
    let terlama = 0;
    const tik = (t) => {
      n += 1;
      terlama = Math.max(terlama, t - lalu);
      lalu = t;
      if (t - mulai >= JENDELA) {
        const fps = Math.round((n * 1000) / (t - mulai));
        if (el.current) { el.current.textContent = `${fps} FPS`; el.current.dataset.mutu = fps >= 50 ? 'lancar' : fps >= 30 ? 'cukup' : 'berat'; el.current.title = `Frame terlama ${terlama.toFixed(0)} ms`; }
        mulai = t; n = 0; terlama = 0;
      }
      id = requestAnimationFrame(tik);
    };
    id = requestAnimationFrame(tik);
    return () => cancelAnimationFrame(id);
  }, [nyala]);
  return nyala ? <div ref={el} className={`fps${layar === 'tarung' ? '' : ' pojok'}`} aria-hidden="true">… FPS</div> : null;
}
