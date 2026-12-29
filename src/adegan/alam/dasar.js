import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rapatkan } from '../rapat.js';
import { GOYANG, LEMBUT, garis, kaitNormalTetap, kaitVertex, polos, toon } from '../bahan.js';
import { buatAcak } from '../../tempur/acak.js';

export const lerp = T.MathUtils.lerp;
export const halus = T.MathUtils.smoothstep;
export const V = (v) => new T.Vector3(...v);
export const W = (c) => new T.Color(c);

export function pengacak(seed) {
  const r = buatAcak(seed);
  r.antara = (a, b) => a + (b - a) * r();
  r.pilih = (d) => d[Math.floor(r() * d.length)];
  return r;
}

const HSL = { h: 0, s: 0, l: 0 };
// penyeras warna: lingkungan hanya biru kehijauan, jingga ke bata, dan krem ke emas redup
export function serasi(c) {
  c.getHSL(HSL, T.SRGBColorSpace);
  let { h, s, l } = HSL;
  h *= 360;
  if (s < 0.04) return c;
  if (h > 50 && h < 178) {
    h = lerp(h, 146, 0.42);
    s *= 0.5;
    l = lerp(l, 0.4, 0.28);
  } else if (h >= 36 && h <= 50) {
    s *= 0.68;
    l *= 0.9;
  } else if (h < 13 || h > 335) {
    h = h > 180 ? lerp(h, 368, 0.5) % 360 : lerp(h, 9, 0.5);
    s *= 0.74;
    l *= 0.95;
  } else if (h >= 178) {
    h = lerp(h, 198, 0.55);
    s *= 0.55;
  }
  return c.setHSL(h / 360, s, l, T.SRGBColorSpace);
}
export const WS = (c) => serasi(W(c));

const bantu = new T.Object3D();
export function matriks(pos = [0, 0, 0], rot = [0, 0, 0], skala = 1) {
  bantu.position.set(...pos);
  bantu.rotation.set(...rot);
  if (Array.isArray(skala)) bantu.scale.set(...skala); else bantu.scale.setScalar(skala);
  bantu.updateMatrix();
  return bantu.matrix;
}

/** Pengumpul geometri berwarna per vertex: banyak benda kecil menjadi satu mesh dan satu garis tepi. */
export class Kumpulan {
  constructor(acak) {
    this.acak = acak;
    this.p = [];
    this.n = [];
    this.c = [];
    this.g = [];
    this.tepi = [];
  }

  tambah(geo, warna, pos, rot, skala, { ragam = 0.08, goyang = 0, garis: tepi = true } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matriks(pos, rot, skala));
    const a = g.attributes.position.array;
    const n = g.attributes.normal?.array;
    const c = W(warna).multiplyScalar(1 + this.acak.antara(-ragam, ragam) * 0.45);
    for (let i = 0; i < a.length; i += 3) {
      this.p.push(a[i], a[i + 1], a[i + 2]);
      this.n.push(n ? n[i] : 0, n ? n[i + 1] : 1, n ? n[i + 2] : 0);
      this.c.push(c.r, c.g, c.b);
      this.g.push(goyang);
      if (tepi) this.tepi.push(a[i], a[i + 1], a[i + 2]);
    }
    g.dispose();
    return this;
  }

  /** Menambah segitiga langsung; `warna` satu atau per vertex, `goyang` satu atau per vertex. */
  segi(titik, warna, goyang = 0, normal = null, tepi = false) {
    for (let i = 0; i < titik.length; i += 1) {
      const c = warna.length === 1 ? warna[0] : warna[i];
      this.p.push(...titik[i]);
      this.c.push(c.r, c.g, c.b);
      this.g.push(Array.isArray(goyang) ? goyang[i] : goyang);
      if (normal) this.n.push(...normal[i]); else this.n.push(0, 1, 0);
      if (tepi) this.tepi.push(...titik[i]);
    }
    return this;
  }

  geometri({ seras = true, rapat = true } = {}) {
    if (seras) {
      const w = new T.Color();
      for (let i = 0; i < this.c.length; i += 3) {
        serasi(w.setRGB(this.c[i], this.c[i + 1], this.c[i + 2]));
        this.c[i] = w.r;
        this.c[i + 1] = w.g;
        this.c[i + 2] = w.b;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aG', new T.Float32BufferAttribute(this.g, 1));
    return rapat ? rapatkan(g) : g;
  }

  kulit() {
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.tepi, 3));
    g = mergeVertices(g, 1e-3);
    g.computeVertexNormals();
    return g;
  }
}

export const kotak = (a, b, c) => new T.BoxGeometry(a, b, c);
export const silinder = (a, b, t, n = 8) => new T.CylinderGeometry(a, b, t, n);

