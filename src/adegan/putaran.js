import { U } from './bahan.js';
import { buatLampu } from './lampu.js';
import { buatPartikel } from './partikel.js';
import { kamera, langkahkan, panggung, scene, segarkanBayangan } from './panggung.js';
import { buatPasca } from './Pascaproses.jsx';
import { waktu } from '../waktu.js';
import { parameter } from '../parameter.js';

export const jam = { lingkungan: 20, langkah: 0, sumber: null };
/** Pengamat { mulai, selesai(kini) } yang dipanggil tepat sekali tiap frame layar, bukan tiap langkah simulasi. */
export const tiapBingkai = new Set();
export let partikel = null;
export let lampu = null;
export let pasca = null;
let tinggi = 720;

export function siapkanPutaran(renderer) {
  partikel = buatPartikel();
  lampu = buatLampu();
  scene.add(partikel.akar, lampu.akar);
  pasca = buatPasca(renderer);
  panggung.partikel = partikel;
  panggung.lampu = lampu;
  panggung.pasca = pasca;
}

export function ukurPutaran(l, t, tinggiPiksel) {
  kamera.aspect = l / t;
  kamera.updateProjectionMatrix();
  pasca.ukur(l, t);
  tinggi = tinggiPiksel;
}

/**
 * Satu bingkai. `jam.sumber` boleh memecah waktu yang tertinggal menjadi beberapa langkah supaya
 * cutscene dan pertarungan tetap mengikuti jamnya walau satu frame terlambat.
 */
export function bingkai(dt, gambar = true) {
  for (const d of jam.sumber ? jam.sumber(dt) : [dt]) langkahSimulasi(d);
  if (!gambar) return;
  lampu.selesai();
  partikel.selesai(tinggi);
  segarkanBayangan();
  if (!parameter.tanpaGambar) pasca.gambar(jam.lingkungan, dt);
}

export function langkahSimulasi(dt) {
  jam.langkah = dt;
  jam.lingkungan += dt;
  partikel.mulai();
  lampu.mulai();
  langkahkan(waktu.kini(), dt);
  U.waktu.value = jam.lingkungan;
}
