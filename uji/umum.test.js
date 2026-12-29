import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { BUNYI_PEMBUKA, DAFTAR, LAPISAN, MUAT, SUASANA_PEMBUKA, VOLUME_FASE } from '../src/audio/daftar.js';
import { DATA } from '../src/tempur/data.js';
import { BAWAAN, bacaPengaturan, bersihkan, simpanPengaturan } from '../src/pengaturan.js';
import { KUALITAS, TINGKAT } from '../src/adegan/kualitas.js';
import { bacaParameter } from '../src/parameter.js';

describe('audio', () => {
  test('setiap kunci punya berkas webm dan mp3, dan setiap berkas punya kunci', () => {
    const berkas = readdirSync('public/audio');
    const kunci = Object.keys(DAFTAR).sort();
    for (const e of ['webm', 'mp3']) expect(berkas.filter((n) => n.endsWith(e)).map((n) => n.slice(0, -e.length - 1)).sort()).toEqual(kunci);
  });
  test('semua bunyi termasuk salah satu urutan muat', () => {
    const muat = new Set(Object.values(MUAT).flat());
    expect(Object.keys(DAFTAR).filter((k) => !muat.has(k))).toEqual([]);
  });
  test('jadwal cutscene sama dengan tabel 11.4', () => {
    const pada = (k) => BUNYI_PEMBUKA.filter((b) => b[0] === k).map((b) => b[1]);
    expect(pada('naga-isyarat')).toEqual([38.7, 70.5]);
    expect(pada('naga-sayap')).toEqual([27.6, 28.7, 29.8, 30.8, 31.7, 32.6, 33.5, 34.35, 36.3, 37.4, 45.2, 46.1, 54.6, 55.4, 57.6, 58.5, 59.4]);
    expect(pada('naga-sembur')).toEqual([39.2, 41.5, 62.6]);
    expect(pada('naga-auman')).toEqual([32.55, 62, 71.95]);
    expect(pada('naga-hinggap')).toEqual([60.4, 71.25]);
    expect(pada('naga-hisap')).toEqual([66.4]);
    expect(pada('tokoh-tebas')).toEqual([19.45, 20.3]);
    expect(pada('tokoh-api')).toContain(24.3);
    expect(pada('tempur-balok')).toEqual([53.1]);
    expect(pada('tempur-hancur')).toEqual([71.25]);
    for (const [k, a, , , , potong] of BUNYI_PEMBUKA) { expect(DAFTAR[k]).toBeTruthy(); expect(a + (potong ?? 0)).toBeLessThan(75); }
    for (const [, a, b] of SUASANA_PEMBUKA) expect(b).toBeGreaterThan(a);
  });
  test('lapisan pertarungan sama panjang dan volumenya bertambah menurut fase', () => {
    expect(new Set(LAPISAN.map((k) => DAFTAR[k].putar)).size).toBe(1);
    expect([1, 2, 3].map((f) => VOLUME_FASE[f].filter((v) => v > 0).length)).toEqual([1, 2, 3]);
  });
});

describe('pengaturan', () => {
  const gudang = (isi) => ({ isi, getItem() { return this.isi; }, setItem(_, v) { this.isi = v; } });
  test('nilai rusak kembali ke nilai awal', () => {
    expect(bersihkan(null)).toEqual(BAWAAN);
    expect(bersihkan({ musik: 500, jendela: 9, kualitas: 'super', teks: '115', sudahMain: 'ya' })).toEqual({ ...BAWAAN, musik: 100 });
    expect(bacaPengaturan(gudang('{rusak'))).toEqual(BAWAAN);
  });
  test('penyimpanan yang ditolak tidak menghentikan gim', () => {
    const tolak = { getItem() { throw new Error('ditolak'); }, setItem() { throw new Error('penuh'); } };
    expect(bacaPengaturan(tolak)).toEqual(BAWAAN);
    expect(simpanPengaturan(BAWAAN, tolak)).toBe(false);
  });
  test('yang disimpan terbaca kembali', () => {
    const g = gudang(null);
    simpanPengaturan({ ...BAWAAN, musik: 35, teks: 130, petunjuk: { serang: true } }, g);
    expect(bacaPengaturan(g)).toEqual({ ...BAWAAN, musik: 35, teks: 130, petunjuk: { serang: true } });
  });
  test('gerak dikurangi mematikan parallax dan guncangan, tetapi pilihan pemain menang', () => {
    expect(bersihkan(null, true)).toMatchObject({ parallax: 'mati', guncangan: 'mati' });
    expect(bersihkan({ parallax: 'penuh' }, true)).toMatchObject({ parallax: 'penuh', guncangan: 'mati' });
  });
});

describe('parameter dan kualitas', () => {
  test('parameter alamat yang salah diabaikan', () => {
    const p = bacaParameter('?layar=entah&giliran=aruna&hancur=ekor,siku&bingkai=1.5&mx=&seed=12');
    expect(p).toMatchObject({ layar: null, giliran: 'aruna', hancur: ['ekor'], bingkai: 1.5, mx: null, seed: 12, beku: true });
  });
  test('tingkat kualitas menurun berurutan dan Megah tidak dikurangi', () => {
    expect(KUALITAS.megah).toMatchObject({ msaa: 8, ssao: 1, bayangan: [2048, 2048, 2048], jenjangSelang: [1, 1, 1], api: { peta: 1024, selang: 1, pelaku: false }, lampu: 10, pantulan: 1, sederhana: false, butir: 1, rumput: 1, efek: true });
    const angka = (n) => TINGKAT.map((t) => KUALITAS[t][n]);
    for (const n of ['skala', 'msaa', 'ssao', 'butir', 'rumput', 'lampu', 'pantulan']) expect(angka(n)).toEqual([...angka(n)].sort((a, b) => a - b));
  });
  test('setiap model yang dirujuk tersedia', () => {
    for (const n of ['aruna', 'meer', 'khade', 'zabx', 'warga']) expect(existsSync(`public/model/${n}.glb`)).toBe(true);
    expect(Object.keys(DATA.tokoh).length).toBe(4);
  });
});

describe('susunan', () => {
  const semua = (d) => readdirSync(d, { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && /\.jsx?$/.test(f.name)).map((f) => `${f.parentPath}/${f.name}`);
  test('tempur murni logika: hanya mengimpor berkas sesamanya dan tidak menyentuh DOM', () => {
    for (const f of semua('src/tempur')) {
      const isi = readFileSync(f, 'utf8');
      for (const [, dari] of isi.matchAll(/from '([^']+)'/g)) expect(dari, f).toMatch(/^\.\//);
      expect(isi, f).not.toMatch(/\b(document|window|performance|Date\.now|Math\.random)\b/);
    }
  });
  test('src tidak mengimpor purwarupa', () => {
    for (const f of semua('src')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/docs\/acuan/);
  });
});
