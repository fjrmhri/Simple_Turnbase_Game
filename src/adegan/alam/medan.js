import * as T from 'three';
import { NOISE, U, sisipkan, toon } from '../bahan.js';
import { seragam } from '../palet.js';
import { URUT } from '../panggung.js';
import { Kumpulan, V, WS, W, bahanAlam, halus, kotak, lerp, pasang, rumpun } from './dasar.js';

// ---- alur sungai dan tinggi tanah koto ----
export const alur = (sx) => (z) => sx + 3.2 * Math.sin(z * 0.11 + 0.6) - z * 0.12;
export const jalan = (x, z) => Math.abs(z - 2.6 - Math.sin(x * 0.35) * 0.7);
export function tinggiBukit(sg, x, z) {
  const j = Math.max(0, Math.hypot(x * 0.7, z) - 22) * halus(Math.abs(x - sg(z)), 5.5, 24);
  return j * j * 0.0062 + (j > 0 ? (Math.sin(x * 0.21) * Math.cos(z * 0.17) + 1) * Math.min(3, j * 0.16) : 0);
}

const GL = (c) => { const q = WS(c); return `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`; };

export function tanah(acak, sx) {
  const sg = alur(sx);
  const g = new T.PlaneGeometry(170, 130, 170, 130);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const dekat = Math.max(0, 1 - Math.abs(x - sg(z)) / 4.6);
    p.setY(i, acak.antara(-0.045, 0.045) - dekat * 1.15 + tinggiBukit(sg, x, z));
  }
  g.computeVertexNormals();
  const malam = W('#14212c');
  const m = new T.Mesh(g, toon({
    rim: 0.05, datar: true, kunci: 'tanah',
    kait: [(s) => {
      s.uniforms.uSx = { value: sx };
      s.vertexShader = `varying vec3 vTn;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvTn=(modelMatrix*vec4(position,1.)).xyz;')}`;
      s.fragmentShader = `varying vec3 vTn;uniform float uSx;\n${NOISE}${sisipkan(s.fragmentShader, '#include <map_fragment>', /* glsl */`
vec2 p=vTn.xz;float sz=uSx+3.2*sin(p.y*.11+.6)-p.y*.12;float ds=abs(p.x-sz);float n1=fb(p*.55),n2=fb(p*2.3+9.),n3=vn(p*9.);
vec3 k=mix(${GL('#6aa648')},${GL('#8dbe55')},smoothstep(.36,.62,n1));k=mix(k,${GL('#b6cf66')},smoothstep(.60,.72,n1+.22*(n2-.5))*.8);k*=.93+.14*step(.52,n3)*step(.45,n2);
float jl=abs(p.y-2.6-sin(p.x*.35)*.7)-(.72+.42*(n2-.5));float mk=(1.-smoothstep(-.03,.05,jl))*step(-3.6,p.x);vec3 tj=mix(${GL('#cba673')},${GL('#e2c48f')},smoothstep(.4,.62,n2));
vec2 v=vor(p*2.6);tj=mix(tj,${GL('#b89a72')},(1.-smoothstep(.02,.07,v.y-v.x))*.5*step(.5,n1));k=mix(k,tj,mk);k=mix(k,${GL('#7d9a48')},smoothstep(.16,.0,abs(jl-.05))*step(-3.6,p.x)*.55);
float ps=4.55+.9*(n1-.5)+.35*(n2-.5);float ms=1.-smoothstep(ps-.03,ps+.05,ds);vec3 pr=mix(${GL('#e9d29c')},${GL('#d6b67c')},step(.55,n2));pr=mix(pr,${GL('#a98a5c')},1.-smoothstep(3.02,3.45+.2*n2,ds));pr*=.94+.1*step(.6,n3);k=mix(k,pr,ms);
if(p.x>9.&&p.y>4.&&p.y<20.){vec2 q=fract(vec2(p.x/3.2,p.y/2.6));float pm=step(.93,max(abs(q.x-.5),abs(q.y-.5))*2.);vec3 sw=mix(${GL('#a9c652')},${GL('#cfd668')},step(.5,h21(floor(vec2(p.x/3.2,p.y/2.6)))));sw*=.88+.2*step(.5,fract(p.x*3.));k=mix(sw,${GL('#8a7a4a')},pm);}
k=mix(k,${GL('#5d9a50')},smoothstep(24.,40.,length(p*vec2(.7,1.)))*.6);
diffuseColor.rgb=mix(k,vec3(${malam.r.toFixed(4)},${malam.g.toFixed(4)},${malam.b.toFixed(4)}),.55*uGelap);`)}`;
    }],
  }));
  m.receiveShadow = true;
  m.position.y = -0.05;
  return m;
}

