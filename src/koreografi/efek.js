import * as T from 'three';
import { NOISE, U, garis, polos, tekstur, toon } from '../adegan/bahan.js';
import * as putaran from '../adegan/putaran.js';
import { buang, daftarkan, kamera, panggung, scene } from '../adegan/panggung.js';
import { Kumpulan, W, pengacak } from '../adegan/alam/dasar.js';

const { lerp, smoothstep: halus } = T.MathUtils;
const { jam } = putaran;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const acak = pengacak(97);
const daftar = new Set();
export const P = () => putaran.partikel;
export const L = () => putaran.lampu;

/** Efek sementara: `gambar(u, t)` dipanggil setiap bingkai dengan u 0..1 dan t detik sejak mulai. */
export function efek(lama, gambar, { selesai = null, tunda = 0 } = {}) {
  const e = { mulai: jam.lingkungan + tunda, lama, gambar, selesai };
  daftar.add(e);
  return { henti() { if (daftar.delete(e)) selesai?.(); } };
}
export function bersihkanEfek() { for (const e of [...daftar]) { daftar.delete(e); e.selesai?.(); } }
daftarkan(() => {
  for (const e of [...daftar]) {
    const t = jam.lingkungan - e.mulai;
    if (t < 0) continue;
    if (t >= e.lama) { daftar.delete(e); e.selesai?.(); continue; }
    e.gambar(t / e.lama, t);
  }
}, 16);

const tambahBenda = (o) => { polos(o); scene.add(o); return () => { o.removeFromParent(); o.geometry?.dispose(); o.material?.dispose?.(); }; };
const menyala = (c, k = 2) => new T.MeshBasicMaterial({ color: W(c).multiplyScalar(k), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });

/** Percikan yang memancar dari satu titik; arah opsional membuat pancaran miring. */
export function percikan(p, { n = 26, warna = ['#ffb45a', '#fff0c8'], laju = 5, lama = 0.5, ukuran = 0.12, arah = null, gravitasi = 7, sebar = 1, garisan = 0.06 } = {}) {
  const d = Array.from({ length: n }, () => {
    const v = V(acak.antara(-1, 1), acak.antara(-0.6, 1), acak.antara(-1, 1)).normalize().multiplyScalar(sebar);
    if (arah) v.add(arah);
    return { v: v.multiplyScalar(laju * acak.antara(0.4, 1)), k: acak.antara(0.6, 1), w: warna[Math.floor(acak() * warna.length)] };
  });
  const o = p.clone();
  efek(lama, (u, t) => {
    for (const q of d) {
      const s = 1 - u / q.k;
      if (s <= 0) continue;
      const vy = q.v.y - gravitasi * t;
      P().percik.tambah(o.x + q.v.x * t, o.y + q.v.y * t - 0.5 * gravitasi * t * t, o.z + q.v.z * t, ukuran * s, q.w, 2.6, q.v.x * garisan, vy * garisan, q.v.z * garisan);
    }
  });
}

export function kilat(p, { warna = '#ffd890', ukuran = 2, lama = 0.22, lampuKuat = 14, jangkau = 9 } = {}) {
  const o = p.clone();
  efek(lama, (u) => {
    const k = (1 - u) ** 2;
    P().percik.tambah(o.x, o.y, o.z, ukuran * (0.7 + 0.5 * u), warna, 1.1 * k);
    P().percik.tambah(o.x, o.y, o.z, ukuran * 0.45, '#fffaf0', 1.6 * k);
    if (lampuKuat) L().tambah(o.x, o.y + 0.2, o.z, warna, lampuKuat * k, jangkau);
  });
}

/** Cincin melebar (benturan, auman, debu cahaya). */
export function cincin(p, { warna = '#bfe9ff', dari = 0.3, ke = 2, lama = 0.4, tebal = 0.05, hadap = null, kuat = 2.4, datar = false } = {}) {
  const m = new T.Mesh(new T.TorusGeometry(1, 0.5, 6, 72), menyala(warna, kuat));
  const a = m.geometry.attributes.position.clone();
  m.position.copy(p);
  if (datar) m.rotation.x = -Math.PI / 2; else if (hadap) m.lookAt(p.clone().add(hadap)); else m.quaternion.copy(kamera.quaternion);
  const lepas = tambahBenda(m);
  const c = m.material.color.clone();
  const pos = m.geometry.attributes.position;
  efek(lama, (u) => {
    const r = lerp(dari, ke, 1 - (1 - u) ** 2.2);
    const h = 2 * tebal * (1 - u * 0.7);
    for (let i = 0; i < pos.count; i += 1) {
      const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)];
      const l = Math.hypot(x, y);
      const k = (r + (l - 1) * h) / l;
      pos.setXYZ(i, x * k, y * k, z * h);
    }
    pos.needsUpdate = true;
    m.material.color.copy(c).multiplyScalar(1 - u);
  }, { selesai: lepas });
}

