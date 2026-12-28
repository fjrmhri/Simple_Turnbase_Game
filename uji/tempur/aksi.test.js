import { describe, expect, it } from 'vitest';
import { DATA } from '../../src/tempur/data.js';
import { cari, jenis, mesinBaru, sampaiGiliran, semua } from './bantu.js';

const aksi = (m, tokoh, jurus, sasaran) => m.kirim({ jenis: 'aksi', tokoh, jurus, sasaran });
const dekat = (nilai, tengah) => {
  expect(nilai).toBeGreaterThanOrEqual(Math.round(tengah * 0.92));
  expect(nilai).toBeLessThanOrEqual(Math.round(tengah * 1.08));
};

describe('awal pertarungan', () => {
  it('hanya membuka tiga fungsi pada data asli', async () => {
    const { buatMesin } = await import('../../src/tempur/mesin.js');
    expect(Object.keys(buatMesin()).sort()).toEqual(['kirim', 'lihat', 'mulai']);
  });
  it('Meer mendapat giliran pertama dengan 2 Energi dan niat naga sudah tampil', () => {
    const m = mesinBaru(3);
    expect(jenis(m.awal)).toEqual(['niat', 'giliran']);
    expect(cari(m.awal, 'giliran').urutan.slice(0, 5)).toEqual(['meer', 'aruna', 'naga', 'khade', 'zabx']);
    for (const t of Object.values(m.lihat().tokoh)) expect(t.energi).toBe(2);
  });
  it('seed yang sama memberi jalannya pertarungan yang sama', () => {
    const a = mesinBaru(11);
    const b = mesinBaru(11);
    expect(aksi(a, 'meer', 'percik', 'sayap')).toEqual(aksi(b, 'meer', 'percik', 'sayap'));
    expect(a.lihat()).toEqual(b.lihat());
  });
  it('lihat mengembalikan salinan, bukan keadaan asli', () => {
    const m = mesinBaru();
    m.lihat().naga.hp = 1;
    expect(m.lihat().naga.hp).toBe(1900);
  });
});

describe('urutan giliran', () => {
  it('fase 1: Meer, Aruna, Naga, Khade, Zabx', () => {
    const m = mesinBaru(5);
    const urut = [];
    for (const id of ['meer', 'aruna', 'naga', 'khade', 'zabx', 'meer']) { sampaiGiliran(m, id); urut.push(m.lihat().giliran); if (id !== 'naga') aksi(m, id, DATA.jurus[id][0].id, 'inti'); }
    expect(urut).toEqual(['meer', 'aruna', 'naga', 'khade', 'zabx', 'meer']);
  });
  it('fase 2 memberi naga giliran kedua mulai ronde berikutnya', () => {
    const m = mesinBaru(5, (s) => { s.naga.hp = 1260; });
    const ev = aksi(m, 'meer', 'percik', 'inti');
    expect(cari(ev, 'gantiFase').fase).toBe(2);
    expect(m.lihat().urutan).toEqual(DATA.urutan[0]);
    sampaiGiliran(m, 'zabx');
    aksi(m, 'zabx', 'hantam', 'inti');
    expect(m.lihat().giliran).toBe('meer');
    expect(m.lihat().urutan).toEqual(DATA.urutan[1]);
  });
  it('tokoh tumbang dilewati', () => {
    const m = mesinBaru(5, (s) => { s.tokoh.aruna.hp = 0; });
    aksi(m, 'meer', 'percik', 'inti');
    expect(m.lihat().giliran).toBe('naga');
  });
});

