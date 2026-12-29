import * as T from 'three';
import { garis, polos, toon } from '../bahan.js';
import { Kumpulan, W } from '../alam/dasar.js';
import { WARNA_SONGKET, teksturSongket } from '../alam/kain.js';

const { lerp, clamp } = T.MathUtils;
export const BARIS_JUBAH = 3;
export const KOLOM_JUBAH = 3;
const PANJANG = 1.2;

/** Jubah dua lapis yang digantung pada 3x3 tulang; tepinya bermotif pucuk rebung lewat shader. */
export function pasangJubah(perakit, warna) {
  const { R, tulangAnak, ikatKe, bobot, indeks } = perakit;
  const N = 14;
  const M = 16;
  const titik = (u, v, dalam) => {
    const lebar = lerp(0.37, 0.6, v ** 0.75);
    const x = u * lebar;
    const y = 1.215 - 0.045 * u * u * (1 - v) - v * PANJANG;
    const lipatan = 0.02 * Math.sin(u * 8.5) * v;
    const z = lerp(-0.2, -0.36, Math.min(1, v * 5)) + 0.15 * u * u * (1 - 0.55 * v) - 0.09 * v + lipatan + (dalam ? 0.016 : 0);
    return [x, y, z];
  };
  const tulang = [];
  for (let k = 0; k < KOLOM_JUBAH; k += 1) {
    let atas = 'chest';
    const kolom = [];
    for (let b = 0; b < BARIS_JUBAH; b += 1) {
      const p = titik(k - 1, 0.04 + b * 0.3, false);
      const m = new T.Matrix4().makeTranslation(...p);
      const t = tulangAnak(`jubah${k}${b}`, atas, typeof atas === 'string' ? ikatKe(atas, m) : atas.balik.clone().multiply(m));
      kolom.push(t);
      atas = t;
    }
    tulang.push(kolom);
  }
  const uv = [];
  const p = [];
  const ix = [];
  for (const dalam of [0, 1]) {
    const awal = p.length / 3;
    for (let j = 0; j <= M; j += 1) for (let i = 0; i <= N; i += 1) { const u = (i / N) * 2 - 1; const v = j / M; p.push(...titik(u, v, dalam)); uv.push([u, v, dalam]); }
    for (let j = 0; j < M; j += 1) {
      for (let i = 0; i < N; i += 1) {
        const a = awal + j * (N + 1) + i;
        const t = [a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1];
        ix.push(...(dalam ? [t[0], t[2], t[1], t[3], t[5], t[4]] : t));
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const luar = W(warna).multiplyScalar(1.5);
  const isiDalam = W(warna).multiplyScalar(0.32);
  R.tambah(g, {
    tebal: 0.013,
    warna: (_, i) => (uv[i][2] ? isiDalam : luar),
    isi: { aN: [0, 0.6], aJ: (_, i) => [uv[i][0] * 0.5 + 0.5, uv[i][1], uv[i][2] ? 0 : 1] },
    bobot: (_, i) => {
      const [u, v] = uv[i];
      const r = clamp((v - 0.04) / 0.3, 0, BARIS_JUBAH - 1);
      const b0 = Math.floor(r);
      const fb = r - b0;
      const c = clamp(u + 1, 0, KOLOM_JUBAH - 1);
      const k0 = Math.min(KOLOM_JUBAH - 2, Math.floor(c));
      const fk = c - k0;
      const dada = clamp(1 - v / 0.1, 0, 1);
      const w = [];
      for (const [k, wk] of [[k0, 1 - fk], [k0 + 1, fk]]) for (const [b, wb] of [[b0, 1 - fb], [Math.min(BARIS_JUBAH - 1, b0 + 1), fb]]) w.push([tulang[k][b].i, wk * wb * (1 - dada)]);
      w.push([indeks('chest'), dada]);
      return w;
    },
  });
  // kerah logam kecil di kedua bahu
  const K = new Kumpulan(perakit.acak);
  for (const s of [-1, 1]) K.tambah(new T.IcosahedronGeometry(0.05, 1), '#d9a441', [s * 0.3, 1.2, -0.05], undefined, [1, 1, 0.6]);
  R.tambahKumpulan(K, { bobot: bobot('chest'), tebal: 0.01, isi: { aN: [0, 0.5] } });
  return tulang.map((kolom) => kolom.map((t) => ({ tulang: t.tulang, q: t.tulang.quaternion.clone() })));
}

/** Sarung songket di pinggang warga, sebagai mesh kaku pada tulang pinggul. */
export function sarungSongket(induk, warna, lebar = 1) {
  const g = new T.CylinderGeometry(0.385 * lebar, 0.48 * lebar, 0.46, 22, 5, true);
  const a = g.attributes.position;
  for (let j = 0; j < a.count; j += 1) {
    const f = Math.atan2(a.getX(j), a.getZ(j));
    const y = a.getY(j);
    const k = 1 + (0.045 * Math.sin(f * 9) * (0.23 - y)) / 0.46;
    a.setXYZ(j, a.getX(j) * k, y, a.getZ(j) * k * 0.92);
  }
  g.computeVertexNormals();
  const peta = teksturSongket(warna).clone();
  peta.repeat.set(2.4, 0.55);
  peta.needsUpdate = true;
  const m = new T.Mesh(g, toon({ map: peta, side: T.DoubleSide, rim: 0.3, kunci: 'songket' }));
  m.position.y = 0.38;
  m.castShadow = true;
  m.add(polos(new T.Mesh(g, garis(0.012))));
  const sabuk = new T.Mesh(new T.TorusGeometry(0.385 * lebar, 0.045, 6, 22), toon({ color: '#c4955a', rim: 0.4, datar: true, kunci: 'polos' }));
  sabuk.rotation.x = Math.PI / 2;
  sabuk.scale.set(1, 0.94, 1);
  sabuk.position.y = 0.61;
  induk.add(m, sabuk);
}

/** Tanjak: ikat kepala songket dengan ujung mencuat. Satuan mengikuti setengah ukuran kepala. */
export function tanjak(induk, acak, w) {
  const peta = teksturSongket(w).clone();
  peta.repeat.set(3, 0.34);
  peta.offset.y = 0.02;
  peta.needsUpdate = true;
  const g = new T.CylinderGeometry(1.13, 1.18, 0.5, 24, 2, true);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i += 1) { const f = Math.atan2(a.getX(i), a.getZ(i)); a.setY(i, a.getY(i) + 0.1 * Math.cos(f * 2) + (a.getY(i) > 0 ? 0.16 * Math.cos(f - 0.6) : 0)); }
  g.computeVertexNormals();
  const m = new T.Mesh(g, toon({ map: peta, side: T.DoubleSide, rim: 0.3, kunci: 'songket' }));
  m.position.y = 0.62;
  m.castShadow = true;
  m.add(polos(new T.Mesh(g, garis(0.03))));
  const K = new Kumpulan(acak);
  const [B0, B1, B2] = [[0.1, 0.75, 1.12], [0.85, 0.75, 0.78], [0.62, 1.72, 0.62]];
  const [D0, D1, D2] = [[0.1, 0.75, 1.02], [0.85, 0.75, 0.68], [0.62, 1.72, 0.56]];
  K.segi([B0, B1, B2], [W(WARNA_SONGKET[w % 4][0]).multiplyScalar(1.3)], 0, null, true);
  K.segi([D0, D2, D1], [W('#5a1620')], 0, null, true);
  K.segi([B1, D1, D2, B1, D2, B2, B0, B2, D2, B0, D2, D0], [W('#f0b84a')], 0, null, true);
  const s = new T.Mesh(K.geometri(), toon({ vertexColors: true, side: T.DoubleSide, rim: 0.45, datar: true, kunci: 'senjata' }));
  s.add(polos(new T.Mesh(K.kulit(), garis(0.03))));
  induk.add(m, s);
}

/** Caping anyaman bambu. */
export function caping(induk) {
  const g = new T.ConeGeometry(1.75, 0.95, 18, 4, true);
  const c = [];
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i += 1) { const w = W(Math.round((a.getY(i) + 0.475) / 0.2375) % 2 ? '#c9a263' : '#b98c4e').multiplyScalar(0.92 + 0.12 * Math.sin(i * 2.3)); c.push(w.r, w.g, w.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.Mesh(g, toon({ vertexColors: true, side: T.DoubleSide, rim: 0.4, datar: true, kunci: 'senjata' }));
  m.position.y = 1.02;
  m.castShadow = true;
  m.add(polos(new T.Mesh(g, garis(0.035))));
  induk.add(m);
}
