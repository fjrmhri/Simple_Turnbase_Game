import * as T from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { parameter } from '../parameter.js';

// Lapisan 1 hanya dilihat kamera utama: garis tepi, partikel, dan air tidak ikut NormalPass dan pantulan.
export const LAPIS_POLOS = 1;
// Lapisan 2: gunung dan hutan di luar jangkauan SSAO; dilewati NormalPass karena hasilnya sama persis.
export const LAPIS_JAUH = 2;
// Lapisan 3: tokoh, warga, dan naga; dipakai lampu api supaya hanya mereka yang membayang pada tingkat di bawah Megah.
export const LAPIS_PELAKU = 3;
export const JENJANG = 3;
export const GRADASI = [62, 120, 205, 255]; // empat tingkat terang bahan toon
// Urutan gambar benda padat: yang menutupi banyak layar digambar dulu supaya piksel di belakangnya tidak ikut dihitung.
export const URUT = { tokoh: -20, naga: -19, bukit: 19, langit: 20 };

export const scene = new T.Scene();
export const kamera = new T.PerspectiveCamera(46, 16 / 9, 0.1, 420);
kamera.layers.enable(LAPIS_POLOS);
kamera.layers.enable(LAPIS_JAUH);
kamera.position.set(0, 3, 14);

// Kamera bayangan dipisah supaya perubahan FOV tidak mengubah ukuran jenjang.
const kameraBayangan = new T.PerspectiveCamera(56, 16 / 9, 0.1, 70);
export const csm = new CSM({
  camera: kameraBayangan,
  parent: scene,
  cascades: JENJANG,
  maxFar: 70,
  mode: 'custom',
  customSplitsCallback: (_n, _dekat, _jauh, hasil) => hasil.push(0.17, 0.42, 1),
  shadowMapSize: 2048,
  shadowBias: -0.0005,
  lightDirection: new T.Vector3(-9, -15, 7).normalize(),
  lightIntensity: 2.7,
  lightNear: 1,
  lightFar: 170,
  lightMargin: 55,
});
for (const l of csm.lights) l.shadow.normalBias = 0.045;

/**
 * Penghematan shader tanpa mengubah gambar, dipasang sesudah CSM mengganti potongan shadernya.
 * Lampu titik yang padam atau tidak menjangkau piksel dilewati; di luar jangkauan sumbangannya memang tepat nol.
 * Gradasi toon empat tingkat dihitung langsung, tidak lagi membaca tekstur untuk tiap lampu.
 */
function hematkanShader() {
  const potong = (kunci, dari, ke) => {
    if (!T.ShaderChunk[kunci].includes(dari)) throw new Error(`Potongan shader tidak ditemukan: ${dari}`);
    T.ShaderChunk[kunci] = T.ShaderChunk[kunci].replace(dari, ke);
  };
  const awal = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  const akhir = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  potong('lights_fragment_begin', awal, `if ( pointLight.distance <= 0.0 || distance( pointLight.position, geometryPosition ) < pointLight.distance ) { ${awal}`);
  // RE_Direct pertama sesudah awal adalah milik lampu titik
  const isi = T.ShaderChunk.lights_fragment_begin;
  const i = isi.indexOf(akhir, isi.indexOf(awal)) + akhir.length;
  T.ShaderChunk.lights_fragment_begin = `${isi.slice(0, i)} }${isi.slice(i)}`;
  potong('gradientmap_pars_fragment', 'return vec3( texture2D( gradientMap, coord ).r );', `return vec3( coord.x < 0.25 ? ${GRADASI[0]}.0 : coord.x < 0.5 ? ${GRADASI[1]}.0 : coord.x < 0.75 ? ${GRADASI[2]}.0 : ${GRADASI[3]}.0 ) / 255.0;`);
}
hematkanShader();

export function segarkanBayangan() {
  kameraBayangan.matrixWorld.copy(kamera.matrixWorld);
  csm.update();
  panggung.bingkaiKe += 1;
  // Jenjang jauh boleh digambar berselang; peta dan matriks lamanya tetap sepasang. Gilirannya digeser supaya tidak jatuh pada frame yang sama.
  csm.lights.forEach(({ shadow }, i) => berselang(shadow, panggung.jenjangSelang[i], i));
}
export function berselang(bayangan, selang, geser = 0) {
  bayangan.autoUpdate = selang <= 1;
  if (selang > 1) bayangan.needsUpdate = !bayangan.map || panggung.beku || (panggung.bingkaiKe + geser) % selang === 0;
}

export const panggung = {
  tokoh: {},
  warga: [],
  naga: null,
  arena: null,
  koto: null,
  tangga: null,
  langit: null,
  beku: parameter.beku, // satu saat dibekukan untuk dipotret: semua bayangan selalu digambar
  bingkaiKe: 0,
  jenjangSelang: [1, 1, 1],
};

const pelaku = [];
// urutan kecil dijalankan lebih dulu: 0 sutradara cerita dan koreografi, 10 tokoh dan naga, 20 lingkungan, 30 kamera
export function daftarkan(fungsi, urutan = 20) {
  const isi = { fungsi, urutan };
  pelaku.push(isi);
  pelaku.sort((a, b) => a.urutan - b.urutan);
  return () => { const i = pelaku.indexOf(isi); if (i >= 0) pelaku.splice(i, 1); };
}
export function langkahkan(t, dt) {
  for (const p of [...pelaku]) p.fungsi(t, dt);
}

export function buang(akar) {
  if (!akar) return;
  akar.removeFromParent();
  akar.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m && !m.userData.bersama) { csm.shaders.delete(m); m.dispose(); }
    if (o.isInstancedMesh) o.dispose();
    o.skeleton?.dispose();
  });
}