describe('Energi', () => {
  it('serangan dasar gratis dan memberi +1, dibatasi 6', () => {
    const m = mesinBaru(1, (s) => { s.tokoh.meer.energi = 6; });
    expect(cari(aksi(m, 'meer', 'percik', 'inti'), 'pakaiEnergi')).toBeUndefined();
    expect(m.lihat().tokoh.meer.energi).toBe(6);
    const ev = aksi(m, 'aruna', 'tebas', 'inti');
    expect(cari(ev, 'pakaiEnergi')).toMatchObject({ tokoh: 'aruna', jumlah: -1, kini: 3 });
  });
  it('jurus ditolak bila Energi kurang dan keadaan tidak berubah', () => {
    const m = mesinBaru();
    const awal = m.lihat();
    expect(aksi(m, 'meer', 'badai')).toEqual([]);
    expect(aksi(m, 'meer', 'meteor', 'inti')).toEqual([]);
    expect(m.lihat()).toEqual(awal);
  });
  it('jurus memotong Energi sesuai tabel', () => {
    const m = mesinBaru(1, (s) => { s.tokoh.meer.energi = 5; });
    expect(cari(aksi(m, 'meer', 'meteor', 'inti'), 'pakaiEnergi')).toMatchObject({ jumlah: 4, kini: 1 });
  });
});

describe('damage', () => {
  it('kelemahan: x1,5, setengah diteruskan ke inti, Break +5 +4, aksi tambahan', () => {
    const m = mesinBaru(2);
    const ev = aksi(m, 'meer', 'percik', 'sayap');
    const k = cari(ev, 'kena');
    dekat(k.jumlah, 60);
    expect(Math.abs(k.keInti - k.jumlah / 2)).toBeLessThanOrEqual(1);
    expect(k.lemah).toBe(true);
    expect(semua(ev, 'breakNaik').reduce((a, e) => a + e.jumlah, 0)).toBe(9);
    expect(cari(ev, 'aksiTambahan')).toEqual({ jenis: 'aksiTambahan', tokoh: 'meer' });
    const s = m.lihat();
    expect(s.naga.bagian.sayap.hp).toBe(170 - k.jumlah);
    expect(s.naga.hp).toBe(1900 - k.keInti);
  });
  it('bagian bukan kelemahan: x1,0 tanpa aksi tambahan', () => {
    const m = mesinBaru(2);
    const ev = aksi(m, 'meer', 'percik', 'ekor');
    dekat(cari(ev, 'kena').jumlah, 40);
    expect(cari(ev, 'aksiTambahan')).toBeUndefined();
    expect(m.lihat().giliran).toBe('aruna');
  });
  it('inti berkurang 10% per bagian utuh', () => {
    const m = mesinBaru(2);
    dekat(cari(aksi(m, 'meer', 'percik', 'inti'), 'kena').jumlah, 40 * 0.6);
    const n = mesinBaru(2, (s) => { for (const b of ['kepala', 'ekor']) s.naga.bagian[b].hp = 0; });
    dekat(cari(aksi(n, 'meer', 'percik', 'inti'), 'kena').jumlah, 40 * 0.8);
  });
  it('Belah Zirah menambah 20% untuk serangan sesudahnya, habis setelah satu ronde berikutnya', () => {
    const m = mesinBaru(4, (s) => { for (const b of Object.values(s.naga.bagian)) b.hp = 0; });
    aksi(m, 'meer', 'percik', 'inti');
    const ev = aksi(m, 'aruna', 'zirah', 'inti');
    dekat(cari(ev, 'kena').jumlah, 36 * 1.6);
    expect(cari(ev, 'status')).toMatchObject({ sasaran: 'naga', nama: 'zirah', aktif: true });
    sampaiGiliran(m, 'khade');
    dekat(cari(aksi(m, 'khade', 'sinar', 'inti'), 'kena').jumlah, 26 * 1.2);
    aksi(m, 'zabx', 'hantam', 'inti');
    expect(m.lihat().naga.rapuh).toBe(1);
    dekat(cari(aksi(m, 'meer', 'percik', 'inti'), 'kena').jumlah, 40 * 1.2);
    sampaiGiliran(m, 'zabx');
    const akhir = aksi(m, 'zabx', 'hantam', 'inti');
    expect(cari(akhir, 'status')).toMatchObject({ nama: 'zirah', aktif: false });
    expect(m.lihat().naga.rapuh).toBe(0);
  });
  it('variasi acak hanya antara 92% dan 108%', () => {
    for (let i = 1; i < 200; i += 1) dekat(cari(aksi(mesinBaru(i), 'meer', 'percik', 'ekor'), 'kena').jumlah, 40);
  });
});

