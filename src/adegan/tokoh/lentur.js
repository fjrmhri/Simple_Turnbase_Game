import * as T from 'three';

/**
 * Lapisan gerak badan di atas klip: menekuk lutut, memuntir pinggang, condong, melangkah, salto, dan berputar.
 * Klip KayKit menggerakkan lengan dengan badan tegak dan kaki diam; lapisan ini memberi ancang-ancang, bobot, dan ayunan.
 *
 * Satu pose, dalam ruang tokoh (hadap +z, tangan kanan di -x); yang tidak disebut bernilai nol:
 * condong (rad, + ke depan), miring (rad, + ke kanan tokoh), putar (rad, + bahu kanan ke depan), turun (pinggul turun, kaki tetap menapak),
 * geser (pinggul maju), regang (+ memanjang, - gepeng), kr dan kl (geseran telapak kanan dan kiri [x, y, z]).
 */
const ANGKA = ['condong', 'miring', 'putar', 'turun', 'geser', 'regang'];
const KAKI = ['kr', 'kl'];
const lunak = (u) => u * u * (3 - 2 * u);
export const IRAMA = {
  lunak,
  rata: (u) => u,
  cepat: (u) => 1 - (1 - u) ** 3,
  tarik: (u) => u ** 2.6,
  pegas: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
};
const nol = () => ({ condong: 0, miring: 0, putar: 0, turun: 0, geser: 0, regang: 0, kr: [0, 0, 0], kl: [0, 0, 0] });
const lengkapi = (p) => ({ ...nol(), ...p });

/** Pose pada saat `t` (ms) dari deret [ms, pose, irama]. Ruas pertama berangkat dari pose `awal`. */
export function poseDi(kunci, awal, t) {
  let [m0, a] = [0, awal];
  for (const [ms, b, irama = 'lunak'] of kunci) {
    if (t < ms) {
      const u = IRAMA[irama](Math.max(0, (t - m0) / (ms - m0)));
      const r = {};
      for (const k of ANGKA) r[k] = a[k] + (b[k] - a[k]) * u;
      for (const k of KAKI) r[k] = a[k].map((v, i) => v + (b[k][i] - v) * u);
      return r;
    }
    [m0, a] = [ms, b];
  }
  return a;
}

const PUSAT = 0.92; // titik putar salto, setinggi pinggang
const [v1, v2, v3, vy] = Array.from({ length: 4 }, () => new T.Vector3());
const [q1, q2, q3, qa] = Array.from({ length: 4 }, () => new T.Quaternion());
const SUMBU = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) };

