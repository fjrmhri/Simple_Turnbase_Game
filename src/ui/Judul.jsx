import { keCerita, masukanPertama, mulaiMain } from '../alur.js';
import { ubah } from '../gudang.js';
import { Tombol, panahMenu } from './Tombol.jsx';

export function Judul() {
  const lalu = (f) => async () => { await masukanPertama(); f(); };
  return (
    <div className="layar judul">
      <header><h1>Kampar Clash</h1><p>Empat bersaudara. Satu naga. Satu api yang tersisa.</p></header>
      <nav onKeyDown={panahMenu} aria-label="Menu utama">
        <Tombol utama autoFocus onClick={lalu(mulaiMain)}>Mulai</Tombol>
        <Tombol onClick={lalu(keCerita)}>Tonton cerita</Tombol>
        <Tombol onClick={lalu(() => ubah({ menu: 'pengaturan' }))}>Pengaturan</Tombol>
        <Tombol onClick={lalu(() => ubah({ menu: 'kredit' }))}>Kredit</Tombol>
      </nav>
      <footer>Mouse atau panah untuk memilih, Enter untuk masuk</footer>
    </div>
  );
}
