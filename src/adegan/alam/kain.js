import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, sisipkan, tekstur, toon } from '../bahan.js';
import { Kumpulan, V, W, arahkan, bahanAlam, jadikanMesh, lerp, silinder } from './dasar.js';

function lukisSongket(dasar, emas, tepi) {
  return tekstur(512, 1024, (g) => {
    g.fillStyle = dasar;
    g.fillRect(0, 0, 512, 1024);
    g.globalAlpha = 0.1;
    for (let i = 0; i < 256; i += 1) {
      g.fillStyle = i % 2 ? '#000' : '#fff';
      g.fillRect(0, i * 4, 512, 2);
    }
    g.globalAlpha = 1;
    g.fillStyle = g.strokeStyle = emas;
    const segitiga = (a, b, c) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.closePath(); };
    const tumpal = (y, d, n, h) => {
      for (let i = 0; i < n; i += 1) {
        const w = 512 / n;
        const x = i * w;
        g.lineWidth = 3;
        segitiga([x + 3, y], [x + w / 2, y + d * h], [x + w - 3, y]);
        g.stroke();
        segitiga([x + w * 0.2, y + d * 3], [x + w / 2, y + d * h * 0.72], [x + w * 0.8, y + d * 3]);
        g.fill();
        g.fillStyle = dasar;
        segitiga([x + w * 0.38, y + d * 8], [x + w / 2, y + d * h * 0.42], [x + w * 0.62, y + d * 8]);
        g.fill();
        g.fillStyle = emas;
        g.beginPath();
        g.arc(x + w / 2, y + d * (h + 10), 3.5, 0, 7);
        g.fill();
      }
    };
    const wajik = (x, y, r) => { g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.fill(); };
    for (const [y, d] of [[96, 1], [928, -1]]) {
      tumpal(y, d, 8, 108);
      g.fillRect(0, y - d * 12, 512, 6);
      g.fillStyle = tepi;
      g.fillRect(0, Math.min(y - d * 64, y - d * 20), 512, 44);
      g.fillStyle = emas;
      for (let i = 0; i < 16; i += 1) wajik(i * 32 + 16, y - d * 42, 11);
      g.fillRect(0, y - d * 74, 512, 6);
    }
    for (let j = 0; j < 9; j += 1) {
      for (let i = 0; i <= 5; i += 1) {
        const x = i * 102.4 + (j % 2 ? 51.2 : 0);
        const y = 262 + j * 62;
        g.save();
        g.translate(x, y);
        for (let k = 0; k < 8; k += 1) {
          g.rotate(Math.PI / 4);
          g.beginPath();
          g.moveTo(0, -4);
          g.quadraticCurveTo(7, -15, 0, k % 2 ? -20 : -28);
          g.quadraticCurveTo(-7, -15, 0, -4);
          g.fill();
        }
        g.fillStyle = dasar;
        g.beginPath();
        g.arc(0, 0, 4, 0, 7);
        g.fill();
        g.restore();
        g.fillStyle = emas;
        wajik(x + 51.2, y, 6);
      }
    }
    for (const x of [0, 502]) g.fillRect(x, 0, 10, 1024);
  }, { ulang: true });
}

export const WARNA_SONGKET = [['#7d2f30', '#c9a263', '#4a2024'], ['#234f50', '#c9a263', '#17363a'], ['#8c4a34', '#d3b07a', '#5a2a26'], ['#1f434a', '#b9965e', '#5e2a2a']];
let songket = null;
export const teksturSongket = (i) => (songket ??= WARNA_SONGKET.map((a) => lukisSongket(...a)))[i % 4];

