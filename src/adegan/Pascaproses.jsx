import * as T from 'three';
import {
  BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, Effect, EffectAttribute, EffectComposer, EffectPass, GodRaysEffect,
  HueSaturationEffect, NormalPass, RenderPass, SSAOEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect,
} from 'postprocessing';
import { LAPIS_JAUH, LAPIS_POLOS, kamera, scene } from './panggung.js';
import { KUALITAS } from './kualitas.js';

const PANAS_MAKS = 6;

/** Udara bergetar di atas api. Titik panas diberi dalam ruang dunia lalu diproyeksikan ke layar. */
class GetarPanas extends Effect {
  constructor() {
    super('GetarPanas', /* glsl */`uniform vec4 uTitik[${PANAS_MAKS}];uniform float uJam;uniform float uNisbah;
void mainUv(inout vec2 uv){vec2 g=vec2(0.);for(int i=0;i<${PANAS_MAKS};i++){vec4 q=uTitik[i];if(q.w<=0.)continue;vec2 d=(uv-q.xy)*vec2(uNisbah,1.);d.y*=d.y>0.?.42:1.6;
float k=q.w*exp(-dot(d,d)/(q.z*q.z));g+=k*vec2(sin(uv.y*170.-uJam*11.+uv.x*37.)+.6*sin(uv.y*83.-uJam*7.),.5*sin(uv.x*120.+uJam*6.));}uv+=g*.0016;}`,
    { attributes: EffectAttribute.NONE, uniforms: new Map([['uTitik', new T.Uniform(Array.from({ length: PANAS_MAKS }, () => new T.Vector4()))], ['uJam', new T.Uniform(0)], ['uNisbah', new T.Uniform(1.6)]]) });
  }
}

const _v = new T.Vector3();

export function buatPasca(renderer) {
  const komposer = new EffectComposer(renderer, { frameBufferType: T.HalfFloatType, multisampling: 8 });
  const sumber = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: '#ffd98a', transparent: true, depthWrite: false, fog: false }));
  sumber.layers.set(5);
  scene.add(sumber);

  const normal = new NormalPass(scene, kamera);
  // garis tepi, partikel, dan air tidak ikut ke NormalPass
  const gambarNormal = normal.render.bind(normal);
  normal.render = (...a) => {
    kamera.layers.disable(LAPIS_POLOS);
    kamera.layers.disable(LAPIS_JAUH);
    gambarNormal(...a);
    kamera.layers.enable(LAPIS_POLOS);
    kamera.layers.enable(LAPIS_JAUH);
  };
  const ssao = new SSAOEffect(kamera, normal.texture, {
    samples: 16, rings: 7, radius: 0.045, intensity: 1.7, bias: 0.03, fade: 0.012, luminanceInfluence: 0.55, minRadiusScale: 0.25,
    worldDistanceThreshold: 48, worldDistanceFalloff: 14, worldProximityThreshold: 0.9, worldProximityFalloff: 0.5, color: new T.Color('#140c1c'), resolutionScale: 1,
  });
  const berkas = new GodRaysEffect(kamera, sumber, { samples: 60, density: 0.94, decay: 0.93, weight: 0.32, exposure: 0.42, clampMax: 0.9, resolutionScale: 0.5 });
  const fokus = new DepthOfFieldEffect(kamera, { focusDistance: 8, focusRange: 6, bokehScale: 2.2, resolutionScale: 0.6 });
  const panas = new GetarPanas();
  const bloom = new BloomEffect({ intensity: 0.7, luminanceThreshold: 0.88, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.72 });
  const kontras = new BrightnessContrastEffect({ brightness: 0.015, contrast: 0.13 });
  const jenuh = new HueSaturationEffect({ saturation: -0.04 });
  const vinyet = new VignetteEffect({ darkness: 0.52, offset: 0.28 });
  const lewat = {
    ssao: new EffectPass(kamera, ssao),
    berkas: new EffectPass(kamera, berkas),
    fokus: new EffectPass(kamera, fokus),
    panas: new EffectPass(kamera, panas),
    akhir: new EffectPass(kamera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), kontras, jenuh, vinyet),
  };
  komposer.addPass(new RenderPass(scene, kamera));
  komposer.addPass(normal);
  for (const p of Object.values(lewat)) komposer.addPass(p);
  lewat.berkas.enabled = lewat.fokus.enabled = lewat.panas.enabled = false;

  let mutu = KUALITAS.megah;
  const isi = {
    komposer,
    /** Setelan per bidikan; semua efek opsional kembali mati bila tidak disebut. */
    atur({ berkas: b = null, fokus: f = null, panas: p = [], terang = 0.015, kontras: k = 0.13, jenuh: j = -0.04, bloom: bl = 0.7, vinyet: v = 0.52 } = {}) {
      lewat.berkas.enabled = !!b && mutu.efek;
      if (b) {
        sumber.position.set(...b.di);
        sumber.scale.setScalar(b.besar ?? 1);
        sumber.material.color.set(b.warna ?? '#ffd98a');
        berkas.godRaysMaterial.uniforms.exposure.value = b.kuat ?? 0.42;
      }
      lewat.fokus.enabled = !!f && mutu.efek;
      if (f) {
        fokus.cocMaterial.focusDistance = f.jarak;
        fokus.cocMaterial.focusRange = f.lebar;
        fokus.bokehScale = f.kabur ?? 2.2;
      }
      lewat.panas.enabled = p.length > 0 && mutu.efek;
      isi.titikPanas = p;
      kontras.brightness = terang;
      kontras.contrast = k;
      jenuh.saturation = j;
      bloom.intensity = bl;
      vinyet.darkness = v;
    },
    titikPanas: [],
    mutu(nama) {
      mutu = KUALITAS[nama];
      komposer.multisampling = mutu.msaa;
      ssao.resolution.scale = mutu.ssao;
      ssao.depthDownsamplingPass.setResolutionScale?.(mutu.ssao);
    },
    ukur(l, t) {
      komposer.setSize(l, t);
      panas.uniforms.get('uNisbah').value = l / t;
    },
    gambar(jam, dt) {
      if (lewat.panas.enabled) {
        const u = panas.uniforms.get('uTitik').value;
        u.forEach((v, i) => {
          const q = isi.titikPanas[i];
          v.w = 0;
          if (!q) return;
          _v.set(q[0], q[1], q[2]);
          const jarak = _v.distanceTo(kamera.position);
          _v.project(kamera);
          if (_v.z < 1) v.set(_v.x * 0.5 + 0.5, _v.y * 0.5 + 0.5, (q[3] ?? 3) / jarak, q[4] ?? 1);
        });
        panas.uniforms.get('uJam').value = jam;
      }
      renderer.info.reset();
      komposer.render(dt);
    },
    buang() { komposer.dispose(); },
  };
  renderer.info.autoReset = false;
  return isi;
}