export function debu(p, { n = 12, jari = 1.6, besar = 0.8, lama = 1.1, gelap = '#4a3c44', terang = '#b8a094', naik = 0.8 } = {}) {
  const o = p.clone();
  const d = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.283 + acak.antara(-0.2, 0.2), r: acak.antara(0.5, 1), b: acak(), s: acak.antara(0.6, 1.1) }));
  efek(lama, (u) => { for (const q of d) P().kepul.tambah(o.x + Math.cos(q.a) * jari * q.r * (0.25 + u ** 0.6), o.y + 0.1 + u * naik * q.s, o.z + Math.sin(q.a) * jari * q.r * (0.25 + u ** 0.6), besar * q.s * (0.35 + 0.75 * u ** 0.5), 0.08 + 0.95 * u ** 1.4, q.b, gelap, terang, { putar: u }); });
}

export function serpihan(p, { n = 16, warna = ['#26977f', '#186e6c'], besar = 0.16, laju = 4.5, lama = 1.3, arah = null } = {}) {
  const o = p.clone();
  const d = Array.from({ length: n }, () => ({ v: V(acak.antara(-1, 1), acak.antara(0.3, 1.5), acak.antara(-0.6, 1)).multiplyScalar(laju * acak.antara(0.4, 1)).add(arah ?? V()), s: V(acak.antara(0.5, 1.5), acak.antara(0.3, 0.8), acak.antara(0.5, 1.4)).multiplyScalar(besar), r: acak.antara(2, 9), w: warna[Math.floor(acak() * warna.length)] }));
  efek(lama, (u, t) => {
    const k = 1 - halus(u, 0.75, 1);
    for (const q of d) P().serpih.tambah(o.x + q.v.x * t, Math.max(0.06, o.y + q.v.y * t - 6 * t * t), o.z + q.v.z * t, q.s.x * k, q.s.y * k, q.s.z * k, q.r * t, q.r * 0.7 * t, 0, q.w, 1.4);
  });
}

/**
 * Jejak senjata: sabit tipis dari lintasan ujung bilah dalam 200 ms terakhir. Titik antarframe dihaluskan dengan kurva,
 * jadi ayunan cepat tetap membentuk busur bulat, bukan patahan. Terang di tepi luar dan menghilang ke arah gagang.
 */
