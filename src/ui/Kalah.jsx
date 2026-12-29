import { cobaLagi, keJudul } from '../alur.js';
import { DATA } from '../tempur/data.js';
import { useGudang } from '../gudang.js';
import { Tombol, panahMenu } from './Tombol.jsx';

export function Kalah() {
  const h = useGudang((s) => s.hasil);
  const siap = useGudang((s) => s.siapPanel);
  if (!siap || !h) return null;
  const sisa = Math.ceil((100 * h.sisaHp) / DATA.naga.hp);
  return (
    <div className="layar kalah">
      <section aria-label="Pertarungan kalah">
        <h1>Suluh padam</h1>
        <p>Naga Kampar masih menyimpan {h.sisaHp} HP ({sisa}%), pada fase {h.fase}.</p>
        <div className="sisa"><i style={{ width: `${sisa}%` }} /></div>
        <nav onKeyDown={panahMenu}><Tombol utama autoFocus onClick={cobaLagi}>Coba lagi</Tombol><Tombol onClick={keJudul}>Layar judul</Tombol></nav>
      </section>
    </div>
  );
}
