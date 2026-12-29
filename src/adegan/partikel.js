import * as T from 'three';
import { NOISE, U, polos, teksturTitik } from './bahan.js';
import { kini, seragam } from './palet.js';
import { kamera } from './panggung.js';
import { bahanCandi } from './alam/candi.js';
import { pengacak } from './alam/dasar.js';

// Semua partikel ditulis ulang setiap frame dari fungsi waktu, sehingga satu saat selalu bisa dibekukan.
const _m = new T.Matrix4();
const _q = new T.Quaternion();
const _e = new T.Euler();
const _p = new T.Vector3();
const _s = new T.Vector3();
const _c = new T.Color();
const simpanWarna = new Map();
export function warnaDari(c) {
  if (typeof c !== 'string') return c;
  if (!simpanWarna.has(c)) simpanWarna.set(c, new T.Color(c));
  return simpanWarna.get(c);
}

function geometriPapan(maks) {
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  g.index = q.index;
  g.attributes.position = q.attributes.position;
  g.attributes.uv = q.attributes.uv;
  g.instanceCount = 0;
  const buat = (nama, n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(maks * n), n);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(nama, a);
    return a;
  };
  return { g, buat };
}

/** Butir cahaya aditif yang menghadap kamera. */
class Percik {
  constructor(maks) {
    this.maks = maks;
    const { g, buat } = geometriPapan(maks);
    this.P = buat('aP', 4);
    this.C = buat('aC', 3);
    this.L = buat('aL', 3);
    this.n = 0;
    this.mesh = polos(new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTx: { value: teksturTitik() } },
      vertexShader: `attribute vec4 aP;attribute vec3 aC,aL;varying vec3 vU;varying vec3 vC;
void main(){vU=vec3(uv,smoothstep(1.4,2.8,aP.w));vC=aC*(1.+.7*vU.z);vec4 e=viewMatrix*vec4(aP.xyz,1.);vec2 d=position.xy*aP.w;vec2 a=(viewMatrix*vec4(aL,0.)).xy;float l=length(a);if(l>.0001){a/=l;d=vec2(-a.y,a.x)*position.x*aP.w+a*position.y*(aP.w+l);}e.xy+=d;gl_Position=projectionMatrix*e;}`,
      fragmentShader: 'uniform sampler2D uTx;varying vec3 vU;varying vec3 vC;void main(){float j=max(0.,1.-2.*length(vU.xy-.5));gl_FragColor=vec4(vC*mix(texture2D(uTx,vU.xy).a,j*j*sqrt(j),vU.z),1.);\n#include <colorspace_fragment>\n}',
    })));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  mulai() { this.n = 0; }

  // lx,ly,lz memanjangkan butir searah gerak
  tambah(x, y, z, ukuran, c, kuat = 1, lx = 0, ly = 0, lz = 0) {
    if (this.n >= this.maks || ukuran <= 0.0005 || kuat <= 0.002) return;
    const w = warnaDari(c);
    const i = this.n;
    this.n += 1;
    this.P.array.set([x, y, z, ukuran], i * 4);
    this.C.array.set([w.r * kuat, w.g * kuat, w.b * kuat], i * 3);
    this.L.array.set([lx, ly, lz], i * 3);
  }

  selesai() {
    this.mesh.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    for (const a of [this.P, this.C, this.L]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}

/** Bola bergulung yang tergerus noise: asap, debu, dan embusan api naga. */
class Kepul {
  constructor(maks) {
    this.maks = maks;
    const g = new T.IcosahedronGeometry(1, 3);
    const atr = (nama, n) => { const a = new T.InstancedBufferAttribute(new Float32Array(maks * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nama, a); return a; };
    this.L = atr('aL', 4);
    this.A = atr('aA', 3);
    this.B = atr('aB', 3);
    this.daftar = [];
    this.mesh = polos(new T.InstancedMesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uW: U.waktu, fk: seragam.kabut, fd: seragam.tebal, uNyala: { value: new T.Color('#ff7a2a') } },
      vertexShader: `attribute vec4 aL;attribute vec3 aA,aB;varying vec3 vN,vP,vV,vA,vB;varying vec4 vL;varying float vZ;uniform float uW;
void main(){vL=aL;vA=aA;vB=aB;vec3 q=position;q*=1.+.16*sin(q.x*3.+aL.y*9.)*sin(q.y*3.7+aL.y*5.)+.08*sin(q.z*7.+aL.y*3.+uW*.6);vP=position+aL.y*7.;vec4 w=modelViewMatrix*instanceMatrix*vec4(q,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-w.xyz);vZ=-w.z;gl_Position=projectionMatrix*w;}`,
      fragmentShader: `${NOISE}uniform vec3 fk,uNyala;uniform float fd,uW;varying vec3 vN,vP,vV,vA,vB;varying vec4 vL;varying float vZ;
void main(){float n=fb(vP.xy*1.7+vP.z)*.6+fb(vP.yz*2.6)*.4;float tp=max(dot(normalize(vN),normalize(vV)),0.);
float al=smoothstep(.12,.62,tp+.35*(n-.5))*smoothstep(vL.x-.12,vL.x+.2,n+.18);if(al<.02)discard;
if(vL.z>.5){float t=vL.x+.55*(n-.5)+(1.-tp)*.34-.06;vec3 k=t<.16?vec3(2.3,1.85,1.):t<.36?vec3(2.1,1.12,.30):t<.60?vec3(1.55,.52,.10):t<.80?vec3(.85,.20,.05):vec3(.20,.06,.05);gl_FragColor=vec4(k*vL.w,min(1.,al*1.25));}
else{vec3 nr=normalize(vN);float l=dot(nr,normalize(vec3(-.4,.75,.35)))*.5+.5+.3*(n-.5);vec3 k=mix(vA,vB,smoothstep(.42,.5,l)*.55+smoothstep(.72,.78,l)*.45);
k+=uNyala*vL.w*smoothstep(.1,-.75,nr.y+.4*(n-.5))*(1.-vL.x)*.9;k=mix(k,fk,1.-exp(-fd*fd*vZ*vZ));gl_FragColor=vec4(k,al*.86);}
#include <colorspace_fragment>
}`,
    }), maks));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  mulai() { this.daftar.length = 0; }

  /** umur 0..1 menggerus tepi; `api` memakai gradasi api; `bawah` cahaya api dari bawah */
  tambah(x, y, z, skala, umur, benih, a, b, { putar = 0, api = false, bawah = 0, terang = 1 } = {}) {
    if (skala <= 0.002 || umur >= 1.1 || this.daftar.length >= this.maks) return;
    const jarak = _p.set(x, y, z).distanceToSquared(kamera.position);
    this.daftar.push({ x, y, z, skala, umur, benih, a: warnaDari(a ?? '#ffffff'), b: warnaDari(b ?? '#ffffff'), putar, api, w: api ? terang : bawah, jarak });
  }

  selesai() {
    const d = this.daftar.sort((p, q) => q.jarak - p.jarak);
    d.forEach((o, i) => {
      _m.compose(_p.set(o.x, o.y, o.z), _q.setFromEuler(_e.set(o.putar + o.benih * 6, o.putar * 1.4 + o.benih * 9, o.putar)), _s.setScalar(o.skala));
      this.mesh.setMatrixAt(i, _m);
      this.L.setXYZW(i, o.umur, o.benih, o.api ? 1 : 0, o.w);
      this.A.setXYZ(i, o.a.r, o.a.g, o.a.b);
      this.B.setXYZ(i, o.b.r, o.b.g, o.b.b);
    });
    this.mesh.count = d.length;
    this.mesh.visible = d.length > 0;
    this.mesh.instanceMatrix.needsUpdate = this.L.needsUpdate = this.A.needsUpdate = this.B.needsUpdate = true;
  }
}

