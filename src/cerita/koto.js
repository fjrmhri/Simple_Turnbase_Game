import * as T from 'three';
import { W, V, halus, jadikanMesh, Kumpulan, bahanAlam, kotak, pengacak, sebar } from '../adegan/alam/dasar.js';
import { alur, barisanBukit, gunung, jalan, kakiAirTerjun, tanah, tinggiBukit } from '../adegan/alam/medan.js';
import { awanPadat, papanKabut } from '../adegan/alam/awan.js';
import { ayam, burung, dermaga, jemuran, keranjang, pagar, perahu, tempayan } from '../adegan/alam/barang.js';
import { buatAsap, buatKobar, kedip } from '../adegan/alam/api.js';
import { bangunRumah, nyalakanLampu, pasangRumah } from '../adegan/alam/rumah.js';
import { buatKebun } from '../adegan/alam/tumbuhan.js';
import { sungai } from '../adegan/alam/sungai.js';
import { taliBendera, umbul } from '../adegan/alam/kain.js';
import { U } from '../adegan/bahan.js';
import { LAPIS_JAUH } from '../adegan/panggung.js';

// Rumah: [x, z, putar, skala, detik mulai terbakar pada adegan 5 (negatif = sudah hangus)]
const SUSUNAN = {
  utama: {
    sx: -7.5,
    rumah: [[2.6, -1.9, -0.35, 1.05, 5], [9.8, -4.6, -0.55, 1.05, 6.2], [3.6, -11, -0.15, 1.05, 3.6], [12.5, -13.4, -0.4, 1, -9], [20, -9, -0.7, 1.05, 7.4], [-17.5, -10, 0.7, 1.05, 7], [-17, -22, 0.5, 1, -9], [17, -24, -0.3, 1, -9]],
    besarApi: 1.4,
    pohon: [[7.6, -0.05, -12.5, 1, 1.05], [-12.6, -0.05, -13.5, 2, 1.15], [15.5, -0.05, -5.6, 3, 1], [-21, -0.05, -7, 4, 1.2], [0.4, -0.05, -17.5, 5, 1.1], [23, -0.05, -16, 0, 1.2], [-23.5, 0.1, -18, 2.2, 1.2], [8.5, -0.05, -20, 4.4, 1.15], [14.8, -0.05, 1.6, 2.6, 0.86], [-14.5, -0.05, 1.5, 1.2, 0.95]],
    pisang: [[6.4, -0.05, -2.6, 0.4, 1], [13.4, -0.05, -1.4, 2, 1.05], [-14.4, -0.05, -5.4, 3, 1.1], [0.1, -0.05, -8.6, 1, 1.05], [-15.3, -0.05, -15, 4, 1]],
    bambu: [[17.6, -0.05, -1.2, 0, 1], [-22, -0.05, -13, 2, 1.1], [6.5, -0.05, -16.6, 1, 1.1]],
    kelapa: [[-1.4, -5, 6.5], [7.2, 1.2, 7.2], [15.6, -6, 7.5], [-13.8, -6, 6.6], [0, -16, 6.8], [10, -18, 7], [-20, -15, 7.6], [15, 3.4, 6.4]],
    semak: 46, rumput: 4200,
  },
  halaman: {
    sx: -12.2,
    rumah: [[0, -5.6, 0, 1.15, -9], [-9.5, -10, 0.4, 1.05, -9], [9.8, -9.4, -0.35, 1.05, -9], [16, -17, -0.5, 1, -9]],
    besarApi: 1,
    pohon: [[-6.6, -0.05, -9.4, 1, 1.1], [5.9, -0.05, -10.8, 2, 1.15], [13.6, -0.05, -6.2, 3, 1.1], [-14.6, -0.05, -7, 4, 1.2], [0, -0.05, -14.5, 5, 1.2], [19, -0.05, -12, 0.4, 1.2], [-19, -0.05, -16, 2, 1.2]],
    pisang: [[-6.9, -0.05, -5.4, 0.4, 1.05], [5.2, -0.05, -6.6, 2, 1.1], [7.2, -0.05, -3.6, 1, 0.95], [14, -0.05, -3.4, 3, 1.1]],
    bambu: [[8.2, -0.05, -12.6, 0, 1.1], [-13, -0.05, -12.6, 2, 1.1]],
    kelapa: [[-5.9, -3.9, 6.6], [6.6, -5.2, 7.4], [13, -7, 6.5], [-13, -6, 7], [3.4, -12, 8]],
    semak: 34, rumput: 3600, dekat: true,
  },
  balok: {
    sx: -12.2,
    rumah: [[-4.8, -5.8, 0.35, 1.1, -9], [5.6, -6.6, -0.3, 1.1, -9], [13.5, -14, -0.5, 1, -9], [-15, -13, 0.6, 1, -9]],
    besarApi: 1,
    pohon: [[1, -0.05, -11.5, 1, 1.15], [-10.8, -0.05, -11.5, 2, 1.1], [11.2, -0.05, -9.4, 3, 1.1], [18, -0.05, -10, 4, 1.1], [-19, -0.05, -8, 5, 1.1]],
    pisang: [[-9.2, -0.05, -5.4, 0.4, 1.05], [1.6, -0.05, -8.4, 2, 1.05], [10.4, -0.05, -4.4, 1, 1]],
    bambu: [[9.6, -0.05, -12.4, 0, 1.1], [-12.4, -0.05, -7, 2, 1]],
    kelapa: [[-10, -8, 7], [10, -9, 7], [1.2, -13, 7.6]],
    semak: 34, rumput: 3600, dekat: true,
  },
};
export const NAMA_SUSUNAN = Object.keys(SUSUNAN);

