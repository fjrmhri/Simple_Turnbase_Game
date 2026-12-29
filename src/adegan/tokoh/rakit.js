import * as T from 'three';
import { clone as salinKerangka } from 'three/addons/utils/SkeletonUtils.js';
import { garis, polos, sisipkan, toon } from '../bahan.js';
import { URUT } from '../panggung.js';
import { Kumpulan, W, pengacak } from '../alam/dasar.js';
import { Rakitan } from '../rakitan.js';
import { buatRambut } from './rambut.js';
import { caping, pasangJubah, sarungSongket, tanjak } from './pakaian.js';
import { kapak, keris, pedang, pelita, perisai, sarung, tongkat } from './senjata.js';
import { pasangTangan } from './tangan.js';
import { pasangWajah } from './wajah.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
export const SKALA_KEPALA = 0.58;

/** Ciri tetap keempat tokoh. */
export const CIRI = {
  aruna: { model: 'aruna', jubah: '#b8322a', badan: '#ffffff', jenuh: 0.8, skala: 0.92, rambut: '#2b2430', gaya: 'kuncir', lentik: true, poles: true, kulit: '#c4ccd6', manset: '#7d8896', tangan: 1.14, kanan: pedang, warna: '#ff7a55' },
  meer: { model: 'meer', jubah: '#5a37b0', badan: '#f3e6ff', jenuh: 0.9, skala: 0.92, lentik: true, kulit: '#eab78f', manset: '#3f2682', tangan: 1.05, kanan: tongkat, warna: '#b995ff' },
  khade: { model: 'khade', jubah: '#e9d9a8', badan: '#fff7e2', jenuh: 0.35, skala: 0.92, kulit: '#a06a44', manset: '#5a3a28', tangan: 1.05, kiri: pelita, warna: '#ffdf94' },
  zabx: { model: 'zabx', jubah: '#2f6b58', badan: '#ffffff', jenuh: 0.8, skala: 1.02, rambut: '#4a3228', gaya: 'gondrong', janggut: true, kulit: '#e5ae86', manset: '#7a3f2a', tangan: 1.22, kanan: kapak, kiri: perisai, warna: '#66dcb6' },
};

/** Warga: lima bentuk badan, enam pakaian, dan tiga penutup kepala. */
export const BADAN = [
  { tinggi: 0.86, lebar: 1, perut: 0 }, { tinggi: 0.8, lebar: 1.16, perut: 0.22 }, { tinggi: 0.93, lebar: 0.9, perut: -0.05 },
  { tinggi: 0.66, lebar: 1.0, perut: 0.05 }, { tinggi: 0.78, lebar: 0.94, perut: 0.12 }];
export const PAKAIAN = [
  { baju: '#a4553c', sarung: 1 }, { baju: '#3f7480', sarung: 0 }, { baju: '#cbb185', sarung: 3 }, { baju: '#3a7a66', sarung: 2 }, { baju: '#8a6a45', sarung: 1 }, { baju: '#7d3a40', sarung: 0 }];
export const WARGA = [
  { badan: 0, pakaian: 0, kepala: 'tanjak', gaya: 'pendek', rambut: '#241c1e' }, { badan: 1, pakaian: 1, kepala: 'kerudung', kerudung: '#c9825e' }, { badan: 4, pakaian: 2, kepala: null, gaya: 'sanggul', rambut: '#2a2022' },
  { badan: 2, pakaian: 3, kepala: 'caping', gaya: 'pendek', rambut: '#1f1a1c' }, { badan: 3, pakaian: 4, kepala: null, gaya: 'cepol', rambut: '#2c201c' }, { badan: 1, pakaian: 5, kepala: 'tanjak', gaya: 'pendek', rambut: '#8a8480', tanjak: 2 }, { badan: 0, pakaian: 2, kepala: 'kerudung', kerudung: '#5f8f94' }];
/** Ciri lengkap satu warga dari daftar WARGA. */
export function ciriWarga(i) {
  const w = WARGA[i % WARGA.length];
  const p = PAKAIAN[w.pakaian];
  return { ...w, model: w.kepala === 'kerudung' ? 'khade' : 'warga', wajahWarga: true, badan: '#ffffff', jenuh: 0.35, baju: p.baju, sarung: p.sarung, bentuk: BADAN[w.badan], skala: BADAN[w.badan].tinggi, lentik: w.gaya === 'sanggul' || w.gaya === 'cepol' || w.kepala === 'kerudung' };
}

const JENIS = { aN: 2, aJ: 3 };