/** Kain berombak: terikat di satu sisi (umbul-umbul) atau di atas (jemuran), ujung bebasnya menyusul. */
function bahanKain(warna, sisi, w, h) {
  const kode = sisi ? /* glsl */`float q=clamp(position.x/uUkur.x,0.,1.);float am=.05+.34*q;float f0=modelMatrix[3].x*1.7+modelMatrix[3].z;
transformed.z+=am*(sin(position.x*5.2+position.y*.9-uW*5.2+f0)*.62+sin(position.x*9.+position.y*2.3-uW*8.3+f0*2.)*.2+sin(position.y*1.7+uW*2.1+f0)*.5)*min(1.,uUkur.x);
transformed.x-=q*q*.10*(1.+sin(uW*3.1+f0+position.y));transformed.y-=q*.12*(1.+.6*sin(uW*2.3+position.x*3.+f0));`
    : /* glsl */`float q=clamp(-position.y/uUkur.y,0.,1.);float f0=modelMatrix[3].x*2.1+modelMatrix[3].z;
transformed.z+=q*(.10*sin(position.x*5.+uW*2.4+f0)+.07*sin(position.x*9.-uW*3.7+position.y*2.)+.16*sin(uW*1.4+f0)+.10)*min(1.,uUkur.y*1.6)+.035*sin(position.x*11.+f0)*min(1.,uUkur.y);
transformed.x+=q*.05*sin(uW*1.9+f0);`;
  return toon({
    map: teksturSongket(warna), side: T.DoubleSide, rim: 0.22, datar: true, malamkan: true, kunci: `kain${sisi ? 1 : 0}`,
    kait: [(s) => {
      s.uniforms.uW = U.waktu;
      s.uniforms.uUkur = { value: new T.Vector2(w, h) };
      s.uniforms.uTerangKain = U.terangKain;
      // warna asli kain ikut menyala oleh cahaya api supaya coraknya tetap terbaca saat malam
      s.fragmentShader = sisipkan(s.fragmentShader, '#include <map_fragment>', '#include <map_fragment>\nvec3 kainAsli=diffuseColor.rgb;');
      s.fragmentShader = `uniform float uTerangKain;\n${sisipkan(s.fragmentShader, '#include <opaque_fragment>', 'outgoingLight+=kainAsli*uTerangKain;\n#include <opaque_fragment>')}`;
      s.vertexShader = `uniform float uW;uniform vec2 uUkur;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${kode}`)}`;
    }],
  });
}

export function kain(induk, [x, y, z], w, h, { putar = 0, warna = 0, sisi = false, ekor = 0, rumbai = true, ulang = 1 } = {}) {
  const g = new T.PlaneGeometry(w, h, Math.max(10, Math.round(w * 14)), Math.max(10, Math.round(h * 9)));
  g.translate(sisi ? w / 2 : 0, -h / 2, 0);
  const a = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < a.count; i += 1) {
    const px = a.getX(i);
    const py = -a.getY(i) / h;
    uv.setX(i, uv.getX(i) * ulang);
    if (ekor) {
      const u = sisi ? px / w : px / w + 0.5;
      a.setY(i, -h * py - (py > 0.86 ? (py - 0.86) / 0.14 : 0) * ekor * (1 - Math.abs(u - 0.5) * 2));
    }
  }
  const bagian = [g.toNonIndexed()];
  if (rumbai) {
    const n = Math.round(w * 13);
    const p = [];
    const q = [];
    const nr = [];
    for (let i = 0; i < n; i += 1) {
      const u = (i + 0.5) / n;
      const px = (sisi ? u : u - 0.5) * w;
      const py = -h - ekor * (1 - Math.abs(u - 0.5) * 2);
      const d = (w / n) * 0.36;
      p.push(px - d, py + 0.02, 0, px + d, py + 0.02, 0, px, py - 0.13, 0);
      for (let k = 0; k < 3; k += 1) { q.push(0.004, 0.5); nr.push(0, 0, 1); }
    }
    const f = new T.BufferGeometry();
    f.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    f.setAttribute('uv', new T.Float32BufferAttribute(q, 2));
    f.setAttribute('normal', new T.Float32BufferAttribute(nr, 3));
    bagian.push(f);
  }
  const m = new T.Mesh(mergeGeometries(bagian), bahanKain(warna, sisi, w, h));
  m.position.set(x, y, z);
  m.rotation.y = putar;
  m.castShadow = m.receiveShadow = true;
  m.geometry.computeBoundingSphere();
  m.geometry.boundingSphere.radius += 0.6;
  induk.add(m);
  return m;
}

/** Umbul-umbul songket di tiang bambu melengkung. Mengembalikan fungsi gerak rumbainya. */
export function umbul(induk, acak, x, z, h = 5, warna = 0, arah = 1, y = 0) {
  const K = new Kumpulan(acak);
  const M = bahanAlam();
  const c = new T.CatmullRomCurve3([V([0, -0.2, 0]), V([0, h * 0.5, 0]), V([0.04 * arah, h * 0.86, 0]), V([0.32 * arah, h + 0.62, 0]), V([0.95 * arah, h + 0.86, 0]), V([1.35 * arah, h + 0.62, 0])]);
  const n = 17;
  for (let i = 0; i < n; i += 1) {
    const a = c.getPointAt(i / n);
    const q = arahkan(a, c.getPointAt((i + 1) / n));
    const r = lerp(0.075, 0.02, i / n);
    K.tambah(silinder(r * 0.92, r, q.panjang, 7), '#d9b25e', q.tengah, q.rot, 1, { ragam: 0.05 });
    K.tambah(silinder(r * 1.25, r * 1.25, 0.035, 7), '#a57a36', a.toArray(), q.rot);
  }
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.05;
    K.tambah(new T.DodecahedronGeometry(0.15), '#b9b2a4', [Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2], [i, i, 0], [1, 0.7, 1]);
  }
  const G = new T.Group();
  G.position.set(x, y, z);
  induk.add(G);
  G.add(jadikanMesh(K, M.padat, M.tepiTipis));
  const k = kain(G, [0.1 * arah, h + 0.02, 0], 0.86, h * 0.76, { warna, sisi: true, ekor: 0.42, ulang: 0.55 });
  if (arah < 0) k.rotation.y = Math.PI;
  const rumbai = new T.Group();
  rumbai.position.set(1.35 * arah, h + 0.6, 0);
  G.add(rumbai);
  const Q = new Kumpulan(acak);
  Q.tambah(silinder(0.012, 0.012, 0.3, 4), '#8f1f2a', [0, -0.15, 0]);
  Q.tambah(new T.IcosahedronGeometry(0.06, 1), '#f3b949', [0, -0.32, 0]);
  Q.tambah(new T.ConeGeometry(0.075, 0.34, 7), '#c8323a', [0, -0.52, 0]);
  rumbai.add(jadikanMesh(Q, M.padat));
  const f = acak() * 6;
  return (t) => rumbai.rotation.set(0.18 * Math.sin(t * 2.3 + f), 0, 0.3 * Math.sin(t * 1.9 + f) + 0.2 * arah);
}

let bahanTali = null;
export function taliBendera(induk, dari, ke, turun = 0.7, n = 16) {
  const A = V(dari);
  const B = V(ke);
  const pt = (k) => A.clone().lerp(B, k).add(V([0, -turun * 4 * k * (1 - k), 0]));
  const c = new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => pt(i / 8)));
  const tali = new T.Mesh(new T.TubeGeometry(c, 24, 0.014, 4), toon({ color: '#5a3a28', rim: 0.1, malamkan: true }));
  induk.add(tali);
  const p = [];
  const cl = [];
  const ag = [];
  const corak = ['#8a3a34', '#c9a263', '#2c5a5a', '#d8c7a4', '#8a3a34'];
  const ar = B.clone().sub(A).setY(0).normalize();
  for (let i = 0; i < n; i += 1) {
    const o = pt((i + 0.5) / n);
    const l = (A.distanceTo(B) / n) * 0.4;
    const kc = W(corak[i % 5]);
    const kd = W(i % 5 === 1 ? '#8a3a34' : '#c9a263');
    const q = (u, v) => [o.x + ar.x * u * l, o.y - v, o.z + ar.z * u * l];
    const N1 = 5;
    for (let r = 0; r < N1; r += 1) {
      const v0 = r / N1;
      const v1 = (r + 1) / N1;
      const s0 = 1 - v0;
      const s1 = 1 - v1;
      const H = 0.5;
      p.push(...q(-s0, v0 * H), ...q(s0, v0 * H), ...q(s1, v1 * H), ...q(-s0, v0 * H), ...q(s1, v1 * H), ...q(-s1, v1 * H));
      for (const v of [v0, v0, v1, v0, v1, v1]) {
        const z = r === 0 ? kd : kc;
        cl.push(z.r, z.g, z.b);
        ag.push(v);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
  g.setAttribute('aG', new T.Float32BufferAttribute(ag, 1));
  g.computeVertexNormals();
  bahanTali ??= toon({
    vertexColors: true, side: T.DoubleSide, rim: 0.2, datar: true, malamkan: true, bersama: true, kunci: 'tali',
    kait: [(s) => {
      s.uniforms.uW = U.waktu;
      s.vertexShader = `attribute float aG;uniform float uW;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
transformed.z+=aG*(.16*sin(uW*3.4+position.x*2.1)+.07*sin(uW*7.+position.x*5.+position.y*6.));transformed.y+=aG*.05*sin(uW*3.4+position.x*2.1);`)}`;
    }],
  });
  const m = new T.Mesh(g, bahanTali);
  m.castShadow = true;
  induk.add(m);
}