function susun(nama, dunia) {
  const S = SUSUNAN[nama];
  const acak = pengacak({ utama: 7, halaman: 11, balok: 13 }[nama]);
  const { kebun, bentukRumah } = dunia;
  const akar = new T.Group();
  const siang = new T.Group(); // hanya tampak saat koto damai
  const kembang = new T.Group();
  akar.add(siang, kembang);
  const gerak = [];
  const gerakSiang = [];
  const sg = alur(S.sx);
  const [b, d] = [nama === 'balok', nama === 'halaman'];

  akar.add(tanah(acak, S.sx));
  const air = sungai(sg, dunia.pantulan);
  akar.add(air.mesh);

  const jauhRumah = (x, z, j) => S.rumah.every((a) => Math.hypot(x - a[0], z - a[1]) > j);
  const bebas = (x, z, j = 5.1) => Math.abs(x - sg(z)) > j && !(jalan(x, z) < 1.15 && x > -4);
  const A = acak.antara;
  kebun.hutan(akar, sebar(acak, 210, () => {
    const x = A(-66, 66);
    const z = A(-62, -21);
    return Math.abs(x - sg(z)) < 7.5 || !jauhRumah(x, z, 5) ? null : [x, tinggiBukit(sg, x, z) - 0.1, z, acak() * 6, A(1.05, 1.9)];
  }));
  kebun.pohon(akar, S.pohon);
  kebun.pisang(akar, S.pisang);
  kebun.bambu(akar, S.bambu);
  kebun.kelapa(akar, S.kelapa);
  kebun.semak(akar, sebar(acak, S.semak, () => {
    const x = A(-22, 24);
    const z = A(-19, 1);
    if (!bebas(x, z, 5.6) || !jauhRumah(x, z, 2.9) || (b && z > -3.6) || (d && z > -3 && Math.abs(x) < 5)) return null;
    return [x, -0.04, z, acak() * 6, A(0.7, 1.35)];
  }));
  kebun.pakis(akar, sebar(acak, 64, () => {
    const x = A(-18, 20);
    const z = A(-14, 9);
    if (!bebas(x, z, 5.2) || !jauhRumah(x, z, 2.6) || (S.dekat && z > -1.6 && Math.abs(x) < 7)) return null;
    return [x, -0.04, z, acak() * 6, A(0.6, 1.15)];
  }));
  kebun.alang(akar, sebar(acak, 140, () => {
    const z = A(-34, 13);
    const s = acak() < 0.5 ? -1 : 1;
    const x = sg(z) + s * A(3.35, 5);
    if ((z > 2.2 && z < 7.2 && s > 0) || (b && z > -4.5 && s > 0) || (d && z > -1.5 && s > 0)) return null;
    return [x, -0.32 + 0.1 * (Math.abs(x - sg(z)) - 3.3), z, acak() * 6, A(0.8, 1.35)];
  }));
  kebun.teratai(akar, sebar(acak, 18, () => { const z = A(-22, 9); return [sg(z) + (acak() < 0.5 ? -1 : 1) * A(2, 2.7), -0.4, z, acak() * 6, A(0.75, 1.2)]; }));
  kebun.batu(akar, sebar(acak, 130, () => {
    const z = A(-32, 14);
    if (acak() < 0.72) return [sg(z) + (acak() < 0.5 ? -1 : 1) * A(2.9, 4.5), -0.26, z, acak() * 6, [A(0.35, 1.5), A(0.35, 1.2), A(0.4, 1.3)]];
    const x = A(-12, 16);
    return bebas(x, z, 5) && jauhRumah(x, z, 2.7) ? [x, -0.04, z, acak() * 6, A(0.2, 0.7)] : null;
  }));
  kebun.rumput(akar, sebar(acak, S.rumput, () => {
    const x = A(-17, 19);
    const z = A(-13, 14);
    if (!bebas(x, z, 4.7 + A(0, 0.5))) return null;
    return [x, -0.05, z, acak() * 6, (z < 1 ? A(0.8, 1.5) : A(0.7, 1.15)) * (S.dekat && z > -1 && Math.abs(x) < 7 ? 0.62 : 1)];
  }));
  kebun.bunga(kembang, sebar(acak, 160, () => { const x = A(-15, 16); const z = A(-9, 12); return bebas(x, z, 5.3) ? [x, -0.04, z, acak() * 6, A(0.75, 1.2)] : null; }));

  const rumah = pasangRumah(akar, bentukRumah, S.rumah);
  const api = S.rumah.map(([x, z, putar, s, mulai]) => {
    const G = new T.Object3D();
    G.position.set(x, -0.05, z);
    G.rotation.y = putar;
    G.scale.setScalar(s);
    G.updateMatrixWorld(true);
    const kobar = [-2.5, -1.3, -0.1, 1.1, 2.3].map((a, i) => {
      const p = V([a, A(3, 4), i % 2 ? 0.75 : 0.35]).applyMatrix4(G.matrixWorld);
      return { gambar: buatKobar(acak, p.x, p.y, p.z, s * A(0.72, 1.1) * S.besarApi), mulai: mulai - 0.6 + i * 0.3, p };
    });
    const q = V([0.2, 4.8, 0]).applyMatrix4(G.matrixWorld);
    return { kobar, mulai, q, asap: buatAsap(acak, q.x, q.y, q.z, 1.25 * s, { gelap: '#1f2832', terang: '#56616a', n: 13, naik: 15, laju: 0.13, angin: 1.2, bawah: 0.55 }), sisa: buatAsap(acak, q.x, q.y - 0.4, q.z, 0.55, { gelap: '#4a5358', terang: '#c9bda6', n: 9, naik: 9, laju: 0.08, angin: 0.8 }) };
  });

  const K = new Kumpulan(acak);
  let kapal = [];
  if (nama === 'utama') {
    for (const [x, z, h, w] of [[5.6, 3.9, 4.2, 0], [-1.9, 3.7, 4, 1], [10.6, 3.4, 4.3, 2], [-3.2, -3.4, 4.2, 2]]) { const G = new T.Group(); G.name = 'umbul'; akar.add(G); gerak.push(umbul(G, acak, x, z, h, w)); }
    taliBendera(siang, [-1, 4.6, -4.6], [7, 5, 1.2], 1.1, 20);
    taliBendera(siang, [7.2, 5.2, 1.1], [14.6, 5, -3], 0.9, 16);
    tempayan(K, 0.2, 1.2, 1);
    tempayan(K, 0.85, 1, 0.75);
    keranjang(K, 4.9, 2);
    pagar(K, [-2.4, 6.6], [6, 7.4], 11);
    dermaga(K, sg(4.6) + 5.4, 4.6);
    const KS = new Kumpulan(acak);
    jemuran(siang, KS, 6.6, 1.8, 3.2, [0, 1]);
    siang.add(jadikanMesh(KS, bahanAlam().padat, bahanAlam().tepiTipis));
    for (const [x, z] of [[1.2, 4.6], [2.1, 5.3], [4.2, 4.4], [-1.2, 4.9]]) gerakSiang.push(ayam(siang, acak, x, z));
    kapal = [perahu(akar, acak, true), perahu(akar, acak, false), perahu(akar, acak, false)];
    gerakSiang.push(burung(siang, acak, 9, [-16, 12.5, -30], 3.4));
  }
  if (d) {
    for (const [x, z, h, w] of [[-4.6, -2.9, 4.2, 1], [4.1, -3, 4.2, 2], [8.6, -2.4, 4.4, 0]]) gerak.push(umbul(akar, acak, x, z, h, w));
    jemuran(siang, K, -5, -1.9, 3, [1, 1]);
    tempayan(K, 4.4, -1.4, 1.1);
    tempayan(K, 5.1, -1.7, 0.8);
    keranjang(K, 1.55, 1.35, 1.1);
    keranjang(K, -4.2, 0.2);
    pagar(K, [4.2, -2.4], [10, -3.4], 8);
    for (const [x, z] of [[3.9, 2.4], [-1.9, 2.7], [5.2, 1.2]]) gerakSiang.push(ayam(siang, acak, x, z));
    gerakSiang.push(burung(siang, acak, 5, [-14, 11, -26], 2.4));
  }
  if (b) {
    for (const [x, z, h, w] of [[-7.6, -3, 4.1, 2], [8.6, -2.8, 4.2, 0]]) gerak.push(umbul(akar, acak, x, z, h, w));
    tempayan(K, 4.6, -0.6, 0.9);
    tempayan(K, -5.6, -1.8, 1);
    keranjang(K, 4.4, 1.5);
    // puing: papan hangus dan balok kecil yang sudah jatuh
    for (let i = 0; i < 26; i += 1) {
      const x = A(-7, 7);
      const z = A(-3.4, -1.2);
      K.tambah(kotak(A(0.5, 1.5), A(0.06, 0.12), A(0.12, 0.22)), acak.pilih(['#3a2620', '#4c3026', '#2c1f1c']), [x, A(0.02, 0.12), z], [A(-0.15, 0.15), acak() * 6, A(-0.2, 0.2)], 1, { ragam: 0.2 });
    }
  }
  akar.add(jadikanMesh(K, bahanAlam().padat, bahanAlam().tepiTipis));
  const dapur = nama === 'utama' ? [[12.5, 5, -13.4], [-17, 5, -22]] : d ? [[9.8, 5.6, -9.4]] : [];
  const asapDapur = dapur.map((p) => buatAsap(acak, ...p, 0.42, { gelap: '#bcc4ba', terang: '#ece2cc', n: 12, naik: 9, laju: 0.09, angin: 0.9 }));

  return { nama, akar, siang, kembang, gerak, gerakSiang, rumah, api, asapDapur, air, sg, kapal, umbul: akar.children.filter((o) => o.name === 'umbul') };
}

