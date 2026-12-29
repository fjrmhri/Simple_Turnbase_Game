import { cobaLagi, keJudul } from '../alur.js';
import { useGudang } from '../gudang.js';
import { Tombol, panahMenu } from './Tombol.jsx';

export const tulisWaktu = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;

export function Hasil() {
  const h = useGudang((s) => s.hasil);
  if (!h) return null;
  const baris = [['Waktu', tulisWaktu(h.waktu)], ['Tangkisan sempurna', `${h.tangkisan} dari ${h.pukulan}`], ['Bagian dihancurkan', `${h.hancur} dari 4`], ['Saudara yang berdiri', `${h.berdiri} dari 4`]];
  return (
    <div className="layar hasil">
      <section aria-label="Hasil pertarungan">
        <h1>Kampar kembali terang</h1>
        <table><tbody>{baris.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody></table>
        <nav onKeyDown={panahMenu}><Tombol utama autoFocus onClick={cobaLagi}>Main lagi</Tombol><Tombol onClick={keJudul}>Layar judul</Tombol></nav>
      </section>
    </div>
  );
}
