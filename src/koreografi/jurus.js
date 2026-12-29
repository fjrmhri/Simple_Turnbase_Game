import * as T from 'three';
import { dunia } from '../adegan/dunia.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { TEMPAT } from '../adegan/kamera/tata.js';
import { audio } from '../audio/pemutar.js';
import { P, L, batuMenyala, berkas, bolaApi, cahayaPulih, cincin, debu, efek, jejak, kilat, percikan, retakLantai } from './efek.js';

const { lerp, smoothstep: halus } = T.MathUtils;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const lunak = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const LANTAI = 0.02;

/** Titik sasaran di badan naga, mengikuti geraknya. */
export function titikBagian(b, keluar = V()) {
  const n = dunia.naga;
  if (b === 'kepala') return n.titik('mata', keluar);
  if (b === 'sayap') { n.titik('hastaki', keluar); const u = n.titik('jari3ki', V()); return keluar.lerp(u, 0.25).add(V(-0.9, -1.2, 0.2)); }
  if (b === 'cakar') return n.titik('telapakdki', keluar).add(V(0, 0.35, 0.8));
  if (b === 'ekor') return n.titik('p2', keluar).add(V(0, 0.45, 0.2));
  return n.titik('p8', keluar).add(V(0, -0.6, 1.1));
}

/** Tempat berdiri tokoh jarak dekat saat memukul satu bagian. */
function tempatPukul(sasaran, dari, sisa = 1.9) {
  const t = titikBagian(sasaran);
  const d = V(dari.x - t.x, 0, dari.z - t.z);
  const jauh = d.length();
  d.normalize();
  const r = sasaran === 'ekor' ? Math.max(sisa, jauh * 0.12) : sisa;
  const p = V(t.x + d.x * r, LANTAI, t.z + d.z * r);
  if (sasaran === 'kepala' || sasaran === 'inti') {
    // menyerang dari samping moncong supaya tidak menembus rahang
    const arah = dunia.naga.arahMulut().setY(0).normalize();
    const sisi = V(arah.z, 0, -arah.x);
    const s = sisi.dot(V(dari.x - t.x, 0, dari.z - t.z)) >= 0 ? 1 : -1;
    const [ke, maju] = sasaran === 'kepala' ? [2.7, 1.1] : [2.5, 0.9];
    p.set(t.x, LANTAI, t.z).addScaledVector(sisi, s * ke).addScaledVector(arah, maju);
  }
  // kepala, sayap, dan inti berada di atas jangkauan: tokoh melompat sampai bilahnya mencapai sasaran
  p.y = LANTAI + Math.max(0, t.y - (sasaran === 'inti' ? 2.6 : 2.2));
  return p;
}

const gerakan = new Set();
export function langkahGerakan(dt) {
  for (const g of [...gerakan]) {
    g.t += dt;
    const u = Math.min(1, g.t / g.lama);
    g.f(u);
    if (u >= 1) { gerakan.delete(g); g.selesai?.(); }
  }
}
export const hentikanGerakan = () => gerakan.clear();
export function gerakkan(o, ke, ms, { tinggi = 0, lengkung = lunak, hadap = null, selesai = null } = {}) {
  const dari = o.akar.position.clone();
  const h0 = o.akar.rotation.y;
  gerakan.add({ t: 0, lama: Math.max(0.01, ms / 1000), selesai, f: (u) => {
    const k = lengkung(u);
    o.akar.position.lerpVectors(dari, ke, k);
    o.akar.position.y = lerp(dari.y, ke.y, k) + tinggi * 4 * u * (1 - u);
    if (hadap !== null) { let d = hadap - h0; d = Math.atan2(Math.sin(d), Math.cos(d)); o.akar.rotation.y = h0 + d * Math.min(1, u * 2.5); }
  } });
}
const hadapKe = (dari, ke) => Math.atan2(ke.x - dari.x, ke.z - dari.z);
const suara = (n, o) => audio.bunyikan(n, o);
const pada = (ms) => audio.kini() + ms / 1000;

