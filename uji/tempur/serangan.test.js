import { describe, expect, it } from 'vitest';
import { DATA } from '../../src/tempur/data.js';
import { pilihSerangan } from '../../src/tempur/naga.js';
import { nilaiTekanan } from '../../src/tempur/pertahanan.js';
import { buatAcak } from '../../src/tempur/acak.js';
import { cari, jenis, mesinBaru, paksaSerangan, sampaiGiliran, semua } from './bantu.js';

const tahan = (m, cara, waktu) => m.kirim({ jenis: 'tahan', cara, waktu });
const lewat = (m, waktu) => m.kirim({ jenis: 'lewat', waktu });

describe('jendela tangkis dan hindar', () => {
  it.each([1, 1.5, 2])('batas tepi pada lebar x%s', (l) => {
    for (const [cara, a, b] of [['tangkis', -120, 30], ['hindar', -250, 50]]) {
      expect(nilaiTekanan(DATA, cara, a * l, l)).toBe('berhasil');
      expect(nilaiTekanan(DATA, cara, b * l, l)).toBe('berhasil');
      expect(nilaiTekanan(DATA, cara, a * l - 0.1, l)).toBe('terlaluCepat');
      expect(nilaiTekanan(DATA, cara, b * l + 0.1, l)).toBe('terlambat');
    }
  });
  it.each(Object.keys(DATA.serangan))('%s bisa ditangkis penuh pada ketiga pilihan lebar', (id) => {
    for (const lebar of [1, 1.5, 2]) for (const geser of [-100, -45, 0, 25]) {
      const m = mesinBaru(7);
      const kena = paksaSerangan(m, id, ['zabx'], 20000, { lebar });
      const ev = kena.flatMap((t) => tahan(m, 'tangkis', t + geser));
      expect(semua(ev, 'ditahan')).toHaveLength(kena.length);
      expect(cari(ev, 'balasan').tokoh).toBe('zabx');
    }
  });
  it('Jaga Tim melebarkan x1,4 dan total dibatasi x2', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'zabx');
    m.ubah((s) => { s.tokoh.zabx.energi = 2; });
    m.kirim({ jenis: 'aksi', tokoh: 'zabx', jurus: 'jaga' });
    paksaSerangan(m, 'sapuan', ['meer'], 1000);
    expect(m.lihat().serangan.lebar).toBeCloseTo(1.4);
    const n = mesinBaru(3, (s) => { s.jaga = true; });
    paksaSerangan(n, 'sapuan', ['meer'], 1000, { lebar: 2 });
    expect(n.lihat().serangan.lebar).toBe(2);
  });
  it('laju 0,6x membagi waktu kena, bukan lebar jendela', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'sapuan', ['meer'], 0, { laju: 0.6 });
    expect(kena[0]).toBeCloseTo(1100 / 0.6);
    expect(cari(tahan(m, 'tangkis', kena[0] - 121), 'meleset').alasan).toBe('terlaluCepat');
  });
});

