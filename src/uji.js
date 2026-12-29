// Keadaan beku untuk pengujian (RENCANA bagian 13). Hanya berjalan bila alamat memuat parameter uji.
import { DATA } from './tempur/data.js';
import { NAMA_TOKOH, aturPalet, dunia, siapkanArena, siapkanKoto, siapkanSetCerita, siapkanTokoh, siapkanWarga } from './adegan/dunia.js';
import * as T from 'three';
import { kamera, scene } from './adegan/panggung.js';
import { bingkai, jam as jamPanggung } from './adegan/putaran.js';
import { alurCerita } from './cerita/alurCerita.js';
import { KALAH, PEMBUKA, PENUTUP } from './cerita/adegan.js';
import { judul } from './cerita/judul.js';
import { pemutar } from './cerita/pemutar.js';
import { pilihan } from './koreografi/pilihan.js';
import { titikBagian } from './koreografi/jurus.js';
import { tarung } from './koreografi/tarung.js';
import { gudang, ubah } from './gudang.js';
import { bacaParameter, parameter } from './parameter.js';
import { waktu } from './waktu.js';

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const LANGKAH = 1000 / 40;
const HP_FASE = [0, 1425, 1150, 560];
const PEMILIK = Object.fromEntries(NAMA_TOKOH.flatMap((n) => DATA.jurus[n].map((j) => [j.id, n])));
const LEMAH = Object.fromEntries(Object.entries(DATA.bagian).map(([b, d]) => [d.elemen, b]));

/** Keadaan pertarungan dari parameter alamat, diterapkan pada mesin asli. */
export function keadaanUji(p) {
  const peristiwa = { break: 'tebas', fase2: 'tebas', fase3: 'tebas' }[p.serangan];
  const jurus = peristiwa ?? p.serangan;
  const giliran = p.giliran ?? PEMILIK[jurus] ?? 'aruna';
  const fase = p.serangan === 'fase2' ? 1 : p.serangan === 'fase3' ? 2 : p.fase ?? 1;
  return (s) => {
    const naga = DATA.serangan[p.serangan];
    s.fase = fase;
    s.urutan = [...DATA.urutan[fase - 1]];
    s.naga.hp = p.serangan === 'fase2' ? 1262 : p.serangan === 'fase3' ? 632 : HP_FASE[fase];
    s.naga.break = p.serangan === 'break' ? 96 : 56;
    for (const b of p.hancur) s.naga.bagian[b].hp = 0;
    const energi = { meer: 3, aruna: 4, khade: 4, zabx: 4 };
    const hp = { meer: 88, aruna: 126, khade: 140, zabx: 172 };
    for (const n of NAMA_TOKOH) { s.tokoh[n].energi = energi[n]; s.tokoh[n].hp = hp[n]; }
    if (p.serangan === 'pulihkan') s.tokoh[p.sasaran ?? 'aruna'].hp = 38;
    if (p.serangan === 'fajar') { s.tokoh.aruna.hp = 0; s.tokoh.meer.hp = 40; }
    s.tokoh[giliran].energi = Math.max(s.tokoh[giliran].energi, 4);
    if (naga) {
      s.giliran = 'naga';
      s.indeks = 2;
      s.status = 'seranganNaga';
      s.niat = { serangan: p.serangan, sasaran: naga.semua ? ['meer', 'aruna', 'khade', 'zabx'] : [p.sasaran ?? 'zabx'] };
    } else {
      s.giliran = s.pemilikGiliran = giliran;
      s.indeks = s.urutan.indexOf(giliran);
      s.status = 'pilihAksi';
      const [serangan, sasaran] = p.hancur.includes('sayap') ? ['semburan', ['zabx']] : ['gelombang', ['meer', 'aruna', 'khade', 'zabx']];
      s.niat = { serangan, sasaran };
    }
  };
}

let jam = 100000;
function maju(ms, setiap = () => {}) {
  const n = Math.max(1, Math.ceil(ms / LANGKAH));
  for (let i = 0; i < n; i += 1) { jam += ms / n; waktu.bekukan(jam); setiap(jam); bingkai(ms / n / 1000, false); }
}
async function potret() {
  // beri kesempatan antarmuka React menyusul, lalu gambar satu bingkai
  await tidur(60);
  bingkai(1e-4, false);
  await tidur(450);
  bingkai(1e-4, true);
  window.SIAP = 1;
}

async function serangan(p) {
  const naga = DATA.serangan[p.serangan];
  await Promise.all([siapkanTokoh(), siapkanArena()]);
  waktu.bekukan(jam);
  tarung.mulai({ seed: p.seed ?? 7, keadaan: keadaanUji(p) });
  ubah({ layar: 'tarung' });
  maju(700);
  await tidur(30);
  if (naga) {
    for (let i = 0; i < 200 && !tarung.serangan; i += 1) maju(LANGKAH);
    const awal = tarung.serangan.isyarat;
    const tekan = p.hasil === 'tangkis' || p.hasil === 'hindar' ? naga.kena.map((k) => awal + k) : [];
    while (jam < awal + p.bingkai - 0.01) maju(Math.min(LANGKAH, awal + p.bingkai - jam), (t) => { if (tekan.length && t >= tekan[0] - 12) { tekan.shift(); tarung.tahan(p.hasil, t); } });
  } else if (p.serangan) {
    const id = { break: 'tebas', fase2: 'tebas', fase3: 'tebas' }[p.serangan] ?? p.serangan;
    const pemilik = PEMILIK[id];
    const jurus = DATA.jurus[pemilik].find((j) => j.id === id);
    const sasaran = p.sasaran ?? (jurus.sasaran === 'rekan' ? 'aruna' : LEMAH[DATA.tokoh[pemilik].elemen]);
    tarung.perintahkan({ jenis: 'aksi', tokoh: pemilik, jurus: id, sasaran: jurus.sasaran === 'tanpa' ? undefined : sasaran });
    maju(Math.max(1, p.bingkai));
  } else {
    maju(Math.max(1, p.bingkai ?? 600));
    if (p.sasaran) { await tidur(60); pilihan.pilih(0); pilihan.sorotSasaran(p.sasaran); maju(500); }
  }
  await potret();
}

