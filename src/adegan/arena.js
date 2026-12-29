import * as T from 'three';
import { NOISE, U, garis, polos, sisipkan, teksturBata, tekstur, toon } from './bahan.js';
import { seragam } from './palet.js';
import { buatApiSuluh } from './alam/api.js';
import { awanPadat, lautanAwan, papanKabut } from './alam/awan.js';
import { candi } from './alam/candi.js';
import { Kumpulan, W, bahanAlam, jadikanMesh, pasang, pengacak, putaran, sebar } from './alam/dasar.js';
import { umbul } from './alam/kain.js';
import { barisanBukit } from './alam/medan.js';
import { buatKebun } from './alam/tumbuhan.js';

const BATA = ['#7d4438', '#8e5040', '#6a3a35', '#9c5d48', '#5b3536'];
export const LETAK_CANDI = [[-15.5, -12, 1.35, 8], [-15.5, -2, 0.9, 4.2], [16.5, -11, 1.25, 5.1], [-8, -25, 1.7, 8], [21, -25, 2, 8]];
export const TUNGKU = { siang: { x: 0, z: -1.2, s: 1.15 }, malam: { x: -1.1, z: 0.2, s: 0.8 } };

// gelombang bata: xy pusat, z jari-jari muka gelombang, w tinggi
const gempa = { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] };
const angkat = { value: 0 };
const kaitGempa = (kode) => (s) => {
  s.uniforms.uGempa = gempa;
  s.uniforms.uAngkat = angkat;
  s.uniforms.uW = U.waktu;
  s.vertexShader = `uniform vec4 uGempa[2];uniform float uAngkat,uW;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
vec2 pg=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz;float ag=0.;for(int i=0;i<2;i++){float d=(distance(pg,uGempa[i].xy)-uGempa[i].z)/1.05;ag+=uGempa[i].w*exp(-d*d);}
${kode}`)}`;
};

function lukisCincin(g, daftar) {
  g.translate(1024, 1024);
  g.strokeStyle = g.fillStyle = '#fff';
  for (const [r, n, h, isi, lw] of daftar) {
    for (let i = 0; i < n; i += 1) {
      g.save();
      g.rotate((i / n) * Math.PI * 2);
      const b = (Math.PI * r) / n;
      g.beginPath();
      g.moveTo(-b * 0.94, -r);
      g.lineTo(0, -r - h);
      g.lineTo(b * 0.94, -r);
      g.closePath();
      g.lineWidth = lw;
      if (isi) g.fill();
      else {
        g.stroke();
        g.beginPath();
        g.moveTo(-b * 0.45, -r - h * 0.1);
        g.lineTo(0, -r - h * 0.62);
        g.lineTo(b * 0.45, -r - h * 0.1);
        g.closePath();
        g.fill();
      }
      g.restore();
    }
    g.lineWidth = 5;
    for (const k of [-10, h + 14]) {
      g.beginPath();
      g.arc(0, 0, r + k, 0, 7);
      g.stroke();
    }
  }
}

function teras(induk, acak) {
  const bata = [];
  for (let r = 1.2; r < 10.4; r += 0.78) {
    const n = Math.round((r * 2 * Math.PI) / 1.35);
    for (let i = 0; i < n; i += 1) {
      if (r > 9.2 && acak() < 0.28) continue;
      bata.push([r, ((i + (Math.round(r / 0.78) % 2) * 0.5) / n) * Math.PI * 2, 1.27 * ((r * 2 * Math.PI) / n / 1.35), acak.antara(-0.05, 0.03)]);
    }
  }
  for (let l = 0; l < 6; l += 1) for (let i = 0; i < 44; i += 1) if (acak() >= 0.1 * l) bata.push([10.1 + acak.antara(-0.25, 0.1) - l * 0.12, ((i + (l % 2) * 0.5) / 44) * Math.PI * 2, 1.4, -0.62 * (l + 1)]);
  const geo = new T.BoxGeometry(1, 0.6, 1);
  const bahan = toon({ rim: 0.16, kunci: 'teras', kait: [kaitGempa('transformed.y+=ag;transformed.x+=ag*.12*sin(pg.x*9.);')] });
  pasang(induk, geo, bahan, bata.map(([r, a, w, y]) => [Math.cos(a) * r, -0.3 + y, Math.sin(a) * r, -a, [0.73, 1, w * 0.955], acak.antara(-0.012, 0.012), acak.antara(-0.012, 0.012)]),
    { warna: () => W(acak.pilih(BATA)).multiplyScalar(acak.antara(0.8, 1.08)) });
  const dasar = new T.Mesh(new T.CylinderGeometry(10.15, 10.15, 0.4, 48), toon({ color: '#33201f', rim: 0.05 }));
  dasar.position.y = -0.42;
  dasar.receiveShadow = true;
  induk.add(dasar);
  const alas = new T.Mesh(new T.CylinderGeometry(9.6, 6, 7, 40), toon({ color: '#2b1c24', rim: 0.1, datar: true }));
  alas.position.y = -3.92;
  induk.add(alas);
}

function motifLantai(induk) {
  const peta = tekstur(2048, 2048, (g) => lukisCincin(g, [[800, 40, 120, false, 5], [470, 24, 90, true, 4], [225, 12, 95, false, 5]]));
  const u = { uTx: { value: peta }, uC: U.nyala, uW: U.waktu, uKuat: { value: 1 }, uRetak: { value: 0 }, uDenyut: { value: 0 } };
  const m = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec2 p;varying vec3 vW;void main(){p=uv-.5;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    // retakan lantai: tepi sel voronoi yang merambat dari tengah mengikuti fase
    fragmentShader: `${NOISE}uniform sampler2D uTx;uniform vec3 uC;uniform float uW,uKuat,uRetak,uDenyut;varying vec2 p;varying vec3 vW;
