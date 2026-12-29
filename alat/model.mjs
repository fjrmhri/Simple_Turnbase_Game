// Menyiapkan model dari aset/model-asli ke public/model: satu mesh badan berwarna per vertex,
// proporsi mungil dibakar ke kerangka dan klip, klip yang tidak dipakai dibuang, lalu dikompres Meshopt.
import { mkdir, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..');
const MODEL = {
  aruna: { asal: 'Knight', buang: /Helmet|Cape|Sword|Shield/ },
  meer: { asal: 'Mage', buang: /Cape|Spellbook|Wand|Staff/ },
  khade: { asal: 'Rogue_Hooded', buang: /Cape|Knife|Crossbow|Throwable/ },
  zabx: { asal: 'Barbarian', buang: /Hat|Cape|Axe|Shield|Mug/ },
  warga: { asal: 'Rogue', buang: /Cape|Knife|Crossbow|Throwable/ },
};
const KLIP = ['Idle', 'Blocking', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop',
  'Jump_Full_Short', 'Spellcast_Shoot', 'Spellcasting', 'Spellcast_Long', 'Spellcast_Raise', 'Block_Attack', 'Block', 'Block_Hit',
  'Dodge_Backward', 'Hit_A', 'Interact', 'Cheer', 'Death_A', 'Running_A', 'Running_B', 'Walking_A', 'Walking_Backwards', 'PickUp'];
const KLIP_WARGA = [...KLIP, 'Lie_Idle', 'Lie_StandUp', 'Walking_B', 'Use_Item'];
// hanya keempat tokoh yang bertarung; warga tidak memerlukannya
const KLIP_TARUNG = [...KLIP, 'Jump_Start', 'Jump_Idle'];
const BAGIAN = [[/_Head/, 0], [/_Body/, 1], [/_Arm/, 2], [/_Leg/, 3], [/_Hat/, 4]];
const PINGGUL_NAIK = 0.34;

const kaliTulang = (n) => {
  if (/^(lowerleg|foot)/.test(n)) return 1.62;
  if (/^(lowerarm|wrist)/.test(n)) return 1.1;
  return n === 'chest' ? 1.12 : 1;
};
const linear = (c) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };

function kaliMat(a, b) {
  const o = new Array(16).fill(0);
  for (let k = 0; k < 4; k += 1) for (let b0 = 0; b0 < 4; b0 += 1) for (let j = 0; j < 4; j += 1) o[k * 4 + b0] += a[j * 4 + b0] * b[k * 4 + j];
  return o;
}
function balik(m) {
  const r = [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]];
  const c = (i, j) => { const a = (i + 1) % 3, b = (i + 2) % 3, d = (j + 1) % 3, e = (j + 2) % 3; return r[a][d] * r[b][e] - r[a][e] * r[b][d]; };
  const det = r[0][0] * c(0, 0) + r[0][1] * c(0, 1) + r[0][2] * c(0, 2);
  const v = [0, 1, 2].map((i) => [0, 1, 2].map((j) => c(j, i) / det));
  const t = [0, 1, 2].map((i) => -(v[i][0] * m[12] + v[i][1] * m[13] + v[i][2] * m[14]));
  return [v[0][0], v[1][0], v[2][0], 0, v[0][1], v[1][1], v[2][1], 0, v[0][2], v[1][2], v[2][2], 0, t[0], t[1], t[2], 1];
}
const titik = (m, [x, y, z], w = 1) => [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i] * w);

