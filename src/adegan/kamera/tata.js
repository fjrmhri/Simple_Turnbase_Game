import * as T from 'three';

// Letak tokoh, letak naga per giliran, dan pose kamera pertarungan (RENCANA bagian 7).
export const TEMPAT = { meer: [-4.6, 3.2], aruna: [-1.7, 4.7], zabx: [1.5, 4.6], khade: [4.5, 3] };
export const NAGA_X = { meer: -0.6, aruna: 0.9, zabx: 2.6, khade: 3.9 };
export const KEPALA_Z = -3.5;
export const FOV_GILIRAN = 41;

export const hadapNaga = (n, x = NAGA_X[n]) => Math.atan2(x - TEMPAT[n][0], KEPALA_Z - TEMPAT[n][1]);

/** Badan mengikuti kepala sebagian supaya leher terlihat menjulur ke tokoh yang aktif. */
export function naganDi(n) {
  const nk = NAGA_X[n];
  const [x, z] = TEMPAT[n];
  const tuju = new T.Vector3(x - 0.8, 1.25, z + 1.8);
  return { nk, nb: 0.6 + 0.75 * nk, arahX: Math.atan2(tuju.x - nk, tuju.z - KEPALA_Z), arahY: Math.atan2(tuju.y - 5.2, Math.hypot(tuju.x - nk, tuju.z - KEPALA_Z)) };
}

export function poseGiliran(n) {
  const [x, z] = TEMPAT[n];
  const nx = NAGA_X[n];
  const maju = new T.Vector3(nx - x, 0, KEPALA_Z - z).normalize();
  const kanan = new T.Vector3(-maju.z, 0, maju.x);
  // di belakang bahu, cukup jauh supaya tokoh utuh di kiri bawah, naga utuh di tengah, dan sisi kanan kosong untuk tombol
  return {
    pos: new T.Vector3(x, 3.7, z).addScaledVector(maju, -9.2).addScaledVector(kanan, 3.1),
    tatap: new T.Vector3(nx, 2.75, KEPALA_Z).addScaledVector(kanan, 1.7),
    fov: FOV_GILIRAN, maju, kanan,
  };
}

/** Titik dunia yang jatuh pada pecahan layar (sx, sy) pada kedalaman tertentu di depan pose kamera, beserta besar satu piksel di sana. */
export function titikLayar(pose, nisbah, tinggiLayar, sx, sy, dalam, keluar = new T.Vector3()) {
  const maju = pose.tatap.clone().sub(pose.pos).normalize();
  const kanan = new T.Vector3().crossVectors(maju, new T.Vector3(0, 1, 0)).normalize();
  const atas = new T.Vector3().crossVectors(kanan, maju);
  const separuh = dalam * Math.tan(T.MathUtils.degToRad(pose.fov / 2));
  keluar.copy(pose.pos).addScaledVector(maju, dalam).addScaledVector(kanan, (sx * 2 - 1) * separuh * nisbah).addScaledVector(atas, (1 - 2 * sy) * separuh);
  return { titik: keluar, piksel: (2 * separuh) / tinggiLayar };
}
