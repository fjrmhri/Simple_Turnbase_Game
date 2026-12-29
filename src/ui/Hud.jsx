import { useEffect } from 'react';
import { DATA } from '../tempur/data.js';
import { dunia } from '../adegan/dunia.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { daftarkan } from '../adegan/panggung.js';
import { jeda } from '../alur.js';
import { useGudang } from '../gudang.js';
import { Pucuk } from './ikon.jsx';

const BREAK_SEGITIGA = 25;
const URUTAN_KARTU = ['meer', 'aruna', 'khade', 'zabx'];
const namaDi = (id) => (id === 'naga' ? 'Naga' : DATA.tokoh[id].nama);

const GESER = 6; // piksel paling banyak, berlawanan arah mouse
const IKUT = '.tim, .bos, .niat, .tombol-jeda, .fps, .petunjuk';
/** Menggeser HUD tipis mengikuti parallax yang sama dengan kamera, jadi ikut diam saat naga menyerang. */
function geserHud() {
  const { x, y } = sutradara.parallax.s;
  const letak = `${(-x * GESER).toFixed(1)}px ${(-y * GESER).toFixed(1)}px`;
  for (const el of document.querySelectorAll(IKUT)) if (el.dataset.geser !== letak) { el.dataset.geser = letak; el.style.translate = letak; }
}
function lepasGeser() { for (const el of document.querySelectorAll(IKUT)) { delete el.dataset.geser; el.style.translate = ''; } }

/** HUD tetap: tim di kiri, naga di tengah, niat serangan di kanan. Tidak ada yang berada di tengah layar. */
export function Hud() {
  const p = useGudang((s) => s.tarung);
  const layar = useGudang((s) => s.layar);
  const tahap = useGudang((s) => s.tahap);
  const tampil = layar === 'tarung' && !!p;
  useEffect(() => {
    if (!tampil) return undefined;
    const lepas = daftarkan(geserHud, 43);
    return () => { lepas(); lepasGeser(); };
  }, [tampil]);
  if (!tampil) return null;
  const { naga, urutan, niat } = p;
  const hp = naga.hp / DATA.naga.hp;
  const s = DATA.serangan[niat.serangan];
  const L = 520;
  const diserang = tahap === 'seranganNaga';
  return (
    <div className={`hud${diserang ? ' diserang' : ''}`}>
      <div className="redup-atas" />
      <section className="tim" aria-label="Tim">
        <p className="lalu">Lalu {urutan.slice(1, 4).map((id, i) => <span key={`${id}${i}`} className={id}>{namaDi(id)}</span>)}</p>
        {URUTAN_KARTU.map((id) => {
          const t = p.tokoh[id];
          const maks = DATA.tokoh[id].hp;
          const kena = diserang && niat.sasaran.includes(id);
          return (
            <div key={id} className={`kartu${p.giliran === id ? ' kini' : ''}${t.hp <= 0 ? ' tumbang' : ''}${kena ? ' incar' : ''}`} style={{ '--w': dunia.tokoh[id]?.ciri.warna, '--p': `${(t.hp / maks) * 100}%` }}>
              <b>{DATA.tokoh[id].nama}</b><span>{t.hp > 0 ? t.hp : 'Tumbang'}{t.hp > 0 && <small>/{maks}</small>}</span>
              <i />
              {t.bungkam ? <em>Bungkam</em> : <Pucuk jumlah={DATA.energiMaks} isi={t.energi} lebar={17} tinggi={13} warna={dunia.tokoh[id]?.ciri.warna} />}
            </div>
          );
        })}
        {(p.jaga || p.rapuh) && <p className="status-tim">{p.jaga && <span className="jaga">Jaga Tim aktif</span>}{p.rapuh && <span className="zirah">Zirah terbelah</span>}</p>}
      </section>
      <div className="bos">
        <h1>{DATA.naga.nama}</h1>
        <svg className="hp-naga" viewBox={`0 0 ${L} 11`} role="img" aria-label={`HP naga ${naga.hp} dari ${DATA.naga.hp}`}>
          <path d={`M0 0H${L}L${L - 9} 11H9z`} fill="rgba(11,20,32,.8)" />
          <path className="lambat" d={`M0 0H${L}L${L - 9} 11H9z`} fill="#ffd9a0" style={{ transform: `scaleX(${hp})` }} />
          <path d={`M0 0H${L}L${L - 9} 11H9z`} fill="#e8593c" style={{ transform: `scaleX(${hp})` }} />
          {DATA.naga.batasFase.map((b) => <path key={b} d={`M${L * b} -2v15`} stroke="#0b1420" strokeWidth="3" />)}
        </svg>
        <div className={`break${naga.break >= 80 ? ' hampir' : ''}${naga.jatuh ? ' jatuh' : ''}`}>
          <span>{naga.jatuh ? 'Naga jatuh: damage x1,3' : 'Break'}</span>
          <Pucuk jumlah={BREAK_SEGITIGA} isi={(naga.jatuh ? 0 : naga.break) / (DATA.break.maks / BREAK_SEGITIGA)} lebar={18} tinggi={13} />
        </div>
      </div>
      <div className="niat" key={p.berkedip} data-berubah={p.berkedip > 0}>
        {p.giliran === 'naga' ? 'Naga menyerang' : 'Serangan naga berikutnya'}<b>{s.nama}</b>{s.semua ? 'ke semua tokoh' : `ke ${niat.sasaran.map((x) => DATA.tokoh[x].nama).join(', ')}`}
      </div>
      <button type="button" className="tombol-jeda" onClick={(e) => { e.stopPropagation(); jeda(); }} aria-label="Jeda"><svg viewBox="0 0 30 30"><path d="M8 5h5v20H8zM17 5h5v20h-5z" fill="currentColor" /></svg></button>
    </div>
  );
}