export function jejak(ambilUjung, ambilPangkal, warna, lama, { umur = 0.2, kuat = 2.2 } = {}) {
  const N = 40;
  const g = new T.BufferGeometry();
  const pos = new Float32Array(N * 3 * 3);
  const col = new Float32Array(N * 3 * 3);
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color', new T.BufferAttribute(col, 3).setUsage(T.DynamicDrawUsage));
  const ix = [];
  for (let i = 0; i < N - 1; i += 1) for (const k of [0, 1]) { const a = i * 3 + k; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
  m.frustumCulled = false;
  const lepas = tambahBenda(m);
  const c = W(warna).multiplyScalar(kuat);
  const riwayat = [];
  const [a, b, d] = [V(), V(), V()];
  const kurva = (kunci, i, u, keluar) => {
    const q = (n) => riwayat[Math.min(riwayat.length - 1, Math.max(0, n))][kunci];
    const [p0, p1, p2, p3] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    const [u2, u3] = [u * u, u * u * u];
    return keluar.set(0, 0, 0).addScaledVector(p0, -0.5 * u3 + u2 - 0.5 * u).addScaledVector(p1, 1.5 * u3 - 2.5 * u2 + 1).addScaledVector(p2, -1.5 * u3 + 2 * u2 + 0.5 * u).addScaledVector(p3, 0.5 * u3 - 0.5 * u2);
  };
  efek(lama + umur, (u, t) => {
    if (t < lama) riwayat.unshift({ a: ambilUjung(V()), b: ambilPangkal(V()), t });
    while (riwayat.length && t - riwayat.at(-1).t > umur) riwayat.pop();
    m.visible = riwayat.length > 1;
    if (!m.visible) return;
    for (let i = 0; i < N; i += 1) {
      const x = (i / (N - 1)) * (riwayat.length - 1);
      const n = Math.min(riwayat.length - 2, Math.floor(x));
      kurva('a', n, x - n, a);
      kurva('b', n, x - n, b);
      const k = Math.max(0, 1 - (t - lerp(riwayat[n].t, riwayat[n + 1].t, x - n)) / umur);
      // makin tua makin tipis: tepi dalam mendekati tepi luar
      d.lerpVectors(a, b, 0.62 * k ** 0.8);
      b.lerpVectors(a, d, 0.28);
      pos.set([a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z], i * 9);
      const h = k ** 1.5;
      col.set([c.r * h, c.g * h, c.b * h, c.r * h * 0.42, c.g * h * 0.42, c.b * h * 0.42, 0, 0, 0], i * 9);
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }, { selesai: lepas });
}

let peta = null;
const petaRetak = () => (peta ??= tekstur(512, 512, (g) => {
  g.translate(256, 256);
  g.strokeStyle = g.fillStyle = '#fff';
  const r = pengacak(5);
  for (let i = 0; i < 12; i += 1) {
    g.save();
    g.rotate((i / 12) * 6.283);
    g.beginPath(); g.moveTo(-26, -70); g.lineTo(0, -178); g.lineTo(26, -70); g.closePath();
    g.lineWidth = 6;
    if (i % 2) g.fill(); else g.stroke();
    g.beginPath();
    let [x, y] = [0, -40];
    g.moveTo(x, y);
    for (let k = 0; k < 6; k += 1) { x += r.antara(-16, 16); y -= r.antara(22, 40); g.lineTo(x, y); }
    g.lineWidth = 5;
    g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 62, 0, 7); g.lineWidth = 5; g.stroke();
}));
/** Retakan lantai bermotif pucuk rebung; hilang dalam empat detik. */
export function retakLantai(p, { jari = 2.2, warna = '#ffb45a', lama = 4 } = {}) {
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), menyala(warna, 1.7));
  m.material.map = petaRetak();
  m.rotation.set(-Math.PI / 2, 0, acak() * 6);
  m.position.set(p.x, 0.075, p.z);
  const c = m.material.color.clone();
  const lepas = tambahBenda(m);
  efek(lama, (u, t) => { m.scale.setScalar(jari * 2 * Math.min(1, 0.4 + t * 6)); m.material.color.copy(c).multiplyScalar(u < 0.25 ? 1 : 1 - (u - 0.25) / 0.75); }, { selesai: lepas });
}

/** Berkas cahaya lurus dari a ke b (Sinar). a dan b fungsi supaya mengikuti benda yang bergerak. */
export function berkas(a, b, { warna = '#ffe9a8', lama = 0.6, jari = 0.16 } = {}) {
  const g = new T.CylinderGeometry(1, 1, 1, 14, 1, true);
  g.translate(0, 0.5, 0);
  const u0 = { uC: { value: W(warna) }, uW: U.waktu, uK: { value: 1 } };
  const m = new T.Mesh(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: u0,
    vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 e=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-e.xyz)));gl_Position=projectionMatrix*e;}',
    fragmentShader: `${NOISE}uniform vec3 uC;uniform float uW,uK;varying vec2 u;varying float f;void main(){float n=vn(vec2(u.x*8.,u.y*6.-uW*9.));float k=pow(f,1.6)*(.75+.6*n);gl_FragColor=vec4((uC*1.6+vec3(1.1,1.,.8)*pow(f,5.))*k*uK,1.);\n#include <colorspace_fragment>\n}`,
  }));
  m.frustumCulled = false;
  const lepas = tambahBenda(m);
  efek(lama, (u, t) => {
    const [p, q] = [a(), b()];
    const d = q.clone().sub(p);
    const maju = Math.min(1, t / 0.12);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    const r = jari * (1 + 0.15 * Math.sin(t * 60)) * (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3);
    m.scale.set(r, d.length() * maju, r);
    u0.uK.value = 1;
    for (let i = 0; i < 12; i += 1) { const l = (t * 2.4 + i / 12) % 1; const w = i * 2.2 + t * 7; P().percik.tambah(p.x + d.x * l + Math.cos(w) * 0.3, p.y + d.y * l + Math.sin(w) * 0.3, p.z + d.z * l, 0.1, '#fff0c0', 2 * maju); }
    L().tambah(q.x, q.y, q.z + 0.8, warna, 9 * maju, 8);
  }, { selesai: lepas });
}

