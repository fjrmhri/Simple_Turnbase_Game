import * as T from 'three';
import { LAPIS_POLOS, csm } from './panggung.js';

export const U = {
  waktu: { value: 0 },
  tepi: { value: new T.Color('#a8dbe6') },
  kuatTepi: { value: 1 },
  nyala: { value: new T.Color('#ff8a2e') },
  gelap: { value: 0 },
  corak: { value: new T.Color('#ffffff') },
  siluet: { value: 0 },
  terangKain: { value: 0 },
  warnaSiluet: { value: new T.Color('#0a0610') },
  hembus: { value: new T.Vector4(0, 0, 1, 0) },
};

export const warna = (c, kali = 1) => new T.Color(c).multiplyScalar(kali);

const gradasi = new T.DataTexture(new Uint8Array([62, 62, 62, 255, 120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 4, 1);
gradasi.minFilter = gradasi.magFilter = T.NearestFilter;
gradasi.needsUpdate = true;

export const NOISE = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.17;}
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=vec2(h21(n+g),h21(n+g+31.7));o=.5+.42*sin(6.28*o);vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}
`;

// malam di koto: warna vertex siang digelapkan lewat satu uniform, bukan lewat geometri kedua
export const GLSL_GELAP = /* glsl */`
vec3 malam(vec3 c,float g){float l=dot(c,vec3(.3,.6,.1));vec3 m=mix(c,vec3(l),vec3(.5,.5,.45))*vec3(.44,.49,.55)+vec3(.008,.014,.022);return mix(c,m,g);}
`;

const sisipkan = (kode, tanda, baru) => {
  if (!kode.includes(tanda)) throw new Error(`Potongan shader tidak ditemukan: ${tanda}`);
  return kode.replace(tanda, baru);
};

/**
 * Bahan toon bersama. `kait` adalah daftar fungsi (shader) => void; setiap kait harus punya nama unik lewat `kunci`.
 */
export function toon({ kunci = '', rim = 0.55, datar = false, malamkan = false, kait = [], bersama = false, ...opsi } = {}) {
  const m = new T.MeshToonMaterial({ gradientMap: gradasi, ...opsi });
  csm.setupMaterial(m);
  const pasangCsm = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    pasangCsm.call(m, s, r);
    s.uniforms.uTepi = U.tepi;
    s.uniforms.uKuatTepi = U.kuatTepi;
    s.uniforms.uRim = { value: rim };
    s.uniforms.uGelap = U.gelap;
    s.uniforms.uCorak = U.corak;
    s.uniforms.uSiluet = U.siluet;
    s.uniforms.uWarnaSiluet = U.warnaSiluet;
    s.fragmentShader = `uniform vec3 uTepi,uCorak,uWarnaSiluet;uniform float uKuatTepi,uRim,uGelap,uSiluet;\n${GLSL_GELAP}${s.fragmentShader}`;
    if (datar) {
      s.fragmentShader = sisipkan(s.fragmentShader, '#include <normal_fragment_maps>',
        // bidang yang dilihat tepat dari sisinya menghasilkan silang nol; tanpa penjaga, pembagian nol itu menjadi NaN dan bloom menyebarkannya ke seluruh layar
        '#include <normal_fragment_maps>\nvec3 nBidang=cross(dFdx(vViewPosition),dFdy(vViewPosition));float pBidang=dot(nBidang,nBidang);normal=pBidang>1e-26?nBidang*inversesqrt(pBidang):normalize(vNormal);if(dot(normal,vViewPosition)<0.)normal=-normal;');
    }
    if (malamkan) {
      s.fragmentShader = sisipkan(s.fragmentShader, '#include <normal_fragment_begin>', 'diffuseColor.rgb=malam(diffuseColor.rgb,uGelap)*uCorak;\n#include <normal_fragment_begin>');
    }
    s.fragmentShader = sisipkan(s.fragmentShader, '#include <opaque_fragment>',
      // cahaya tepi dihitung dari normal halus; bila memakai normal bidang, satu poligon penuh ikut memucat
      `vec3 nTepi=normalize(vNormal);float rm=1.-abs(dot(normalize(vViewPosition),nTepi));outgoingLight+=mix(uTepi,uTepi*diffuseColor.rgb*3.2,.65)*uRim*uKuatTepi*.75*smoothstep(.66,.94,rm)*(.35+.65*smoothstep(-.3,.7,nTepi.y));