// ---- derau gunung ----
const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function derau(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let f = x - i;
  let g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return lerp(lerp(hs(i, j), hs(i + 1, j), f), lerp(hs(i, j + 1), hs(i + 1, j + 1), f), g);
}
function punggung(x, y) {
  let s = 0;
  let a = 0.55;
  let q = 1;
  for (let i = 0; i < 4; i += 1) {
    s += a * (1 - Math.abs(derau(x * q + i * 7, y * q) * 2 - 1));
    a *= 0.5;
    q *= 2.05;
  }
  return s;
}

export const GUNUNG = { x: 11, z: -78, r: 44 };
export function tinggiGunung(x, z) {
  const dx = x - GUNUNG.x;
  const dz = z - GUNUNG.z;
  const q = Math.min(1, Math.max(0, (Math.hypot(dx, dz) - 2.6) / GUNUNG.r));
  const a = Math.atan2(dz, dx);
  const h = 30 * (1 - q) ** 1.75;
  const lr = punggung(Math.cos(a) * 2.4 + 5 + dx * 0.03, Math.sin(a) * 2.4 + 5 + dz * 0.03) - 0.62;
  return -2 + h + lr * 13 * Math.sin(Math.PI * q ** 0.62) * (q < 0.015 ? 0 : 1) + (derau(x * 0.7, z * 0.7) - 0.5) * 1.3 * Math.min(1, q * 8);
}

// warna siang dan malam disimpan berdampingan, lalu dilebur ke warna kabut palet yang berlaku
const kaitDuaWarna = (s) => {
  s.uniforms.uKabutA = seragam.kabut;
  s.uniforms.uKabutB = seragam.tengah;
  s.vertexShader = `attribute vec3 aMalam;attribute float aKabur;varying vec3 vMalam;varying float vKabur;\n${sisipkan(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvMalam=aMalam;vKabur=aKabur;')}`;
  s.fragmentShader = `varying vec3 vMalam;varying float vKabur;uniform vec3 uKabutA,uKabutB;\n${sisipkan(s.fragmentShader, '#include <color_fragment>',
    'diffuseColor.rgb=mix(mix(vColor.rgb,vMalam,uGelap),mix(uKabutA,uKabutB,.45),mix(vKabur,.2,uGelap));')}`;
};

