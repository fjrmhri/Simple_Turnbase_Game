import * as T from 'three';
import { Kumpulan, lerp, silinder } from '../alam/dasar.js';

const EMAS = '#f0b84a';
const RUAS = [['a', 0.0285, 0.05], ['b', 0.0265, 0.042], ['c', 0.024, 0.03]];

/**
 * Tangan berjari: 4 jari dengan 3 ruas dan ibu jari 3 ruas. Sumbu +Y keluar dari pergelangan, telapak menghadap -Z.
 * `s` bernilai -1 untuk tangan kanan dan 1 untuk tangan kiri.
 */
export function pasangTangan(perakit, acak, { induk, letak, s, kulit, manset, skala }) {
  const sisi = s < 0 ? 'r' : 'l';
  const { R, tulangAnak, bobot } = perakit;
  const S = new T.Matrix4().makeScale(skala, skala, skala);
  const telapak = tulangAnak(`telapak${sisi}`, induk, new T.Matrix4().makeTranslation(...letak));

  const K = new Kumpulan(acak);
  for (const q of [-1, 1]) K.tambah(new T.CapsuleGeometry(0.062, 0.052, 3, 8), kulit, [q * 0.044, 0.085, 0], [0, 0, -q * 0.06], [1, 1.05, 0.86]);
  K.tambah(new T.CapsuleGeometry(0.055, 0.05, 3, 8), kulit, [0, 0.07, -0.004], undefined, [1.3, 1, 0.95]);
  K.tambah(new T.CapsuleGeometry(0.034, 0.05, 3, 7), kulit, [-s * 0.052, 0.045, -0.018], [0, 0, s * 0.6]);
  if (manset) {
    K.tambah(silinder(0.118, 0.092, 0.11, 10), manset, [0, -0.035, 0]);
    K.tambah(silinder(0.124, 0.12, 0.03, 10), manset, [0, 0.012, 0]);
    K.tambah(new T.TorusGeometry(0.115, 0.016, 5, 12), EMAS, [0, 0.015, 0], [Math.PI / 2, 0, 0], 1, { garis: false });
  }
  R.tambahKumpulan(K, { matriks: telapak.ikat.clone().multiply(S), bobot: bobot(telapak), tebal: 0.011, datar: false });

  const jari = [];
  const ruas = (nama, atas, geser, putar, r, l) => {
    const m = new T.Matrix4().compose(new T.Vector3(...geser), new T.Quaternion().setFromEuler(new T.Euler(...putar)), new T.Vector3(1, 1, 1));
    const t = tulangAnak(`${nama}${sisi}`, atas, m);
    const k = new Kumpulan(acak);
    k.tambah(new T.CapsuleGeometry(r * skala, l * skala, 3, 7), kulit, [0, l * skala * 0.5, 0]);
    R.tambahKumpulan(k, { matriks: t.ikat, bobot: bobot(t), tebal: 0.009, datar: false });
    return t;
  };
  for (let i = 0; i < 4; i += 1) {
    const L = [0.95, 1.05, 1, 0.85][s > 0 ? i : 3 - i];
    let atas = telapak;
    let geser = [(i - 1.5) * 0.054 * skala, (0.15 - (i === 0 || i === 3 ? 0.012 : 0)) * skala, 0.006 * skala];
    let putar = [0, 0, (1.5 - i) * 0.05];
    const isi = RUAS.map(([n, r, l]) => {
      atas = ruas(`jari${i}${n}`, atas, geser, putar, r, l * L);
      geser = [0, [0.062, 0.05][RUAS.findIndex((x) => x[0] === n)] * L * skala || 0, 0];
      putar = [0, 0, 0];
      return atas.tulang;
    });
    jari.push([...isi, i]);
  }
  const j0 = ruas('ibuA', telapak, [-s * 0.075 * skala, 0.05 * skala, -0.02 * skala], [0, 0, 0], 0.031, 0.052);
  const j1 = ruas('ibuB', j0, [0, 0.06 * skala, 0], [0, 0, 0], 0.028, 0.04);
  const rz = jari.map(([a]) => a.rotation.z);

  const pegang = new T.Group();
  pegang.position.set(0, 0.118 * skala, -0.052 * skala);
  pegang.rotation.z = s < 0 ? Math.PI / 2 : -Math.PI / 2;
  telapak.tulang.add(pegang);
  /** g: 0 terbuka sampai 1 menggenggam penuh */
  const genggam = (g, t = 0) => {
    jari.forEach(([a, b, c, i]) => {
      const u = Math.min(1, g + 0.02 * Math.sin(t * 1.7 + i));
      a.rotation.set(-lerp(0.16 + 0.05 * i, 1.18, u), 0, rz[i]);
      b.rotation.x = -lerp(0.28, 1.62, u);
      c.rotation.x = -lerp(0.2, 1.05, u);
    });
    j0.tulang.rotation.set(-lerp(0.25, 1, g), 0, s * lerp(0.75, -0.12, g));
    j1.tulang.rotation.set(-lerp(0.15, 0.35, g), 0, -s * lerp(0.2, 0.95, g));
  };
  genggam(1);
  /** Pusat rongga genggaman (rata-rata ruas dua jari tengah dan telapak) dalam ruang gagang; nol berarti gagang tepat di tengah. */
  const v = new T.Vector3();
  const pusatGenggam = (keluar = new T.Vector3()) => {
    keluar.set(0, 0, 0);
    let n = 0;
    for (const [a, b, c] of [jari[1], jari[2]]) {
      for (const [o, l] of [[a, 0], [b, 0], [c, 0], [c, 0.03 * skala]]) { keluar.add(pegang.worldToLocal(o.localToWorld(v.set(0, l, 0)))); n += 1; }
    }
    return keluar.divideScalar(n);
  };
  return { s, telapak: telapak.tulang, pegang, genggam, pusatGenggam };
}