#include <opaque_fragment>`);
    for (const k of kait) k(s);
    s.fragmentShader = sisipkan(s.fragmentShader, '#include <opaque_fragment>', 'outgoingLight=clamp(mix(outgoingLight,uWarnaSiluet,uSiluet),vec3(0.),vec3(24.));\n#include <opaque_fragment>');
  };
  const kunciPenuh = `toon|${datar ? 1 : 0}|${malamkan ? 1 : 0}|${kunci}`;
  m.customProgramCacheKey = () => kunciPenuh;
  m.userData.bersama = bersama;
  return m;
}

// garis tepi cangkang terbalik; `atribut` memakai lebar per vertex dari aTebal
export function garis(lebar, { warna: w = '#07060f', atribut = false, kait = [], kunci = '' } = {}) {
  const m = new T.MeshBasicMaterial({ color: w, side: T.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLebar = { value: lebar };
    s.vertexShader = `uniform float uLebar;${atribut ? 'attribute float aTebal;' : ''}\n${sisipkan(s.vertexShader, '#include <begin_vertex>',
      `vec3 transformed=position+normal*uLebar${atribut ? '*aTebal' : ''};`)}`;
    for (const k of kait) k(s);
  };
  const kunciPenuh = `garis|${atribut ? 1 : 0}|${kunci}`;
  m.customProgramCacheKey = () => kunciPenuh;
  return m;
}
export const LEMBUT = '#15141f';

export const polos = (o) => { o.layers.set(LAPIS_POLOS); return o; };

export function buatGaris(geometri, bahan) {
  const m = new T.Mesh(geometri, bahan);
  return polos(m);
}

// kait goyangan daun: aG = kuat goyang per vertex, dibaca lewat instanceMatrix
export const GOYANG = /* glsl */`
#ifdef USE_INSTANCING
vec3 pusatG=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
#else
vec3 pusatG=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
#endif
float fz=pusatG.x*.37+pusatG.z*.23;float an=.6+.4*sin(uW*.7+fz);
transformed.x+=aG*(sin(uW*1.5+fz+position.y*.6)*.10*an+sin(uW*4.3+fz*3.+position.x*3.+position.z*2.)*.028);
transformed.z+=aG*(cos(uW*1.2+fz+position.y*.5)*.07*an+sin(uW*3.7+fz*2.+position.y*4.)*.022);
vec2 jauhH=pusatG.xz-uHembus.xy;float dekatH=uHembus.w*exp(-dot(jauhH,jauhH)/(uHembus.z*uHembus.z));
transformed.xz+=normalize(jauhH+vec2(.001))*dekatH*aG*(.35+.12*sin(uW*17.+fz*5.+position.y*3.));
`;
export const kaitVertex = (kode, atribut = 'attribute float aG;') => (s) => {
  s.uniforms.uW = U.waktu;
  s.uniforms.uHembus = U.hembus;
  s.vertexShader = `uniform float uW;uniform vec4 uHembus;${atribut}\n${sisipkan(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${kode}`)}`;
};
export const kaitFragmen = (kepala, ganti) => (s) => {
  s.uniforms.uW = U.waktu;
  s.fragmentShader = `${kepala}\n${s.fragmentShader}`;
  for (const [tanda, baru] of ganti) s.fragmentShader = sisipkan(s.fragmentShader, tanda, baru);
};
// daun memakai normal tersimpan apa adanya di kedua sisi supaya gumpalan terbaca bulat
export const kaitNormalTetap = (s) => {
  s.fragmentShader = sisipkan(s.fragmentShader, '#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
};
export { sisipkan };

export function tekstur(w, h, lukis, { ulang = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  lukis(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (ulang) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

let titikLembut = null;
export function teksturTitik() {
  titikLembut ??= tekstur(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.3, 'rgba(255,255,255,.8)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  return titikLembut;
}

let bataBersama = null;
export function teksturBata(acak) {
  bataBersama ??= tekstur(512, 512, (g) => {
    g.fillStyle = '#4a2a28';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 16; y += 1) {
      for (let x = -1; x < 9; x += 1) {
        const k = 0.72 + 0.28 * acak();
        g.fillStyle = `rgb(${230 * k},${215 * k},${205 * k})`;
        g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26);
      }
    }
  }, { ulang: true });
  bataBersama.repeat.set(4, 3);
  return bataBersama;
}