describe('jurus', () => {
  it('Badai Api mengenai semua bagian utuh, aksi tambahan hanya satu', () => {
    const m = mesinBaru(2, (s) => { s.tokoh.meer.energi = 3; s.naga.bagian.ekor.hp = 0; });
    const ev = aksi(m, 'meer', 'badai');
    expect(semua(ev, 'kena').map((e) => e.sasaran)).toEqual(['kepala', 'sayap', 'cakar']);
    expect(semua(ev, 'aksiTambahan')).toHaveLength(1);
  });
  it('Badai Api mengenai inti sekali bila semua bagian hancur', () => {
    const m = mesinBaru(2, (s) => { s.tokoh.meer.energi = 3; for (const b of Object.values(s.naga.bagian)) b.hp = 0; });
    const ev = aksi(m, 'meer', 'badai');
    expect(semua(ev, 'kena').map((e) => e.sasaran)).toEqual(['inti']);
    expect(cari(ev, 'aksiTambahan')).toBeUndefined();
  });
  it('Pulihkan memulihkan 40% dan ditolak bila semua sehat', () => {
    const m = mesinBaru(2);
    sampaiGiliran(m, 'khade');
    m.ubah((s) => { for (const id in s.tokoh) s.tokoh[id].hp = DATA.tokoh[id].hp; s.tokoh.khade.energi = 2; });
    expect(aksi(m, 'khade', 'pulihkan', 'meer')).toEqual([]);
    m.ubah((s) => { s.tokoh.meer.hp = 20; });
    expect(cari(aksi(m, 'khade', 'pulihkan', 'meer'), 'pulih')).toEqual({ jenis: 'pulih', tokoh: 'meer', jumlah: 44, hp: 64 });
  });
  it('Pulihkan ditolak untuk tokoh yang tumbang', () => {
    const m = mesinBaru(2);
    sampaiGiliran(m, 'khade');
    m.ubah((s) => { s.tokoh.meer.hp = 0; s.tokoh.zabx.hp = 10; s.tokoh.khade.energi = 2; });
    expect(aksi(m, 'khade', 'pulihkan', 'meer')).toEqual([]);
  });
  it('Restu Fajar memulihkan 30% tim dan membangkitkan dengan 35%, Energi tetap', () => {
    const m = mesinBaru(2);
    sampaiGiliran(m, 'khade');
    m.ubah((s) => { s.tokoh.meer.hp = 0; s.tokoh.meer.energi = 5; s.tokoh.aruna.hp = 10; s.tokoh.khade.energi = 4; s.tokoh.khade.hp = 140; });
    const ev = aksi(m, 'khade', 'fajar');
    expect(cari(ev, 'bangkit')).toEqual({ jenis: 'bangkit', tokoh: 'meer', hp: Math.round(110 * 0.35) });
    const s = m.lihat();
    expect(s.tokoh.aruna.hp).toBe(55);
    expect(s.tokoh.meer.energi).toBe(5);
    expect(s.giliran).toBe('zabx');
  });
  it('tokoh yang dibangkitkan mendapat giliran pada ronde berikutnya', () => {
    const m = mesinBaru(2);
    sampaiGiliran(m, 'khade');
    m.ubah((s) => { s.tokoh.meer.hp = 0; s.tokoh.khade.energi = 4; });
    aksi(m, 'khade', 'fajar');
    aksi(m, 'zabx', 'hantam', 'inti');
    expect(m.lihat().giliran).toBe('meer');
  });
  it('Jaga Tim berlaku sampai giliran Zabx berikutnya', () => {
    const m = mesinBaru(2);
    sampaiGiliran(m, 'zabx');
    m.ubah((s) => { for (const id in s.tokoh) s.tokoh[id].hp = 5000; s.tokoh.zabx.energi = 2; });
    aksi(m, 'zabx', 'jaga');
    expect(m.lihat().jaga).toBe(true);
    sampaiGiliran(m, 'khade');
    expect(m.lihat().jaga).toBe(true);
    const ev = aksi(m, 'khade', 'sinar', 'inti');
    expect(cari(ev, 'status')).toMatchObject({ nama: 'jaga', aktif: false });
  });
  it('Guncang Bumi memberi Break +30 menggantikan +9', () => {
    const m = mesinBaru(2);
    sampaiGiliran(m, 'zabx');
    m.ubah((s) => { s.tokoh.zabx.energi = 4; s.naga.break = 0; });
    aksi(m, 'zabx', 'guncang', 'inti');
    expect(m.lihat().naga.break).toBe(30);
  });
});

