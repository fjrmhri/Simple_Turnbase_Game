import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { NOISE, U, polos } from '../bahan.js';
import { LAPIS_JAUH } from '../panggung.js';
import { seragam } from '../palet.js';
import { W } from './dasar.js';

const TINGGI = -0.44;
const API_MAKS = 6;

/** Sungai Kampar: warna bertingkat, buih, kilau, dan pantulan rumah, pohon, gunung, serta api. */
export function sungai(sg, resolusi = 1) {
  const g = new T.PlaneGeometry(15, 130, 30, 120);
  const p = g.attributes.position;
  const d = [];
  for (let i = 0; i < p.count; i += 1) {
    d.push(p.getX(i));
    p.setX(i, p.getX(i) + sg(-p.getY(i)));
  }
  g.setAttribute('aD', new T.Float32BufferAttribute(d, 1));
  g.computeBoundingSphere();
  const w = (s, m) => [{ value: W(s) }, { value: W(m) }];
  const [a0, a0m] = w('#86aea2', '#28434f');
  const [a1, a1m] = w('#3b757a', '#142836');
  const [a2, a2m] = w('#24545e', '#0a1722');
  const [bs, bsm] = w('#e2eadf', '#86a4ae');
  const [lg, lgm] = w('#bccdbe', '#3a5562');
  const milik = {
    a0, a0m, a1, a1m, a2, a2m, bs, bsm, lg, lgm,
    uP: { value: Array.from({ length: API_MAKS }, () => new T.Vector3(99, 99, 0)) },
    uA: { value: W('#ff8a34') },
    uPantul: { value: 0.5 },
  };
  const air = new Reflector(g, {
    textureWidth: Math.round(1280 * resolusi), textureHeight: Math.round(720 * resolusi), clipBias: 0.02, multisample: 4,
    shader: {
      name: 'SungaiShader',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `uniform mat4 textureMatrix;uniform float uW;attribute float aD;varying float vD,vZ;varying vec3 vW;varying vec4 vR;
void main(){vD=aD;vec4 w=modelMatrix*vec4(position,1.);w.y+=.035*sin(w.x*1.6+uW*1.7)+.03*sin(w.z*1.3-uW*2.2);vW=w.xyz;vR=textureMatrix*vec4(position,1.);vec4 e=viewMatrix*w;vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${NOISE}uniform sampler2D tDiffuse;uniform float uW,uGelap,uTebal,uPantul;uniform vec3 a0,a0m,a1,a1m,a2,a2m,bs,bsm,lg,lgm,uA,uKabut;uniform vec3 uP[${API_MAKS}];varying float vD,vZ;varying vec3 vW;varying vec4 vR;
void main(){float d=abs(vD);float nb=fb(vec2(vW.x*.9,vW.z*.9));float dl=(1.-d/4.6)*1.15-.39+(nb-.5)*.22;
vec3 c0=mix(a0,a0m,uGelap),c1=mix(a1,a1m,uGelap),c2=mix(a2,a2m,uGelap),buih=mix(bs,bsm,uGelap),lgt=mix(lg,lgm,uGelap);
vec2 al=vec2(vD,vW.z*.32-uW*.42*(1.-.5*smoothstep(1.,3.2,d)));float r1=fb(al*1.7+vec2(.0,uW*.05)),r2=fb(al*3.4+4.);
vec3 k=mix(c0,c1,smoothstep(.02,.34,dl+.10*(r1-.5)));k=mix(k,c2,smoothstep(.34,.78,dl+.22*(r1-.5)));
vec3 v=normalize(cameraPosition-vW);float hadap=max(v.y,0.),fr=pow(1.-hadap,4.);
vec2 riak=vec2((r1-.5)*.075+(r2-.5)*.03,(r2-.5)*.05+.012*sin(vW.z*5.-uW*2.6+r1*6.));
vec3 cermin=texture2D(tDiffuse,vR.xy/vR.w+riak*(.35+.65*smoothstep(4.,30.,vZ))).rgb;
float kuat=uPantul*smoothstep(.0,.3,dl)*(.30+.70*pow(1.-hadap,1.6));
k=mix(k,lgt,clamp(fr*.42*(.7+.6*r1),0.,.4)*(1.-.6*uPantul));
k=mix(k,cermin*mix(vec3(1.02,1.12,1.10),vec3(.86,.94,1.),uGelap)+mix(vec3(.03,.045,.045),vec3(0.),uGelap),kuat);
float pt=smoothstep(.60,.63,r1)*.24+smoothstep(.40,.375,r2)*-.10;k+=pt*mix(vec3(.30,.36,.33),vec3(.12,.18,.2),uGelap);
vec2 cv=vor(vec2(vD*1.5+.25*sin(uW*.8+vW.z),vW.z*1.05-uW*.55)+.35*r1);float jr=1.-smoothstep(.03,.085,cv.y-cv.x);k=mix(k,buih,jr*.11*smoothstep(-.02,.2,dl)*(1.-smoothstep(14.,38.,vZ)));
float gr=.055+.03*sin(uW*1.3+vW.z*1.7+nb*6.)+.03*vn(vW.xz*6.+uW*.4);float bu=1.-smoothstep(gr,gr+.012,dl);float g2=smoothstep(.02,.0,abs(dl-(.15+.05*sin(uW*.9+vW.z*.8+nb*5.)))-.012*vn(vW.xz*5.));k=mix(k,buih,max(bu*.92,g2*.6));
vec2 sp=floor(vec2(vD*6.,vW.z*9.-uW*2.2));float kl=step(.972,h21(sp+floor(uW*3.+h21(sp)*7.)*.13))*smoothstep(.1,.4,r2);k+=kl*buih*mix(.5,.4,uGelap);
for(int i=0;i<${API_MAKS};i++){if(uP[i].z<=0.)continue;vec2 q=uP[i].xy;vec2 u=normalize(cameraPosition.xz-q);vec2 w=vW.xz-q;float l=dot(w,u),s=abs(dot(w,vec2(-u.y,u.x)));k+=uP[i].z*uA*exp(-s*.55)*exp(-length(w)*.085)*step(0.,l)*smoothstep(.42,.6,vn(vec2(s*2.2+q.x,l*1.5-uW*2.2))+.12*sin(uW*7.+q.x))*.8;}
float fg=1.-exp(-uTebal*uTebal*vZ*vZ);k=mix(k,uKabut,fg);gl_FragColor=vec4(k,smoothstep(-.03,.05,dl)*mix(.9,1.,smoothstep(.0,.3,dl)));
#include <colorspace_fragment>
}`,
    },
  });
  Object.assign(air.material.uniforms, milik, { uW: U.waktu, uGelap: U.gelap, uKabut: seragam.kabut, uTebal: seragam.tebal });
  air.material.transparent = true;
  air.rotation.x = -Math.PI / 2;
  air.position.y = TINGGI;
  air.renderOrder = 1;
  polos(air);
  const asli = air.getReflectionCamera.bind(air);
  air.getReflectionCamera = (kamera) => { const c = asli(kamera); c.layers.set(0); c.layers.enable(LAPIS_JAUH); return c; };
  // tingkat Sedang ke bawah hanya memantulkan benda besar; rumput dan semak tepi sungai nyaris tak terlihat di riaknya
  const pantulkan = air.onBeforeRender;
  let kecil = null;
  air.onBeforeRender = function pantulan(...a) {
    const sembunyi = kecil?.filter((o) => o.visible) ?? [];
    for (const o of sembunyi) o.visible = false;
    pantulkan.apply(this, a);
    for (const o of sembunyi) o.visible = true;
  };
  return {
    mesh: air,
    /** Daftar benda yang tidak ikut dipantulkan, atau null untuk memantulkan semuanya. */
    tanpaPantulan: (daftar) => { kecil = daftar; },
    aturResolusi: (k) => air.getRenderTarget().setSize(Math.round(1280 * k), Math.round(720 * k)),
    aturApi: (daftar) => milik.uP.value.forEach((v, i) => (daftar[i] ? v.set(...daftar[i]) : v.set(99, 99, 0))),
  };
}