/** Memasang banyak salinan. Isi daftar: [x, y, z, putarY, skala, putarX, putarZ]. */
export function pasang(induk, geo, bahan, daftar, { bayang = true, terima = true, warna = null, polosan = false } = {}) {
  const m = new T.InstancedMesh(geo, bahan, daftar.length);
  daftar.forEach((l, i) => {
    m.setMatrixAt(i, matriks([l[0], l[1], l[2]], [l[5] ?? 0, l[3] ?? 0, l[6] ?? 0], l[4] ?? 1));
    if (warna) m.setColorAt(i, warna(i, l));
  });
  m.castShadow = bayang;
  m.receiveShadow = terima;
  m.computeBoundingSphere();
  m.boundingSphere.radius += 1.5;
  if (polosan) polos(m);
  induk.add(m);
  return m;
}

export function sebar(acak, jumlah, buat, coba = 30) {
  const hasil = [];
  for (let i = 0; i < jumlah * coba && hasil.length < jumlah; i += 1) {
    const q = buat(acak);
    if (q) hasil.push(q);
  }
  return hasil;
}

// ---- bentuk dasar ----
export function batang(K, titik, r0, r1, warna, ruas = 9, sisi = 7, { alur = 0.12, goyang = 0, garis: tepi = true } = {}) {
  const c = new T.CatmullRomCurve3(titik.map(V));
  const g = new T.TubeGeometry(c, ruas, 1, sisi);
  const a = g.attributes.position;
  for (let i = 0; i <= ruas; i += 1) {
    const q = c.getPointAt(i / ruas);
    const r = lerp(r0, r1, (i / ruas) ** 0.8);
    for (let j = 0; j <= sisi; j += 1) {
      const k = i * (sisi + 1) + j;
      const z = r * (1 + alur * Math.sin((j % sisi) * 2.4 + i * 0.8));
      a.setXYZ(k, q.x + (a.getX(k) - q.x) * z, q.y + (a.getY(k) - q.y) * z, q.z + (a.getZ(k) - q.z) * z);
    }
  }
  g.computeVertexNormals();
  K.tambah(g, warna, undefined, undefined, 1, { goyang, ragam: 0.05, garis: tepi });
}

const BUTIR = new T.IcosahedronGeometry(1, 1).toNonIndexed();
/** Gumpalan daun: inti gelap ditambah kelopak daun yang menghadap ke luar. */
export function rumpun(K, [cx, cy, cz], r, n, corak, goyang, datar = 0.82, besar = 1) {
  const acak = K.acak;
  const a = BUTIR.attributes.position;
  const d0 = W(corak[0]).multiplyScalar(0.62);
  const d1 = W(corak[1]).multiplyScalar(0.8);
  for (let i = 0; i < a.count; i += 3) {
    const tr = [];
    const nn = [];
    const cc = [];
    for (let j = 0; j < 3; j += 1) {
      const v = new T.Vector3().fromBufferAttribute(a, i + j);
      const q = 1 + 0.14 * Math.sin(v.x * 5.1 + cx * 3) * Math.cos(v.z * 4.3 + cy * 2);
      tr.push([cx + v.x * r * 0.86 * q, cy + v.y * r * 0.86 * datar * q, cz + v.z * r * 0.86 * q]);
      nn.push([v.x, v.y, v.z]);
      cc.push(d0.clone().lerp(d1, halus(v.y, -0.6, 0.9)));
    }
    K.segi(tr, cc, goyang, nn);
  }
  for (let i = 0; i < n; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / n;
    if (y < -0.75) continue;
    const q = Math.sqrt(1 - y * y);
    const f = i * 2.39996 + acak.antara(-0.25, 0.25);
    const nv = new T.Vector3(Math.cos(f) * q, y, Math.sin(f) * q);
    const p = new T.Vector3(cx + nv.x * r, cy + nv.y * r * datar, cz + nv.z * r);
    const naik = new T.Vector3(acak.antara(-1, 1), acak.antara(-0.2, 1), acak.antara(-1, 1)).projectOnPlane(nv).normalize();
    const sisi = new T.Vector3().crossVectors(nv, naik);
    const L = r * acak.antara(0.34, 0.56) * besar;
    const w = L * 0.42;
    const A = p.clone().addScaledVector(naik, -L * 0.6);
    const B = p.clone().addScaledVector(naik, L * 0.75).addScaledVector(nv, -L * 0.12);
    const M = p.clone().addScaledVector(nv, L * 0.28);
    const l = p.clone().addScaledVector(sisi, -w);
    const k = p.clone().addScaledVector(sisi, w);
    const c = W(acak.pilih(corak)).multiplyScalar(lerp(0.8, 1.1, halus(nv.y, -0.7, 0.9)) * acak.antara(0.95, 1.05));
    const c2 = c.clone().multiplyScalar(1.06);
    const N = nv.toArray();
    const N2 = nv.clone().multiplyScalar(0.8).addScaledVector(sisi, 0.5).toArray();
    const N3 = nv.clone().multiplyScalar(0.8).addScaledVector(sisi, -0.5).toArray();
    const t = (v) => v.toArray();
    K.segi([t(A), t(k), t(M), t(M), t(k), t(B)], [c], goyang * 1.15, [N, N2, N, N, N2, N]);
    K.segi([t(A), t(M), t(l), t(l), t(M), t(B)], [c2], goyang * 1.15, [N, N, N3, N3, N, N]);
  }
}

