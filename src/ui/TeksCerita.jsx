import { alurCerita } from '../cerita/alurCerita.js';
import { useGudang } from '../gudang.js';

/** Bilah hitam atas 9% dan bawah 15%; teks selalu berada di dalam bilah bawah. */
export function TeksCerita() {
  const bilah = useGudang((s) => s.bilah);
  const teks = useGudang((s) => s.teks);
  const layar = useGudang((s) => s.layar);
  if (!bilah) return null;
  return (
    <div className="cerita">
      <div className="bilah-atas" />
      <div className="bilah-bawah" aria-live="polite">
        {teks && <p key={teks.isi}>{teks.oleh && <b>{teks.oleh}</b>}{teks.isi}</p>}
      </div>
      {layar === 'cerita' && <button type="button" className="lewati" onClick={(e) => { e.stopPropagation(); alurCerita.lewati(); }}>Lewati <kbd>Esc</kbd></button>}
    </div>
  );
}
