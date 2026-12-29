import * as T from 'three';
import { U, polos } from './bahan.js';
import { seragam } from './palet.js';
import { URUT } from './panggung.js';
import { pengacak } from './alam/dasar.js';

const KUBAH = {
  vertex: 'varying vec3 p;void main(){p=normalize(position);vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;gl_Position.z=gl_Position.w;}', // di bidang terjauh, jadi bisa digambar paling akhir
  fragmen: /* glsl */`uniform vec3 a,b,c;uniform float uBintang,uW,uMerah;varying vec3 p;
float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){float y=p.y;vec3 k=mix(c,b,smoothstep(-.06,.2,y));k=mix(k,a,smoothstep(.14,.62,y));
vec3 g=floor(p*150.);float r=h(g);float s=step(.9972,r)*smoothstep(.12,.5,y);vec3 f=fract(p*150.)-.5;
k+=uBintang*s*smoothstep(.35,.0,length(f))*vec3(1.3)*(.72+.28*sin(uW*(1.5+r*900.-floor(r*900.))+r*4000.));
k=mix(k,k*vec3(1.5,.55,.45)+vec3(.10,.01,.0),uMerah);gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}`,
};

/** Kubah langit, bintang, bulan berkawah beserta halonya, dan matahari untuk fajar. */
export function buatLangit() {
  const acak = pengacak(7);
  const akar = new T.Group();
  const u = { a: seragam.atas, b: seragam.tengah, c: seragam.bawah, uBintang: seragam.bintang, uW: U.waktu, uMerah: { value: 0 } };
  const kubah = new T.Mesh(new T.SphereGeometry(190, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: KUBAH.vertex, fragmentShader: KUBAH.fragmen }));
  kubah.renderOrder = URUT.langit;
  kubah.frustumCulled = false;
  akar.add(polos(kubah));

  const kawah = Array.from({ length: 26 }, () => new T.Vector4(acak.antara(0.12, 0.88), acak.antara(0.12, 0.88), acak.antara(0.023, 0.125), acak.antara(0.05, 0.13)));
  const bulan = new T.Mesh(new T.CircleGeometry(17, 72), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uA: seragam.bulan, uB: seragam.tengah, uK: { value: kawah } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uA,uB;uniform vec4 uK[26];varying vec2 u;void main(){vec3 k=uA;for(int i=0;i<26;i++){float d=length(u-uK[i].xy);k=mix(k,uB,uK[i].w*(1.-smoothstep(uK[i].z-.003,uK[i].z+.003,d)));}
float r=length(u-.5)*2.;gl_FragColor=vec4(k,1.-smoothstep(.985,1.,r));
#include <colorspace_fragment>
}`,
  }));
  bulan.position.set(16, 31, -110);
  bulan.renderOrder = -7;
  const halo = new T.Mesh(new T.PlaneGeometry(88, 88), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uA: seragam.bulan, uB: seragam.tepi, uK: { value: 0.55 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uA,uB;uniform float uK;varying vec2 u;void main(){float r=length(u-.5)*2.;float a=1.-smoothstep(.156,.45,r),b=.4*(1.-smoothstep(.35,1.,r));gl_FragColor=vec4(mix(uB,uA,a)*max(a,b)*uK,1.);\n#include <colorspace_fragment>\n}',
  }));
  halo.position.set(16, 31, -112);
  halo.renderOrder = -8;
  akar.add(polos(halo), polos(bulan));

  const matahari = new T.Mesh(new T.CircleGeometry(5.2, 48), new T.MeshBasicMaterial({ color: new T.Color('#ffd9a0').multiplyScalar(1.5), fog: false, transparent: true, depthWrite: false }));
  matahari.renderOrder = -7;
  matahari.visible = false;
  akar.add(polos(matahari));

  return {
    akar, bulan, halo, matahari, merah: u.uMerah,
    atur({ bulan: b = true, posisi = [16, 31, -110], ukuran = 1, matahari: m = null } = {}) {
      bulan.visible = halo.visible = b;
      bulan.position.set(...posisi);
      halo.position.set(posisi[0], posisi[1], posisi[2] - 2);
      bulan.scale.setScalar(ukuran);
      halo.scale.setScalar(ukuran);
      matahari.visible = !!m;
      if (m) matahari.position.set(...m);
    },
  };
}
