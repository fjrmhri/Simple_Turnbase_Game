import { ubah } from '../gudang.js';
import { Tombol } from './Tombol.jsx';

const ISI = [
  ['Kode dan rancangan', 'fjrmhri', 'MIT'],
  ['Model tokoh', 'KayKit Adventurers 1.0, Kay Lousberg', 'CC0'],
  ['Musik dan bunyi', 'Karya baru untuk gim ini', 'MIT'],
  ['Sampel instrumen', 'VSCO 2 Community Edition dan VCSL, Versilian Studios', 'CC0'],
  ['Fon', 'Grenze Gotisch, Omnibus-Type; Barlow Condensed, Jeremy Tribby', 'OFL-1.1'],
  ['Pustaka', 'three, React, React Three Fiber, postprocessing, zustand', 'MIT, Zlib'],
];
export function Kredit() {
  return (
    <div className="lapis" role="dialog" aria-modal="true" aria-label="Kredit">
      <div className="panel lebar">
        <h2>Kredit</h2>
        <table><tbody>{ISI.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody></table>
        <p className="catatan">Rumah, umbul-umbul, dan motif dalam gim ini adalah tafsiran atas budaya Kampar, bukan rujukan adat.</p>
        <nav><Tombol utama batal autoFocus onClick={() => ubah({ menu: null })}>Kembali</Tombol></nav>
      </div>
    </div>
  );
}
