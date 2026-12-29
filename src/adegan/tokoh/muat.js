import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const MODEL = ['aruna', 'meer', 'khade', 'zabx', 'warga'];
const pemuat = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const simpanan = new Map();

async function ambil(alamat, kemajuan) {
  let galat;
  for (let coba = 0; coba < 3; coba += 1) {
    try { return await pemuat.loadAsync(alamat, kemajuan); } catch (e) { galat = e; await new Promise((r) => setTimeout(r, 300 * (coba + 1))); }
  }
  throw new Error(`Model gagal dimuat: ${alamat}`, { cause: galat });
}

/** Memuat satu model; gagal dicoba ulang dua kali. */
export function muatModel(nama, kemajuan) {
  if (!simpanan.has(nama)) {
    const janji = ambil(`./model/${nama}.glb`, kemajuan);
    janji.catch(() => simpanan.delete(nama));
    simpanan.set(nama, janji);
  }
  return simpanan.get(nama);
}
export const muatSemuaModel = (selesaiSatu = () => {}) => Promise.all(MODEL.map((n) => muatModel(n).then((g) => { selesaiSatu(n); return g; })));