describe('hasil bertahan', () => {
  it('tangkis: damage 0, Break +4, Energi +1 hanya pada pukulan pertama untuk semua sasaran', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'gelombang', ['meer', 'aruna', 'khade', 'zabx']);
    const sebelum = m.lihat().tokoh;
    const satu = tahan(m, 'tangkis', kena[0]);
    expect(cari(satu, 'breakNaik').jumlah).toBe(4);
    expect(semua(satu, 'pakaiEnergi')).toHaveLength(4);
    const dua = tahan(m, 'tangkis', kena[1]);
    expect(semua(dua, 'pakaiEnergi')).toHaveLength(0);
    for (const id in sebelum) expect(m.lihat().tokoh[id].hp).toBe(sebelum[id].hp);
  });
  it('hindar: damage 0 tanpa hadiah dan tanpa balasan', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'sapuan', ['meer', 'aruna', 'khade', 'zabx']);
    const ev = tahan(m, 'hindar', kena[0] - 200);
    expect(cari(ev, 'ditahan').cara).toBe('hindar');
    for (const j of ['breakNaik', 'pakaiEnergi', 'balasan', 'kenaTokoh']) expect(cari(ev, j)).toBeUndefined();
  });
  it('balasan Daya x1,2 ke inti oleh sasaran pertama bila semua ditangkis', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'semburan', ['aruna']);
    const hp = m.lihat().naga.hp;
    const ev = kena.flatMap((t) => tahan(m, 'tangkis', t));
    expect(cari(ev, 'balasan')).toEqual({ jenis: 'balasan', tokoh: 'aruna', jumlah: 43 });
    expect(m.lihat().naga.hp).toBe(hp - 43);
  });
  it('jeda tombol 350 ms bila meleset dan 100 ms bila berhasil', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'cakaran', ['zabx']);
    expect(cari(tahan(m, 'tangkis', kena[0] - 200), 'meleset').alasan).toBe('terlaluCepat');
    expect(tahan(m, 'tangkis', kena[0])).toEqual([]);
    expect(cari(tahan(m, 'tangkis', kena[1]), 'ditahan').pukulan).toBe(1);
    expect(tahan(m, 'tangkis', kena[1] + 99)).toEqual([]);
    expect(jenis(tahan(m, 'tangkis', kena[1] + 101))).toContain('meleset');
  });
  it('terlambat dilaporkan sebelum batas akhir pukulan lewat', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'auman', ['zabx']);
    expect(cari(tahan(m, 'tangkis', kena[0] + 40), 'meleset').alasan).toBe('terlambat');
  });
  it('pukulan yang sudah dihindari tidak bisa menjadi tangkis', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'semburan', ['zabx']);
    tahan(m, 'hindar', kena[0] - 150);
    const ev = tahan(m, 'tangkis', kena[0]);
    expect(cari(ev, 'ditahan')).toBeUndefined();
    expect(m.lihat().serangan.pukulan[0].hasil).toBe('hindar');
  });
  it('pukulan dinyatakan kena tepat setelah batas akhir jendela', () => {
    const m = mesinBaru(3);
    const kena = paksaSerangan(m, 'auman', ['zabx']);
    expect(lewat(m, kena[0] + 50)).toEqual([]);
    expect(cari(lewat(m, kena[0] + 50.1), 'kenaTokoh')).toMatchObject({ jumlah: 38, sasaran: 'zabx' });
  });
});