async function siapkan(io, nama, { asal, buang }) {
  const sumber = await io.read(join(AKAR, 'aset/model-asli', `${asal}.glb`));
  const akar = sumber.getRoot();
  const gambar = await sharp(Buffer.from(akar.listTextures()[0].getImage())).raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = gambar.info;
  const warna = (u, v) => {
    const x = Math.min(W - 1, Math.max(0, Math.floor(u * W)));
    const y = Math.min(H - 1, Math.max(0, Math.floor(v * H)));
    return [0, 1, 2].map((i) => linear(gambar.data[(y * W + x) * C + i]));
  };
  const kulit = akar.listSkins()[0];
  const sendi = kulit.listJoints();
  const ikat = sendi.map((_, i) => balik(kulit.getInverseBindMatrices().getElement(i, [])));
  const data = { p: [], n: [], c: [], j: [], w: [], b: [], i: [] };

  for (const simpul of akar.listNodes()) {
    const mesh = simpul.getMesh();
    if (!mesh) continue;
    const jenis = BAGIAN.find(([pola]) => pola.test(simpul.getName()));
    if (!jenis || buang.test(simpul.getName())) continue;
    const prim = mesh.listPrimitives()[0];
    const [P, N, U, J, B] = ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].map((k) => prim.getAttribute(k));
    let kaku = null;
    if (!J) {
      const induk = simpul.getParentNode();
      kaku = { sendi: sendi.indexOf(induk), m: kaliMat(ikat[sendi.indexOf(induk)], simpul.getMatrix()) };
    }
    const awal = data.p.length / 3;
    const tangan = [];
    for (let i = 0; i < P.getCount(); i += 1) {
      let p = P.getElement(i, []);
      let n = N.getElement(i, []);
      let j = [0, 0, 0, 0];
      let w = [1, 0, 0, 0];
      if (kaku) { p = titik(kaku.m, p); n = titik(kaku.m, n, 0); j[0] = kaku.sendi; } else { j = J.getElement(i, []); w = B.getElement(i, []); }
      const utama = sendi[j[w.indexOf(Math.max(...w))]].getName();
      tangan.push(/^hand/.test(utama));
      data.p.push(...p); data.n.push(...n); data.c.push(...warna(...U.getElement(i, []))); data.j.push(...j); data.w.push(...w); data.b.push(jenis[1]);
    }
    const ix = prim.getIndices();
    for (let i = 0; i < ix.getCount(); i += 3) {
      const t = [0, 1, 2].map((k) => ix.getScalar(i + k));
      if (t.every((k) => tangan[k])) continue;
      data.i.push(...t.map((k) => k + awal));
    }
  }

  // buang vertex yang tidak terpakai
  const peta = new Map();
  const hasil = { p: [], n: [], c: [], j: [], w: [], b: [] };
  const indeks = data.i.map((k) => {
    if (!peta.has(k)) {
      peta.set(k, peta.size);
      for (const [q, l] of [['p', 3], ['n', 3], ['c', 3], ['j', 4], ['w', 4], ['b', 1]]) hasil[q].push(...data[q].slice(k * l, k * l + l));
    }
    return peta.get(k);
  });

  const d = new Document();
  const wadah = d.createBuffer();
  const aksesor = (tipe, isi, norm = false) => d.createAccessor().setType(tipe).setArray(isi).setNormalized(norm).setBuffer(wadah);
  const tulang = new Map();
  const salinTulang = (s) => {
    const f = kaliTulang(s.getName());
    const t = s.getTranslation().map((v) => v * f);
    if (s.getName() === 'hips') t[1] += PINGGUL_NAIK;
    const b = d.createNode(s.getName()).setTranslation(t).setRotation(s.getRotation()).setScale(s.getScale());
    tulang.set(s, b);
    for (const a of s.listChildren()) if (sendi.includes(a)) b.addChild(salinTulang(a));
    return b;
  };
  const akarTulang = sendi.filter((s) => !sendi.includes(s.getParentNode()));
  const adegan = d.createScene(nama);
  for (const s of akarTulang) adegan.addChild(salinTulang(s));
  const kulitBaru = d.createSkin().setInverseBindMatrices(aksesor('MAT4', new Float32Array(kulit.getInverseBindMatrices().getArray())));
  for (const s of sendi) kulitBaru.addJoint(tulang.get(s));
  const prim = d.createPrimitive()
    .setIndices(aksesor('SCALAR', new Uint16Array(indeks)))
    .setAttribute('POSITION', aksesor('VEC3', new Float32Array(hasil.p)))
    .setAttribute('NORMAL', aksesor('VEC3', new Float32Array(hasil.n)))
    .setAttribute('COLOR_0', aksesor('VEC3', new Uint16Array(hasil.c.map((v) => Math.round(v * 65535))), true))
    .setAttribute('JOINTS_0', aksesor('VEC4', new Uint8Array(hasil.j)))
    .setAttribute('WEIGHTS_0', aksesor('VEC4', new Float32Array(hasil.w)))
    .setAttribute('_BAGIAN', aksesor('SCALAR', new Uint16Array(hasil.b)))
    .setMaterial(d.createMaterial('badan').setRoughnessFactor(1).setMetallicFactor(0));
  adegan.addChild(d.createNode('Badan').setMesh(d.createMesh('Badan').addPrimitive(prim)).setSkin(kulitBaru));

  const dipakai = nama === 'warga' ? KLIP_WARGA : KLIP_TARUNG;
  for (const klip of dipakai) {
    const a = akar.listAnimations().find((x) => x.getName() === klip);
    if (!a) throw new Error(`${asal}: klip ${klip} tidak ada`);
    const baru = d.createAnimation(klip);
    for (const k of a.listChannels()) {
      const t = tulang.get(k.getTargetNode());
      if (!t) continue;
      const jalur = k.getTargetPath();
      const waktu = k.getSampler().getInput().getArray();
      const nilai = new Float32Array(k.getSampler().getOutput().getArray());
      if (jalur === 'scale' && nilai.every((v) => Math.abs(v - 1) < 1e-3)) continue;
      if (jalur === 'translation') {
        const n = k.getTargetNode().getName();
        const f = kaliTulang(n);
        const diam = k.getTargetNode().getTranslation()[1];
        for (let i = 0; i < nilai.length; i += 1) nilai[i] *= f;
        if (n === 'hips') for (let i = 1; i < nilai.length; i += 3) nilai[i] += PINGGUL_NAIK * Math.min(1, Math.max(0, nilai[i] / diam));
      }
      const s = d.createAnimationSampler().setInterpolation(k.getSampler().getInterpolation())
        .setInput(aksesor('SCALAR', new Float32Array(waktu))).setOutput(aksesor(k.getSampler().getOutput().getType(), nilai));
      baru.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(t).setTargetPath(jalur).setSampler(s));
    }
  }
  await d.transform(resample({ tolerance: 1e-4 }), prune({ keepAttributes: true, keepLeaves: true }), quantize({ pattern: /^NORMAL$/, quantizeNormal: 10 }));
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const tujuan = join(AKAR, 'public/model', `${nama}.glb`);
  await io.write(tujuan, d);
  console.log(nama.padEnd(6), `${indeks.length / 3} segitiga, ${hasil.p.length / 3} vertex, ${dipakai.length} klip, ${((await stat(tujuan)).size / 1024).toFixed(0)} KB`);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await mkdir(join(AKAR, 'public/model'), { recursive: true });
for (const [nama, m] of Object.entries(MODEL)) await siapkan(io, nama, m);
