import { KUALITAS, TINGKAT } from '../adegan/kualitas.js';
import { audio } from '../audio/pemutar.js';
import { gudang, ubah, useGudang } from '../gudang.js';
import { Tombol, panahMenu } from './Tombol.jsx';

const NYALA = [[true, 'Nyala'], [false, 'Mati']];
const KUAT = [['mati', 'Mati'], ['setengah', 'Setengah'], ['penuh', 'Penuh']];

function Pilihan({ nama, kunci, daftar, nilai, catatan, ikut = {} }) {
  const geser = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const i = daftar.findIndex(([v]) => v === nilai);
    const j = Math.min(daftar.length - 1, Math.max(0, i + d));
    gudang().atur({ [kunci]: daftar[j][0], ...ikut });
    audio.bunyikan('ui-sorot');
    e.currentTarget.children[j].focus();
    e.preventDefault();
    e.stopPropagation();
  };
  return (
    <div className="baris">
      <span id={`p-${kunci}`}>{nama}{catatan && <small>{catatan}</small>}</span>
      <div className="pilihan" role="radiogroup" aria-labelledby={`p-${kunci}`} onKeyDown={geser}>
        {daftar.map(([v, t]) => <button type="button" role="radio" key={String(v)} aria-checked={v === nilai} tabIndex={v === nilai ? 0 : -1} className={v === nilai ? 'on' : ''} onClick={() => { gudang().atur({ [kunci]: v, ...ikut }); audio.bunyikan('ui-pilih'); }}>{t}</button>)}
      </div>
    </div>
  );
}
function Geser({ nama, kunci, nilai }) {
  return (
    <label className="baris"><span>{nama}</span><span className="geser"><input type="range" min="0" max="100" step="5" value={nilai} style={{ '--p': `${nilai}%` }} onChange={(e) => gudang().atur({ [kunci]: +e.target.value })} onPointerUp={() => audio.bunyikan('ui-pilih')} /><output>{nilai}</output></span></label>
  );
}

export function Pengaturan() {
  const p = useGudang((s) => s.pengaturan);
  const layar = useGudang((s) => s.layar);
  const tutup = () => ubah({ menu: layar === 'tarung' ? 'jeda' : null });
  return (
    <div className="lapis" role="dialog" aria-modal="true" aria-label="Pengaturan">
      <div className="panel lebar" onKeyDown={panahMenu}>
        <h2>Pengaturan</h2>
        <Geser nama="Volume musik" kunci="musik" nilai={p.musik} />
        <Geser nama="Volume efek dan suasana" kunci="efek" nilai={p.efek} />
        <Pilihan nama="Jendela tangkis" kunci="jendela" nilai={p.jendela} daftar={[[1, 'Normal'], [1.5, '1,5x'], [2, '2x']]} />
        <Pilihan nama="Cincin penunjuk tangkis" kunci="penunjuk" nilai={p.penunjuk} daftar={NYALA} />
        <Pilihan nama="Parallax" kunci="parallax" nilai={p.parallax} daftar={KUAT} />
        <Pilihan nama="Guncangan kamera" kunci="guncangan" nilai={p.guncangan} daftar={KUAT} />
        <Pilihan nama="Kualitas grafis" kunci="kualitas" nilai={p.kualitas} daftar={TINGKAT.map((k) => [k, KUALITAS[k].nama])} ikut={{ otomatis: false }} />
        <Pilihan nama="Turunkan kualitas bila berat" kunci="otomatis" nilai={p.otomatis} daftar={NYALA} />
        <Pilihan nama="Ukuran teks" kunci="teks" nilai={p.teks} daftar={[[100, '100%'], [115, '115%'], [130, '130%']]} />
        <Pilihan nama="Pengukur FPS" kunci="fps" nilai={p.fps} daftar={NYALA} />
        <nav><Tombol utama batal autoFocus onClick={tutup}>Kembali</Tombol></nav>
      </div>
    </div>
  );
}
