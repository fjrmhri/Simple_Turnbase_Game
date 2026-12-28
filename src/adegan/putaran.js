import { U } from './bahan.js';
import { buatLampu } from './lampu.js';
import { buatPartikel } from './partikel.js';
import { kamera, langkahkan, panggung, scene, segarkanBayangan } from './panggung.js';
import { buatPasca } from './Pascaproses.jsx';
import { waktu } from '../waktu.js';

export const jam = { lingkungan: 20, langkah: 0 };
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

/** Satu langkah simulasi; `gambar` false dipakai saat memajukan waktu tanpa merender. */
export function bingkai(dt, gambar = true) {
  jam.langkah = dt;
  jam.lingkungan += dt;
  partikel.mulai();
  lampu.mulai();
  langkahkan(waktu.kini(), dt);
  U.waktu.value = jam.lingkungan;
  lampu.selesai();
  if (!gambar) return;
  partikel.selesai(tinggi);
  kamera.updateMatrixWorld();
  segarkanBayangan();
  pasca.gambar(jam.lingkungan, dt);
}
