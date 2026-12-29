import { audio } from './audio/pemutar.js';
import { MUAT } from './audio/daftar.js';
import { muatBunyi } from './audio/pemutar.js';
import { aturPalet, dunia, lepasSetCerita, panaskan, siapkanArena, siapkanKoto, siapkanSetCerita, siapkanTokoh, siapkanWarga } from './adegan/dunia.js';
import { jam } from './adegan/putaran.js';
import { alurCerita } from './cerita/alurCerita.js';
import { judul } from './cerita/judul.js';
import { gudang, ubah } from './gudang.js';
import { tarung } from './koreografi/tarung.js';
import { tirai } from './ui/tirai.js';
import { waktu } from './waktu.js';

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
let giliranMuat = 0; // mencegah dua perpindahan layar berjalan bersamaan
let suasana = null;

function gantiSuasana(kunci, db = 0) { suasana?.henti(0.8); suasana = kunci ? audio.suasana(kunci, db, 1.2) : null; }

/** Memuat bertahap: koto dahulu, lalu tokoh dan musik selama layar judul, sisanya selama cutscene. */
export async function muatAwal() {
  const bagian = { koto: 0, bunyi: 0, tokoh: 0 };
  const maju = () => ubah({ kemajuan: Math.min(0.999, bagian.koto * 0.62 + bagian.bunyi * 0.08 + bagian.tokoh * 0.3) });
  try {
    await Promise.all([
      siapkanKoto((k) => { bagian.koto = k; maju(); }),
      muatBunyi(MUAT.awal).then(() => { bagian.bunyi = 1; maju(); }),
      document.fonts?.ready,
    ]);
  } catch (e) { gagal(e); return; }
  judul.pasang();
  await panaskan([dunia.koto]);
  ubah({ kemajuan: 1 });
  await tidur(60);
  if (gudang().layar === 'muat') ubah({ layar: 'judul' });
  // latar belakang: tidak menahan layar judul
  latar();
}
function gagal(e) {
  console.warn(e.message);
  ubah({ galat: { pesan: 'Sebagian berkas gim gagal dimuat. Periksa sambungan internet, lalu coba lagi.' } });
}
let janjiLatar = null;
function latar() {
  janjiLatar ??= (async () => {
    await muatBunyi(MUAT.judul);
    await siapkanTokoh();
    await siapkanArena();
    muatBunyi(MUAT.efek).then(() => muatBunyi(MUAT.tarung));
    await panaskan([dunia.arena, dunia.naga, ...Object.values(dunia.tokoh)]);
  })();
  janjiLatar.catch((e) => { janjiLatar = null; gagal(e); });
  return janjiLatar;
}

export async function keJudul() {
  const no = (giliranMuat += 1);
  tarung.hentikan();
  alurCerita.hentikan();
  waktu.lanjut();
  audio.hentikanTarung(0.5);
  audio.hentikanCerita(0.4);
  tirai.gelap(1);
  ubah({ menu: null, pastikan: null, teks: null, bilah: false, kalimat: null, tulisan: null, petunjuk: null, layar: 'muat', kemajuan: dunia.koto ? 1 : 0.2 });
  try { await siapkanKoto((k) => ubah({ kemajuan: k })); } catch (e) { gagal(e); return; }
  if (no !== giliranMuat) return;
  judul.pasang();
  tirai.gelap(0);
  ubah({ layar: 'judul' });
  audio.musik('musik-judul', { masuk: 1.2 });
  gantiSuasana('suasana-sungai', -4);
}

/** Masukan pertama pemain: suara baru boleh dibuat di sini, lalu musik judul masuk satu detik kemudian. */
let sudahBangun = false;
export async function masukanPertama() {
  if (sudahBangun) return;
  sudahBangun = true;
  if (!(await audio.bangunkan())) { sudahBangun = false; return; }
  await muatBunyi(MUAT.judul);
  if (gudang().layar === 'judul') { audio.musik('musik-judul', { masuk: 1.2, saat: audio.kini() + 1 }); gantiSuasana('suasana-sungai', -4); }
}

async function siap(butuh, no) {
  tirai.gelap(1);
  ubah({ layar: 'muat', kemajuan: 0.05, menu: null });
  let selesai = 0;
  const satu = (j) => j.then(() => { selesai += 1; if (no === giliranMuat) ubah({ kemajuan: 0.05 + (0.95 * selesai) / butuh.length }); });
  try { await Promise.all(butuh.map((f) => satu(f()))); } catch (e) { gagal(e); return false; }
  return no === giliranMuat;
}

/** "Mulai": cutscene otomatis hanya pada permainan pertama. */
export async function mulaiMain() {
  if (gudang().pengaturan.sudahCerita) return keTarung();
  return keCerita();
}