describe('damage dan status serangan naga', () => {
  it.each([[1, 34], [2, 41], [3, 49]])('fase %s: 34 menjadi %s', (fase, harap) => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { s.fase = fase; });
    const kena = paksaSerangan(m, 'semburan', ['zabx']);
    expect(cari(lewat(m, kena[0] + 60), 'kenaTokoh').jumlah).toBe(harap);
  });
  it('Jaga Tim mengurangi damage 25%', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { s.jaga = true; });
    const kena = paksaSerangan(m, 'sapuan', ['zabx']);
    expect(cari(lewat(m, kena[0] + 200), 'kenaTokoh').jumlah).toBe(45);
  });
  it('Bungkam membatasi satu giliran, tetapi serangan dasar tetap bisa', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { s.tokoh.khade.energi = 6; s.tokoh.meer.hp = 1; });
    const kena = paksaSerangan(m, 'auman', ['khade']);
    expect(cari(lewat(m, kena[0] + 60), 'status')).toMatchObject({ sasaran: 'khade', nama: 'bungkam', aktif: true });
    expect(m.lihat().giliran).toBe('khade');
    expect(m.kirim({ jenis: 'aksi', tokoh: 'khade', jurus: 'fajar' })).toEqual([]);
    const ev = m.kirim({ jenis: 'aksi', tokoh: 'khade', jurus: 'sinar', sasaran: 'inti' });
    expect(cari(ev, 'kena')).toBeDefined();
    expect(cari(ev, 'status')).toMatchObject({ nama: 'bungkam', aktif: false });
    expect(m.lihat().tokoh.khade.bungkam).toBe(false);
  });
  it('tokoh tumbang di tengah serangan: sisa pukulan masih bisa ditangkis untuk Break tanpa damage', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { s.tokoh.meer.hp = 10; });
    const kena = paksaSerangan(m, 'semburan', ['meer']);
    expect(jenis(lewat(m, kena[0] + 60))).toEqual(['kenaTokoh', 'tumbang']);
    expect(cari(tahan(m, 'tangkis', kena[1]), 'breakNaik').jumlah).toBe(4);
    const akhir = lewat(m, kena[2] + 60);
    expect(cari(akhir, 'kenaTokoh')).toBeUndefined();
    expect(m.lihat().giliran).toBe('khade');
  });
  it('sasaran tunggal yang tumbang sebelum giliran naga diganti', () => {
    const m = mesinBaru(3, (s) => { s.niat = { serangan: 'semburan', sasaran: ['zabx'] }; s.tokoh.zabx.hp = 0; });
    m.kirim({ jenis: 'aksi', tokoh: 'meer', jurus: 'percik', sasaran: 'inti' });
    const ev = m.kirim({ jenis: 'aksi', tokoh: 'aruna', jurus: 'tebas', sasaran: 'inti' });
    const niat = cari(ev, 'niat');
    expect(niat.berubah).toBe(true);
    expect(['meer', 'aruna', 'khade']).toContain(niat.sasaran[0]);
  });
  it('semua tokoh tumbang berarti kalah', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { for (const t of Object.values(s.tokoh)) t.hp = 1; });
    const kena = paksaSerangan(m, 'sapuan', ['meer', 'aruna', 'khade', 'zabx']);
    expect(jenis(lewat(m, kena[0] + 60)).at(-1)).toBe('kalah');
  });
  it('naga mati oleh balasan berarti menang walau tim hampir habis', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { s.naga.hp = 20; s.fase = 3; for (const t of Object.values(s.tokoh)) t.hp = 1; });
    const kena = paksaSerangan(m, 'sapuan', ['meer', 'aruna', 'khade', 'zabx']);
    expect(jenis(tahan(m, 'tangkis', kena[0])).at(-1)).toBe('menang');
  });
  it('Break yang penuh karena tangkisan diputar setelah serangan selesai', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    m.ubah((s) => { s.naga.break = 97; });
    const kena = paksaSerangan(m, 'gelombang', ['zabx']);
    expect(cari(tahan(m, 'tangkis', kena[0]), 'breakPenuh')).toBeUndefined();
    expect(cari(lewat(m, kena[1] + 60), 'breakPenuh')).toMatchObject({ jumlah: 95 });
    expect(m.lihat().naga.jatuh).toBe(true);
  });
  it('ulangiSerangan membatalkan hasil serangan yang sedang berjalan', () => {
    const m = mesinBaru(3);
    sampaiGiliran(m, 'naga');
    const awal = m.lihat();
    const kena = paksaSerangan(m, awal.niat.serangan, awal.niat.sasaran);
    if (kena.length > 1) tahan(m, 'tangkis', kena[0]);
    expect(cari(m.kirim({ jenis: 'ulangiSerangan' }), 'giliran')).toMatchObject({ siapa: 'naga', ulang: true });
    expect(m.lihat()).toEqual(awal);
  });
});

describe('pemilihan serangan', () => {
  const naga = (hancur = []) => ({ bagian: Object.fromEntries(['kepala', 'sayap', 'cakar', 'ekor'].map((b) => [b, { hp: hancur.includes(b) ? 0 : 1 }])) });
  it('bagian hancur menghapus serangannya, Semburan Api selalu tersedia', () => {
    const r = buatAcak(1);
    for (let i = 0; i < 300; i += 1) expect(['semburan', 'gelombang']).toContain(pilihSerangan(DATA, naga(['kepala', 'cakar', 'ekor']), [], r()));
    for (let i = 0; i < 50; i += 1) expect(pilihSerangan(DATA, naga(['kepala', 'cakar', 'ekor', 'sayap']), ['semburan', 'semburan'], r())).toBe('semburan');
  });
  it('tidak ada serangan yang sama tiga kali berturut-turut', () => {
    const r = buatAcak(2);
    const riwayat = [];
    for (let i = 0; i < 2000; i += 1) riwayat.push(pilihSerangan(DATA, naga(['kepala', 'cakar', 'ekor']), riwayat, r()));
    for (let i = 2; i < riwayat.length; i += 1) expect(riwayat[i] === riwayat[i - 1] && riwayat[i] === riwayat[i - 2]).toBe(false);
  });
});
