import { IkonMeer } from './ikon.jsx';

/** Bola sihir yang mengitari tongkat. */
export function TombolMeer({ nomor, id, nama, biaya, alasan, terpilih, warna }) {
  return (
    <>
      <span className="o"><IkonMeer jenis={id} ukuran={46} warna={terpilih ? '#1b0f36' : warna} /></span>
      <kbd>{nomor}</kbd>
      <span className="t">{nama}</span><small>{alasan ?? biaya}</small>
    </>
  );
}
