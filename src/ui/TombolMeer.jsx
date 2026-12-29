import { IkonMeer } from './ikon.jsx';

/** Bola sihir yang mengitari tongkat. */
export const TATA_MEER = [0.74, 0.25, -0.24, -0.64].map((t) => ({ x: 1.0 + Math.cos(t) * 1.12, y: 1.76 + Math.sin(t) * 1.12 * 0.86, putar: [0, -0.32, 0], z: [0.1, 0.16] }));
export function TombolMeer({ nomor, id, nama, biaya, alasan, terpilih, warna }) {
  return (
    <>
      <span className="o"><IkonMeer jenis={id} ukuran={terpilih ? 84 : 58} warna={terpilih ? '#1b0f36' : warna} /></span>
      <kbd>{nomor}</kbd>
      <span className="t">{nama} <small>{alasan ?? biaya}</small></span>
    </>
  );
}