export function buatLentur(akar, tulang) {
  const dipakai = ['root', 'hips', 'spine', 'chest', 'upperlegr', 'lowerlegr', 'footr', 'upperlegl', 'lowerlegl', 'footl'].map((n) => ({ b: tulang[n], q: tulang[n].quaternion.clone(), p: tulang[n].position.clone() }));
  let kini = nol();
  let jalur = null; // { kunci, awal, t }
  let putaran = []; // salto dan pusing: { jenis, mulai, lama, kali, irama, t }
  let sudut = { salto: 0, pusing: 0 };
  let kotor = false;

  /** Memutar tulang terhadap sumbu tokoh, apa pun arah tulangnya. */
  function putarTulang(b, qr) {
    b.parent.getWorldQuaternion(q1);
    q2.copy(qa).multiply(qr).multiply(q3.copy(qa).invert());
    b.quaternion.premultiply(q3.copy(q1).invert().multiply(q2).multiply(q1));
    b.updateWorldMatrix(false, false);
  }
  const rangkai = (keluar, y, x, z) => keluar.setFromAxisAngle(SUMBU.y, y).multiply(_qx.setFromAxisAngle(SUMBU.x, x)).multiply(_qz.setFromAxisAngle(SUMBU.z, z));
  const [_qx, _qz, _r] = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];

  function arahkan(b, d) {
    b.getWorldQuaternion(q1);
    vy.set(0, 1, 0).applyQuaternion(q1);
    q2.setFromUnitVectors(vy, d).multiply(q1);
    b.quaternion.copy(b.parent.getWorldQuaternion(q3).invert().multiply(q2));
    b.updateWorldMatrix(false, false);
  }
  const telapak = { r: { p: new T.Vector3(), q: new T.Quaternion() }, l: { p: new T.Vector3(), q: new T.Quaternion() } };
  function tapakkan(s, skala) {
    const [atas, bawah, kaki] = [tulang[`upperleg${s}`], tulang[`lowerleg${s}`], tulang[`foot${s}`]];
    const A = v1.setFromMatrixPosition(atas.matrixWorld);
    const L1 = v2.setFromMatrixPosition(bawah.matrixWorld).distanceTo(A);
    const L2 = v3.setFromMatrixPosition(kaki.matrixWorld).distanceTo(v2);
    const k = kini[s === 'r' ? 'kr' : 'kl'];
    const tuju = new T.Vector3(...k).multiplyScalar(skala).applyQuaternion(qa).add(telapak[s].p);
    const x = tuju.clone().sub(A);
    const c = T.MathUtils.clamp(x.length(), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.003);
    x.normalize();
    const ca = (L1 * L1 + c * c - L2 * L2) / (2 * L1 * c);
    const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    // lutut selalu menekuk ke depan dan sedikit ke luar
    const kutub = new T.Vector3(s === 'r' ? -0.3 : 0.3, 0.1, 1).applyQuaternion(qa);
    kutub.addScaledVector(x, -kutub.dot(x)).normalize();
    const lutut = x.clone().multiplyScalar(L1 * ca).addScaledVector(kutub, L1 * sa);
    const akhir = x.clone().multiplyScalar(c).add(A);
    arahkan(atas, lutut.clone().normalize());
    arahkan(bawah, akhir.sub(lutut.add(A)).normalize());
    kaki.quaternion.copy(bawah.getWorldQuaternion(q1).invert().multiply(telapak[s].q));
    kaki.updateWorldMatrix(false, true);
  }

  return {
    get kini() { return kini; },
    get berputar() { return Math.abs(sudut.salto) + Math.abs(sudut.pusing) > 0.05; },
    /** Memainkan deret [ms, pose, irama]; pose terakhir ditahan sampai `lepas` atau deret berikutnya. */
    mainkan(kunci) { jalur = { kunci: kunci.map(([ms, p, i]) => [ms, lengkapi(p), i]), awal: kini, t: 0 }; },
    lepas(ms = 240) { jalur = { kunci: [[ms, nol(), 'lunak']], awal: kini, t: 0 }; },
    /** Salto ke depan (kali negatif = ke belakang) mulai `mulai` ms lagi selama `lama` ms. */
    salto(mulai, lama, kali = 1, irama = 'lunak') { putaran.push({ jenis: 'salto', mulai, lama, kali, irama, t: 0 }); },
    /** Berputar pada sumbu tegak. */
    pusing(mulai, lama, kali = 1, irama = 'lunak') { putaran.push({ jenis: 'pusing', mulai, lama, kali, irama, t: 0 }); },
    segera() { jalur = null; putaran = []; kini = nol(); sudut = { salto: 0, pusing: 0 }; },
    /** Mengembalikan tulang ke hasil klip terakhir; dipanggil sebelum mixer supaya lapisan ini tidak menumpuk. */
    pulihkan() { if (kotor) for (const k of dipakai) { k.b.quaternion.copy(k.q); k.b.position.copy(k.p); } kotor = false; },
    langkah(dt) {
      if (jalur) { jalur.t += dt * 1000; kini = poseDi(jalur.kunci, jalur.awal, jalur.t); }
      sudut = { salto: 0, pusing: 0 };
      for (const p of putaran) { p.t += dt * 1000; const u = (p.t - p.mulai) / p.lama; if (u > 0 && u < 1) sudut[p.jenis] += p.kali * Math.PI * 2 * IRAMA[p.irama](u); }
      putaran = putaran.filter((p) => p.t < p.mulai + p.lama);
    },
    /** Dipanggil sesudah klip dan matriks dunia tokoh diperbarui. */
    terapkan() {
      const badan = Math.abs(kini.condong) + Math.abs(kini.miring) + Math.abs(kini.putar) + Math.abs(kini.turun) + Math.abs(kini.geser);
      const kaki = KAKI.some((k) => kini[k].some((v) => Math.abs(v) > 1e-4));
      const putar = sudut.salto || sudut.pusing;
      if (badan < 1e-4 && !kaki && !putar) return;
      for (const k of dipakai) { k.q.copy(k.b.quaternion); k.p.copy(k.b.position); }
      kotor = true;
      akar.getWorldQuaternion(qa);
      const skala = akar.scale.x;
      for (const s of ['r', 'l']) { telapak[s].p.setFromMatrixPosition(tulang[`foot${s}`].matrixWorld); tulang[`foot${s}`].getWorldQuaternion(telapak[s].q); }
      tulang.hips.position.y -= kini.turun;
      tulang.hips.position.z += kini.geser;
      tulang.hips.updateWorldMatrix(false, true);
      for (const [n, k] of [['hips', 0.3], ['spine', 0.35], ['chest', 0.35]]) putarTulang(tulang[n], rangkai(_r, kini.putar * k, kini.condong * k, kini.miring * k));
      tulang.hips.updateWorldMatrix(false, true);
      for (const s of ['r', 'l']) tapakkan(s, skala);
      if (putar) {
        const g = tulang.root;
        _r.setFromAxisAngle(SUMBU.y, sudut.pusing).multiply(_qx.setFromAxisAngle(SUMBU.x, sudut.salto));
        g.quaternion.premultiply(_r);
        v1.set(0, PUSAT, 0);
        g.position.sub(v1).applyQuaternion(_r).add(v1);
      }
      akar.updateMatrixWorld(true);
    },
  };
}

/** Memutar arah satuan a menuju b sejauh u, lewat busur terpendek. */
export function busur(a, b, u) {
  const p = v1.set(...a).normalize();
  const q = v2.set(...b).normalize();
  const s = Math.acos(T.MathUtils.clamp(p.dot(q), -1, 1));
  if (s < 1e-3) return q.toArray();
  const m = Math.sin(s);
  return p.multiplyScalar(Math.sin((1 - u) * s) / m).addScaledVector(q, Math.sin(u * s) / m).toArray();
}