const geoPerisai = () => { const s = new T.Shape(); s.moveTo(0, -0.95); s.bezierCurveTo(0.5, -0.62, 0.62, -0.2, 0.6, 0.55); s.lineTo(0, 0.78); s.lineTo(-0.6, 0.55); s.bezierCurveTo(-0.62, -0.2, -0.5, -0.62, 0, -0.95); return new T.ShapeGeometry(s, 12); };
/** Empat perisai cahaya di depan tim; tetap melayang selama Jaga Tim aktif. */
export function buatPerisaiTim() {
  const geo = geoPerisai();
  const u = { uC: { value: W('#66dcb6') }, uW: U.waktu, uK: { value: 0 }, uKena: { value: 0 } };
  const bahan = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: u,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uC;uniform float uW,uK,uKena;varying vec2 p;
void main(){float t=1.-abs(p.x)/.62;float tepi=smoothstep(.16,.0,min(t*.62,min(.78-p.y-abs(p.x)*.38,p.y+.95-abs(p.x)*.8)));
float s=fract(p.y*3.2-uW*.35);float sg=step(abs(fract(p.x*3.4+.5)-.5),(1.-s)*.42)*step(-.5,p.y)*step(p.y,.45);
gl_FragColor=vec4(uC*(tepi*2.2+sg*.42+.10+uKena*1.8)*uK,1.);
#include <colorspace_fragment>
}`,
  });
  const G = new T.Group();
  scene.add(G);
  let tuju = 0;
  const keping = [];
  const isi = {
    aktif: (ya) => { tuju = ya ? 1 : 0; },
    kena: () => { u.uKena.value = 1; },
    pasang(letak) {
      for (const k of keping) k.removeFromParent();
      keping.length = 0;
      for (const [x, z] of letak) { const m = polos(new T.Mesh(geo, bahan)); m.position.set(x, 1.25, z); m.userData.y = 1.25; G.add(m); keping.push(m); }
    },
    segera(ya) { tuju = ya ? 1 : 0; u.uK.value = tuju; },
  };
  daftarkan((_, dt) => {
    u.uK.value += (tuju - u.uK.value) * Math.min(1, dt * 6);
    u.uKena.value *= Math.exp(-dt * 7);
    G.visible = u.uK.value > 0.01;
    keping.forEach((m, i) => { m.position.y = m.userData.y + 0.05 * Math.sin(jam.lingkungan * 1.8 + i * 1.3); m.scale.setScalar(0.8 + 0.2 * u.uK.value); });
  }, 16);
  return isi;
}

/** Batu menyala untuk Meteor. */
export function batuMenyala(dari, ke, lama, saatKena) {
  const K = new Kumpulan(acak);
  const g = new T.IcosahedronGeometry(1, 1);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i += 1) { const q = 1 + 0.22 * Math.sin(a.getX(i) * 5 + a.getY(i) * 7); a.setXYZ(i, a.getX(i) * q, a.getY(i) * q, a.getZ(i) * q); }
  K.tambah(g, '#5a3228');
  const m = new T.Mesh(K.geometri(), toon({ vertexColors: true, rim: 1.4, datar: true, kunci: 'polos', emissive: W('#ff5a14').multiplyScalar(0.5) }));
  m.add(polos(new T.Mesh(K.kulit(), garis(0.05))));
  m.scale.setScalar(1.15);
  scene.add(m);
  const d = Array.from({ length: 34 }, () => ({ a: acak() * 6.28, r: acak.antara(0.1, 0.8), l: acak(), b: acak() }));
  efek(lama, (u, t) => {
    const k = u ** 2.1;
    m.position.lerpVectors(dari, ke, k);
    m.rotation.set(t * 5, t * 3.4, t * 2);
    const arah = dari.clone().sub(ke).normalize();
    for (const q of d) {
      const l = (t * 2.6 + q.l) % 1;
      const j = l * 4.6;
      P().kepul.tambah(m.position.x + arah.x * j + Math.cos(q.a) * q.r, m.position.y + arah.y * j + Math.sin(q.a) * q.r * 0.6, m.position.z + arah.z * j + Math.sin(q.a) * q.r, (0.95 - l * 0.55), 0.05 + l * 0.9, q.b, null, null, { putar: t * 3 + q.b, api: true });
    }
    L().tambah(m.position.x, m.position.y, m.position.z, '#ff8a3a', 40, 24, 1.4, true);
    P().percik.tambah(m.position.x, m.position.y, m.position.z, 5, '#ff7a2a', 0.5);
  }, { selesai: () => { buang(m); saatKena?.(); } });
}

/** Bola api kecil dari kristal tongkat. */
export function bolaApi(dari, ke, lama, { besar = 0.34, lengkung = 0.8, warna = '#ff8a2a', saatKena = null } = {}) {
  const o = dari.clone();
  const d = Array.from({ length: 12 }, () => ({ x: acak.antara(-1, 1), y: acak.antara(-1, 1), b: acak() }));
  efek(lama, (u, t) => {
    const q = typeof ke === 'function' ? ke() : ke;
    const di = (k) => o.clone().lerp(q, k).add(V(0, lengkung * Math.sin(Math.PI * k), 0));
    const p = di(u);
    P().kepul.tambah(p.x, p.y, p.z, besar, 0.1, 0.4, null, null, { putar: t * 9, api: true });
    d.forEach((b, i) => { const k = Math.max(0, u - (i + 1) * 0.028); if (k <= 0) return; const r = di(k); const s = 1 - i / 13; P().kepul.tambah(r.x + b.x * 0.08, r.y + b.y * 0.08, r.z, besar * 0.85 * s, 0.2 + 0.6 * (1 - s), b.b, null, null, { putar: t * 7, api: true }); });
    P().percik.tambah(p.x, p.y, p.z, besar * 5, warna, 0.7);
    L().tambah(p.x, p.y, p.z, warna, 12, 9);
  }, { selesai: () => saatKena?.() });
}

/** Butir cahaya mengitari penerima (Pulihkan, Restu Fajar). */
export function cahayaPulih(ambil, { lama = 1.3, warna = ['#dfffc8', '#ffe9a8', '#fff8e0'], n = 34 } = {}) {
  const d = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 12.6, f: acak(), r: acak.antara(0.45, 0.95) }));
  efek(lama, (u, t) => {
    const p = ambil();
    const k = Math.min(1, u * 5) * (1 - halus(u, 0.75, 1));
    d.forEach((q, i) => { const l = (t * 0.9 + q.f) % 1; const w = q.a + t * 4.2; P().percik.tambah(p.x + Math.cos(w) * q.r * (1 - 0.35 * l), p.y + 0.1 + l * 2.1, p.z + Math.sin(w) * q.r * (1 - 0.35 * l), 0.13 * Math.sin(Math.PI * l), warna[i % 3], 2 * k); });
    P().percik.tambah(p.x, p.y + 0.9, p.z, 3, '#ffe9a8', 0.22 * k);
    L().tambah(p.x, p.y + 1.6, p.z + 0.5, '#ffe9b0', 8 * k, 6);
  });
}

/** Tebasan cakar: empat sabit sejajar yang melintas di depan sasaran. */
export function sabitCakar(p, miring, { warna = '#ffb03a', besar = 1.5 } = {}) {
  const G = new T.Group();
  G.position.copy(p);
  G.quaternion.copy(kamera.quaternion);
  G.rotateZ(miring);
  const bahan = menyala(warna, 2.4);
  for (let i = -1.5; i <= 1.5; i += 1) {
    const s = new T.Shape();
    s.moveTo(-1, 0);
    s.quadraticCurveTo(0, 0.5, 1, 0);
    s.quadraticCurveTo(0, 0.28, -1, 0);
    const m = polos(new T.Mesh(new T.ShapeGeometry(s, 14), bahan));
    m.position.y = i * 0.27;
    m.scale.setScalar(besar * (1 - Math.abs(i) * 0.08));
    G.add(m);
  }
  scene.add(G);
  const c = bahan.color.clone();
  efek(0.34, (u) => { G.scale.set(0.25 + 1.05 * Math.min(1, u * 3.2), 1, 1); bahan.color.copy(c).multiplyScalar((1 - u) ** 1.5); }, { selesai: () => { G.removeFromParent(); bahan.dispose(); } });
}

/** Cincin giliran di kaki tokoh aktif: motif pucuk rebung berwarna tokoh. */
export function buatCincinGiliran() {
  const m = new T.Mesh(new T.PlaneGeometry(3.1, 3.1), menyala('#ffffff', 1.5));
  m.material.map = tekstur(1024, 1024, (g) => {
    g.translate(512, 512);
    g.strokeStyle = g.fillStyle = '#fff';
    const n = 28;
    const r = 400;
    for (let i = 0; i < n; i += 1) {
      g.save();
      g.rotate((i / n) * 6.28319);
      const b = (Math.PI * r) / n;
      g.beginPath(); g.moveTo(-b * 0.85, -r); g.lineTo(0, -r - 74); g.lineTo(b * 0.85, -r); g.closePath();
      g.lineWidth = 5;
      if (i % 2) g.fill(); else g.stroke();
      g.restore();
    }
    g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r - 14, 0, 7); g.stroke();
    g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r - 32, 0, 7); g.stroke();
  });
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  polos(m);
  m.visible = false;
  scene.add(m);
  const dasar = W('#ffffff');
  let kuat = 0;
  let tuju = 0;
  daftarkan((_, dt) => {
    kuat += (tuju - kuat) * Math.min(1, dt * 9);
    m.visible = kuat > 0.01;
    m.rotation.z = jam.lingkungan * 0.12;
    m.material.color.copy(dasar).multiplyScalar(kuat * (1.35 + 0.15 * Math.sin(jam.lingkungan * 2.4)));
    m.scale.setScalar(1.25 - 0.25 * kuat);
  }, 16);
  return { di(x, z, warna) { m.position.set(x, 0.085, z); dasar.copy(W(warna)); tuju = 1; }, mati() { tuju = 0; }, segera() { kuat = tuju; } };
}

const JARI_CINCIN = 1;
/** Cincin penunjuk tangkis: mengecil sampai bertemu cincin tetap tepat saat tombol sebaiknya ditekan, dan keemasan selama jendela terbuka. */
export function buatCincinTangkis() {
  const akar = new T.Group();
  scene.add(akar);
  const DINGIN = W('#bfe9ff');
  const EMAS = W('#ffc857');
  const pasangan = Array.from({ length: 4 }, () => {
    const G = new T.Group();
    const buat = (tebal) => { const m = polos(new T.Mesh(new T.TorusGeometry(1, tebal, 6, 64), menyala('#ffffff', 1))); m.material.depthTest = false; m.renderOrder = 9; m.frustumCulled = false; G.add(m); return m; };
    akar.add(G);
    return { G, tetap: buat(0.022), kecil: buat(0.034) };
  });
  akar.visible = false;
  return {
    langkah(t, K, hasil, sasaran, lebar = 1) {
      const i = hasil.findIndex((h) => !h);
      const mulai = i > 0 ? Math.max(K[i - 1] + 0.05, K[i] - 0.6) : K[0] - 0.6;
      const aktif = i >= 0 && t > mulai && t < K[i] + 0.05 * lebar;
      akar.visible = aktif;
      if (!aktif) return;
      const buka = t >= K[i] - 0.12 * lebar;
      const u = Math.max(0, Math.min(1, (K[i] - 0.045 - t) / 0.55));
      const muncul = Math.min(1, (t - mulai) / 0.12);
      pasangan.forEach(({ G, tetap, kecil }, k) => {
        const o = panggung.tokoh[sasaran[k]];
        G.visible = !!o;
        if (!o) return;
        const p = o.titikTulang('chest').add(V(0, 0.15, 0));
        G.position.copy(p).add(kamera.position.clone().sub(p).normalize().multiplyScalar(0.8));
        G.quaternion.copy(kamera.quaternion);
        const jari = JARI_CINCIN * (sasaran.length > 1 ? 1.05 : 1);
        tetap.scale.setScalar(jari);
        kecil.scale.setScalar(jari * (1 + (sasaran.length > 1 ? 0.45 : 1.7) * u));
        tetap.material.color.copy(buka ? EMAS : DINGIN).multiplyScalar((buka ? 2.6 : 1.1) * muncul);
        kecil.material.color.copy(buka ? EMAS : DINGIN).multiplyScalar((buka ? 3 : 1.5) * muncul);
      });
    },
    sembunyi() { akar.visible = false; },
  };
}