/** Lidah api bergaya kartun: bentuk pangkal lebar dengan ujung robek yang digerus noise. */
class Lidah {
  constructor(maks) {
    this.maks = maks;
    const garis = new T.SplineCurve([[0, 0], [0.42, 0.06], [0.68, 0.22], [0.7, 0.36], [0.5, 0.58], [0.36, 0.72], [0.2, 0.88], [0, 1]].map((a) => new T.Vector2(...a)));
    // bentuk penuh 1.144 segitiga, bentuk ringkas 336; tepinya sama-sama dirobek noise di fragmen
    this.bentuk = [[22, 26], [12, 14]].map(([tegak, keliling]) => new T.LatheGeometry(garis.getPoints(tegak).map((p) => p.setX(Math.max(0, p.x))), keliling));
    const ig = new T.InstancedBufferGeometry();
    ig.index = this.bentuk[0].index;
    ig.setAttribute('position', this.bentuk[0].attributes.position);
    const atr = (nama, n) => { const a = new T.InstancedBufferAttribute(new Float32Array(maks * n), n); a.setUsage(T.DynamicDrawUsage); ig.setAttribute(nama, a); return a; };
    this.P = atr('aP', 4);
    this.H = atr('aH', 4);
    this.C = atr('aC', 3);
    ig.instanceCount = 0;
    this.n = 0;
    this.mesh = polos(new T.Mesh(ig, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: { uW: U.waktu, uHembus: U.hembus },
      vertexShader: `attribute vec4 aP,aH;attribute vec3 aC;uniform float uW;uniform vec4 uHembus;varying vec3 vF,vC;varying float vS;
float ns(float t,float k){return (sin(t*1.7+k)+sin(t*2.9+k*2.3)*.6+sin(t*5.3+k*3.1)*.3)/1.9;}
void main(){float n=ns(uW*3.4,aH.y*30.);float a=aH.y*40.+uW*.9;vec3 q=position;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
vF=vec3(q.x*aP.w,q.y,q.z*aP.w);vC=aC;vS=aH.y*20.;vec3 l=vec3(q.x*aP.w*(1.-.12*n),q.y*aH.x*(1.+.34*n),q.z*aP.w*(1.-.12*n))*aH.z;
float ph=aP.x*2.3+aP.z;l.x+=sin(l.y*2.6-uW*7.+ph)*l.y*.13+aH.w*l.y*l.y*.35;l.z+=cos(l.y*2.1-uW*6.+ph)*l.y*.1;
float sd=atan(q.z,q.x);l.xz*=1.+(.16*sin(sd*3.+q.y*7.-uW*5.+ph)+.10*sin(sd*5.-q.y*11.+uW*7.))*smoothstep(.08,.5,q.y);
vec2 j=aP.xz-uHembus.xy;l.xz+=normalize(j+vec2(.001))*uHembus.w*exp(-dot(j,j)/(uHembus.z*uHembus.z))*l.y*.35;
gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+l,1.);}`,
      fragmentShader: `${NOISE}uniform float uW;varying vec3 vF,vC;varying float vS;
void main(){float y=clamp(vF.y,0.,1.);float u=atan(vF.z,vF.x);float n=fb(vec2(u*1.1+vS,y*2.6-uW*1.9+vS));float n2=fb(vec2(u*1.9-vS,y*4.6-uW*2.7));
if(n+.16<y*.86||(y>.3&&n2+.34<y*.92))discard;float b=y+.62*(n-.5);vec3 pn=vC*1.12+vec3(.30,.27,.08);
gl_FragColor=vec4(b<.17?pn*1.12:b<.40?mix(pn,vC,.52):b<.66?vC:vC*mix(vec3(.86,.62,.55),vec3(.97,.82,.66),smoothstep(.45,.6,vC.g/max(vC.r,.01))),1.);
#include <colorspace_fragment>
}`,
    })));
    this.mesh.frustumCulled = false;
  }

  aturRingkas(ya) {
    const { index, attributes } = this.bentuk[ya ? 1 : 0];
    this.mesh.geometry.setIndex(index);
    this.mesh.geometry.setAttribute('position', attributes.position);
  }

  mulai() { this.n = 0; }

  tambah(x, y, z, jari, tinggi, c, kuat, benih, besar = 1, condong = 0) {
    if (this.n >= this.maks || besar <= 0.02) return;
    const w = warnaDari(c);
    const i = this.n;
    this.n += 1;
    this.P.setXYZW(i, x, y, z, jari);
    this.H.setXYZW(i, tinggi, benih, besar, condong);
    this.C.setXYZ(i, w.r * kuat, w.g * kuat, w.b * kuat);
  }

  selesai() {
    this.mesh.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.P.needsUpdate = this.H.needsUpdate = this.C.needsUpdate = true;
  }
}