export async function keCerita() {
  const no = (giliranMuat += 1);
  await audio.bangunkan();
  audio.hentikanMusik(0.5);
  gantiSuasana(null);
  if (!(await siap([siapkanTokoh, siapkanWarga, siapkanArena, siapkanSetCerita, () => muatBunyi([...MUAT.judul, ...MUAT.efek])], no))) return;
  judul.lepas();
  await panaskan([dunia.tangga, dunia.malam, ...dunia.warga]);
  if (no !== giliranMuat) return;
  tirai.gelap(0);
  ubah({ layar: 'cerita' });
  alurCerita.pembuka((sisa) => selesaiCerita(sisa));
  // lapisan pertarungan dimuat selama cutscene lalu dijadwalkan tepat pada akhir detik ke-75
  muatBunyi(MUAT.tarung).then(() => audio.jadwalkanTarung());
}
function selesaiCerita(sisa) {
  gudang().atur({ sudahCerita: true });
  if (sisa !== null) {
    // adegan 8 menyambung ke pertarungan tanpa potongan
    audio.hentikanCerita(0.1, true);
    masukTarung(true);
    jam.lingkungan = 30;
    setTimeout(lepasSetCerita, 1500);
  } else keTarung();
}

function masukTarung(sambung, keadaan = null) {
  ubah({ layar: 'tarung', menu: null, teks: null, bilah: false });
  tarung.mulai({ sambung, keadaan, saatAkhir: akhirTarung });
  if (!audio.tarung) { const awal = audio.kini(); if (!audio.mulaiTarung(1)) muatBunyi(MUAT.tarung).then(() => { if (tarung.aktif) audio.susulkanTarung(tarung.tampil.fase, awal); }); }
  gantiSuasana('suasana-angin', -2);
}
export async function keTarung(keadaan = null) {
  const no = (giliranMuat += 1);
  await audio.bangunkan();
  audio.hentikanMusik(0.5);
  gantiSuasana(null);
  tarung.hentikan();
  alurCerita.hentikan();
  if (!(await siap([siapkanTokoh, siapkanArena, () => muatBunyi([...MUAT.efek, ...MUAT.tarung])], no))) return;
  judul.lepas();
  waktu.lanjut();
  lepasSetCerita();
  tirai.gelap(0);
  masukTarung(false, keadaan);
}

async function akhirTarung(hasil) {
  gudang().atur({ sudahMain: true });
  tarung.hentikan();
  if (!hasil.menang) { ubah({ layar: 'kalah', hasil, siapPanel: false }); aturPalet('fase3', { kunci: 1.4 }); alurCerita.kalah(() => ubah({ siapPanel: true, teks: null, bilah: false })); return; }
  ubah({ layar: 'penutup', hasil, siapPanel: false });
  // set fajar disusun selama adegan pertama penutup
  const koto = siapkanKoto();
  let tersusun = false;
  koto.then(async () => { await panaskan([dunia.koto]); tersusun = true; });
  alurCerita.penutup(() => {
    ubah({ layar: 'hasil', siapPanel: true, teks: null, bilah: false });
    setTimeout(() => { if (gudang().layar === 'hasil') { audio.musik('musik-judul', { masuk: 3, pudar: 2.5, db: -4.4 }); gantiSuasana('suasana-sungai', -6); } }, 6000);
  }, (t, i) => { if (i === 0 && t > 5.6 && !tersusun) tirai.gelap((t - 5.6) / 0.4); });
}

export async function kePenutup(hasil) {
  const no = (giliranMuat += 1);
  if (!(await siap([siapkanTokoh, siapkanArena, siapkanKoto], no))) return;
  tirai.gelap(0);
  judul.lepas();
  akhirTarung(hasil);
}

export function cobaLagi() { audio.hentikanMusik(0.4); return keTarung(); }

// ---- jeda ----
export function jeda() {
  const g = gudang();
  if (g.menu) return;
  if (g.layar === 'tarung') { tarung.jeda(true); ubah({ menu: 'jeda' }); audio.redam(true, 0.2); } else if (g.layar === 'cerita') { alurCerita.jeda(true); ubah({ menu: 'jedaCerita' }); }
}
export function lanjutkan() {
  const g = gudang();
  if (g.menu === 'jedaCerita') { ubah({ menu: null }); alurCerita.jeda(false); return; }
  if (g.layar === 'tarung') { ubah({ menu: null, pastikan: null }); audio.redam(false, 0.2); audio.bangunkan(); tarung.jeda(false); } else ubah({ menu: null, pastikan: null });
}
