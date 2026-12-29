import { useEffect, useRef, useState } from 'react';
import { alurCerita } from '../cerita/alurCerita.js';
import { ukuran } from '../ukur.js';
import { gudang, useGudang } from '../gudang.js';

/** Panel ?ukur=1: p50, p95, p99 waktu frame, draw call, segitiga, dan tombol salin hasil. */
export function PanelUkur() {
  const el = useRef(null);
  const kualitas = useGudang((s) => s.pengaturan.kualitas);
  const [pesan, setPesan] = useState('Salin hasil');
  useEffect(() => {
    const i = setInterval(() => { if (el.current) el.current.textContent = ukuran.teks(gudang(), alurCerita.adegan); }, 500);
    return () => clearInterval(i);
  }, []);
  const salin = async (e) => {
    e.stopPropagation();
    const isi = ukuran.laporan();
    try { await navigator.clipboard.writeText(isi); setPesan('Tersalin'); } catch { console.log(isi); setPesan('Lihat konsol'); }
    setTimeout(() => setPesan('Salin hasil'), 1600);
  };
  return (
    <aside className="ukur" onClick={(e) => e.stopPropagation()}>
      <pre ref={el}>Mengukur…</pre>
      <div>
        {['rendah', 'sedang', 'tinggi', 'megah'].map((k) => <button type="button" key={k} className={k === kualitas ? 'on' : ''} onClick={() => { gudang().atur({ kualitas: k }); ukuran.ulang(); }}>{k}</button>)}
        <button type="button" onClick={() => ukuran.ulang()}>Ulang</button>
        <button type="button" onClick={salin}>{pesan}</button>
      </div>
    </aside>
  );
}