/** Seberapa besar saudara lain menutupi garis pandang kamera ke pokok gambar; 0 berarti bersih. */
function hambatan(pos, pokok, pemilik) {
  const d = pokok.clone().sub(pos);
  const l = d.length();
  d.normalize();
  let total = 0;
  for (const o of Object.values(dunia.tokoh)) {
    if (o === pemilik || !o.akar.visible) continue;
    const c = V(o.akar.position.x, 1.15, o.akar.position.z);
    total += 4 * Math.max(0, 2.2 - Math.hypot(pos.x - c.x, pos.z - c.z));
    const s = Math.min(l * 0.95, c.clone().sub(pos).dot(d));
    if (s > 0.2) total += 2.4 * Math.max(0, 0.44 - c.distanceTo(pos.clone().addScaledVector(d, s)) / Math.max(1.2, s));
  }
  // kepala naga juga tidak boleh berada di depan lensa
  for (const [n, jari] of [['kepala', 4.2], ['mulut', 3]]) {
    const c = dunia.naga.titik(n);
    total += 4 * Math.max(0, jari - pos.distanceTo(c));
    const s = Math.min(l * 0.9, c.clone().sub(pos).dot(d));
    if (s > 0.2) total += 1.6 * Math.max(0, 1.7 - c.distanceTo(pos.clone().addScaledVector(d, s)));
  }
  return total;
}
/** Bidikan jurus: bila letak yang dirancang terhalang saudara lain, kamera bergeser ke letak bersih terdekat. */
function bidik({ pos, tatap, fov }, lama, pokok, pemilik) {
  let terbaik = pos;
  let nilai = hambatan(pos, pokok, pemilik);
  for (const dx of [0, 1, -1, 2, -2, 3, -3, 4, -4]) for (const dz of [0, -1, 1, -2]) for (const dy of [0, 0.8]) {
    const p = V(pos.x + dx, pos.y + dy, pos.z + dz);
    const n = hambatan(p, pokok, pemilik) + 0.07 * (Math.abs(dx) + Math.abs(dz) + dy);
    if (n < nilai - 1e-6) { nilai = n; terbaik = p; }
  }
  sutradara.pindah({ pos: terbaik, tatap, fov }, lama);
}

/** Kamera mengikuti serangan dari belakang serong, lalu diam saat pukulan kena. */
function kameraSerang(o, dari, tuju, { lama = 0.38, mundur = 7.4, samping = 3.3, tinggi = 2.6, fov = 45, angkat = 0, rendah = 0.22 } = {}) {
  const maju = V(tuju.x - dari.x, 0, tuju.z - dari.z).normalize();
  const kanan = V(-maju.z, 0, maju.x);
  // sisi luar: sayap berada di kiri naga, jadi kamera menjauhi lehernya
  const s = dari.x > 2 || tuju.x < dunia.naga.titik('kepala').x - 2.5 ? -1 : 1;
  bidik({ pos: V(dari.x, tinggi + dari.y * 0.5, dari.z).addScaledVector(maju, -mundur - dari.y * 0.25).addScaledVector(kanan, samping * s), tatap: V(tuju.x, tuju.y + angkat, tuju.z).lerp(V(dari.x, dari.y + 1.3, dari.z), dari.y > 1 ? 0.5 : rendah), fov }, lama, V(dari.x, dari.y + 1.3, dari.z).lerp(tuju, 0.3), o);
}

function pulang(o, ms = 450) {
  const [x, z] = TEMPAT[o.nama];
  const ke = V(x, LANTAI, z);
  o.putar('Dodge_Backward', { sekali: true, laju: 0.4 / Math.max(0.2, ms / 1000), pudar: 0.08 });
  gerakkan(o, ke, ms, { tinggi: 0.75, hadap: hadapKe(ke, V(dunia.naga.titik('p13').x, 0, -3.5)) });
}
const siaga = (o) => o.putar(o.nama === 'zabx' ? 'Blocking' : 'Idle', { pudar: 0.24 });
const langkahLari = (o, ms) => { for (let i = 0; i < 3; i += 1) suara('tokoh-langkah', { saat: pada(i * (ms / 3)), db: 2 }); debu(o.akar.position.clone(), { n: 6, jari: 0.7, besar: 0.35, lama: 0.6 }); };
const jejakPedang = (o, lama, warna = '#ff8a3a', kuat = 2.4) => jejak((v) => o.titikSenjata('r', 'ujung', v), (v) => o.titikSenjata('r', 'pangkal', v), warna, lama, { kuat });

