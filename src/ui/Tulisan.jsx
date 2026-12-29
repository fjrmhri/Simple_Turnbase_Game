import { useGudang } from '../gudang.js';

/** Umpan balik singkat: Tangkis!, Break, bagian hancur, fase, dan kalimat tokoh. */
export function Tulisan() {
  const t = useGudang((s) => s.tulisan);
  const k = useGudang((s) => s.kalimat);
  return (
    <>
      {t && <div key={t.k} className={`tulisan ${t.jenis}`} style={{ '--w': t.warna ?? undefined, '--x': t.x ? `${t.x}%` : undefined, '--y': t.y ? `${t.y}%` : undefined }} role="status"><b>{t.isi}</b>{t.anak && <span>{t.anak}</span>}</div>}
      {k && <div key={k.k} className="kalimat" role="status"><b>{k.oleh}</b><span>{k.isi}</span></div>}
    </>
  );
}