/** Membekukan satu saat menurut parameter alamat dan merender satu bingkai. */
export async function bekukan(p) {
  const layar = p.layar ?? (p.adegan ? 'cerita' : p.serangan || p.giliran || p.fase ? 'tarung' : 'judul');
  const langkah = (dt) => bingkai(dt, false);
  window.SIAP = 0;
  judul.lepas();
  pemutar.lepas();
  tarung.hentikan();
  waktu.bekukan(jam);
  if (layar === 'tarung') { await serangan(p); return; }
  if (layar === 'judul') { await siapkanKoto(); judul.pasang(); ubah({ layar: 'judul' }); for (let i = 0; i < 20; i += 1) langkah(1 / 30); await potret(); return; }
  if (layar === 'cerita') {
    await Promise.all([siapkanTokoh(), siapkanWarga(), siapkanArena(), siapkanSetCerita()]);
    ubah({ layar: 'cerita', hasil: null, siapPanel: false });
    alurCerita.bekukan(PEMBUKA, (p.adegan ?? 1) - 1, p.bingkai, langkah);
  } else if (layar === 'kalah') {
    await Promise.all([siapkanTokoh(), siapkanArena()]);
    tarung.mulai({ seed: 7, keadaan: (s) => { keadaanUji({ ...p, fase: 3 })(s); for (const n of ['meer', 'khade', 'aruna']) s.tokoh[n].hp = 0; } });
    maju(200);
    tarung.hentikan();
    aturPalet('fase3', { kunci: 1.4 });
    alurCerita.bekukan([KALAH], 0, p.bingkai, langkah);
    ubah({ layar: 'kalah', siapPanel: p.bingkai >= KALAH.durasi - 0.01, ...(p.bingkai >= KALAH.durasi - 0.01 ? { teks: null, bilah: false } : {}), hasil: { menang: false, sisaHp: 412, fase: 3 } });
  } else {
    await Promise.all([siapkanTokoh(), siapkanArena(), siapkanKoto()]);
    tarung.mulai({ seed: 7, keadaan: keadaanUji({ ...p, fase: 3, hancur: p.hancur.length ? p.hancur : ['kepala', 'ekor', 'cakar'] }) });
    maju(200);
    tarung.hentikan();
    const i = layar === 'hasil' ? 1 : (p.adegan ?? 1) - 1;
    alurCerita.bekukan(PENUTUP, i, layar === 'hasil' ? 8.6 : p.bingkai, langkah);
    ubah({ layar: layar === 'hasil' ? 'hasil' : 'penutup', hasil: { menang: true, waktu: 442, tangkisan: 31, pukulan: 44, hancur: 3, berdiri: 4, tumbang: [] }, ...(layar === 'hasil' ? { siapPanel: true, teks: null, bilah: false } : {}) });
  }
  await potret();
}
let sasaranUji = null;
/** Jumlah piksel NaN atau tak hingga pada cahaya mentah, sebelum disaring pasca-proses. */
function pikselRusak(l = 1024, t = 640) {
  const r = dunia.renderer;
  sasaranUji ??= { rt: new T.WebGLRenderTarget(l, t, { type: T.FloatType }), isi: new Float32Array(l * t * 4) };
  r.setRenderTarget(sasaranUji.rt);
  r.clear();
  r.render(scene, kamera);
  r.readRenderTargetPixels(sasaranUji.rt, 0, 0, l, t, sasaranUji.isi);
  r.setRenderTarget(null);
  let n = 0;
  for (let i = 0; i < sasaranUji.isi.length; i += 4) if (!Number.isFinite(sasaranUji.isi[i] + sasaranUji.isi[i + 1] + sasaranUji.isi[i + 2])) n += 1;
  return n;
}
if (globalThis.window) {
  window.UJI = {
    waktu, tarung, alurCerita, gudang, dunia, bingkai, pilihan, kamera, pikselRusak, titikBagian,
    mulaiAdegan: (no) => { pemutar.pasang(PEMBUKA[no - 1]); jamPanggung.lingkungan = 20; },
    keAdegan: (t, dt) => { pemutar.ke(t); jamPanggung.lingkungan = 20 + t - dt; bingkai(dt, false); },
    /** Membekukan saat lain tanpa memuat ulang halaman; hanya pada halaman yang dibuka dengan ?bingkai=. */
    saat: (kueri) => { Object.assign(parameter, bacaParameter(kueri)); return bekukan(parameter); },
  };
}