/** Pecahan bata dan sisik yang terlempar. */
class Serpih {
  constructor(maks, geometri, bahan) {
    this.maks = maks;
    this.mesh = new T.InstancedMesh(geometri, bahan, maks);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new T.Color(1, 1, 1));
    this.n = 0;
  }

  mulai() { this.n = 0; }

  tambah(x, y, z, sx, sy, sz, rx, ry, rz, c = '#ffffff', terang = 1) {
    if (this.n >= this.maks) return;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    this.mesh.setMatrixAt(this.n, _m);
    this.mesh.setColorAt(this.n, _c.copy(warnaDari(c)).multiplyScalar(terang));
    this.n += 1;
  }

  selesai() {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Bara melayang yang seluruh geraknya dihitung di GPU. */
class Bara {
  constructor(maks) {
    const r = pengacak(41);
    const p = new Float32Array(maks * 4);
    for (let i = 0; i < maks; i += 1) p.set([r(), r(), r(), r()], i * 4);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(maks * 3), 3));
    g.setAttribute('aS', new T.BufferAttribute(p, 4));
    this.u = {
      uW: U.waktu, uTx: { value: teksturTitik() }, uC: { value: new T.Color() }, uPusat: { value: new T.Vector3(0, 0, -1.5) }, uUkur: { value: new T.Vector3(26, 11, 19) },
      uLayar: { value: 900 }, uKuat: { value: 1 }, uSkala: { value: 1 }, uHisap: { value: new T.Vector4(0, 0, 0, 0) },
    };
    this.mesh = polos(new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.u,
      vertexShader: `attribute vec4 aS;uniform float uW,uLayar,uSkala;uniform vec3 uPusat,uUkur;uniform vec4 uHisap;varying float vA;
void main(){float f=aS.w*20.;vec3 q;q.y=mod(aS.y*uUkur.y+uW*(.35+fract(f)*.5),uUkur.y);q.x=mod(aS.x*uUkur.x+sin(uW*.7+f)*.7+uW*.35,uUkur.x)-uUkur.x*.5;q.z=(aS.z-.5)*uUkur.z+cos(uW*.5+f)*.5;q+=uPusat;
float h=uHisap.w*(.35+.65*fract(f*3.7));q=mix(q,uHisap.xyz+(q-uHisap.xyz)*.12,h);vec4 e=viewMatrix*vec4(q,1.);float d=-e.z;
float s=(.028+.075*aS.w*aS.w*aS.w)*(.7+.4*sin(uW*6.+f))*uSkala;vA=smoothstep(2.2,5.,d)*smoothstep(0.,.8,q.y-uPusat.y)*(1.-smoothstep(uUkur.y*.8,uUkur.y,q.y-uPusat.y));
gl_PointSize=min(40.,s*projectionMatrix[1][1]*uLayar*.5/max(.1,d)*1.25);gl_Position=projectionMatrix*e;}`,
      fragmentShader: 'uniform sampler2D uTx;uniform vec3 uC;uniform float uKuat;varying float vA;void main(){gl_FragColor=vec4(uC*2.6*uKuat*vA*texture2D(uTx,gl_PointCoord).a,1.);\n#include <colorspace_fragment>\n}',
    })));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.maks = maks;
    this.kali = 1;
    this.jumlah = 0;
  }

  /** Tingkat kualitas mengalikan jumlah butir tanpa mengubah setelan adegan. */
  aturKali(kali) { this.kali = kali; this.mesh.geometry.setDrawRange(0, Math.min(this.maks, Math.round(this.jumlah * kali))); }

  atur({ jumlah = 1200, pusat = [0, 0, -1.5], ukur = [26, 11, 19], kuat = 1, skala = 1 } = {}) {
    this.jumlah = jumlah;
    this.aturKali(this.kali);
    this.u.uPusat.value.set(...pusat);
    this.u.uUkur.value.set(...ukur);
    this.u.uKuat.value = kuat;
    this.u.uSkala.value = skala;
    this.mesh.visible = jumlah > 0 && kuat > 0;
  }
}