function maju(o, t, ms, sisa) {
  const ke = tempatPukul(t, o.akar.position, sisa);
  langkahLari(o, ms);
  o.putar(ke.y > 1 ? 'Jump_Full_Short' : 'Running_A', { laju: ke.y > 1 ? 1.2 : 1.7, pudar: 0.1, sekali: ke.y > 1 });
  gerakkan(o, ke, ms, { tinggi: ke.y > 1 ? 0.5 : 0, lengkung: (u) => u * u * (2.2 - 1.2 * u), hadap: hadapKe(o.akar.position, titikBagian(t)) });
  return ke;
}

/** Gelombang bata yang merambat dari satu titik. */
function gelombangBata(p, { jauh = 11, lama = 0.7, tinggi = 0.5, slot = 0 } = {}) {
  const g = dunia.arena.gempa[slot];
  efek(lama, (u) => { g.set(p.x, p.z, u * jauh, tinggi * (1 - u) ** 0.7); }, { selesai: () => { g.w = 0; } });
}

// Waktu dalam milidetik sejak aksi mulai (RENCANA 6.3). k.kena(i) menampilkan hasil pukulan ke-i. k.kameraTetap: bidikan sudah diatur pemanggil.
export const JURUS = {
  * tebas(k) {
    const { o, sasaran } = k;
    const ke = maju(o, sasaran, 400);
    if (!k.kameraTetap) kameraSerang(o, ke, titikBagian(sasaran));
    yield 330;
    o.putar('1H_Melee_Attack_Slice_Diagonal', { sekali: true, pudar: 0.1, laju: 1.05 });
    yield 190;
    jejakPedang(o, 0.42);
    suara('tokoh-tebas');
    yield 230;
    k.kena(0, { henti: 70 });
    yield 270;
    pulang(o, 430);
    yield 440;
    siaga(o);
    yield 40;
  },
  * zirah(k) {
    const { o, sasaran } = k;
    const ke = maju(o, sasaran, 430, 1.7);
    kameraSerang(o, ke, titikBagian(sasaran), { samping: 3.8, tinggi: 2.2 });
    yield 390;
    o.putar('1H_Melee_Attack_Chop', { sekali: true, pudar: 0.1, laju: 1.08 });
    const cahaya = efek(0.5, (u) => { const p = o.titikSenjata('r', 'ujung', V()); P().percik.tambah(p.x, p.y, p.z, 1.6, '#ffb04a', 0.7 * u); L().tambah(p.x, p.y, p.z, '#ffa04a', 8 * u, 6); });
    yield 200;
    jejakPedang(o, 0.44, '#ffb04a', 3);
    suara('tokoh-tebas', { laju: 0.88 });
    yield 260;
    cahaya.henti();
    k.kena(0, { henti: 90, besar: 1.3 });
    if (ke.y < 1) retakLantai(V(ke.x, 0, ke.z - 0.8), { jari: 1.6 });
    suara('tokoh-hantam', { db: -5 });
    yield 370;
    pulang(o, 440);
    yield 450;
    siaga(o);
    yield 30;
  },
  * langit(k) {
    const { o, sasaran } = k;
    const t = titikBagian(sasaran);
    const ke = tempatPukul(sasaran, o.akar.position, 1.7).setY(LANTAI);
    const asal = o.akar.position.clone();
    // kamera rendah menengadah
    bidik({ pos: V(lerp(asal.x, ke.x, 0.3) - 2.6, 0.5, lerp(asal.z, ke.z, 0.14)), tatap: V(lerp(asal.x, t.x, 0.6), 3.9, lerp(asal.z, t.z, 0.6)), fov: 60 }, 0.4, V(lerp(asal.x, ke.x, 0.6), 3.6, lerp(asal.z, ke.z, 0.6)), o);
    o.putar('Jump_Full_Short', { sekali: true, pudar: 0.1, laju: 0.95 });
    yield 220;
    debu(asal, { n: 14, jari: 1.4, besar: 0.6 });
    suara('tokoh-langkah', { db: 5 });
    gerakkan(o, ke, 1280, { tinggi: 4.4, hadap: hadapKe(asal, t), lengkung: (u) => u ** 1.25 });
    const bilah = efek(1.3, (u) => {
      const p = o.titikSenjata('r', 'ujung', V());
      P().percik.tambah(p.x, p.y, p.z, 2.4 * u, '#ffd27a', 0.8);
      for (let i = 0; i < 16; i += 1) { const w = i * 2.4 + u * 9; const r = 1.8 * (1 - ((u * 2 + i / 16) % 1)); P().percik.tambah(p.x + Math.cos(w) * r, p.y + Math.sin(w * 1.3) * r, p.z + Math.sin(w) * r, 0.12, '#ffce7a', 2.2); }
      L().tambah(p.x, p.y, p.z, '#ffc060', 22 * u, 14, 1.4, true);
    });
    yield 780;
    o.putar('1H_Melee_Attack_Chop', { sekali: true, pudar: 0.12, laju: 1.05 });
    for (const [i, n] of [[0, 1], [1, 1.08], [2, 0.85]]) suara('tokoh-tebas', { saat: pada(150 + i * 90), laju: n, tetap: true });
    yield 270;
    jejakPedang(o, 0.42, '#ffd27a', 4);
    // garis tebasan dari langit
    efek(0.5, (u) => {
      const q = titikBagian(sasaran);
      const n = 26;
      const pj = Math.min(1, u * 3.4);
      for (let i = 0; i < n; i += 1) { const h = i / n; if (1 - h > pj) continue; P().percik.tambah(q.x + (h - 0.5) * 0.6, q.y + h * 13, q.z + h * 1.4, (0.5 + 0.7 * (1 - h)) * (1 - u) ** 0.6, i % 3 ? '#ffd27a' : '#fff6e0', 2.6 * (1 - u), 0.12, 1.1, 0.12); }
    });
    yield 70;
    bidik({ pos: V(ke.x - 6.2, 1.5, ke.z + 5.4), tatap: V(lerp(ke.x, t.x, 0.6), Math.max(1.7, t.y * 0.7), lerp(ke.z, t.z, 0.6)), fov: 56 }, 0.15, V(ke.x, 1.6, ke.z), o);
    yield 160;
    bilah.henti();
    k.kena(0, { henti: 130, besar: 2.2, hentak: 0.12 });
    suara('tokoh-hantam', { db: 2 });
    gelombangBata(ke, { tinggi: 0.75, lama: 0.8 });
    retakLantai(ke, { jari: 3.2 });
    debu(ke, { n: 18, jari: 3.2, besar: 1, lama: 1.4 });
    cincin(V(ke.x, 0.2, ke.z), { datar: true, warna: '#ffd27a', dari: 0.5, ke: 6, lama: 0.6, tebal: 0.1 });
    yield 560;
    pulang(o, 480);
    yield 490;
    siaga(o);
    yield 50;
  },
  * percik(k) {
    const { o, sasaran } = k;
    if (!k.kameraTetap) kameraSerang(o, o.akar.position, titikBagian(sasaran), { mundur: 8.2, samping: 3, tinggi: 3, rendah: 0.3 });
    o.akar.rotation.y = hadapKe(o.akar.position, titikBagian(sasaran));
    o.putar('Spellcast_Shoot', { sekali: true, pudar: 0.12 });
    const pikat = efek(0.4, (u) => { const p = o.titikSenjata('r', 'ujung', V()); o.senjata.r.nyala = u; P().percik.tambah(p.x, p.y, p.z, 1.5 * u, '#ff8a2a', 0.8); L().tambah(p.x, p.y, p.z, '#ff8a3a', 9 * u, 7); });
    yield 390;
    pikat.henti();
    suara('tokoh-api');
    bolaApi(o.titikSenjata('r', 'ujung', V()), () => titikBagian(sasaran), 0.31);
    yield 310;
    k.kena(0, { henti: 60, api: true });
    efek(0.5, (u) => { o.senjata.r.nyala = 1 - u; });
    yield 420;
    siaga(o);
    yield 80;
  },
  * badai(k) {
    const { o } = k;
    const naga = dunia.naga;
    const pusat = naga.titik('p7').setY(0);
    sutradara.pindah({ pos: V(-8.2, 3.3, 11.4), tatap: V(pusat.x + 0.3, 3.2, -3.4), fov: 48 }, 0.45);
    o.putar('Spellcast_Raise', { sekali: true, pudar: 0.15, laju: 1.3 });
    suara('tokoh-api', { db: -3, laju: 0.8 });
    const d = Array.from({ length: 96 }, (_, i) => ({ f: i / 96, w: i * 2.399, r: 0.6 + ((i * 7) % 10) / 16, b: (i * 0.137) % 1 }));
    efek(2.3, (u, t) => {
      const kuat = halus(t, 0.35, 0.95) * (1 - halus(t, 1.85, 2.3));
      const p = o.titikSenjata('r', 'ujung', V());
      o.senjata.r.nyala = halus(t, 0, 0.5) * (1 - halus(t, 1.8, 2.3));
      P().percik.tambah(p.x, p.y, p.z, 2 * o.senjata.r.nyala, '#ff7a2a', 0.8);
      const c = naga.titik('p7');
      for (const q of d) {
        const l = (t * 0.85 + q.f) % 1;
        const j = (2.4 + 3.6 * l) * q.r;
        const w = q.w + t * 6.2 - l * 4;
        P().kepul.tambah(c.x + Math.cos(w) * j, 0.2 + l * 7, c.z + 1.4 + Math.sin(w) * j * 0.75, (0.35 + 0.75 * l) * kuat, 0.12 + l * 0.8, q.b, null, null, { putar: w, api: true });
        if (q.b < 0.5) P().percik.tambah(c.x + Math.cos(w + 0.4) * j * 1.2, 0.3 + l * 7.6, c.z + 1.4 + Math.sin(w + 0.4) * j * 0.9, 0.14, '#ffb45a', 2.2 * kuat);
      }
      L().tambah(c.x, 3, c.z + 3.4, '#ff7a2a', 52 * kuat, 26, 1.4, true);
    });
    yield 600;
    suara('tokoh-api', { db: 0, laju: 0.7 });
    yield 700;
    for (let i = 0; i < 4; i += 1) {
      if (i < k.jumlah) { k.kena(i, { henti: i === k.jumlah - 1 ? 70 : 40, api: true, besar: 1.2 }); suara('tokoh-api', { laju: 1 + i * 0.07 }); }
      yield 150;
    }
    yield 480;
    siaga(o);
    yield 120;
  },
  * meteor(k) {
    const { o, sasaran } = k;
    const { merah } = dunia.langit;
    sutradara.pindah({ pos: V(-8, 1.8, 11.6), tatap: V(0.4, 5.2, -3.4), fov: 54 }, 0.5);
    o.putar('Spellcast_Long', { sekali: true, pudar: 0.15 });
    suara('naga-hisap', { laju: 1.8, db: -4, tetap: true });
    efek(3, (u, t) => {
      merah.value = halus(t, 0.2, 1.1) * (1 - halus(t, 2.3, 3));
      o.senjata.r.nyala = halus(t, 0, 0.8) * (1 - halus(t, 2, 2.5));
      const p = o.titikSenjata('r', 'ujung', V());
      P().percik.tambah(p.x, p.y, p.z, 2.6 * o.senjata.r.nyala, '#ff6a2a', 0.8);
      L().tambah(p.x, p.y, p.z, '#ff7a3a', 14 * o.senjata.r.nyala, 9);
    }, { selesai: () => { merah.value = 0; o.senjata.r.nyala = 0; } });
    yield 1150;
    const t = titikBagian(sasaran);
    sutradara.pindah({ pos: V(-6.4, 2.7, 13.4), tatap: V(t.x * 0.7, 3.4, -3.4), fov: 54 }, 0.7);
    batuMenyala(V(t.x + 9, 24, t.z - 14), t.clone(), 0.95);
    yield 950;
    k.kena(0, { henti: 140, besar: 2.8, api: true, hentak: 0.12 });
    suara('tokoh-api', { db: 3 });
    suara('naga-hinggap', { db: 2 });
    const l = V(t.x, 0, Math.max(t.z, -4) + 1.2);
    gelombangBata(l, { tinggi: 0.85, lama: 0.9 });
    cincin(l.clone().setY(0.25), { datar: true, warna: '#ff9a4a', dari: 0.6, ke: 8, lama: 0.7, tebal: 0.14 });
    debu(l, { n: 26, jari: 5, besar: 1.4, lama: 1.7, gelap: '#4a2c2a', terang: '#c08a6a' });
    percikan(t, { n: 70, laju: 10, lama: 0.9, warna: ['#ff7a1c', '#ffc060', '#fff0c8'], ukuran: 0.2 });
    kilat(t, { warna: '#ff9a4a', ukuran: 7, lama: 0.4, lampuKuat: 80, jangkau: 26 });
    yield 780;
    siaga(o);
    yield 120;
  },
  * sinar(k) {
    const { o, sasaran } = k;
    if (!k.kameraTetap) kameraSerang(o, o.akar.position, titikBagian(sasaran), { mundur: 8.2, samping: 3, tinggi: 3, rendah: 0.3 });
    o.akar.rotation.y = hadapKe(o.akar.position, titikBagian(sasaran));
    o.putar('Spellcast_Shoot', { sekali: true, pudar: 0.12 });
    o.pegang = { l: () => ({ p: [0.34, 1.62, 0.78], d: [0, 0.1, 1], w: 1, o: 1, g: 1 }) };
    efek(1.05, (u) => { o.senjata.l.nyala = Math.sin(Math.PI * Math.min(1, u * 1.1)); });
    yield 420;
    suara('tokoh-cahaya');
    berkas(() => o.titikSenjata('l', 'ujung', V()), () => titikBagian(sasaran), { lama: 0.5 });
    yield 230;
    k.kena(0, { henti: 60, cahaya: true });
    yield 400;
    o.pegang = null;
    siaga(o);
    yield 150;
  },
  * pulihkan(k) {
    const { o, rekan } = k;
    const p = rekan.akar.position;
    const m = o.akar.position.clone().lerp(p, 0.5);
    sutradara.pindah({ pos: V(m.x * 0.85 - 0.4, 2.2, m.z - 7.6), tatap: V(lerp(m.x, p.x, 0.12), 1.3, m.z), fov: 52 }, 0.42);
    if (rekan !== o) o.akar.rotation.y = hadapKe(o.akar.position, p);
    o.putar('Spellcast_Raise', { sekali: true, pudar: 0.12, laju: 1.4 });
    efek(1.4, (u) => { o.senjata.l.nyala = Math.sin(Math.PI * u); });
    yield 520;
    suara('tokoh-cahaya', { db: -2 });
    cahayaPulih(() => rekan.akar.position, { lama: 1.2 });
    yield 380;
    k.kena(0);
    suara('tempur-pulih');
    yield 560;
    siaga(o);
    yield 140;
  },
  * fajar(k) {
    const { o } = k;
    sutradara.pindah({ pos: V(0.4, 2.7, -1.6), tatap: V(0.2, 1.3, 4.6), fov: 62 }, 0.5);
    o.putar('Spellcast_Long', { sekali: true, pudar: 0.15 });
    efek(2.7, (u, t) => {
      const e = halus(t, 0.2, 1.2) * (1 - halus(t, 2.1, 2.7));
      o.senjata.l.nyala = 1.5 * e;
      // cahaya fajar menyapu teras dari kanan ke kiri
      const s = halus(t, 1.1, 2.1);
      const x = lerp(11, -11, s);
      const kuat = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 1) / 1.3)));
      L().tambah(x, 5, 6, '#ffc98a', 80 * kuat, 30, 1.3, true);
      for (let i = 0; i < 60; i += 1) { const z = ((i * 0.618) % 1) * 11 - 3; const y = ((i * 0.377 + t * 0.4) % 1) * 4; P().percik.tambah(x + Math.sin(i * 3.1) * 1.4, y, z, 0.2, i % 3 ? '#ffd89a' : '#fff4d8', 1.8 * kuat); }
      for (let i = 0; i < 9; i += 1) P().percik.tambah(x + Math.sin(i) * 0.8, 1.2 + i * 0.35, -2 + i * 1.1, 4.4, '#ffb46a', 0.13 * kuat);
      const p = o.titikSenjata('l', 'ujung', V());
      P().percik.tambah(p.x, p.y, p.z, 3.4 * e, '#ffe3a0', 0.7);
    });
    yield 900;
    suara('tokoh-cahaya', { db: 2 });
    suara('tempur-pulih', { saat: pada(350) });
    yield 900;
    for (const r of Object.values(dunia.tokoh)) cahayaPulih(() => r.akar.position, { lama: 1.1, n: 22 });
    cincin(V(0.2, 0.2, 4), { datar: true, warna: '#ffe0a0', dari: 1, ke: 9, lama: 0.8, tebal: 0.12 });
    k.kena(0);
    yield 860;
    siaga(o);
    yield 140;
  },
  * hantam(k) {
    const { o, sasaran } = k;
    const ke = maju(o, sasaran, 380, 1.75);
    if (!k.kameraTetap) kameraSerang(o, ke, titikBagian(sasaran), { samping: 3.7, tinggi: 2.2 });
    yield 300;
    o.putar('Block_Attack', { sekali: true, pudar: 0.1, laju: 1.1 });
    yield 400;
    k.kena(0, { henti: 80, logam: true });
    suara('tokoh-hantam');
    if (ke.y < 1) {
      cincin(V(ke.x, 0.18, ke.z - 0.5), { datar: true, warna: '#d8c8a0', dari: 0.3, ke: 2.8, lama: 0.45, tebal: 0.07 });
      debu(V(ke.x, 0, ke.z - 0.5), { n: 10, jari: 1.8, besar: 0.6 });
    }
    yield 330;
    pulang(o, 420);
    yield 430;
    siaga(o);
    yield 40;
  },
  * jaga(k) {
    const { o } = k;
    sutradara.pindah({ pos: V(1.1, 2.4, -1.8), tatap: V(0.2, 1.35, 4.2), fov: 60 }, 0.42);
    o.putar('Block', { sekali: true, pudar: 0.12 });
    yield 450;
    efek(0.5, (u) => { const p = o.titikSenjata('l', 'ujung', V()); P().percik.tambah(p.x, p.y, p.z, 3 * u, '#66dcb6', 0.8 * (1 - u)); L().tambah(p.x, p.y, p.z, '#66dcb6', 12 * (1 - u), 8); });
    yield 150;
    k.kena(0);
    suara('tahan-tangkis', { laju: 0.75, db: -4 });
    cincin(V(o.akar.position.x, 0.2, o.akar.position.z), { datar: true, warna: '#66dcb6', dari: 0.5, ke: 7, lama: 0.6, tebal: 0.08 });
    yield 420;
    siaga(o);
    yield 80;
  },
  * guncang(k) {
    const { o, sasaran } = k;
    const asal = o.akar.position.clone();
    const t = titikBagian(sasaran);
    const ke = V(lerp(asal.x, t.x, 0.42), LANTAI, lerp(asal.z, -1.5, 0.5));
    bidik({ pos: V(asal.x + 2.2, 1.7, asal.z + 6.2), tatap: V(lerp(ke.x, t.x, 0.5), 2.5, -1.2), fov: 56 }, 0.42, V(ke.x, 1.6, ke.z), o);
    o.putar('Jump_Full_Short', { sekali: true, pudar: 0.1 });
    yield 220;
    debu(asal, { n: 10, jari: 1.2, besar: 0.6 });
    gerakkan(o, ke, 1180, { tinggi: 3, hadap: hadapKe(asal, t), lengkung: (u) => u ** 1.3 });
    yield 680;
    o.putar('1H_Melee_Attack_Chop', { sekali: true, pudar: 0.12, laju: 1.05 });
    jejak((v) => o.titikSenjata('r', 'ujung', v), (v) => o.titikSenjata('r', 'pangkal', v), '#66dcb6', 0.6, { kuat: 2.6 });
    yield 500;
    suara('tokoh-hantam', { db: 3 });
    suara('naga-hinggap');
    gelombangBata(ke, { jauh: 13, tinggi: 1, lama: 0.85 });
    gelombangBata(ke, { jauh: 9, tinggi: 0.6, lama: 1.05, slot: 1 });
    retakLantai(ke, { jari: 3.6, warna: '#8ce8c8' });
    cincin(V(ke.x, 0.2, ke.z), { datar: true, warna: '#9fe8cc', dari: 0.5, ke: 9, lama: 0.6, tebal: 0.12 });
    debu(ke, { n: 24, jari: 4.4, besar: 1.1, lama: 1.5 });
    k.kena(0, { henti: 130, besar: 1.8, hentak: 0.12, logam: true });
    yield 490;
    pulang(o, 440);
    yield 450;
    siaga(o);
    yield 60;
  },
};
export const WAKTU_JURUS = { tebas: [750, 1500], zirah: [850, 1700], langit: [1500, 2600], percik: [700, 1200], badai: [1300, 2500], meteor: [2100, 3000], sinar: [650, 1200], pulihkan: [900, 1600], fajar: [1800, 2800], hantam: [700, 1500], jaga: [600, 1100], guncang: [1400, 2400], serempak: [1200, 3200] };

