import * as T from 'three';
import { IRAMA, buatLentur, busur } from './lentur.js';
import { PEGANG, kelompokKlip } from './pose.js';
import { SKALA_KEPALA, rakitTokoh } from './rakit.js';

const { clamp } = T.MathUtils;
const V = (a) => new T.Vector3(...a);
const TANPA = { w: 0, o: 0 };
export const BATAS_TOLEH = T.MathUtils.degToRad(60);
const PUDAR = 0.28;

const [q1, q2, q3] = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
const [v1, vy] = [new T.Vector3(), new T.Vector3()];
const m4 = new T.Matrix4();
const _e = new T.Euler();

function arahkanTulang(b, d, w) {
  b.getWorldQuaternion(q1);
  vy.set(0, 1, 0).applyQuaternion(q1);
  q2.setFromUnitVectors(vy, d).multiply(q1);
  b.parent.getWorldQuaternion(q3).invert().multiply(q2);
  b.quaternion.slerp(q3, w);
  b.updateWorldMatrix(false, false);
}

// kecepatan alami klip jalan: laju kaki saat menapak, supaya kaki tidak meluncur
const lajuAlami = new Map();
function ukurLaju(rakitan, klip) {
  if (lajuAlami.has(klip.name)) return lajuAlami.get(klip.name);
  const mx = new T.AnimationMixer(rakitan.akar);
  const a = mx.clipAction(klip);
  a.play();
  const { footl, footr } = rakitan.tulang;
  const data = [];
  const n = 32;
  for (let i = 0; i <= n; i += 1) {
    mx.setTime((klip.duration * i) / n);
    rakitan.akar.updateMatrixWorld(true);
    data.push([footl, footr].map((f) => new T.Vector3().setFromMatrixPosition(f.matrixWorld)));
  }
  let jumlah = 0;
  let k = 0;
  for (const s of [0, 1]) {
    const bawah = Math.min(...data.map((d) => d[s].y));
    for (let i = 1; i <= n; i += 1) {
      if (data[i][s].y - bawah > 0.09 || data[i - 1][s].y - bawah > 0.09) continue;
      const laju = (data[i - 1][s].z - data[i][s].z) / (klip.duration / n);
      if (Math.abs(laju) > 0.2) { jumlah += laju; k += 1; }
    }
  }
  a.stop();
  mx.uncacheRoot(rakitan.akar);
  const hasil = k ? Math.abs(jumlah / k) : 1;
  lajuAlami.set(klip.name, hasil);
  return hasil;
}

