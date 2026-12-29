import { DATA } from '../tempur/data.js';
import { jeda } from '../alur.js';
import { useGudang } from '../gudang.js';
import { Pucuk } from './ikon.jsx';

const BREAK_SEGITIGA = 25;

/** HUD tetap: nama dan HP naga, meter Break, urutan giliran, niat serangan, dan status tim. */
export function Hud() {
  const p = useGudang((s) => s.tarung);
  const layar = useGudang((s) => s.layar);
  const tahap = useGudang((s) => s.tahap);
  if (layar !== 'tarung' || !p) return null;
  const { naga, urutan, niat } = p;
  const hp = naga.hp / DATA.naga.hp;
  const s = DATA.serangan[niat.serangan];
  const semua = s.semua;
  const L = 520;
  return (
    <div className={`hud${tahap === 'seranganNaga' ? ' diserang' : ''}`}>
      <div className="redup-atas" />
      <div className="bos">
        <h1>{DATA.naga.nama}</h1>
        <svg className="hp-naga" viewBox={`0 0 ${L} 11`} role="img" aria-label={`HP naga ${naga.hp} dari ${DATA.naga.hp}`}>
          <path d={`M0 0H${L}L${L - 9} 11H9z`} fill="rgba(11,20,32,.8)" />
          <path className="lambat" d={`M0 0H${L}L${L - 9} 11H9z`} fill="#ffd9a0" style={{ transform: `scaleX(${hp})` }} />
          <path d={`M0 0H${L}L${L - 9} 11H9z`} fill="#e8593c" style={{ transform: `scaleX(${hp})` }} />
          {DATA.naga.batasFase.map((b) => <path key={b} d={`M${L * b} -2v15`} stroke="#0b1420" strokeWidth="3" />)}
        </svg>
        <div className={`break${naga.break >= 80 ? ' hampir' : ''}${naga.jatuh ? ' jatuh' : ''}`}>
          <Pucuk jumlah={BREAK_SEGITIGA} isi={(naga.jatuh ? 0 : naga.break) / (DATA.break.maks / BREAK_SEGITIGA)} lebar={19} tinggi={14} />
          <span>{naga.jatuh ? 'Naga jatuh: damage x1,3' : 'Break'}</span>
        </div>
      </div>
      <ol className="urut" aria-label="Urutan giliran">
        {urutan.slice(0, 5).map((id, i) => {
          const t = p.tokoh[id];
          return (
            <li key={`${id}${i}`} className={`${i === 0 ? 'kini' : ''} ${id}`}>
              {id === 'naga' ? 'Naga Kampar' : DATA.tokoh[id].nama}
              {t && <i style={{ '--p': `${(t.hp / DATA.tokoh[id].hp) * 100}%` }} />}
            </li>
          );
        })}
      </ol>
      <div className="niat" key={p.berkedip} data-berubah={p.berkedip > 0}>
        {p.giliran === 'naga' ? 'Naga menyerang' : 'Berikutnya'}<b>{s.nama}</b>{semua ? 'mengenai semua tokoh' : `mengincar ${niat.sasaran.map((x) => DATA.tokoh[x].nama).join(', ')}`}
      </div>
      <div className="status-tim">
        {p.jaga && <span className="jaga">Jaga Tim aktif</span>}
        {p.rapuh && <span className="zirah">Zirah terbelah: damage +20%</span>}
      </div>
      <button type="button" className="tombol-jeda" onClick={(e) => { e.stopPropagation(); jeda(); }} aria-label="Jeda"><svg viewBox="0 0 30 30"><path d="M8 5h5v20H8zM17 5h5v20h-5z" fill="currentColor" /></svg></button>
    </div>
  );
}
