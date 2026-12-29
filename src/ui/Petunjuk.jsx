import { useGudang } from '../gudang.js';

const TOMBOL = {
  serang: [['1–4', 'pilih'], ['↑ ↓', 'sorot'], ['Enter', 'pakai']],
  sasaran: [['← →', 'ganti sasaran'], ['Enter', 'serang'], ['Esc', 'batal']],
  tangkis: [['Klik kiri / Spasi', 'tangkis'], ['Klik kanan / Q', 'hindar']],
  oper: [['1–3', 'pakai lagi'], ['4', 'oper giliran']],
};

/** Satu petunjuk pada satu waktu, hilang begitu tindakannya dilakukan. */
export function Petunjuk() {
  const p = useGudang((s) => s.petunjuk);
  const tahap = useGudang((s) => s.tahap);
  const layar = useGudang((s) => s.layar);
  if (layar !== 'tarung') return null;
  if (p) {
    return (
      <div className="petunjuk" key={p.kunci} role="status">
        <p>{p.isi}</p>
        <div>{TOMBOL[p.kunci].map(([k, n]) => <span key={k}><kbd>{k}</kbd>{n}</span>)}</div>
      </div>
    );
  }
  if (tahap === 'pilihSasaran') return <div className="petunjuk ringkas"><div>{TOMBOL.sasaran.map(([k, n]) => <span key={k}><kbd>{k}</kbd>{n}</span>)}</div></div>;
  if (tahap === 'seranganNaga') return <div className="petunjuk ringkas"><div>{TOMBOL.tangkis.map(([k, n]) => <span key={k}><kbd>{k}</kbd>{n}</span>)}</div></div>;
  return null;
}
