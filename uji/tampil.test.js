import { describe, expect, it } from 'vitest';
import { buatMesin } from '../src/tempur/mesin.js';
import { buatAcak } from '../src/tempur/acak.js';
import { PEMAIN, pilihAksi, pilihOper, pilihTahan } from '../alat/pemain.mjs';
import { kelompokkan, tampilDari, terapkanTampil } from '../src/koreografi/tampil.js';

const bersih = (p) => ({ ...p, berkedip: 0, urutan: null });

describe('status yang ditampilkan', () => {
  it('selalu sama dengan mesin setelah semua peristiwa diputar', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const m = buatMesin();
      const r = buatAcak(seed);
      m.mulai(seed);
      let p = tampilDari(m.lihat());
      let jam = 0;
      const kirim = (x) => { for (const e of m.kirim(x)) p = terapkanTampil(p, e); };
      for (let i = 0; i < 600; i += 1) {
        const s = m.lihat();
        expect(bersih(p)).toEqual(bersih(tampilDari(s)));
        if (s.status === 'menang' || s.status === 'kalah') break;
        if (s.status === 'seranganNaga') {
          jam += 1e4;
          kirim({ jenis: 'mulaiSerangan', waktu: jam });
          for (const k of m.lihat().serangan.pukulan) { const cara = pilihTahan(PEMAIN.pemula, s.jaga, r); if (cara) kirim({ jenis: 'tahan', cara, waktu: k.waktu }); }
          kirim({ jenis: 'lewat', waktu: jam + 5000 });
        } else {
          const ke = s.status === 'aksiTambahan' ? pilihOper(s, 'bagian', r) : null;
          kirim(ke ? { jenis: 'oper', dari: s.giliran, ke } : pilihAksi(s, 'bagian', r));
        }
      }
      expect(['menang', 'kalah']).toContain(m.lihat().status);
    }
  });
  it('kelompokkan memisahkan Energi, tiap pukulan, dan peristiwa sesudahnya', () => {
    const j = (d) => d.map((e) => e.jenis);
    const g = kelompokkan([{ jenis: 'pakaiEnergi' }, { jenis: 'kena' }, { jenis: 'breakNaik' }, { jenis: 'kena' }, { jenis: 'bagianHancur' }, { jenis: 'niat' }, { jenis: 'gantiFase' }, { jenis: 'breakPenuh' }, { jenis: 'giliran' }]);
    expect(j(g.awal)).toEqual(['pakaiEnergi']);
    expect(g.pukulan.map(j)).toEqual([['kena', 'breakNaik'], ['kena', 'bagianHancur', 'niat']]);
    expect(j(g.sesudah)).toEqual(['gantiFase', 'breakPenuh', 'giliran']);
  });
});
