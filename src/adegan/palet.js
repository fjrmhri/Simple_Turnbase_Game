import * as T from 'three';
import { U } from './bahan.js';
import { csm, scene } from './panggung.js';

export const PALET = {
  fase1: { atas: '#080c1c', tengah: '#1f3a56', bawah: '#7fa3a8', kabut: '#27465c', kunci: '#c3dcea', isi: '#5d7d9c', tepi: '#a8dbe6', bulan: '#eef0e2', awan: '#8fb0b8', nyala: '#ff8a2e', tebal: 0.017, isi2: '#9fb8ff', bintang: 1 },
  fase2: { atas: '#1b1226', tengah: '#6b3344', bawah: '#e39a5e', kabut: '#63364a', kunci: '#ffc48a', isi: '#8a62b8', tepi: '#ffb469', bulan: '#ffe2b0', awan: '#d9794f', nyala: '#ff7a1e', tebal: 0.018, isi2: '#ffc48a', bintang: 1 },
  fase3: { atas: '#0c0508', tengah: '#54141a', bawah: '#d6482a', kabut: '#431218', kunci: '#ff8a6a', isi: '#7a3550', tepi: '#ff5a35', bulan: '#ff5a3a', awan: '#9c2018', nyala: '#ffb03a', tebal: 0.021, isi2: '#ff8a6a', bintang: 1 },
  siang: { atas: '#1f4c60', tengah: '#76a19e', bawah: '#f0c890', kabut: '#8ea59c', kunci: '#ffdcaa', isi: '#7d9cae', tepi: '#ffd9a4', bulan: '#fff0cf', awan: '#e0b48c', nyala: '#ffc070', tebal: 0.0125, isi2: '#ffdcaa', bintang: 0 },
  terbakar: { atas: '#091120', tengah: '#21394c', bawah: '#d08650', kabut: '#2d4150', kunci: '#a6c2d6', isi: '#4c6c86', tepi: '#ffab66', bulan: '#ffc890', awan: '#a34a2c', nyala: '#ff8a2e', tebal: 0.013, isi2: '#a6c2d6', bintang: 1 },
  fajar: { atas: '#263f58', tengah: '#a98a86', bawah: '#ffc27a', kabut: '#a58f84', kunci: '#ffc890', isi: '#7f92ac', tepi: '#ffd09a', bulan: '#fff0cf', awan: '#e0a07c', nyala: '#ffc070', tebal: 0.014, isi2: '#ffc890', bintang: 0 },
};
const WARNA = ['atas', 'tengah', 'bawah', 'kabut', 'kunci', 'isi', 'tepi', 'bulan', 'awan', 'nyala', 'isi2'];

const jadikan = (p) => ({ ...p, ...Object.fromEntries(WARNA.map((k) => [k, new T.Color(p[k])])) });
const SIAP = Object.fromEntries(Object.entries(PALET).map(([k, p]) => [k, jadikan(p)]));

// palet yang sedang berlaku; semua bahan membaca warna dari sini
export const kini = jadikan(PALET.fase1);
export const seragam = Object.fromEntries(WARNA.map((k) => [k, { value: kini[k] }]));
seragam.bintang = { value: 1 };
seragam.tebal = { value: kini.tebal };

export const hemisfer = new T.HemisphereLight('#5d7d9c', '#3a2030', 1.5);
export const pengisi = new T.DirectionalLight('#9fb8ff', 1.25);
pengisi.position.set(-8, 7, 14);
scene.add(hemisfer, pengisi);
scene.fog = new T.FogExp2(PALET.fase1.kabut, PALET.fase1.tebal);

const BAWAAN = { hemisfer: 1.5, tanah: '#3a2030', kunci: 2.7, pengisi: 1.25, arah: [9, 15, -7], tebal: null, tepi: 1 };
export const cahaya = { ...BAWAAN };

export function terapkanPalet(dari, ke = dari, k = 0, atur = {}) {
  const a = SIAP[dari];
  const b = SIAP[ke];
  for (const w of WARNA) kini[w].copy(a[w]).lerp(b[w], k);
  Object.assign(cahaya, BAWAAN, atur);
  kini.tebal = cahaya.tebal ?? T.MathUtils.lerp(a.tebal, b.tebal, k);
  seragam.tebal.value = kini.tebal;
  seragam.bintang.value = T.MathUtils.lerp(a.bintang, b.bintang, k);
  scene.fog.color.copy(kini.kabut);
  scene.fog.density = kini.tebal;
  U.tepi.value.copy(kini.tepi);
  U.kuatTepi.value = cahaya.tepi;
  U.nyala.value.copy(kini.nyala);
  hemisfer.color.copy(kini.isi);
  hemisfer.groundColor.set(cahaya.tanah);
  hemisfer.intensity = cahaya.hemisfer;
  pengisi.color.copy(kini.isi2);
  pengisi.intensity = cahaya.pengisi;
  csm.lightDirection.set(...cahaya.arah).multiplyScalar(-1).normalize();
  for (const l of csm.lights) {
    l.color.copy(kini.kunci);
    l.intensity = cahaya.kunci;
  }
}
