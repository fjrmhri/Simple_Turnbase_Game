import * as T from 'three';
import { U, warna } from './bahan.js';
import { bangunArena, bangunLangitMalam } from './arena.js';
import { KUALITAS } from './kualitas.js';
import { buatLangit } from './langit.js';
import { buatNaga } from './naga/naga.js';
import { terapkanPalet } from './palet.js';
import { LAPIS_PELAKU, buang, csm, daftarkan, kamera, panggung, scene } from './panggung.js';
import { jam, lampu, partikel, pasca } from './putaran.js';
import { muatModel, muatSemuaModel } from './tokoh/muat.js';
import { CIRI, WARGA, ciriWarga } from './tokoh/rakit.js';
import { buatTokoh } from './tokoh/tokoh.js';
import { bangunKoto } from '../cerita/koto.js';
import { bangunTangga } from '../cerita/tangga.js';

export const NAMA_TOKOH = ['aruna', 'meer', 'khade', 'zabx'];
const CORAK_MALAM = warna('#8aa9b6');
const jeda = () => new Promise((r) => setTimeout(r, 0));

/** Seluruh isi panggung: set, tokoh, warga, dan naga. Dibuat bertahap mengikuti urutan muat. */
export const dunia = {
  langit: null, koto: null, arena: null, tangga: null, malam: null, naga: null, tokoh: {}, warga: [],
  set: null, waktuAdegan: 0, cahayaMulut: 0, renderer: null,
};
const janji = {};
const sekali = (kunci, buat) => (janji[kunci] ??= buat().catch((e) => { delete janji[kunci]; throw e; }));

function tambahkan(o) { scene.add(o.akar); o.akar.visible = false; return o; }
function tambahkanPelaku(o) { o.akar.traverse((x) => x.layers.enable(LAPIS_PELAKU)); return tambahkan(o); }

export const siapkanKoto = (kemajuan, daftar = ['utama']) => sekali('koto', async () => {
  dunia.langit ??= (() => { const l = buatLangit(); scene.add(l.akar); return l; })();
  const { pantulan } = KUALITAS[panggung.kualitas ?? 'megah'];
  dunia.koto = tambahkan(await bangunKoto(daftar, { kemajuan, jeda, pantulan }));
  sederhanakanSet();
  return dunia.koto;
});

export const siapkanTokoh = (maju = () => {}) => sekali('tokoh', async () => {
  await muatSemuaModel(maju);
  for (const [i, n] of NAMA_TOKOH.entries()) {
    dunia.tokoh[n] = buatTokoh(n, await muatModel(CIRI[n].model), CIRI[n], i + 1);
    tambahkanPelaku(dunia.tokoh[n]);
    await jeda();
  }
  panggung.tokoh = dunia.tokoh;
  return dunia.tokoh;
});

export const siapkanWarga = () => sekali('warga', async () => {
  for (let i = 0; i < WARGA.length; i += 1) {
    const c = ciriWarga(i);
    dunia.warga[i] = tambahkanPelaku(buatTokoh(`warga${i}`, await muatModel(c.model), c, 40 + i));
    await jeda();
  }
  return dunia.warga;
});

export const siapkanArena = () => sekali('arena', async () => {
  dunia.langit ??= (() => { const l = buatLangit(); scene.add(l.akar); return l; })();
  dunia.arena = tambahkan(bangunArena());
  await jeda();
  dunia.naga = tambahkanPelaku(buatNaga());
  sederhanakanSet();
  panggung.arena = dunia.arena;
  panggung.naga = dunia.naga;
  await jeda();
  return dunia.arena;
});

export const siapkanSetCerita = () => sekali('cerita', async () => {
  const k = await siapkanKoto();
  k.tambahSusunan('halaman');
  await jeda();
  k.tambahSusunan('balok');
  await jeda();
  dunia.tangga = tambahkan(bangunTangga());
  await jeda();
  dunia.malam = tambahkan(bangunLangitMalam());
  sederhanakanSet();
  return true;
});

/** Melepas set koto, tangga, dan warga dari memori saat pertarungan mulai. */
export function lepasSetCerita() {
  if (dunia.koto) { dunia.koto.buang(); buang(dunia.koto.akar); dunia.koto = null; }
  if (dunia.tangga) { dunia.tangga.buang(); buang(dunia.tangga.akar); dunia.tangga = null; }
  if (dunia.malam) { buang(dunia.malam.akar); dunia.malam = null; }
  for (const w of dunia.warga) buang(w.akar);
  dunia.warga = [];
  for (const k of ['koto', 'cerita', 'warga']) delete janji[k];
}

/** Menampilkan satu set dan menyembunyikan yang lain; yang tidak terlihat tidak dirender. */
export function pakaiSet({ set, susunan, keadaan, mode, suluh = 0, palet, cahaya = {}, pasca: ps = {}, bara = null }) {
  dunia.set = set;
  for (const [n, o] of [['koto', dunia.koto], ['arena', dunia.arena], ['tangga', dunia.tangga], ['langit', dunia.malam]]) if (o) o.akar.visible = n === set;
  const siang = palet === 'siang' || palet === 'fajar';
  U.gelap.value = 0;
  U.corak.value.copy(set === 'koto' || siang ? warna('#ffffff') : CORAK_MALAM);
  if (keadaan === 'terbakar') U.corak.value.setRGB(1.35, 1.2, 1.1);
  U.terangKain.value = keadaan === 'terbakar' ? 0.34 : 0;
  if (set === 'koto') dunia.koto.atur({ susunan, keadaan, suluh: 1 });
  if (set === 'arena') { dunia.arena.atur({ mode: mode === 'suluh' ? 'suluh' : mode, suluh, tungkuUtuh: mode !== 'tarung', pecahan: mode === 'tarung' }); }
  aturPalet(palet, cahaya);
  dunia.langit.atur({ bulan: set !== 'koto' && !siang });
  dunia.langit.merah.value = 0;
  partikel.bara.atur({ jumlah: 0, ...(bara ?? {}), kuat: 1 });
  partikel.bara.u.uHisap.value.set(0, 0, 0, 0);
  pasca.atur(ps);
}
export function aturPalet(palet, cahaya = {}, k = null) {
  if (Array.isArray(palet)) terapkanPalet(palet[0], palet[1], k ?? 0, cahaya);
  else terapkanPalet(palet, palet, 0, cahaya);
  if (dunia.set === 'arena') dunia.arena.warnaiBukit(palet === 'siang');
}