// larut berpola titik: tokoh yang akan tertutup tombol menghilang halus tanpa perlu transparan
const LARUT = 'if(uHilang>0.){float bt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(bt<uHilang)discard;}\n';
const kaitLarut = (u) => (s) => {
  s.uniforms.uHilang = u.uHilang;
  s.fragmentShader = `uniform float uHilang;\n${sisipkan(s.fragmentShader, '#include <clipping_planes_fragment>', `${LARUT}#include <clipping_planes_fragment>`)}`;
};
const kaitTokoh = (u) => (s) => {
  Object.assign(s.uniforms, u);
  s.vertexShader = `attribute vec2 aN;attribute vec3 aJ;varying vec2 vN2;varying vec3 vJ;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvN2=aN;vJ=aJ;')}`;
  s.fragmentShader = `varying vec2 vN2;varying vec3 vJ;uniform float uKena,uRedup,uAura;uniform vec3 uKenaWarna,uAuraWarna;\n${s.fragmentShader}`;
  // pucuk rebung di tepi jubah: deret segitiga dan dua garis emas
  s.fragmentShader = sisipkan(s.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
if(vJ.z>.5){float h=1.-vJ.y;float tr=1.-abs(fract(vJ.x*7.)-.5)*2.;float isi=1.-abs(fract(vJ.x*7.)-.5)*3.6;if((h>.055&&h<.055+.17*tr&&!(h>.07&&h<.07+.085*isi))||(h>.018&&h<.040)||(vJ.x<.028||vJ.x>.972))diffuseColor.rgb=vec3(.95,.62,.16);}`);
  s.fragmentShader = sisipkan(s.fragmentShader, '#include <opaque_fragment>', `
if(vN2.x>.5)outgoingLight=vColor.rgb;outgoingLight+=uTepi*vN2.y*uKuatTepi*smoothstep(.62,.9,rm)*.8*(.35+.65*smoothstep(-.3,.7,nTepi.y));
outgoingLight+=uAuraWarna*uAura*(.12+.9*smoothstep(.42,.8,rm));outgoingLight=mix(outgoingLight,uKenaWarna,uKena);outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.6,.1)))*.6,uRedup);
#include <opaque_fragment>`);
};

export function buatBahanTokoh() {
  const u = { uKena: { value: 0 }, uKenaWarna: { value: new T.Color(2.2, 2.1, 2) }, uRedup: { value: 0 }, uAura: { value: 0 }, uAuraWarna: { value: new T.Color('#ffffff') }, uHilang: { value: 0 } };
  return { u, kulit: toon({ vertexColors: true, side: T.DoubleSide, rim: 0, kunci: 'tokoh', kait: [kaitTokoh(u), kaitLarut(u)] }), tepi: garis(1, { atribut: true, kunci: 'tokoh', kait: [kaitLarut(u)] }) };
}

/** Pewarna badan: menyerasikan warna bawaan model dengan palet gim. */
function pewarna({ badan, jenuh, poles, janggut, rambut, wajahWarga, baju, kerudung }, yRambut) {
  const [tint, tintKepala, wr] = [W(badan), W('#f0cfae'), rambut ? W(rambut) : null];
  return (c, bagian, y) => {
    const kepala = bagian === 0;
    if (kepala && wr && y > yRambut) return wr.clone();
    if (wajahWarga && c.g > c.r * 1.05) {
      const kain = kepala ? kerudung : bagian < 3 ? baju : null;
      if (kain) return W(kain).multiplyScalar(0.72 + 1.5 * Math.min(0.4, c.g));
    }
    const k = c.clone().multiply(wajahWarga && kepala ? tintKepala : tint);
    const l = k.r * 0.3 + k.g * 0.59 + k.b * 0.11;
    const j = wajahWarga && kepala ? 0.92 : jenuh;
    k.setRGB(l + (k.r - l) * j, l + (k.g - l) * j, l + (k.b - l) * j).multiplyScalar(1.05);
    if (poles && kepala && k.r < 0.86 && k.r > 0.35 && k.r > k.b * 1.6) k.setRGB(0.93, 0.546, 0.352);
    if (janggut && kepala && Math.max(k.r, k.g, k.b) - Math.min(k.r, k.g, k.b) < 0.13 && k.r > 0.12) { k.r *= 0.42; k.g *= 0.25; k.b *= 0.18; }
    return k;
  };
}

