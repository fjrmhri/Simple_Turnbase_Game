import * as T from 'three';
import { polos } from '../bahan.js';
import { URUT } from '../panggung.js';
import { B, NAMA_TULANG, PUSAT, SKALA_KEPALA, buatBahanNaga, rakitNaga } from './bentuk.js';
import { POSE, buatGerak } from './gerak.js';

const { clamp } = T.MathUtils;
const _v = new T.Vector3();

/** Naga Kampar: satu SkinnedMesh dengan satu kerangka untuk terbang, mendarat, dan bertarung. */
export function buatNaga() {
  const { geo, tepi, balik } = rakitNaga();
  const akar = new T.Group();
  akar.name = 'naga';
  const tulang = NAMA_TULANG.map((n) => {
    const b = new T.Bone();
    b.name = n;
    b.matrixAutoUpdate = false;
    akar.add(b);
    return b;
  });
  const kerangka = new T.Skeleton(tulang, balik);
  const bahan = buatBahanNaga();
  const badan = new T.SkinnedMesh(geo, bahan.kulit);
  const garisTepi = polos(new T.SkinnedMesh(tepi, bahan.tepi));
  for (const m of [badan, garisTepi]) {
    m.frustumCulled = false;
    m.renderOrder = URUT.naga;
    m.bind(kerangka, new T.Matrix4());
    akar.add(m);
  }
  badan.castShadow = badan.receiveShadow = true;

  const gerak = buatGerak();
  let fungsi = () => POSE;
  const titikLokal = {
    mulut: [B.kepala, new T.Vector3(0, -0.32, 1.75).multiplyScalar(SKALA_KEPALA)],
    dahi: [B.kepala, new T.Vector3(0, 0.78, 0.5).multiplyScalar(SKALA_KEPALA)],
    mata: [B.kepala, new T.Vector3(0, 0.4, 0.9).multiplyScalar(SKALA_KEPALA)],
  };
  const naga = {
    akar, badan, garisTepi, tulang, gerak, u: bahan.u, B,
    /** Menentukan fungsi pose; dipanggil setiap frame dengan waktu dalam detik. */
    perankan(f) { fungsi = f; },
    langkah(t) {
      const q = gerak.pakai(t, fungsi);
      const b = gerak.poseBadan();
      gerak.matriks.forEach((m, i) => { tulang[i].matrix.copy(m); tulang[i].matrixWorldNeedsUpdate = true; });
      const u = bahan.u;
      u.uMata.value = q.mata;
      u.uMulut.value = q.mulut;
      u.uDada.value.set(b.nyalaDada, 21 + b.letakDada);
      u.uRobek.value = gerak.patah.sayap;
      akar.updateMatrixWorld(true);
      return q;
    },
    /** Titik dunia: mulut, dahi, mata, atau letak tulang bernama. */
    titik(nama, keluar = new T.Vector3()) {
      const t = titikLokal[nama];
      if (t) return keluar.copy(t[1]).applyMatrix4(tulang[t[0]].matrixWorld);
      return keluar.setFromMatrixPosition(tulang[B[nama]].matrixWorld);
    },
    arahMulut(keluar = new T.Vector3()) { return keluar.set(0, 0, 1).transformDirection(tulang[B.kepala].matrixWorld); },
    /** Letak terbang: titik pusat badan, arah, skala, angguk, guling. */
    letakkan(p, yaw, skala = 1, angguk = 0, guling = 0, nb = 0) {
      akar.matrixAutoUpdate = false;
      akar.matrix.makeTranslation(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2])
        .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(angguk, yaw, guling, 'YXZ')))
        .multiply(new T.Matrix4().makeScale(skala, skala, skala))
        .multiply(new T.Matrix4().makeTranslation(-nb, -PUSAT[0], -PUSAT[1]));
      akar.matrixWorldNeedsUpdate = true;
    },
    diArena() {
      akar.matrixAutoUpdate = false;
      akar.matrix.identity();
      akar.matrixWorldNeedsUpdate = true;
    },
    /** Sudut pandang kepala menuju satu titik dunia, untuk dipakai sebagai arahX dan arahY. */
    sudutKe(p, dari = null) {
      const k = dari ?? _v.setFromMatrixPosition(tulang[B.kepala].matrixWorld);
      const [dx, dy, dz] = [p.x - k.x, p.y - k.y, p.z - k.z];
      return [clamp(Math.atan2(dx, dz), -1.25, 1.25), clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.75, 1.2)];
    },
    pulihkan() {
      Object.assign(gerak.patah, { kepala: 0, sayap: 0, cakar: 0, ekor: 0 });
      gerak.ulangTapak();
      bahan.u.uRapuh.value = 0;
      bahan.u.uKilat.value.fill(0);
      bahan.u.uSorot.value.fill(0);
    },
  };
  return naga;
}