export function gunung(acak) {
  const G = new T.Group();
  const nr = 54;
  const na = 132;
  const p = [];
  const cs = [];
  const cm = [];
  const kb = [];
  const di = (i, j) => {
    const r = (i / nr) ** 1.18 * GUNUNG.r * 1.05;
    const a = (j / na) * Math.PI * 2 + ((i % 2) * 0.5 / na) * 6.28;
    const x = GUNUNG.x + Math.cos(a) * r;
    const z = GUNUNG.z + Math.sin(a) * r;
    return [x, tinggiGunung(x, z), z];
  };
  const [h1, h2, h3, h4] = ['#5f8068', '#7a9676', '#8f8c84', '#9b9c98'].map(W);
  const [m1, m2, m3, m4] = ['#213440', '#2a404c', '#344450', '#3c4c58'].map(W);
  for (let i = 0; i < nr; i += 1) {
    for (let j = 0; j < na; j += 1) {
      const A = di(i, j);
      const B = di(i, (j + 1) % na);
      const D = di(i + 1, (j + 1) % na);
      const E = di(i + 1, j);
      if ((A[2] + D[2]) / 2 < GUNUNG.z - 9) continue;
      for (const t of [[A, D, E], [A, B, D]]) {
        const n = V(t[1]).sub(V(t[0])).cross(V(t[2]).sub(V(t[0]))).normalize();
        if (n.y < 0) n.negate();
        const y = (t[0][1] + t[1][1] + t[2][1]) / 3;
        const curam = 1 - n.y;
        const k = halus(derau(t[0][0] * 0.35, t[0][2] * 0.35), 0.35, 0.7);
        const tebing = halus(curam, 0.34, 0.5) * 0.95;
        const tinggi = halus(y, 14, 23) * 0.85;
        const gores = (curam > 0.4 && Math.sin(y * 2.1 + t[0][0] * 0.2) > 0.35 ? 0.87 : 1) * acak.antara(0.95, 1.05);
        const c = h1.clone().lerp(h2, k).lerp(h3, tebing).lerp(h4, tinggi).multiplyScalar(gores);
        const m = m1.clone().lerp(m2, k).lerp(m3, tebing).lerp(m4, tinggi).multiplyScalar(gores);
        for (const w of t) {
          p.push(...w);
          cs.push(c.r, c.g, c.b);
          cm.push(m.r, m.g, m.b);
          kb.push(0.24 * halus(18 - y, 0, 20) + 0.1);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
  g.setAttribute('aMalam', new T.Float32BufferAttribute(cm, 3));
  g.setAttribute('aKabur', new T.Float32BufferAttribute(kb, 1));
  g.computeVertexNormals();
  G.add(new T.Mesh(g, toon({ vertexColors: true, fog: false, side: T.DoubleSide, rim: 0.18, datar: true, kunci: 'gunung', kait: [kaitDuaWarna] })));

  // hutan di lereng
  const D = new Kumpulan(acak);
  rumpun(D, [0, 0.9, 0], 0.95, 12, ['#3d7f52', '#4a8c5a', '#5a9a62', '#438554', '#68a66c'], 0, 1.1, 1.4);
  rumpun(D, [0.55, 0.5, 0.2], 0.6, 7, ['#4a8a48', '#589750', '#66a357', '#508f4b', '#75ad5e'], 0, 1, 1.4);
  const L = [];
  for (let i = 0; i < 3400 && L.length < 980; i += 1) {
    const a = acak.antara(0.15, 2.98);
    const r = GUNUNG.r * acak.antara(0.12, 1) ** 0.8;
    const x = GUNUNG.x + Math.cos(a) * r;
    const z = GUNUNG.z + Math.sin(a) * r;
    const y = tinggiGunung(x, z);
    if (y > 19 || y < -1) continue;
    if (Math.abs(tinggiGunung(x + 0.6, z) - y) + Math.abs(tinggiGunung(x, z + 0.6) - y) > 1.15) continue;
    L.push([x, y - 0.15, z, acak() * 6, acak.antara(0.55, 1.15)]);
  }
  const kabur = W('#8ea59c').lerp(W('#76a19e'), 0.45);
  pasang(G, D.geometri(), bahanAlam().daunJauh, L, { bayang: false, terima: false, warna: (_, l) => W('#fff').lerp(kabur, 0.18 + 0.1 * halus(12 - l[1], 0, 14)).multiplyScalar(acak.antara(0.86, 1.08)) });

  // tangga candi berkelok
  const K = new Kumpulan(acak);
  for (let i = 0; i < 150; i += 1) {
    const k = i / 149;
    const a = 1.62 + Math.sin(k * 15) * 0.16 * (1 - k * 0.6);
    const r = lerp(3, 33, 1 - k);
    const x = GUNUNG.x + Math.cos(a) * r;
    const z = GUNUNG.z + Math.sin(a) * r;
    const y = tinggiGunung(x, z);
    K.tambah(kotak(1.5, 0.34, 0.62), i % 7 === 0 ? '#c98f68' : '#e2c19a', [x, y + 0.12, z], [0, -a + Math.PI / 2, 0]);
    if (i % 9 === 4) for (const s of [-1, 1]) K.tambah(new T.ConeGeometry(0.22, 1.2, 5), '#b5664a', [x + s * 0.98, y + 0.6, z]);
  }
  G.add(new T.Mesh(K.geometri(), bahanAlam().padatJauh));

  // candi kecil di puncak
  for (const [x, s] of [[0, 1], [-3.1, 0.62], [3, 0.66]]) {
    const C = new Kumpulan(acak);
    C.tambah(new T.LatheGeometry([[1.7, 0], [1.7, 0.5], [1.35, 0.5], [1.35, 1.1], [1.05, 1.1], [1.1, 2], [0.7, 3], [0.45, 3.1], [0, 5]].map(([a, b]) => new T.Vector2(a * s, b * s)), 10), '#b0654c');
    const h = new T.Mesh(C.geometri(), bahanAlam().padatJauh);
    h.position.set(GUNUNG.x + x, 27.5 - Math.abs(x) * 0.5, -76.2);
    G.add(h);
  }
  G.add(airTerjun(2.18, 13, 20.5, 0.75), airTerjun(1.02, 17, 25, 0.6));
  G.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  return G;
}

export const kakiAirTerjun = [[2.18, 20.5], [1.02, 25]].map(([a, r]) => {
  const x = GUNUNG.x + Math.cos(a) * r;
  const z = GUNUNG.z + Math.sin(a) * r;
  return [x, tinggiGunung(x, z) + 0.28, z];
});

function airTerjun(a, r0, r1, w) {
  const n = 26;
  const q = [];
  const u = [];
  const f = (k) => {
    const r = lerp(r0, r1, k);
    const x = GUNUNG.x + Math.cos(a) * r;
    const z = GUNUNG.z + Math.sin(a) * r;
    return [x, tinggiGunung(x, z) + 0.28, z];
  };
  const sx = -Math.sin(a);
  const sz = Math.cos(a);
  for (let i = 0; i < n; i += 1) {
    const A = f(i / n);
    const B = f((i + 1) / n);
    const w0 = w * (0.7 + (0.5 * i) / n);
    const w1 = w * (0.7 + (0.5 * (i + 1)) / n);
    const m = (P0, s, ww) => [P0[0] + sx * s * ww, P0[1], P0[2] + sz * s * ww];
    q.push(...m(A, -1, w0), ...m(A, 1, w0), ...m(B, 1, w1), ...m(A, -1, w0), ...m(B, 1, w1), ...m(B, -1, w1));
    u.push(0, i / n, 1, i / n, 1, (i + 1) / n, 0, i / n, 1, (i + 1) / n, 0, (i + 1) / n);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(q, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  return new T.Mesh(g, new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { uW: U.waktu, uGelap: U.gelap, k0: { value: W('#e6ece4') }, l0: { value: W('#94b4b0') }, k1: { value: W('#7f98a4') }, l1: { value: W('#344a58') } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${NOISE}uniform float uW,uGelap;uniform vec3 k0,l0,k1,l1;varying vec2 u;
void main(){float n=vn(vec2(u.x*7.,u.y*9.-uW*2.2)),e=abs(u.x-.5)*2.+.35*(vn(vec2(u.x*3.,u.y*14.-uW*2.))-.5);if(e>.92)discard;
gl_FragColor=vec4(mix(mix(l0,l1,uGelap),mix(k0,k1,uGelap),step(.42,n)),1.);
#include <colorspace_fragment>
}`,
  }));
}

/** Lapisan bukit jauh berwarna rata. daftar: [z, tinggi, y0, benih, lebar]; warnanya diatur dari luar. */
export function barisanBukit(daftar) {
  const G = new T.Group();
  const lapisan = daftar.map(([z, h, y0, benih, lebar = 360]) => {
    const n = 150;
    const q = [];
    const k = [];
    const puncak = (i) => { const x = (i / n - 0.5) * lebar; return y0 + h * (0.15 + 0.75 * punggung(x * 0.018 + benih, benih * 1.7)) + derau(x * 0.9, benih) * 1.1 + derau(x * 2.3, benih + 3) * 0.6; };
    for (let i = 0; i < n; i += 1) {
      const x0 = (i / n - 0.5) * lebar;
      const x1 = ((i + 1) / n - 0.5) * lebar;
      const a = puncak(i);
      const b = puncak(i + 1);
      q.push(x0, a, z, x0, -14, z, x1, -14, z, x0, a, z, x1, -14, z, x1, b, z);
      k.push(1, 0, 0, 1, 0, 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(q, 3));
    g.setAttribute('aAtas', new T.Float32BufferAttribute(k, 1));
    const u = { uA: { value: new T.Color() }, uB: { value: new T.Color() }, uK: seragam.kabut };
    const m = new T.Mesh(g, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: u,
      vertexShader: 'attribute float aAtas;varying float v;void main(){v=aAtas;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 uA,uB,uK;varying float v;void main(){gl_FragColor=vec4(mix(mix(uB,uK,.4),uA,v),1.);\n#include <colorspace_fragment>\n}',
    }));
    m.renderOrder = URUT.bukit;
    m.frustumCulled = false;
    G.add(m);
    return u;
  });
  G.name = 'awan';
  return { akar: G, warnai: (pasangan) => pasangan.forEach(([a, b], i) => { lapisan[i].uA.value.set(a); lapisan[i].uB.value.set(b); }) };
}