void main(){float r=length(p)*20.;vec2 q=p*20./17.+.5;float cincin=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:texture2D(uTx,q).a;
float jauh=length(cameraPosition-vW);float tepi=1.-smoothstep(9.2,10.2,r);
float retak=0.,bias=0.;
if(uRetak*1.35-r*.075+.0875>0.&&tepi>0.){ // di luar jangkauan rambatan hasilnya pasti nol
vec2 s=vW.xz*.62+vec2(fb(vW.xz*.9),fb(vW.xz*.9+7.))*.9;vec2 v=vor(s);float g=v.y-v.x;float lebar=(.018+.05*uRetak)*(.6+.8*fb(vW.xz*2.1));
float rambat=smoothstep(0.,.28,uRetak*1.35-r*.075-.25*(fb(vW.xz*.45+3.)-.35));retak=(1.-smoothstep(lebar*.35,lebar,g))*rambat;bias=(1.-smoothstep(0.,lebar*5.,g))*rambat*.22;}
float den=.82+.18*sin(uW*1.7-r*.9)+uDenyut*(.5+.5*sin(uW*9.-r*1.4));
vec3 k=uC*(cincin*1.28*uKuat*den+(retak*2.1+bias)*(.75+.25*sin(uW*2.3+r*2.)));gl_FragColor=vec4(k*tepi*(1.-smoothstep(30.,60.,jauh)),1.);
#include <colorspace_fragment>
}`,
  }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.045;
  m.renderOrder = 1;
  m.name = 'motif';
  polos(m);
  induk.add(m);
  return u;
}

export function buatTungku(acak) {
  const G = new T.Group();
  const m = new T.Mesh(putaran([[1.5, 0], [1.5, 0.3], [1.15, 0.3], [1.1, 0.65], [0.55, 0.7], [0.48, 1.45], [1.05, 1.8], [1.15, 2.05], [0.9, 2.05], [0, 1.8]], 14), toon({ color: '#b87058', map: teksturBata(acak), rim: 0.4, datar: true, kunci: 'bata' }));
  m.castShadow = m.receiveShadow = true;
  m.add(polos(new T.Mesh(m.geometry, garis(0.02))));
  const K = new Kumpulan(acak);
  K.tambah(new T.TorusGeometry(1.12, 0.06, 6, 26), '#d9a95e', [0, 2.05, 0], [Math.PI / 2, 0, 0]);
  K.tambah(new T.TorusGeometry(0.52, 0.045, 6, 20), '#d9a95e', [0, 1.42, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i += 1) { const w = (i / 12) * 6.283; K.tambah(new T.ConeGeometry(0.13, 0.26, 3), '#c98a5a', [Math.cos(w) * 1.02, 1.62, Math.sin(w) * 1.02], [0, -w + 1.57, 0], [1, 1, 0.4]); }
  for (let i = 0; i < 16; i += 1) { const w = (i / 16) * 6.283; K.tambah(new T.ConeGeometry(0.12, 0.22, 3), '#c98a5a', [Math.cos(w) * 1.17, 0.46, Math.sin(w) * 1.17], [0, -w + 1.57, 0], [1, 1, 0.4]); }
  G.add(m, jadikanMesh(K, bahanAlam().padat, bahanAlam().tepiTipis));
  return G;
}

const piring = [[0, 0], [0.22, 0.02], [0.34, 0.2], [0.3, 0.24], [0, 0.16]];

export function bangunArena() {
  const acak = pengacak(7);
  const akar = new T.Group();
  const gerak = [];
  const kebun = buatKebun(acak);
  const lingkar = (n, a, b, y, s, saring = () => true) => sebar(acak, n, () => {
    const w = acak() * 6.28;
    const r = acak.antara(a, b);
    const p = [Math.cos(w) * r, y, Math.sin(w) * r, acak() * 6, s()];
    return saring(p) ? p : null;
  });

  // tepi depan dibiarkan kosong supaya tidak menutupi tim saat kamera di belakang mereka
  const bukanDepan = (x, z) => (p) => !(p[2] > z && Math.abs(p[0]) < x);
  const nyata = new T.Group();
  akar.add(nyata);
  teras(nyata, acak);
  const motif = motifLantai(nyata);
  for (const [x, z, s, rusak] of LETAK_CANDI) candi(nyata, acak, x, z, s, rusak);
  kebun.pakis(nyata, lingkar(52, 7.6, 9.9, -0.02, () => acak.antara(0.45, 0.95), bukanDepan(8, 3)));
  kebun.rumput(nyata, lingkar(620, 6.4, 10.2, -0.03, () => acak.antara(0.5, 1.05), bukanDepan(7, 4.5)), 0.72);
  kebun.pohon(nyata, [[-10.5, -1.4, -9.5, 1, 0.95], [11.5, -1.6, -11.5, 2, 1], [-20, -2.2, -9, 3, 1.1], [22, -2.2, -14, 4, 1.1], [-2.5, -2.6, -20, 5, 1.15], [-14.5, -1.8, 5.5, 2, 1], [16, -1.8, 4.5, 4.4, 1.05]]);
  kebun.batu(nyata, lingkar(38, 8.4, 10.6, -0.15, () => acak.antara(0.5, 1.7), bukanDepan(8, 3)));
  kebun.semak(nyata, lingkar(14, 9.4, 10.8, -0.1, () => acak.antara(0.6, 1.1), bukanDepan(9, 2)));
  pasang(nyata, new T.DodecahedronGeometry(1), toon({ rim: 0.25, datar: true, kunci: 'puing', kait: [kaitGempa('transformed.y+=ag*3.+uAngkat*(1.6+1.4*sin(pg.x*7.+pg.y*3.))*(1.+.25*sin(uW*9.+pg.x*5.));')] }),
    lingkar(56, 6.8, 10, 0.08, () => acak.antara(0.1, 0.36), bukanDepan(6, 2)), { warna: () => W(acak.pilih(BATA)) });

  const jauh = barisanBukit([[-88, 20, -16, 2, 420], [-112, 30, -17, 6, 460], [-140, 40, -18, 9, 520]]);
  akar.add(jauh.akar);
  gerak.push(lautanAwan(akar, acak));

  // perlengkapan adegan 2: siang, candi utama, umbul-umbul, pelita
  const upacara = new T.Group();
  akar.add(upacara);
  candi(upacara, acak, 0, -8.5, 1.55, 8);
  for (const [x, z] of [[-4.6, -2.4], [4.6, -2.4], [-6.4, 1.2], [6.4, 1.2]]) gerak.push(umbul(upacara, acak, x, z, 4.6, z < 0 ? 0 : x < 0 ? 2 : 1, 1));
  gerak.push(awanPadat(upacara, acak, 8, [12, 32], [-112, -66], '#f3e6cc', '#9db0aa', 1.25));
  const pelita = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.28 + 0.2; return [Math.cos(a) * 3.3, TUNGKU.siang.z + Math.sin(a) * 3.3]; });
  {
    const K = new Kumpulan(acak);
    for (const [x, z] of pelita) K.tambah(putaran(piring, 9), '#d2a05c', [x, 0.03, z]);
    upacara.add(jadikanMesh(K, bahanAlam().padat, bahanAlam().tepiTipis));
  }
  const kelopak = Array.from({ length: 60 }, (_, i) => ({ x: acak.antara(-9, 9), z: acak.antara(-6, 8), f: acak() * 20, c: ['#e9a63e', '#d96a4c', '#c94f3f'][i % 3] }));

  const tungku = buatTungku(acak);
  akar.add(tungku);
  const api = buatApiSuluh(acak);

  // pecahan tungku yang tertinggal selama pertarungan
  const sisa = new T.Group();
  akar.add(sisa);
  {
    const L = [];
    const { x, z } = TUNGKU.malam;
    for (let i = 0; i < 34; i += 1) {
      const w = acak() * 6.28;
      const q = acak.antara(0.4, 1.9);
      L.push([x + Math.cos(w) * q, acak.antara(0.1, 0.2) + (q < 0.95 ? 0.18 : 0), z + Math.sin(w) * q, acak() * 6, [acak.antara(0.25, 0.55), acak.antara(0.18, 0.32), acak.antara(0.22, 0.45)], acak.antara(-0.4, 0.4), acak.antara(-0.4, 0.4)]);
    }
    pasang(sisa, new T.BoxGeometry(1, 1, 1), toon({ color: '#a0604c', map: teksturBata(acak), rim: 0.4, datar: true, kunci: 'bata' }), L);
  }
  nyata.traverse((o) => { if (!o.isGroup) { o.updateMatrix(); o.matrixAutoUpdate = false; } });

  const keadaan = { mode: 'tarung', suluh: 0, tungkuUtuh: false };
  return {
    akar, motif, gempa: gempa.value, angkat, sisa, tungku, keadaan,
    nyala: api,
    atur({ mode = 'tarung', suluh = 0, tungkuUtuh = mode !== 'tarung', pecahan = mode === 'tarung' } = {}) {
      Object.assign(keadaan, { mode, suluh, tungkuUtuh });
      upacara.visible = mode === 'upacara';
      tungku.visible = tungkuUtuh;
      const t = mode === 'upacara' ? TUNGKU.siang : TUNGKU.malam;
      tungku.position.set(t.x, 0, t.z);
      tungku.scale.setScalar(t.s);
      sisa.visible = pecahan;
    },
    /** Bukit jauh: siang memakai warna tetap, malam mengikuti palet pertarungan. */
    warnaiBukit(siang) {
      if (siang) { jauh.warnai([['#7b9a94', '#8aa69c'], ['#9bb0a8', '#a8b9ac'], ['#bfc6b2', '#c8ccb8']]); return; }
      const k = (w, q) => seragam.kabut.value.clone().lerp(seragam[w].value, q);
      jauh.warnai([[k('atas', 0.35), k('tengah', 0.25)], [k('tengah', 0.3), k('tengah', 0.5)], [k('tengah', 0.7), k('bawah', 0.3)]]);
    },
    tik(t, P, lampu) {
      for (const g of gerak) g(t);
      const { mode, suluh } = keadaan;
      if (mode === 'upacara') {
        for (const [i, [x, z]] of pelita.entries()) {
          P.lidah.tambah(x, 0.18, z, 0.1, 0.34, '#ffcf6a', 1.5, i * 0.123, 1);
          P.percik.tambah(x, 0.36, z, 0.7, '#ffcf6a', 0.22);
        }
        for (const q of kelopak) {
          const y = (q.f - t * 0.7 + 400) % 9;
          P.kelopak.tambah(q.x + Math.sin(t * 0.9 + q.f) * 0.8 + ((t * 0.3) % 12), y, q.z, 0.09, 0.09, 0.09, t * 2 + q.f, t * 1.4 + q.f, q.f, q.c);
        }
      }
      if (suluh > 0) {
        const p = tungku.position;
        const s = tungku.scale.x;
        api(P, lampu, t, p.x, 1.8 * s, p.z, s, suluh, { terang: mode === 'upacara' ? 34 : 17 });
      }
    },
    buang: () => kebun.buang(),
  };
}

/** Set langit malam adegan 4: lautan awan dua lapis, awan tipis melintas, dan bukit jauh. */
export function bangunLangitMalam() {
  const acak = pengacak(19);
  const akar = new T.Group();
  const jauh = barisanBukit([[-88, 20, -16, 2, 420], [-112, 30, -17, 6, 460], [-140, 40, -18, 9, 520]]);
  jauh.warnai([['#1d3a52', '#24485f'], ['#28506a', '#31607a'], ['#3c6a82', '#47788e']]);
  akar.add(jauh.akar);
  const gerak = [awanPadat(akar, acak, 12, [-3, 2], [-120, -60], '#a9c0d2', '#35557a', 2.3), awanPadat(akar, acak, 10, [-1.5, 1.5], [-52, -30], '#c4d6e2', '#466a90', 1.9), awanPadat(akar, acak, 5, [-3.4, -1.8], [-22, -12], '#c9d9e4', '#4c7096', 1.5)];
  for (const [n, y, z, a, b, s] of [[9, [-2.5, 1.5], [-70, -48], '#b4c9da', '#3d6086', 2.1], [7, [-3, -0.6], [-34, -24], '#c4d6e2', '#466a90', 1.7]]) {
    const kiri = new T.Group();
    kiri.position.x = -26;
    akar.add(kiri);
    gerak.push(awanPadat(kiri, acak, n, y, z, a, b, s));
  }
  // awan tipis yang melintas di depan dan di belakang naga
  const d = Array.from({ length: 16 }, (_, i) => { const z = i < 9 ? acak.antara(-78, -40) : acak.antara(-26, -9); const l = acak.antara(9, 20) * (0.35 + -z / 60); return { x: acak.antara(-0.55, 0.62) * (18 - z), y: 6 + acak.antara(-3, 6.5) * (0.4 + -z / 55), z, l, t: l * acak.antara(0.13, 0.2), op: acak.antara(0.3, 0.55), a: 0.25, k: 1.15, laju: 0.25 + 8 / -z }; });
  const tipis = papanKabut(acak, d, { warnaA: { value: new T.Color('#7f9bb8') }, warnaB: { value: new T.Color('#3f5f80') } });
  akar.add(tipis.mesh);
  return { akar, acak, tik: (t) => { for (const g of gerak) g(t); tipis.tik(t - 20); } };
}
