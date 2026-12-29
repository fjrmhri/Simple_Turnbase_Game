import { cobaLagi, keJudul, lanjutkan } from '../alur.js';
import { alurCerita } from '../cerita/alurCerita.js';
import { ubah, useGudang } from '../gudang.js';
import { Tombol, panahMenu } from './Tombol.jsx';

const TANYA = { ulang: ['Ulangi pertarungan dari awal?', 'Ulangi pertarungan', cobaLagi], judul: ['Kembali ke layar judul? Pertarungan ini tidak disimpan.', 'Layar judul', keJudul] };

export function Jeda() {
  const menu = useGudang((s) => s.menu);
  const pastikan = useGudang((s) => s.pastikan);
  if (menu === 'jedaCerita') {
    return (
      <div className="lapis" role="dialog" aria-modal="true" aria-label="Cerita dijeda">
        <div className="panel"><h2>Cerita dijeda</h2><nav onKeyDown={panahMenu}><Tombol utama autoFocus onClick={lanjutkan}>Lanjutkan</Tombol><Tombol onClick={() => { lanjutkan(); alurCerita.lewati(); }}>Lewati ke pertarungan</Tombol></nav></div>
      </div>
    );
  }
  if (pastikan) {
    const [tanya, ya, lakukan] = TANYA[pastikan];
    return (
      <div className="lapis" role="alertdialog" aria-modal="true" aria-label={tanya}>
        <div className="panel"><h2>{ya}</h2><p>{tanya}</p><nav onKeyDown={panahMenu}><Tombol utama batal autoFocus onClick={() => ubah({ pastikan: null })}>Batal</Tombol><Tombol onClick={() => { ubah({ pastikan: null, menu: null }); lakukan(); }}>{ya}</Tombol></nav></div>
      </div>
    );
  }
  return (
    <div className="lapis" role="dialog" aria-modal="true" aria-label="Jeda">
      <div className="panel">
        <h2>Jeda</h2>
        <nav onKeyDown={panahMenu}>
          <Tombol utama autoFocus onClick={lanjutkan}>Lanjutkan</Tombol>
          <Tombol onClick={() => ubah({ menu: 'pengaturan' })}>Pengaturan</Tombol>
          <Tombol onClick={() => ubah({ pastikan: 'ulang' })}>Ulangi pertarungan</Tombol>
          <Tombol onClick={() => ubah({ pastikan: 'judul' })}>Layar judul</Tombol>
        </nav>
      </div>
    </div>
  );
}
