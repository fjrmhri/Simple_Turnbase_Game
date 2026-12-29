import { useId } from 'react';

/** Deret segitiga pucuk rebung: meter Break dan Energi. */
export function Pucuk({ jumlah, isi, lebar, tinggi, warna = '#f0bd55', dasar = 'rgba(11,20,32,.8)', kelas = '' }) {
  return (
    <svg className={`pucuk ${kelas}`} viewBox={`0 0 ${jumlah * lebar} ${tinggi}`} style={{ width: `${(jumlah * lebar) / 16}rem`, height: `${tinggi / 16}rem` }} aria-hidden="true">
      {Array.from({ length: jumlah }, (_, i) => {
        const x = i * lebar;
        const penuh = Math.min(1, Math.max(0, isi - i));
        return (
          <g key={i}>
            <path d={`M${x + 1} 0h${lebar - 2}L${x + lebar / 2} ${tinggi}z`} fill={penuh >= 1 ? warna : dasar} stroke={warna} strokeWidth="1.4" />
            {penuh > 0 && penuh < 1 && <path d={`M${x + 1} 0h${lebar - 2}L${x + lebar / 2} ${tinggi}z`} fill={warna} opacity={0.25 + 0.6 * penuh} />}
          </g>
        );
      })}
    </svg>
  );
}

/** Segitiga penanda bagian: isinya menurun mengikuti sisa HP. */
export function Segitiga({ isi, warna, ukuran = 26 }) {
  const id = useId();
  return (
    <svg viewBox="0 0 26 26" style={{ width: `${ukuran / 16}rem`, height: `${ukuran / 16}rem` }} aria-hidden="true">
      <path d="M13 1 25 24H1z" fill="#0b1420" stroke={warna} strokeWidth="2" />
      <clipPath id={id}><rect x="0" y={24 - isi * 23} width="26" height="26" /></clipPath>
      <path d="M13 1 25 24H1z" fill={warna} clipPath={`url(#${id})`} />
    </svg>
  );
}

export const Bidik = ({ warna }) => (
  <svg className="bidik" viewBox="0 0 118 104" fill="none" stroke={warna} strokeWidth="5" aria-hidden="true">
    <path d="M59 6 42 36M59 6l17 30M8 98l16-30M8 98h34M110 98 94 68M110 98H76" />
    <path d="M59 50l11 19H48z" fill={warna} />
  </svg>
);

export function IkonMeer({ jenis, warna, ukuran }) {
  const isi = {
    percik: <path d="M25 2C30 14 42 20 42 33a17 15 0 0 1-34 0C8 24 16 22 17 12c4 3 5 7 5 10 4-5 5-12 3-20z" fill={warna} />,
    badai: <g fill="none" stroke={warna} strokeWidth="6" strokeLinecap="round"><path d="M10 10h30M14 21h22M19 32h13M23 43h5" /><path d="M40 10c6 4 2 10-4 11M36 21c5 4 1 9-4 11" strokeWidth="4" /></g>,
    meteor: <g fill={warna}><circle cx="17" cy="33" r="12" /><path d="M24 20 45 3 33 27zM16 17 29 2l-5 18z" /></g>,
    oper: <path d="M4 25h34M26 12l14 13-14 13" stroke={warna} strokeWidth="7" fill="none" />,
  }[jenis];
  return <svg width={ukuran} viewBox="0 0 50 50" fill="none" aria-hidden="true">{isi}</svg>;
}