/** Selembar daun melengkung dengan tulang di tengah; `robek` untuk daun pisang. */
export function lembar(K, asal, arah, panjang, lebar, dongak, jatuh, corak, goyang, robek = 0) {
  const acak = K.acak;
  const n = 8;
  const ca = Math.cos(arah);
  const sa = Math.sin(arah);
  const sisi = new T.Vector3(-sa, 0, ca);
  const pt = (k) => new T.Vector3(ca * panjang * k * 0.86, Math.sin(dongak) * panjang * k - jatuh * panjang * k * k * k, sa * panjang * k * 0.86).add(asal);
  const lebarDi = (k) => lebar * Math.max(0, Math.sin(Math.PI * Math.min(1, k * 0.88 + 0.1))) ** 0.6;
  for (let i = 0; i < n; i += 1) {
    const k0 = i / n;
    const k1 = (i + 1) / n;
    const a = pt(k0);
    const b = pt(k1);
    const w0 = lebarDi(k0);
    const w1 = lebarDi(k1);
    const nm = new T.Vector3().crossVectors(b.clone().sub(a).normalize(), sisi).normalize();
    if (nm.y < 0) nm.negate();
    for (const s of [-1, 1]) {
      const rb = robek && acak() < robek ? 0.72 : 1;
      const c = W(acak.pilih(corak)).multiplyScalar(acak.antara(0.92, 1.08));
      const c2 = c.clone().multiplyScalar(1.14);
      const e = a.clone().addScaledVector(sisi, s * w0).addScaledVector(nm, -w0 * 0.35);
      const f = b.clone().addScaledVector(sisi, s * w1 * rb).addScaledVector(nm, -w1 * 0.35);
      const N = nm.clone().addScaledVector(sisi, s * 0.45).normalize().toArray();
      const t = (v) => v.toArray();
      K.segi([t(a), t(b), t(e), t(e), t(b), t(f)], [c2, c2, c, c, c2, c],
        [goyang * k0, goyang * k1, goyang * k0 * 1.2, goyang * k0 * 1.2, goyang * k1, goyang * k1 * 1.2], Array(6).fill(N));
    }
  }
}

/** Badan berpenampang superelips dari daftar [z, lebar, tinggi, y, kotak]. */
export function loft(penampang, n = 12) {
  const p = [];
  const ix = [];
  for (const [z, w, h, y, sq = 0.8] of penampang) {
    for (let j = 0; j < n; j += 1) {
      const a = (j / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      p.push(Math.sign(c) * Math.abs(c) ** sq * w, y + Math.sign(s) * Math.abs(s) ** sq * h, z);
    }
  }
  const m = penampang.length;
  for (let i = 0; i < m - 1; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      ix.push(a, b, a + n, b, b + n, a + n);
    }
  }
  const c0 = p.length / 3;
  p.push(0, penampang[0][3], penampang[0][0], 0, penampang[m - 1][3], penampang[m - 1][0]);
  for (let j = 0; j < n; j += 1) {
    const l = (m - 1) * n;
    ix.push(c0, (j + 1) % n, j, c0 + 1, l + j, l + ((j + 1) % n));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export const putaran = (titik, n, s = 1) => new T.LatheGeometry(titik.map(([x, y]) => new T.Vector2(x * s, y * s)), n);

export function arahkan(a, b) {
  const d = b.clone().sub(a);
  const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()));
  return { panjang: d.length(), tengah: a.clone().add(b).multiplyScalar(0.5).toArray(), rot: [e.x, e.y, e.z] };
}

// ---- bahan bersama lingkungan ----
let bahanBersama = null;
export function bahanAlam() {
  if (bahanBersama) return bahanBersama;
  const goyang = kaitVertex(GOYANG);
  const dasar = { vertexColors: true, side: T.DoubleSide, malamkan: true, bersama: true };
  bahanBersama = {
    daun: toon({ ...dasar, rim: 0.09, kunci: 'daun', kait: [goyang, kaitNormalTetap] }),
    daunJauh: toon({ ...dasar, rim: 0.06, kunci: 'daunjauh', fog: false, kait: [kaitNormalTetap] }),
    padat: toon({ ...dasar, rim: 0.25, datar: true, kunci: 'padat' }),
    padatJauh: toon({ ...dasar, rim: 0.15, datar: true, kunci: 'padat', fog: false }),
    tepi: Object.assign(garis(0.021, { warna: LEMBUT }), { userData: { bersama: true } }),
    tepiTipis: Object.assign(garis(0.014, { warna: LEMBUT }), { userData: { bersama: true } }),
  };
  return bahanBersama;
}

/** Mesh tunggal beserta garis tepinya dari sebuah Kumpulan. */
export function jadikanMesh(K, bahan, bahanTepi) {
  const m = new T.Mesh(K.geometri(), bahan);
  m.castShadow = m.receiveShadow = true;
  if (bahanTepi && K.tepi.length) m.add(polos(new T.Mesh(K.kulit(), bahanTepi)));
  return m;
}