/** Serangan bersama saat Break: berempat melompat dari empat arah, dengan siluet gelap 400 ms. */
export function* serempak(k) {
  const naga = dunia.naga;
  const c = V(naga.titik('kepala').x, 0, 0.6);
  const daftar = k.tokoh;
  const ARAH = { meer: [-4.2, 1.2], aruna: [-1.6, 3.4], zabx: [2.2, 3.3], khade: [4.6, 1.2] };
  sutradara.pindah({ pos: V(c.x - 0.6, 1.2, 12), tatap: V(c.x, 2.6, -2.4), fov: 54 }, 0.4);
  yield 300;
  for (const [i, o] of daftar.entries()) {
    const [x, z] = ARAH[o.nama];
    o.putar('Jump_Full_Short', { sekali: true, pudar: 0.1, laju: 0.95 });
    gerakkan(o, V(c.x + x * 0.55, 1.6 + 0.2 * i, c.z + z * 0.4), 820 + i * 60, { tinggi: 2.8 + i * 0.35, hadap: hadapKe(o.akar.position, c) });
    debu(o.akar.position.clone(), { n: 6, jari: 0.9, besar: 0.45 });
  }
  yield 640;
  for (const o of daftar) o.putar(o.nama === 'zabx' || o.nama === 'aruna' ? '1H_Melee_Attack_Chop' : 'Spellcast_Shoot', { sekali: true, pudar: 0.1 });
  yield 190;
  // siluet: hanya tokoh dan naga yang tersisa, di atas satu warna
  const latar = k.siluet(true);
  const JEDA = [70, 150, 150, 200];
  for (let i = 0; i < 4; i += 1) {
    yield JEDA[i];
    const o = daftar[i];
    if (i === 3) k.siluet(false, latar);
    if (!o) continue;
    const p = titikBagian(i % 2 ? 'kepala' : 'inti').add(V((i - 1.5) * 0.7, 0.3 * (i % 2), 0.4));
    percikan(p, { n: 34, laju: 9, lama: 0.5, warna: [o.ciri.warna, '#ffffff'], ukuran: 0.18 });
    cincin(p, { warna: o.ciri.warna, dari: 0.3, ke: 3 + i * 0.5, lama: 0.4, tebal: 0.07 });
    kilat(p, { warna: o.ciri.warna, ukuran: 4, lampuKuat: 30, jangkau: 16 });
    k.naga.kena('inti', 0.7 + i * 0.2, i % 2 ? 1 : -1);
    suara(['tokoh-tebas', 'tokoh-api', 'tokoh-cahaya', 'tokoh-hantam'][i], { db: 2 });
  }
  k.kena(0, { henti: 140, besar: 2.6, hentak: 0.12 });
  gelombangBata(V(c.x, 0, -1.5), { tinggi: 0.8, lama: 0.9 });
  debu(V(c.x, 0, -1.2), { n: 22, jari: 4.6, besar: 1.1, lama: 1.5 });
  yield 420;
  for (const o of daftar) pulang(o, 620);
  yield 640;
  for (const o of daftar) siaga(o);
  yield 440;
}
export { siaga };