export const BARA_KOTO = 3000;
export const BARA_ARENA = 1200;

export function buatPartikel() {
  const akar = new T.Group();
  const acak = pengacak(23);
  // kelopak bunga: lonjong dengan ujung runcing dan sedikit melengkung, bukan bujur sangkar
  const datar = new T.BufferGeometry().setFromPoints([[0, -1, 0], [0.42, -0.3, 0.12], [0.5, 0.35, 0.16], [0, 1, 0], [-0.5, 0.35, 0.16], [-0.42, -0.3, 0.12]].map((p) => new T.Vector3(...p)));
  datar.setIndex([0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4]);
  datar.computeVertexNormals();
  const isi = {
    percik: new Percik(9000),
    kepul: new Kepul(700),
    lidah: new Lidah(1600),
    serpih: new Serpih(420, new T.BoxGeometry(1, 1, 1), bahanCandi(acak)),
    kelopak: new Serpih(160, datar, new T.MeshBasicMaterial({ side: T.DoubleSide })),
    bara: new Bara(BARA_KOTO),
  };
  isi.kelopak.mesh.castShadow = false;
  polos(isi.kelopak.mesh);
  const tulis = [isi.percik, isi.kepul, isi.lidah, isi.serpih, isi.kelopak];
  for (const v of Object.values(isi)) akar.add(v.mesh);
  return {
    akar, ...isi,
    aturRingkas(ya) { isi.lidah.aturRingkas(ya); },
    mulai() { for (const p of tulis) p.mulai(); },
    selesai(tinggiLayar) {
      for (const p of tulis) p.selesai();
      isi.bara.u.uLayar.value = tinggiLayar;
      isi.bara.u.uC.value.copy(kini.nyala);
    },
  };
}

