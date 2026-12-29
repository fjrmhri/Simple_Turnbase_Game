import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { polos, tekstur, toon } from '../bahan.js';
import { seragam } from '../palet.js';
import { W, halus } from './dasar.js';

/** Awan padat low-poly yang hanyut pelan. Mengembalikan fungsi gerak. */
export function awanPadat(induk, acak, n, [y0, y1], [z0, z1], atas, bawah, skala = 1, hindari = null) {
  const g0 = new T.IcosahedronGeometry(1, 3);
  const bahan = toon({ vertexColors: true, fog: false, rim: 0.35, kunci: 'awan' });
  const daftar = [];
  for (let v = 0; v < n; v += 1) {
    const gs = [];
    const L = acak.antara(3, 5.4);
    const k = 13;
    for (let j = 0; j < k; j += 1) {
      const u = (j / (k - 1)) * 2 - 1;
      const g = g0.clone();
      const r = acak.antara(0.75, 1.25) * (1.25 - 0.75 * Math.abs(u)) * 1.25;
      const x = u * L + acak.antara(-0.3, 0.3);
      const y = acak.antara(0, 0.9) * (1 - Math.abs(u));
      const z = acak.antara(-0.9, 0.9);
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i += 1) {
        const px = a.getX(i);
        const py = a.getY(i);
        const pz = a.getZ(i);
        const q = 1 + 0.07 * Math.sin(px * 4.3 + j) * Math.sin(py * 5.1) * Math.cos(pz * 4.7 + j);
        a.setXYZ(i, x + px * r * q * 1.15, Math.max(-0.35, y + py * r * q), z + pz * r * q);
      }
      g.deleteAttribute('uv');
      g.computeVertexNormals();
      gs.push(g);
    }
    const m = mergeGeometries(gs);
    const a = m.attributes.position;
    const c = [];
    for (let i = 0; i < a.count; i += 1) {
      const w = W(bawah).lerp(W(atas), halus(a.getY(i), -0.3, 1.1));
      c.push(w.r, w.g, w.b);
    }
    m.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const G = new T.Mesh(m, bahan);
    const z = acak.antara(z0, z1);
    const y = acak.antara(y0, y1);
    let x = (((v + 0.5) / n) * 2 - 1 + acak.antara(-0.12, 0.12)) * -z * 1.1;
    if (hindari !== null && Math.abs(x / -z - hindari) < 0.22) x += (x / -z > hindari ? 0.27 : -0.27) * -z;
    G.scale.setScalar(acak.antara(0.7, 1.4) * skala * (-z / 60));
    G.frustumCulled = false;
    induk.add(G);
    daftar.push({ G, x, y, z });
  }
  return (t) => { for (const { G, x, y, z } of daftar) G.position.set(x + t * 0.32 * (-z / 60), y, z); };
}

let gumpal = null;
export function teksturGumpal(acak) {
  gumpal ??= tekstur(256, 256, (g) => {
    for (let i = 0; i < 60; i += 1) {
      const a = acak() * 6.28;
      const d = acak() ** 0.7 * 70;
      const x = 128 + Math.cos(a) * d * 1.2;
      const y = 140 + Math.sin(a) * d * 0.45;
      const r = acak.antara(16, 44);
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(255,255,255,.3)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, 256, 256);
    }
  });
  return gumpal;
}

/**
 * Kabut dan awan tipis: papan yang selalu menghadap kamera, warnanya dibaca dari palet.
 * daftar: { x, y, z, l, t, op, a (0..1 dari warna `awan` ke `bawah`), k (terang), laju, lebarJalur, fase, denyut }
 */