/** Merakit satu tokoh: badan, tangan, wajah, rambut, dan jubah menjadi satu SkinnedMesh. */
export function rakitTokoh(gltf, ciri, benih = 1) {
  const acak = pengacak(benih * 131 + 17);
  const adegan = salinKerangka(gltf.scene);
  let asal = null;
  adegan.traverse((o) => { if (o.isSkinnedMesh) asal = o; });
  const geo = asal.geometry;
  const akar = new T.Group();
  const lama = asal.skeleton;
  const peta = Object.fromEntries(lama.bones.map((b) => [b.name, b]));
  akar.add(peta.root);
  const daftar = [...lama.bones];
  const balik = lama.boneInverses.map((m) => m.clone());
  const indeks = (n) => daftar.indexOf(peta[n]);

  const R = new Rakitan(JENIS);
  const perakit = {
    R, acak, indeks,
    ikatKe: (induk, m) => balik[indeks(induk)].clone().multiply(m),
    bobot: (t) => [[typeof t === 'string' ? indeks(t) : t.i, 1]],
    /** Menambah tulang baru di bawah `induk` dengan matriks lokal tertentu. */
    tulangAnak(nama, induk, lokal) {
      const atas = typeof induk === 'string' ? { tulang: peta[induk], ikat: balik[indeks(induk)].clone().invert() } : induk;
      const b = new T.Bone();
      b.name = nama;
      lokal.decompose(b.position, b.quaternion, b.scale);
      atas.tulang.add(b);
      const ikat = atas.ikat.clone().multiply(lokal);
      const t = { tulang: b, ikat, balik: ikat.clone().invert(), i: daftar.length };
      daftar.push(b);
      balik.push(t.balik);
      peta[nama] = b;
      return t;
    },
  };

  // badan bawaan model
  const [P, N, C, J, Bw, Bg] = ['position', 'normal', 'color', 'skinIndex', 'skinWeight', '_bagian'].map((k) => geo.attributes[k]);
  const kotakKepala = new T.Box3();
  const _p = V(0, 0, 0);
  for (let i = 0; i < P.count; i += 1) if (Bg.getX(i) === 0) kotakKepala.expandByPoint(_p.fromBufferAttribute(P, i));
  const pusat = kotakKepala.getCenter(V(0, 0, 0));
  const u = kotakKepala.getSize(V(0, 0, 0)).multiplyScalar(0.5);
  const warnai = pewarna(ciri, kotakKepala.max.y - 0.25 * 2 * u.y);
  const bentuk = ciri.bentuk;
  const dasar = new T.BufferGeometry();
  const pos = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i += 1) {
    let [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
    if (bentuk && Bg.getX(i) === 1) {
      const perut = Math.exp(-(((y - 0.72) / 0.24) ** 2));
      x *= bentuk.lebar + bentuk.perut * perut;
      z *= bentuk.lebar + bentuk.perut * perut * (z > 0 ? 1.5 : 0.6);
    }
    pos.set([x, y, z], i * 3);
  }
  dasar.setAttribute('position', new T.BufferAttribute(pos, 3));
  dasar.setAttribute('normal', new T.BufferAttribute(new Float32Array(Array.from({ length: P.count * 3 }, (_, i) => N.getComponent(Math.floor(i / 3), i % 3))), 3));
  dasar.setIndex([...geo.index.array]);
  const c = new T.Color();
  R.tambah(dasar, {
    tebal: 0.017,
    warna: (_, i) => warnai(c.setRGB(C.getX(i), C.getY(i), C.getZ(i)), Bg.getX(i), P.getY(i)),
    bobot: (_, i) => [0, 1, 2, 3].map((k) => [J.getComponent(i, k), Bw.getComponent(i, k)]).filter(([, w]) => w > 0),
    isi: { aN: (_, i) => [0, Bg.getX(i) === 0 ? 0.22 : 0.6] },
  });

  const wajah = pasangWajah(perakit, { posisi: P, warna: C, bagian: Bg }, { alis: ciri.rambut ?? '#2a1c18', janggut: ciri.janggut, lentik: ciri.lentik, kulit: ciri.poles ? new T.Color(0.93, 0.546, 0.352) : null });
  const tangan = {};
  for (const [n, s] of [['r', -1], ['l', 1]]) {
    const h = peta[`hand${n}`];
    tangan[n] = pasangTangan(perakit, acak, { induk: `wrist${n}`, letak: h.position.toArray(), s, kulit: ciri.kulit ?? '#d9a27a', manset: ciri.manset, skala: ciri.tangan ?? 1.05 });
  }

  // rambut dan kuncir memakai satuan setengah ukuran kepala
  let kuncir = [];
  if (ciri.gaya) {
    const { K, kuncir: Q } = buatRambut(acak, ciri.gaya, ciri.rambut);
    const H = new T.Matrix4().makeTranslation(pusat.x, pusat.y, pusat.z).multiply(new T.Matrix4().makeScale(u.x, u.y, u.z));
    R.tambahKumpulan(K, { matriks: H, bobot: perakit.bobot('head'), tebal: 0.015, isi: { aN: [0, 0.45] } });
    if (Q) {
      const O = H.clone().multiply(new T.Matrix4().makeTranslation(0, 0.72, -0.98));
      const letak = [[0, 0, -0.05], [0, -0.35, -0.72], [0, -1.35, -0.74]];
      let atas = 'head';
      const t = letak.map((l, i) => {
        const m = new T.Matrix4().makeTranslation(...V(...l).applyMatrix4(O).toArray());
        const b = perakit.tulangAnak(`kuncir${i}`, atas, typeof atas === 'string' ? perakit.ikatKe(atas, m) : atas.balik.clone().multiply(m));
        atas = b;
        return b;
      });
      const y = t.map((b) => b.ikat.elements[13]);
      R.tambahKumpulan(Q, {
        matriks: O, tebal: 0.015, isi: { aN: [0, 0.45] },
        bobot: (p) => {
          if (p.y >= y[1]) { const k = Math.min(1, Math.max(0, (y[0] - p.y) / (y[0] - y[1]))); return [[t[0].i, 1 - k], [t[1].i, k]]; }
          const k = Math.min(1, (y[1] - p.y) / (y[1] - y[2]));
          return [[t[1].i, 1 - k], [t[2].i, k]];
        },
      });
      kuncir = t.map((b) => ({ tulang: b.tulang, q: b.tulang.quaternion.clone() }));
    }
  }
  const jubah = ciri.jubah ? pasangJubah(perakit, ciri.jubah) : [];

  // perlengkapan yang menempel di pinggang
  const lekat = (isi, m) => { const K = new Kumpulan(acak); isi(K); R.tambahKumpulan(K, { matriks: m, bobot: perakit.bobot('hips'), tebal: 0.012, isi: { aN: [0, 0.45] } }); };
  if (ciri === CIRI.aruna) lekat(sarung, new T.Matrix4().compose(V(0.42, 0.62, -0.02), new T.Quaternion().setFromEuler(new T.Euler(0.55, 0, 0.12)), V(0.92, 0.92, 0.92)));
  if (ciri === CIRI.khade) lekat(keris, new T.Matrix4().compose(V(0.12, 0.66, 0.36), new T.Quaternion().setFromEuler(new T.Euler(-0.12, 0.2, -0.75)), V(1, 1, 1)));

  const kerangka = new T.Skeleton(daftar, balik);
  const bahan = buatBahanTokoh();
  const badan = new T.SkinnedMesh(R.geometri(), bahan.kulit);
  const tepi = polos(new T.SkinnedMesh(R.garis(), bahan.tepi));
  for (const m of [badan, tepi]) {
    // bola batas longgar yang memuat semua gerak, supaya tokoh di luar pandangan kamera dan lampu tidak digambar
    m.boundingSphere = new T.Sphere(V(0, 1.1, 0), 2.6);
    m.renderOrder = URUT.tokoh;
    m.bind(kerangka, new T.Matrix4());
    akar.add(m);
  }
  badan.castShadow = badan.receiveShadow = true;
  adegan.remove(asal);

  const senjata = {};
  if (ciri.kanan) senjata.r = ciri.kanan(tangan.r.pegang, acak);
  if (ciri.kiri) senjata.l = ciri.kiri(tangan.l.pegang, acak);

  const tempel = (n) => { const g = new T.Group(); g.matrixAutoUpdate = false; g.matrix.copy(balik[indeks(n)]); peta[n].add(g); return g; };
  if (ciri.sarung !== undefined) sarungSongket(tempel('hips'), ciri.sarung, 0.96 * bentuk.lebar + bentuk.perut * 0.25);
  if (ciri.kepala === 'tanjak' || ciri.kepala === 'caping') {
    const g = new T.Group();
    g.position.copy(pusat);
    g.scale.copy(u);
    tempel('head').add(g);
    if (ciri.kepala === 'tanjak') tanjak(g, acak, ciri.tanjak ?? 0); else caping(g);
  }
  // bentuk kasar kepala dan badan untuk memeriksa senjata yang menembus pemiliknya
  const ukuran = { kepala: { pusat, jari: u, balik: balik[indeks('head')] }, badan: { pusat: V(0, 0.86, 0), jari: V(0.34 * (bentuk?.lebar ?? 1), 0.42, 0.27 * (bentuk?.lebar ?? 1)), balik: balik[indeks('chest')] } };
  return { ukuran, akar, badan, tepi, bahan, tulang: peta, kerangka, tangan, wajah, senjata, jubah, kuncir, tempel, acak, klip: gltf.animations, ciri };
}
