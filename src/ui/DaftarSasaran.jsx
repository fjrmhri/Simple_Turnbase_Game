import { DATA } from '../tempur/data.js';
import { dunia } from '../adegan/dunia.js';
import { pilihan } from '../koreografi/pilihan.js';
import { useGudang } from '../gudang.js';

/** Daftar sasaran di tempat yang sama dengan tombol aksi: nama, kelemahan, dan sisa HP dalam satu baris. */
export function DaftarSasaran() {
  const p = useGudang((s) => s.tarung);
  const pilih = useGudang((s) => s.pilihan);
  const tahap = useGudang((s) => s.tahap);
  const layar = useGudang((s) => s.layar);
  if (layar !== 'tarung' || tahap !== 'pilihSasaran' || !p || !pilih) return null;
  const elemen = DATA.tokoh[p.giliran].elemen;
  const rekan = pilih.jenis === 'rekan';
  const aksi = pilih.aksi === 'oper' ? 'Oper giliran' : DATA.jurus[p.giliran].find((j) => j.id === pilih.aksi)?.nama;
  const baris = pilih.daftar.map((x) => {
    if (rekan) { const t = p.tokoh[x]; const { hp, nama } = DATA.tokoh[x]; return { x, nama, isi: t.hp / hp, angka: `${t.hp}/${hp}`, ket: `${t.energi} Energi`, lemah: false }; }
    if (x === 'inti') return { x, nama: 'Badan (inti)', isi: p.naga.hp / DATA.naga.hp, angka: p.naga.hp, ket: 'HP naga', lemah: false };
    const d = DATA.bagian[x];
    const lemah = d.elemen === elemen;
    return { x, nama: d.nama, isi: p.naga.bagian[x] / d.hp, angka: p.naga.bagian[x], ket: lemah ? `Lemah! x${String(DATA.kaliLemah).replace('.', ',')}` : `lemah ${DATA.elemen[d.elemen]}`, lemah };
  });
  return (
    <div className="daftar-sasaran" style={{ '--w': dunia.tokoh[p.giliran].ciri.warna }} role="listbox" aria-label="Pilih sasaran">
      <h2>{aksi}<small>{rekan ? 'Pilih saudara' : 'Pilih bagian naga'}</small></h2>
      {baris.map((b) => (
        <button
          type="button" key={b.x} role="option" aria-selected={pilih.sorot === b.x} data-sasaran={b.x} tabIndex={-1}
          className={`${pilih.sorot === b.x ? 'on' : ''}${b.lemah ? ' lemah' : ''}`}
          onPointerEnter={() => pilihan.sorotSasaran(b.x)}
          onClick={(e) => { e.stopPropagation(); pilihan.pastikan(b.x); }}
        >
          <span className="nama">{b.nama}</span><em>{b.ket}</em><u>{b.angka}</u>
          <i style={{ '--p': `${b.isi * 100}%` }} />
        </button>
      ))}
      <button type="button" className="batal" tabIndex={-1} onClick={(e) => { e.stopPropagation(); pilihan.batal(); }}><kbd>Esc</kbd> Kembali</button>
    </div>
  );
}