/** Tokoh hidup: pemutar klip, IK lengan, pandangan, raut, jubah, dan kuncir. */
export function buatTokoh(nama, gltf, ciri, benih) {
  const r = rakitTokoh(gltf, ciri, benih);
  const { akar, tulang, tangan, acak } = r;
  akar.name = nama;
  const skala = ciri.skala ?? 0.9;
  const fase = acak() * 9;
  const klip = Object.fromEntries(r.klip.map((k) => [k.name, k]));
  for (const n of ['Walking_A', 'Running_A', 'Running_B', 'Walking_Backwards']) if (klip[n]) ukurLaju(r, klip[n]);
  const mixer = new T.AnimationMixer(akar);
  const lentur = buatLentur(akar, tulang);
  const lintasan = { r: null, l: null }; // jalur tangan: { kunci: [[ms, { p, d }, irama]], awal, t }
  const lengan = ['upperarmr', 'lowerarmr', 'wristr', 'telapakr', 'upperarml', 'lowerarml', 'wristl', 'telapakl', 'head'].map((n) => ({ b: tulang[n], q: tulang[n].quaternion.clone() }));
  const st = { aksi: null, nama: '', tahan: null, r: { w: 0, o: 0, g: 0.5 }, l: { w: 0, o: 0, g: 0.5 }, yaw: 0, angguk: 0, laju: 0, lajuHalus: 0, x: 0, z: 0, sudutKepala: 0, jx: 0, jz: 0, hadapLalu: null };
  const T0 = new T.Vector3();

  function putar(n, { sekali = false, laju = 1, dari = 0, pudar = PUDAR, tahan = null, irama = null } = {}) {
    const k = klip[n];
    if (!k) throw new Error(`Klip ${n} tidak ada pada ${nama}`);
    const a = mixer.clipAction(k);
    if (st.aksi === a && !sekali && a.isRunning()) { a.timeScale = laju; return a; }
    a.reset();
    a.setLoop(sekali ? T.LoopOnce : T.LoopRepeat, Infinity);
    a.clampWhenFinished = true;
    a.enabled = true;
    a.timeScale = irama ? 0 : laju;
    a.time = irama ? irama[0][1] : dari;
    st.irama = irama && { kunci: irama, t: 0 };
    a.setEffectiveWeight(1);
    a.play();
    if (st.aksi && st.aksi !== a) { if (pudar > 0) st.aksi.crossFadeTo(a, pudar, false); else st.aksi.stop(); }
    st.aksi = a;
    st.nama = n;
    st.tahan = tahan;
    st.lajuTetap = laju;
    return a;
  }

  const isi = {
    nama, ciri, akar, tulang, tangan, senjata: r.senjata, bahan: r.bahan, u: r.bahan.u, kerangka: r.kerangka, tempel: r.tempel, badan: r.badan, tepi: r.tepi,
    bertarung: false, mode: null,
    pegang: null, // { r: (t, klip) => pose|null, l: ... } menimpa tabel PEGANG
    raut: null, // (t) => ekspresi
    hilang: false, // true: larut karena akan tertutup tombol
    pandang: null, // (t) => Vector3|null
    goyangJubah: 1,
    lentur,
    /** Mengayunkan tangan `s` lewat deret [ms, { p, d }, irama]: p letak tangan, d arah senjata, dalam ruang tokoh. Jalur kosong melepasnya. */
    ayunkan(s, kunci) { lintasan[s] = kunci && { kunci, awal: { p: st[s].w > 0.3 ? st[s].p : null, d: st[s].o > 0.3 ? st[s].d : null, w: st[s].w, o: st[s].o }, t: 0 }; },
    /** Melepas semua gerak tambahan seketika. */
    lemaskan() { lentur.segera(); lintasan.r = lintasan.l = null; },
    beku: 0, // detik membeku setelah tangkisan; hanya gerak tokoh yang berhenti
    klip, putar,
    get klipKini() { return st.nama; },
    get sudutKepala() { return st.sudutKepala; },
    durasi: (n) => klip[n].duration,
    letak(x, y, z, hadap) { akar.position.set(x, y, z); if (hadap !== undefined) akar.rotation.y = hadap; },
    hentikan() { mixer.stopAllAction(); st.aksi = null; st.nama = ''; },

    langkah(t, dt) {
      if (!akar.visible) return;
      larutkan(dt);
      const dtKlip = isi.beku > 0 ? 0 : dt;
      isi.beku = Math.max(0, isi.beku - dt);
      for (const k of lengan) k.b.quaternion.copy(k.q);
      lentur.pulihkan();
      const laju = dt > 0 ? Math.hypot(akar.position.x - st.x, akar.position.z - st.z) / dt : 0;
      st.x = akar.position.x;
      st.z = akar.position.z;
      st.laju = laju < 14 ? laju : 0;
      st.lajuHalus += (st.laju - st.lajuHalus) * Math.min(1, dt * 8);
      const jalan = kelompokKlip(st.nama, isi.bertarung) === 'jalan';
      if (jalan && lajuAlami.has(st.nama) && st.lajuHalus > 0.3) st.aksi.timeScale = clamp(st.lajuHalus / (lajuAlami.get(st.nama) * skala), 0.55, 2.4);
      if (st.irama && st.aksi) { st.irama.t += dtKlip * 1000; st.aksi.time = Math.min(waktuIrama(st.irama), st.aksi.getClip().duration - 1e-3); }
      if (st.tahan !== null && st.aksi) st.aksi.time = st.tahan + 0.035 * Math.sin(t * 7);
      mixer.update(st.tahan !== null ? 0 : dtKlip);
      for (const k of lengan) k.q.copy(k.b.quaternion);
      tulang.head.scale.setScalar(SKALA_KEPALA);
      lentur.langkah(dtKlip);
      const { regang } = lentur.kini;
      akar.scale.set(skala * (1 - regang * 0.5), skala * (1 + regang + 0.008 * Math.sin(t * 2.3 + fase)), skala * (1 - regang * 0.5));
      akar.updateMatrixWorld(true);
      lentur.terapkan();
      pandangan(t, dt);
      for (const s of ['r', 'l']) { if (lintasan[s]) lintasan[s].t += dtKlip * 1000; lenganIK(s, t, dt); }
      kainMenyusul(t, dt);
      r.wajah?.raut(t, acak, isi.raut?.(t) ?? {});
      akar.updateMatrixWorld(true);
    },
    tikSenjata(t, lampu) { if (akar.visible) for (const s of Object.values(r.senjata)) s.tik?.(t, lampu); },
    titikSenjata(s, bagian = 'ujung', keluar = new T.Vector3()) { return tangan[s].pegang.localToWorld(keluar.copy(r.senjata[s]?.[bagian] ?? T0)); },
    titikTulang(n, keluar = new T.Vector3()) { return keluar.setFromMatrixPosition(tulang[n].matrixWorld); },
    titikPegang(s, keluar = new T.Vector3()) { return keluar.setFromMatrixPosition(tangan[s].pegang.matrixWorld); },

    jarakGenggam: (s) => tangan[s].pusatGenggam(v1).length(),
    /** Seberapa dalam bilah masuk ke kepala atau badan pemiliknya (0 = tidak menembus). */
    bilahMenembus(s) {
      let dalam = 0;
      const [a, b] = [isi.titikSenjata(s, 'pangkal'), isi.titikSenjata(s, 'ujung')];
      for (const [n, q] of [['head', r.ukuran.kepala], ['chest', r.ukuran.badan]]) {
        m4.copy(tulang[n].matrixWorld).multiply(q.balik).invert();
        for (let i = 0; i <= 12; i += 1) {
          const p = vy.lerpVectors(a, b, i / 12).applyMatrix4(m4).sub(q.pusat).divide(q.jari);
          dalam = Math.max(dalam, (1 - p.length()) * Math.min(q.jari.x, q.jari.z) * skala);
        }
      }
      return dalam;
    },
    get kelompok() { return kelompokKlip(st.nama, isi.bertarung); },
    get genggam() { return { r: st.r.g, l: st.l.g }; },

    /** Memindahkan senjata ke punggung (adegan 6) atau kembali ke tangan. */
    sandang(ya) {
      if (ya && !isi.punggung) {
        const g = r.tempel('chest');
        isi.punggung = ['r', 'l'].map((s) => {
          const w = new T.Group();
          g.add(w);
          const anak = [...tangan[s].pegang.children];
          for (const a of anak) w.add(a);
          if (s === 'l') { w.position.set(0, 0.92, -0.56); w.rotation.set(0.08, Math.PI, 0); w.scale.setScalar(0.95); } else { w.position.set(0.18, 0.62, -0.5); w.rotation.set(0.1, 0, 0.62); }
          return { s, anak, w };
        });
      } else if (!ya && isi.punggung) {
        for (const { s, anak, w } of isi.punggung) { for (const a of anak) tangan[s].pegang.add(a); w.removeFromParent(); }
        isi.punggung = null;
      }
    },
    ulangKain() { for (const s of ['r', 'l']) Object.assign(st[s], { w: 0, o: 0, p: null, d: null, n: null }); st.yaw = st.angguk = 0; },
  };

  // menghilang dan muncul halus; senjata ikut disembunyikan pada separuh jalan
  let tampilSenjata = true;
  function larutkan(dt) {
    const u = r.bahan.u.uHilang;
    const ke = isi.hilang ? 1 : 0;
    if (u.value === ke) return;
    u.value = Math.abs(ke - u.value) < 0.02 ? ke : u.value + (ke - u.value) * Math.min(1, dt * 11);
    const ada = u.value < 0.5;
    if (ada === tampilSenjata) return;
    tampilSenjata = ada;
    r.badan.castShadow = ada;
    for (const s of ['r', 'l']) tangan[s].pegang.visible = ada;
  }
  function pandangan(t, dt) {
    const h = tulang.head;
    const tuju = isi.pandang?.(t);
    let yaw = 0;
    let angguk = 0;
    if (tuju) {
      const p = v1.setFromMatrixPosition(h.matrixWorld);
      const [dx, dy, dz] = [tuju.x - p.x, tuju.y - p.y, tuju.z - p.z];
      yaw = Math.atan2(dx, dz) - akar.rotation.y;
      yaw = clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -1.1, 1.1);
      angguk = -clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.5, ciri.kepala === 'topi' || nama === 'meer' ? 0.16 : 0.36);
    }
    if (lentur.berputar) { st.yaw = st.angguk = 0; return; } // kepala mengikuti badan selama salto
    const a = dt > 0.2 ? 1 : Math.min(1, dt * 5);
    st.yaw += (yaw - st.yaw) * a;
    st.angguk += (angguk - st.angguk) * a;
    // kepala tidak pernah menoleh lebih dari batas terhadap dada
    const dada = tulang.chest.getWorldQuaternion(q3);
    const maju = vy.set(0, 0, 1).applyQuaternion(dada);
    const hadapDada = Math.atan2(maju.x, maju.z);
    let klipYaw = v1.set(0, 0, 1).applyQuaternion(h.getWorldQuaternion(q1));
    klipYaw = Math.atan2(klipYaw.x, klipYaw.z);
    const beda = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    const total = beda(klipYaw + st.yaw - hadapDada);
    const yw = st.yaw + clamp(total, -BATAS_TOLEH, BATAS_TOLEH) - total;
    st.sudutKepala = clamp(total, -BATAS_TOLEH, BATAS_TOLEH);
    if (Math.abs(yw) + Math.abs(st.angguk) < 1e-4) return;
    h.parent.getWorldQuaternion(q1);
    const ry = akar.rotation.y;
    q2.setFromAxisAngle(v1.set(Math.cos(ry), 0, -Math.sin(ry)), st.angguk).multiply(q3.setFromAxisAngle(vy.set(0, 1, 0), yw));
    h.quaternion.premultiply(q3.copy(q1).invert().multiply(q2).multiply(q1));
    h.updateWorldMatrix(false, true);
  }

  const waktuIrama = ({ kunci, t }) => {
    let [m0, a] = kunci[0];
    for (const [ms, b, irama = 'rata'] of kunci.slice(1)) { if (t < ms) return a + (b - a) * IRAMA[irama]((t - m0) / (ms - m0)); [m0, a] = [ms, b]; }
    return a;
  };
  /** Letak tangan dari jalur ayunan yang sedang berjalan, atau null. */
  function ayunan(s) {
    const j = lintasan[s];
    if (!j) return null;
    let m0 = 0;
    let a = { p: j.awal.p ?? j.kunci[0][1].p, d: j.awal.d ?? j.kunci[0][1].d, w: j.awal.w, o: j.awal.o };
    for (const [ms, k, irama = 'lunak'] of j.kunci) {
      const b = { w: 1, o: 1, ...k };
      if (j.t < ms) {
        const x = IRAMA[irama](Math.max(0, (j.t - m0) / (ms - m0)));
        return { p: a.p.map((v, i) => v + (b.p[i] - v) * x), d: busur(a.d, b.d, x), n: a.n && b.n ? a.n.map((v, i) => v + (b.n[i] - v) * x) : b.n, w: a.w + (b.w - a.w) * x, o: a.o + (b.o - a.o) * x, g: 1 };
      }
      [m0, a] = [ms, b];
    }
    return { ...a, g: 1 };
  }

  function lenganIK(s, t, dt) {
    const g = tangan[s];
    const u = st[s];
    const kelompok = kelompokKlip(st.nama, isi.bertarung);
    const tabel = PEGANG[nama] ?? null;
    const dasar = tabel && kelompok ? tabel[s][kelompok] ?? tabel[s].diam : null;
    const c = ayunan(s) ?? isi.pegang?.[s]?.(t, st.nama) ?? dasar ?? { ...TANPA, g: r.senjata[s] ? 1 : 0.55 };
    const a = dt > 0.2 || lintasan[s] ? 1 : Math.min(1, dt * 7);
    for (const k of ['p', 'd', 'n']) {
      if (c[k]) u[k] = u[k] && (u.w > 0.02 || u.o > 0.02) ? u[k].map((v, i) => v + (c[k][i] - v) * a) : [...c[k]];
      else if (k === 'n' && c.d) u.n = null;
    }
    u.w += ((c.w ?? 0) - u.w) * a;
    u.o += ((c.o ?? 0) - u.o) * a;
    u.g += ((c.g ?? 0.5) - u.g) * a;
    const [atas, bawah, pergelangan] = [tulang[`upperarm${s}`], tulang[`lowerarm${s}`], tulang[`wrist${s}`]];
    // rangka ikut dipakai supaya letak tangan mengikuti badan saat salto dan berputar
    const rangka = tulang.root.matrixWorld;
    const rq = tulang.root.getWorldQuaternion(new T.Quaternion());
    const D = u.d ? V(u.d).applyQuaternion(rq).normalize() : null;
    if (u.p && u.w > 0.01) {
      const napas = 0.012 * Math.sin(t * 1.9 + fase + g.s);
      const tuju = V([u.p[0], u.p[1] + napas, u.p[2] + napas * 0.5]).applyMatrix4(rangka);
      const A = atas.getWorldPosition(new T.Vector3());
      const B = bawah.getWorldPosition(new T.Vector3());
      const P = pergelangan.getWorldPosition(new T.Vector3());
      const L1 = A.distanceTo(B);
      const L2 = B.distanceTo(P) + P.distanceTo(g.telapak.getWorldPosition(v1));
      let f = tuju.clone().sub(A).normalize();
      let E;
      let Z;
      for (let i = 0; i < 2; i += 1) {
        const hy = u.o > 0.5 && D ? f.clone().addScaledVector(D, -f.dot(D)).normalize() : f;
        const e = tuju.clone().addScaledVector(hy, -0.13 * skala).sub(A);
        const c0 = clamp(e.length(), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.004);
        const x = e.normalize();
        const ca = (L1 * L1 + c0 * c0 - L2 * L2) / (2 * L1 * c0);
        const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
        const kutub = V([g.s * 0.75, -0.8, -0.55]).applyQuaternion(rq);
        kutub.addScaledVector(x, -kutub.dot(x)).normalize();
        E = A.clone().addScaledVector(x, L1 * ca).addScaledVector(kutub, L1 * sa);
        Z = A.clone().addScaledVector(x, c0);
        f = Z.clone().sub(E).normalize();
      }
      arahkanTulang(atas, E.sub(A).normalize(), u.w);
      bawah.updateWorldMatrix(false, false);
      arahkanTulang(bawah, v1.copy(Z).sub(bawah.getWorldPosition(new T.Vector3())).normalize().clone(), u.w);
      pergelangan.updateWorldMatrix(false, false);
      arahkanTulang(pergelangan, Z.sub(pergelangan.getWorldPosition(v1)).normalize(), u.w);
    }
    g.telapak.quaternion.copy(tulang[`hand${s}`].quaternion);
    if (D && u.o > 0.01) {
      pergelangan.updateWorldMatrix(false, false);
      pergelangan.getWorldQuaternion(q1);
      const f = new T.Vector3(0, 1, 0).applyQuaternion(q1);
      const ax = D.clone().multiplyScalar(g.s);
      let Y;
      let Z;
      if (u.n) {
        Z = V(u.n).applyQuaternion(rq);
        Z.addScaledVector(D, -Z.dot(D)).normalize();
        Y = new T.Vector3().crossVectors(Z, ax);
      } else {
        Y = f.addScaledVector(D, -f.dot(D));
        if (Y.lengthSq() < 0.02) Y.set(0, -1, 0).addScaledVector(D, D.y);
        Y.normalize();
        Z = new T.Vector3().crossVectors(ax, Y);
      }
      q2.setFromRotationMatrix(m4.makeBasis(ax, Y, Z));
      q3.copy(q1).invert().multiply(q2);
      g.telapak.quaternion.slerp(q3, u.o);
    }
    g.genggam(u.g, t);
    const ayun = r.senjata[s]?.gantung;
    if (ayun) {
      g.telapak.updateWorldMatrix(true, true);
      g.pegang.getWorldQuaternion(q1);
      ayun.quaternion.copy(q1.invert()).multiply(q2.setFromEuler(_e.set(0.1 * Math.sin(t * 2.7 + fase) + st.lajuHalus * 0.09 * Math.sin(t * 9), 0, 0.12 * Math.sin(t * 2.1 + fase))));
    }
  }

  // jubah dan kuncir menyusul gerak badan: baris bawah lebih lambat daripada baris atas
  const susul = Array.from({ length: 4 }, () => ({ x: 0, z: 0 }));
  const lama = new T.Vector3();
  let siapKain = false;
  function kainMenyusul(t, dt) {
    const dada = v1.setFromMatrixPosition(tulang.chest.matrixWorld);
    if (!siapKain || dt > 0.2) { lama.copy(dada); siapKain = true; }
    const gx = dt > 0 ? (dada.x - lama.x) / dt : 0;
    const gy = dt > 0 ? (dada.y - lama.y) / dt : 0;
    const gz = dt > 0 ? (dada.z - lama.z) / dt : 0;
    lama.copy(dada);
    const [c, d] = [Math.cos(akar.rotation.y), Math.sin(akar.rotation.y)];
    const maju = clamp(gx * d + gz * c, -8, 8);
    const samping = clamp(gx * c - gz * d, -8, 8);
    const tujuX = clamp(maju * 0.13 - gy * 0.1, -0.25, 1.05) * isi.goyangJubah;
    const tujuZ = clamp(-samping * 0.07, -0.4, 0.4) * isi.goyangJubah;
    susul.forEach((q, i) => {
      const k = Math.min(1, dt * [9, 6.5, 4.6, 3.4][i]);
      const [sx, sz] = i ? [susul[i - 1].x, susul[i - 1].z] : [tujuX, tujuZ];
      q.x += (sx - q.x) * k;
      q.z += (sz - q.z) * k;
    });
    // badan yang condong ke depan ikut mengangkat jubah; gravitasi menurunkannya kembali
    const tegak = v1.set(0, 1, 0).applyQuaternion(tulang.chest.getWorldQuaternion(q2));
    const condong = clamp(Math.asin(clamp(tegak.x * d + tegak.z * c, -1, 1)), -0.3, 0.9) * 0.62;
    const angin = 0.6 + 0.4 * Math.sin(t * 0.7 + fase);
    r.jubah.forEach((kolom, k) => kolom.forEach(({ tulang: b, q }, i) => {
      const s = susul[i];
      const kibar = (0.02 + 0.035 * i + Math.abs(s.x) * 0.1) * angin;
      b.quaternion.copy(q).multiply(q1.setFromEuler(_e.set(0.045 - condong * [0.6, 0.25, 0.15][i] + s.x * [0.42, 0.34, 0.3][i] + kibar * Math.sin(t * (2.6 + Math.abs(s.x) * 5) - i * 0.9 + k * 0.7 + fase), 0, s.z * 0.4 + (k - 1) * (0.02 + Math.abs(s.x) * 0.05) + kibar * 0.4 * Math.sin(t * 2.1 - i * 0.8 + k))));
    }));
    r.kuncir.forEach(({ tulang: b, q }, i) => {
      const s = susul[i + 1];
      b.quaternion.copy(q).multiply(q1.setFromEuler(_e.set((i ? 0.06 : 0.1) * Math.sin(t * 2.6 - i * 0.8 + fase) + s.x * (i ? 0.5 : 0.35), 0, 0.09 * Math.sin(t * 2.1 - i * 0.9 + fase) + s.z * 0.7)));
    });
  }

  putar('Idle', { pudar: 0, dari: acak() * 0.9 });
  return isi;
}
