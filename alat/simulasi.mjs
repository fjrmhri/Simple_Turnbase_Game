// 9.000 pertarungan terhadap mesin asli di src/tempur, lalu memeriksa syarat keseimbangan di DOCUMENTATION.md.
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { buatMesin } from '../src/tempur/mesin.js';
import { buatAcak } from '../src/tempur/acak.js';
import { PEMAIN, STRATEGI, pilihAksi, pilihOper, pilihTahan } from './pemain.mjs';

const BATAS_PERINTAH = 4000;

export function tarung(seed, pemain, strategi) {
  const m = buatMesin();
  const r = buatAcak(seed * 7919 + 13);
  m.mulai(seed);
  let jam = 0;
  let aksiNaga = 0;
  for (let i = 0; i < BATAS_PERINTAH; i += 1) {
    const s = m.lihat();
    if (s.status === 'menang' || s.status === 'kalah') {
      return { hasil: s.status, aksi: s.catatan.aksi, ronde: s.ronde, oper: s.catatan.oper, serempak: s.catatan.serempak, aksiNaga };
    }
    if (s.status === 'seranganNaga') {
      jam += 10000;
      aksiNaga += 1;
      m.kirim({ jenis: 'mulaiSerangan', waktu: jam });
      const { pukulan } = m.lihat().serangan;
      for (const p of pukulan) {
        const cara = pilihTahan(pemain, s.jaga, r);
        if (cara) m.kirim({ jenis: 'tahan', cara, waktu: p.waktu });
      }
      m.kirim({ jenis: 'lewat', waktu: jam + 5000 });
      continue;
    }
    if (s.status === 'aksiTambahan') {
      const ke = pilihOper(s, strategi, r);
      if (ke) { m.kirim({ jenis: 'oper', dari: s.giliran, ke }); continue; }
    }
    const ev = m.kirim(pilihAksi(s, strategi, r));
    if (!ev.length) return { hasil: 'buntu', aksi: s.catatan.aksi };
  }
  return { hasil: 'buntu', aksi: 0 };
}

const tengah = (daftar) => [...daftar].sort((a, b) => a - b)[daftar.length >> 1] ?? 0;

function satuBaris(nama, strategi, jumlah) {
  const semua = Array.from({ length: jumlah }, (_, i) => tarung(i + 1, PEMAIN[nama], strategi));
  const menang = semua.filter((x) => x.hasil === 'menang');
  return [`${nama}/${strategi}`, {
    menang: (100 * menang.length) / jumlah,
    aksi: tengah(menang.map((x) => x.aksi)),
    ronde: tengah(menang.map((x) => x.ronde)),
    oper: tengah(menang.map((x) => x.oper)),
    buntu: semua.filter((x) => x.hasil === 'buntu').length,
  }];
}

export async function simulasi(jumlah = 1000) {
  const tugas = Object.keys(PEMAIN).flatMap((n) => STRATEGI.map((s) => [n, s, jumlah]));
  const hasil = new Map();
  const n = Math.min(tugas.length, availableParallelism());
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((jadi, gagal) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: tugas.filter((_x, i) => i % n === k) });
    w.on('message', (baris) => { for (const [k1, v] of baris) hasil.set(k1, v); });
    w.on('error', gagal);
    w.on('exit', jadi);
  })));
  return Object.fromEntries(tugas.map(([a, b]) => [`${a}/${b}`, hasil.get(`${a}/${b}`)]));
}

export function periksaSyarat(h) {
  const gagal = [];
  const syarat = (ok, pesan) => { if (!ok) gagal.push(pesan); };
  for (const [k, v] of Object.entries(h)) syarat(v.buntu === 0, `${k}: buntu ${v.buntu}`);
  const p = h['pemula/bagian'];
  syarat(p.menang >= 50 && p.menang <= 75, `pemula/bagian menang ${p.menang}%, syarat 50-75%`);
  const s = h['sedang/bagian'];
  syarat(s.aksi >= 35 && s.aksi <= 45, `sedang/bagian median ${s.aksi} aksi, syarat 35-45`);
  for (const n of Object.keys(PEMAIN)) {
    const b = h[`${n}/bagian`];
    const i = h[`${n}/inti`];
    syarat(i.menang <= b.menang, `${n}: inti lebih sering menang (${i.menang}% > ${b.menang}%)`);
    syarat(!i.menang || i.aksi >= b.aksi, `${n}: inti lebih cepat (${i.aksi} < ${b.aksi})`);
  }
  return gagal;
}

if (!isMainThread) {
  parentPort.postMessage(workerData.map((x) => satuBaris(...x)));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mulai = Date.now();
  const h = await simulasi(Number(process.argv[2]) || 1000);
  for (const [k, v] of Object.entries(h)) {
    console.log(k.padEnd(15), `menang ${v.menang.toFixed(1)}%`.padEnd(14), `aksi ${v.aksi}`.padEnd(8), `ronde ${v.ronde}`.padEnd(9), `oper ${v.oper}`.padEnd(7), `buntu ${v.buntu}`);
  }
  const gagal = periksaSyarat(h);
  console.log(gagal.length ? `GAGAL\n${gagal.join('\n')}` : `Semua syarat keseimbangan terpenuhi (${((Date.now() - mulai) / 1000).toFixed(1)} dtk)`);
  if (gagal.length) process.exitCode = 1;
}