describe('aksi tambahan dan oper', () => {
  it('aksi tambahan tidak memberi aksi tambahan lagi', () => {
    const m = mesinBaru(2);
    aksi(m, 'meer', 'percik', 'sayap');
    expect(m.lihat().status).toBe('aksiTambahan');
    const ev = aksi(m, 'meer', 'percik', 'sayap');
    expect(cari(ev, 'aksiTambahan')).toBeUndefined();
    expect(m.lihat().giliran).toBe('aruna');
  });
  it('oper memberi rekan aksi +20% dan giliran rekan tidak hilang', () => {
    const m = mesinBaru(2);
    expect(m.kirim({ jenis: 'oper', dari: 'meer', ke: 'zabx' })).toEqual([]);
    aksi(m, 'meer', 'percik', 'sayap');
    const ev = m.kirim({ jenis: 'oper', dari: 'meer', ke: 'aruna' });
    expect(cari(ev, 'oper')).toEqual({ jenis: 'oper', dari: 'meer', ke: 'aruna' });
    expect(cari(ev, 'giliran')).toMatchObject({ siapa: 'aruna', ekstra: true });
    const pukul = aksi(m, 'aruna', 'tebas', 'ekor');
    dekat(cari(pukul, 'kena').jumlah, 36 * 1.5 * 1.2);
    expect(cari(pukul, 'aksiTambahan')).toBeUndefined();
    expect(m.lihat()).toMatchObject({ giliran: 'aruna', status: 'pilihAksi', ekstra: null });
  });
  it('oper ditolak untuk diri sendiri, yang tumbang, dan yang terkena Bungkam', () => {
    const m = mesinBaru(2);
    aksi(m, 'meer', 'percik', 'sayap');
    m.ubah((s) => { s.tokoh.zabx.hp = 0; s.tokoh.khade.bungkam = true; });
    for (const ke of ['meer', 'zabx', 'khade']) expect(m.kirim({ jenis: 'oper', dari: 'meer', ke })).toEqual([]);
    expect(m.lihat().status).toBe('aksiTambahan');
  });
  it('jurus rekan hasil oper tetap memakai Energi rekan itu', () => {
    const m = mesinBaru(2);
    aksi(m, 'meer', 'percik', 'sayap');
    m.kirim({ jenis: 'oper', dari: 'meer', ke: 'aruna' });
    expect(aksi(m, 'aruna', 'langit', 'inti')).toEqual([]);
    expect(cari(aksi(m, 'aruna', 'zirah', 'inti'), 'pakaiEnergi')).toMatchObject({ tokoh: 'aruna', jumlah: 2, kini: 0 });
  });
});

describe('Break', () => {
  it('penuh: serangan bersama 5%, meter ke 0, naga lewat satu giliran, damage x1,3', () => {
    const m = mesinBaru(2, (s) => { s.naga.break = 97; for (const b of Object.values(s.naga.bagian)) b.hp = 0; });
    const ev = aksi(m, 'meer', 'percik', 'inti');
    expect(cari(ev, 'breakPenuh')).toMatchObject({ jumlah: 95 });
    expect(m.lihat().naga).toMatchObject({ break: 0, jatuh: true });
    const pukul = aksi(m, 'aruna', 'tebas', 'inti');
    dekat(cari(pukul, 'kena').jumlah, 36 * 1.3);
    expect(cari(pukul, 'breakNaik')).toBeUndefined();
    expect(jenis(pukul).slice(-2)).toEqual(['breakSelesai', 'giliran']);
    expect(m.lihat()).toMatchObject({ giliran: 'khade' });
    dekat(cari(aksi(m, 'khade', 'sinar', 'inti'), 'kena').jumlah, 26);
  });
  it('pergantian fase diputar lebih dulu daripada Break', () => {
    const m = mesinBaru(2, (s) => { s.naga.break = 97; s.naga.hp = 1260; });
    const urut = jenis(aksi(m, 'meer', 'percik', 'inti')).filter((j) => ['gantiFase', 'breakPenuh'].includes(j));
    expect(urut).toEqual(['gantiFase', 'breakPenuh']);
  });
  it('HP habis saat serangan bersama berarti menang', () => {
    const m = mesinBaru(2, (s) => { s.naga.break = 97; s.naga.hp = 100; s.fase = 3; });
    const ev = aksi(m, 'meer', 'percik', 'inti');
    expect(jenis(ev).slice(-1)).toEqual(['menang']);
    expect(m.lihat().status).toBe('menang');
  });
});