const JAUH = 24;
const bolaJauh = new T.Sphere();
/** Tingkat Sedang ke bawah: benda latar yang seluruhnya jauh dari panggung digambar tanpa garis tepi dan bayangan. */
function sederhanakanSet() {
  const { sederhana: ya, rumput } = KUALITAS[panggung.kualitas ?? 'megah'];
  for (const set of [dunia.koto, dunia.arena, dunia.tangga]) set?.akar.traverse((o) => { if (o.name === 'rumput') o.count = Math.ceil(o.instanceMatrix.count * rumput); });
  for (const s of Object.values(dunia.koto?.susunan ?? {})) {
    const kecil = [];
    s.akar?.traverse((o) => { if (o.name === 'rumput' || o.name === 'kecil') kecil.push(o); });
    s.air?.tanpaPantulan(ya ? kecil : null);
  }
  for (const set of [dunia.koto, dunia.arena, dunia.tangga]) {
    if (!set || (!ya && !set.sederhana)) continue;
    set.sederhana = ya;
    set.akar.updateMatrixWorld(true);
    set.akar.traverse((o) => {
      if (!o.isMesh || [o.material].flat().some((m) => m.isShaderMaterial)) return;
      o.userData.asli ??= { bayangan: o.castShadow, tampak: o.visible };
      if (!o.boundingSphere && o.isInstancedMesh) o.computeBoundingSphere();
      if (!o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      bolaJauh.copy(o.boundingSphere ?? o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (Math.hypot(bolaJauh.center.x, bolaJauh.center.z) - bolaJauh.radius < JAUH) return;
      o.castShadow = ya ? false : o.userData.asli.bayangan;
      if (o.material.side === T.BackSide) o.visible = ya ? false : o.userData.asli.tampak;
    });
  }
}

export function aturKualitas(nama) {
  const q = KUALITAS[nama];
  panggung.kualitas = nama;
  pasca?.mutu(nama);
  csm.lights.forEach((l, i) => {
    if (l.shadow.mapSize.width === q.bayangan[i]) return;
    l.shadow.mapSize.set(q.bayangan[i], q.bayangan[i]);
    l.shadow.map?.dispose();
    l.shadow.map = null;
  });
  panggung.jenjangSelang = q.jenjangSelang;
  lampu.atur(q);
  partikel.aturRingkas(q.sederhana);
  partikel.bara.aturKali(q.butir);
  for (const s of Object.values(dunia.koto?.susunan ?? {})) s.air?.aturResolusi(q.pantulan);
  sederhanakanSet();
  return Math.min(globalThis.devicePixelRatio || 1, 2) * (nama === 'megah' ? 1 : q.skala / Math.max(1, Math.min(globalThis.devicePixelRatio || 1, 2)));
}

/** Semua shader dikompilasi dan tekstur diunggah sebelum dipakai supaya kemunculan pertama tidak tersendat. */
export async function panaskan(daftar) {
  const lama = daftar.filter(Boolean).map((o) => [o.akar, o.akar.visible]);
  for (const [a] of lama) a.visible = true;
  try { await dunia.renderer.compileAsync(scene, kamera); } catch { /* kompilasi biasa akan berjalan saat dirender */ }
  for (const [a, v] of lama) a.visible = v;
}

export function pasangPutaranDunia() {
  // 10: tokoh dan naga, setelah sutradara cerita atau koreografi menentukan perannya
  daftarkan((_, dt) => {
    const t = jam.lingkungan;
    for (const o of Object.values(dunia.tokoh)) if (o.akar.visible) o.langkah(t, dt);
    for (const o of dunia.warga) if (o.akar.visible) o.langkah(t, dt);
    if (dunia.naga?.akar.visible) dunia.naga.langkah(t);
  }, 10);
  daftarkan(() => {
    const t = jam.lingkungan;
    if (dunia.set === 'koto') dunia.koto?.tik(t, dunia.waktuAdegan, partikel, lampu);
    if (dunia.set === 'arena') dunia.arena?.tik(t, partikel, lampu);
    if (dunia.set === 'tangga') dunia.tangga?.tik(t, partikel, lampu);
    if (dunia.set === 'langit') dunia.malam?.tik(t);
    for (const o of Object.values(dunia.tokoh)) if (o.akar.visible) o.tikSenjata(t, lampu);
    if (dunia.naga?.akar.visible && dunia.cahayaMulut > 0) {
      const m = dunia.naga.titik('mulut', _v);
      lampu.tambah(m.x, m.y, m.z, U.nyala.value, dunia.cahayaMulut, 22, 1.7, true);
    }
  }, 20);
}
const _v = new T.Vector3();