export function papanKabut(acak, daftar, { warnaA = seragam.awan, warnaB = seragam.bawah } = {}) {
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  g.index = q.index;
  g.attributes.position = q.attributes.position;
  g.attributes.uv = q.attributes.uv;
  const isi = (n, f) => g.setAttribute(n[0], new T.InstancedBufferAttribute(new Float32Array(daftar.flatMap(f)), n[1]));
  isi(['aP', 3], (d) => [d.x, d.y, d.z]);
  isi(['aU', 4], (d) => [d.l, d.t, d.op, d.fase ?? acak() * 6]);
  isi(['aW', 4], (d) => [d.a ?? 0, d.k ?? 1, d.laju ?? 0, d.lebarJalur ?? 0]);
  isi(['aD', 1], (d) => [d.denyut ?? 0]);
  g.instanceCount = daftar.length;
  const bahan = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uW: { value: 0 }, uTx: { value: teksturGumpal(acak) }, uA: warnaA, uB: warnaB, uRedup: { value: 1 } },
    vertexShader: `attribute vec3 aP;attribute vec4 aU,aW;attribute float aD;uniform float uW;varying vec2 vU;varying vec3 vI;
void main(){vU=uv;vI=vec3(aW.x,aW.y,aU.z);vec3 p=aP;p.x+=aW.w>0.?mod(uW*aW.z+aW.w*.5+aP.x,aW.w)-aW.w*.5-aP.x:uW*aW.z;
float s=1.+aD*sin(uW*1.1+aU.w);vec4 e=viewMatrix*modelMatrix*vec4(p,1.);e.xy+=position.xy*aU.xy*s;gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform sampler2D uTx;uniform vec3 uA,uB;uniform float uRedup;varying vec2 vU;varying vec3 vI;
void main(){vec4 t=texture2D(uTx,vU);gl_FragColor=vec4(t.rgb*mix(uA,uB,vI.x)*vI.y,t.a*vI.z*uRedup);
#include <colorspace_fragment>
}`,
  });
  const m = polos(new T.Mesh(g, bahan));
  m.name = 'awan';
  m.frustumCulled = false;
  return { mesh: m, tik: (t) => { bahan.uniforms.uW.value = t; }, redup: bahan.uniforms.uRedup };
}

/** Lautan awan di sekeliling puncak: lima lembar bertingkat yang bergeser dan gumpalan di atasnya. */
export function lautanAwan(induk, acak) {
  const tx = tekstur(512, 512, (g) => {
    for (let i = 0; i < 420; i += 1) {
      const x = acak() * 512;
      const y = acak() * 512;
      const r = acak.antara(16, 62);
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(255,255,255,.17)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    }
  }, { ulang: true });
  const lembar = [];
  for (let i = 0; i < 5; i += 1) {
    const u = { uTx: { value: tx }, uA: seragam.awan, uK: { value: 0.5 + 0.14 * i }, uG: { value: new T.Vector3(3 + i, acak(), acak()) } };
    const m = new T.Mesh(new T.PlaneGeometry(320, 320), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: u,
      vertexShader: 'varying vec2 vU;uniform vec3 uG;void main(){vU=uv*uG.x+uG.yz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D uTx;uniform vec3 uA;uniform float uK;varying vec2 vU;void main(){vec4 t=texture2D(uTx,vU);gl_FragColor=vec4(t.rgb*uA*uK,t.a);\n#include <colorspace_fragment>\n}',
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = -6.5 + i * 1.05;
    polos(m);
    induk.add(m);
    m.name = 'awan';
    lembar.push({ u, x: u.uG.value.y, laju: 0.0011 * (i + 1) });
  }
  const d = [];
  for (let i = 0; i < 90; i += 1) {
    const a = acak.antara(-1.5, 1.5);
    const j = acak.antara(17, 70);
    const k = acak.antara(12, 26) * (0.6 + j / 70);
    d.push({ x: Math.sin(a) * j, y: acak.antara(-5.5, -1.6) + j * 0.02, z: -Math.cos(a) * j, l: k, t: k * 0.55, op: acak.antara(0.35, 0.7), a: acak() * 0.6, k: acak.antara(0.6, 1), laju: acak.antara(0.02, 0.12), denyut: 0.05 });
  }
  const gumpalan = papanKabut(acak, d);
  induk.add(gumpalan.mesh);
  return (t) => {
    for (const l of lembar) l.u.uG.value.y = l.x + t * l.laju;
    gumpalan.tik(t % 90);
  };
}