describe('fase dan kasus tepi', () => {
  it('melewati dua batas sekaligus hanya memutar satu pergantian, langsung ke fase terakhir', () => {
    const m = mesinBaru(2, (s) => { s.naga.hp = 640; });
    const ev = aksi(m, 'meer', 'percik', 'inti');
    expect(semua(ev, 'gantiFase')).toEqual([{ jenis: 'gantiFase', fase: 3 }]);
  });
  it('sisa damage tidak pindah ke bagian lain; Break +18; niat yang memakainya langsung diganti', () => {
    const m = mesinBaru(2, (s) => { s.naga.bagian.sayap.hp = 5; s.niat = { serangan: 'gelombang', sasaran: ['meer'] }; });
    const ev = aksi(m, 'meer', 'percik', 'sayap');
    expect(cari(ev, 'bagianHancur')).toEqual({ jenis: 'bagianHancur', bagian: 'sayap', seranganHilang: ['gelombang'] });
    const niat = cari(ev, 'niat');
    expect(niat.berubah).toBe(true);
    expect(niat.serangan).not.toBe('gelombang');
    const n = m.lihat().naga;
    expect(n.bagian.kepala.hp + n.bagian.cakar.hp + n.bagian.ekor.hp).toBe(130 + 130 + 165);
    expect(semua(ev, 'breakNaik').reduce((a, e) => a + e.jumlah, 0)).toBe(5 + 18 + 4);
  });
  it('bagian sasaran yang sudah hancur dialihkan ke inti tanpa aksi tambahan', () => {
    const m = mesinBaru(2, (s) => { s.naga.bagian.sayap.hp = 0; });
    const ev = aksi(m, 'meer', 'percik', 'sayap');
    expect(cari(ev, 'kena')).toMatchObject({ sasaran: 'inti', lemah: false });
    expect(cari(ev, 'aksiTambahan')).toBeUndefined();
  });
  it('ringkasan menang memuat data layar hasil', () => {
    const m = mesinBaru(2, (s) => { s.naga.hp = 5; s.fase = 3; s.naga.bagian.ekor.hp = 0; s.tokoh.khade.hp = 0; });
    expect(cari(aksi(m, 'meer', 'percik', 'inti'), 'menang')).toMatchObject({ hancur: 1, berdiri: 3, tangkisan: 0, pukulan: 0, sisaHp: 0 });
    expect(aksi(m, 'aruna', 'tebas', 'inti')).toEqual([]);
  });
  it('perintah asing dan perintah di luar statusnya tidak mengubah apa pun', () => {
    const m = mesinBaru(2);
    const awal = m.lihat();
    for (const p of [null, {}, { jenis: 'terbang' }, { jenis: 'tahan', cara: 'tangkis', waktu: 5 }, { jenis: 'lewat', waktu: 9e9 },
      { jenis: 'mulaiSerangan', waktu: 0 }, { jenis: 'ulangiSerangan' }, { jenis: 'aksi', tokoh: 'aruna', jurus: 'tebas', sasaran: 'inti' },
      { jenis: 'aksi', tokoh: 'meer', jurus: 'percik', sasaran: 'awan' }]) expect(m.kirim(p)).toEqual([]);
    expect(m.lihat()).toEqual(awal);
  });
});
