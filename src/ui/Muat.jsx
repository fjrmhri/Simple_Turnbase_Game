import { useGudang } from '../gudang.js';

const JUMLAH = 24;
/** Garis pucuk rebung yang terisi mengikuti kemajuan pemuatan yang sebenarnya. */
export function Muat() {
  const k = useGudang((s) => s.kemajuan);
  const galat = useGudang((s) => s.galat);
  return (
    <div className="layar muat" role="status" aria-label={`Memuat ${Math.round(k * 100)} persen`}>
      {galat ? (
        <div className="galat"><h2>Gagal memuat</h2><p>{galat.pesan}</p><button type="button" className="bilah-menu utama" onClick={() => window.location.reload()}>Muat ulang</button></div>
      ) : (
        <>
          <h1>Kampar Clash</h1>
          <svg viewBox={`0 0 ${JUMLAH * 20} 26`} aria-hidden="true">
            {Array.from({ length: JUMLAH }, (_, i) => {
              const isi = Math.min(1, Math.max(0, k * JUMLAH - i));
              return <g key={i}><path d={`M${i * 20 + 2} 24h16L${i * 20 + 10} 3z`} fill="none" stroke="#6b5a34" strokeWidth="1.5" /><path d={`M${i * 20 + 2} 24h16L${i * 20 + 10} 3z`} fill="#f0bd55" opacity={isi} /></g>;
            })}
          </svg>
          <p>{Math.round(k * 100)}%</p>
        </>
      )}
    </div>
  );
}