/** Satu set koto untuk siang, terbakar, dan fajar; susunan adegan 3 dan 6 memakai bibit geometri yang sama. */
export async function bangunKoto(daftar = ['utama'], { kemajuan = () => {}, jeda = () => Promise.resolve(), pantulan = 1 } = {}) {
  const acak = pengacak(3);
  const akar = new T.Group();
  const total = daftar.length + 3;
  let selesai = 0;
  const maju = async () => { selesai += 1; kemajuan(selesai / total); await jeda(); };
  const dunia = { acak, kebun: buatKebun(acak), bentukRumah: bangunRumah(acak), pantulan };
  await maju();
  const jauh = gunung(acak);
  jauh.traverse((o) => { if (o.isMesh && o.layers.isEnabled(0)) o.layers.set(LAPIS_JAUH); });
  akar.add(jauh);
  await maju();
  const bukit = barisanBukit([[-104, 15, -3, 1], [-128, 23, -2, 5], [-150, 31, 0, 9]]);
  bukit.akar.traverse((o) => { if (o.isMesh && o.layers.isEnabled(0)) o.layers.set(LAPIS_JAUH); });
  akar.add(bukit.akar);
  const awanSiang = new T.Group();
  akar.add(awanSiang);
  const gerakAwan = awanPadat(awanSiang, acak, 9, [20, 36], [-112, -66], '#f3e6cc', '#9db0aa', 1.15, 0.1);
  const kabutLereng = { value: new T.Color() };
  const d = [];
  for (let i = 0; i < 17; i += 1) { const k = acak.antara(14, 26); d.push({ x: 11 + acak.antara(-34, 34), y: acak.antara(1, 9), z: -78 + acak.antara(30, 42), l: k, t: k * 0.32, op: 0.26, laju: 0.25, lebarJalur: 90 }); }
  for (const p of kakiAirTerjun) for (let i = 0; i < 5; i += 1) d.push({ x: p[0] + acak.antara(-1, 1), y: p[1] + 0.6, z: p[2] + 1.2, l: 5, t: 5, op: 0.24, denyut: 0.22 });
  const kabut = papanKabut(acak, d, { warnaA: kabutLereng, warnaB: kabutLereng });
  akar.add(kabut.mesh);
  await maju();
  const susunan = {};
  const tambahSusunan = (n) => { if (susunan[n]) return; susunan[n] = susun(n, dunia); akar.add(susunan[n].akar); susunan[n].akar.visible = false; };
  for (const n of daftar) { tambahSusunan(n); await maju(); }

  // perahu: satu berlayar dan satu tertambat saat damai; dua perahu mengungsi saat terbakar
  function layarkan({ kapal, sg }, t, ta) {
    if (!kapal.length) return;
    const [layar, a, b] = kapal;
    const naik = (z) => Math.atan2(sg(z + 0.01) - sg(z), 0.01);
    const malam = st.keadaan === 'terbakar';
    layar.visible = !malam;
    b.visible = malam;
    if (malam) {
      for (const [G, z0, dx, f] of [[a, 3.4, 1.5, 0], [b, -3, 0.8, 2]]) {
        const z = z0 - Math.max(0, ta - (f ? 1 : 6)) * 0.5;
        G.position.set(sg(z) + dx, -0.3 + 0.06 * Math.sin(t * 2 + f), z);
        G.rotation.set(0, 0.25, 0.06 * Math.sin(t * 1.8 + f));
      }
      return;
    }
    const z = 5.2 - (((ta % 40) + 40) % 40) * 1.05;
    layar.position.set(sg(z) + 0.4, -0.3 + 0.05 * Math.sin(t * 2), z);
    layar.rotation.set(0.03 * Math.sin(t * 1.7), naik(z), 0.05 * Math.sin(t * 1.4));
    a.position.set(sg(-14) + 1.6, -0.3 + 0.04 * Math.sin(t * 1.6), -14);
    a.rotation.set(0, 0.4, 0.04 * Math.sin(t * 1.5));
  }

  const st = { susunan: 'utama', keadaan: 'siang', suluh: 1 };
  return {
    akar, susunan, tambahSusunan, keadaan: st,
    atur({ susunan: n = 'utama', keadaan = 'siang', suluh = 1 } = {}) {
      Object.assign(st, { susunan: n, keadaan, suluh });
      const malam = keadaan === 'terbakar';
      U.gelap.value = malam ? 1 : 0;
      nyalakanLampu(malam ? 1 : 0);
      awanSiang.visible = !malam;
      bukit.warnai(malam ? [['#22394a', '#1c3040'], ['#2c4658', '#263e4e'], ['#375264', '#304a5a']] : [['#7b9a94', '#6d8f88'], ['#9bb0a8', '#8ea69e'], ['#bcc5b4', '#afbcae']]);
      kabutLereng.value.copy(W(malam ? '#3a5060' : '#e8dfcb'));
      for (const s of Object.values(susunan)) {
        s.akar.visible = s.nama === n;
        s.siang.visible = keadaan === 'siang';
        s.kembang.visible = !malam;
        for (const o of s.umbul) o.visible = keadaan !== 'fajar';
        s.rumah.hanguskan(SUSUNAN[s.nama].rumah.map((r) => keadaan === 'fajar' || (malam && r[4] < 0)));
      }
    },
    /** t waktu lingkungan, ta waktu adegan (menentukan rumah mana yang sudah menyala) */
    tik(t, ta, P, lampu) {
      const s = susunan[st.susunan];
      if (!s) return;
      gerakAwan(t);
      kabut.tik(t);
      for (const g of s.gerak) g(t);
      layarkan(s, t, ta);
      if (st.keadaan === 'siang') { for (const g of s.gerakSiang) g(t); for (const a of s.asapDapur) a(P, t); }
      if (st.suluh > 0) {
        P.percik.tambah(11, 31, -72, 13 * (1 + 0.1 * kedip(t * 2.3, 4)) * st.suluh, '#ffd98a', 1.15);
        P.percik.tambah(11, 31, -71.8, 5.4 * st.suluh, '#fff0c0', 1.5);
      }
      if (st.keadaan === 'terbakar') {
        const pantul = [];
        for (const r of s.api) {
          r.kobar.forEach((k, i) => k.gambar(P, t, halus(ta - k.mulai, 0, 1.6), i === 2 ? lampu : null, 34));
          r.asap(P, t, (q) => halus(q - (t - ta) - r.mulai, 0.4, 2.6));
          const n = halus(ta - r.mulai, 0, 1.6);
          if (n > 0) pantul.push([r.q.x, r.q.z, n]);
        }
        s.air.aturApi(pantul);
      } else s.air.aturApi([]);
      if (st.keadaan === 'fajar') s.api.slice(0, 3).forEach((r) => r.sisa(P, t));
    },
    titikPanas: () => susunan[st.susunan].api.map((r) => [r.q.x, r.q.y + 0.6, r.q.z, 3.2]),
    buang() { dunia.kebun.buang(); for (const g of Object.values(dunia.bentukRumah)) g.dispose(); },
  };
}
