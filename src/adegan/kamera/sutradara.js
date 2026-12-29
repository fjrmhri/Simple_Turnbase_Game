import * as T from 'three';
import { daftarkan, kamera } from '../panggung.js';
import { jam } from '../putaran.js';
import { gudang } from '../../gudang.js';
import { KEKUATAN } from '../../pengaturan.js';
import { parameter } from '../../parameter.js';
import { MAKS_X, MAKS_Y, buatParallax } from './parallax.js';

const { lerp } = T.MathUtils;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const lunak = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const ns = (t, k = 0) => (Math.sin(t * 1.7 + k) + Math.sin(t * 2.9 + k * 2.3) * 0.6 + Math.sin(t * 5.3 + k * 3.1) * 0.3) / 1.9;
const NISBAH_CERITA = 16 / 9;

/**
 * Semua pose dan perpindahan kamera lewat sini. Cerita menulis pose setiap frame dengan `tulis`;
 * pertarungan memberi tujuan dengan `pindah` dan kamera meluncur lewat lengkung di belakang tim.
 */
function buatSutradara() {
  const kini = { pos: V(0, 3, 14), tatap: V(0, 3, 0), fov: 46, guling: 0 };
  const dari = { pos: V(), tatap: V(), fov: 46, guling: 0 };
  let tujuan = null;
  let geser = null; // { t, lama, lengkung }
  const parallax = buatParallax();
  const guncang = { v: 0, hentak: 0, dorong: 0 };
  const isi = {
    kini, parallax, guncang, goyang: 1, lebar: false, condong: V(), condongKini: V(),
    salin: (p) => ({ pos: p.pos.clone(), tatap: p.tatap.clone(), fov: p.fov, guling: p.guling ?? 0 }),
    /** Menulis pose langsung (cerita, judul). [x,y,z, tx,ty,tz, fov] */
    tulis(k, guling = 0) {
      kini.pos.set(k[0], k[1], k[2]);
      kini.tatap.set(k[3], k[4], k[5]);
      kini.fov = k[6];
      kini.guling = guling;
      tujuan = null;
      geser = null;
    },
    /** Meluncur ke pose baru. lengkung = titik yang dihindari kamera supaya tidak menembus tokoh. */
    pindah(p, lama = 0.4, { lengkung = null } = {}) {
      const q = isi.salin(p);
      if (lama <= 0) { Object.assign(kini, { fov: q.fov, guling: q.guling }); kini.pos.copy(q.pos); kini.tatap.copy(q.tatap); tujuan = q; geser = null; return; }
      dari.pos.copy(kini.pos); dari.tatap.copy(kini.tatap); dari.fov = kini.fov; dari.guling = kini.guling;
      tujuan = q;
      geser = { t: 0, lama, lengkung };
    },
    bergerak: () => geser !== null,
    /** Mengikuti titik yang bergerak saat serangan tokoh. */
    ikuti(f) { isi.pengikut = f; },
    hentak(v) { guncang.hentak = Math.max(guncang.hentak, v); },
    /** Dorongan singkat: sudut pandang menyempit beberapa derajat lalu kembali. */
    dorong(v) { guncang.dorong = Math.max(guncang.dorong, v); },
    tenangkan() { guncang.hentak = 0; guncang.v = 0; guncang.dorong = 0; },
    pengikut: null,
  };

  const _k = V();
  const _a = V();
  daftarkan((_, dt) => {
    const { pengaturan } = gudang();
    const t = jam.lingkungan;
    if (geser) {
      geser.t += dt;
      const u = lunak(geser.t / geser.lama);
      kini.pos.lerpVectors(dari.pos, tujuan.pos, u);
      kini.tatap.lerpVectors(dari.tatap, tujuan.tatap, u);
      if (geser.lengkung) kini.pos.addScaledVector(geser.lengkung, Math.sin(Math.PI * u));
      kini.fov = lerp(dari.fov, tujuan.fov, u);
      kini.guling = lerp(dari.guling, tujuan.guling, u);
      if (geser.t >= geser.lama) geser = null;
    }
    isi.condongKini.lerp(isi.condong, 1 - Math.exp(-7 * dt));
    const p = parallax.langkah(dt, pengaturan);
    const kuatGuncang = KEKUATAN[pengaturan.guncangan];
    guncang.hentak *= Math.exp(-dt * 7);
    guncang.dorong *= Math.exp(-dt * 9);
    const g = (guncang.v + guncang.hentak) * kuatGuncang;
    const y = isi.goyang * (pengaturan.guncangan === 'mati' && isi.lebar ? 0 : 1);
    kamera.position.copy(kini.pos);
    _k.copy(kini.tatap).add(isi.condongKini);
    if (isi.pengikut) isi.pengikut(kamera.position, _k, dt);
    if (isi.lebar) {
      kamera.position.x += y * 0.03 * ns(t * 0.8, 1);
      kamera.position.y += y * 0.025 * ns(t * 0.9, 5);
      _k.x += y * 0.03 * ns(t * 0.7, 8);
    } else {
      // ayunan halus saat mouse diam: 0,03 satuan dengan periode 6 detik
      const tenang = Math.min(1, p.diam / 1.5) * p.kuatKini * y;
      kamera.position.x += 0.03 * tenang * Math.sin((t * Math.PI * 2) / 6);
      kamera.position.y += 0.015 * tenang * Math.sin((t * Math.PI * 2) / 6 + 1.3);
    }
    kamera.position.x += g * ns(t * 17, 2);
    kamera.position.y += g * ns(t * 19, 7);
    kamera.up.set(0, 1, 0);
    kamera.lookAt(_a.set(_k.x + g * 0.6 * ns(t * 15, 4), _k.y + g * 0.6 * ns(t * 16, 3), _k.z));
    if (p.x || p.y) {
      // 35% pergeseran dibiarkan sebagai geseran murni
      const q = kamera.quaternion.clone();
      kamera.translateX(p.x * MAKS_X);
      kamera.translateY(-p.y * MAKS_Y);
      kamera.lookAt(_a);
      kamera.quaternion.slerp(q, 0.35);
    }
    kamera.rotateZ(kini.guling + (isi.lebar ? y * 0.006 * ns(t * 0.6, 6) : 0) + g * 0.12 * ns(t * 14, 9));
    let fov = kini.fov - guncang.dorong * kuatGuncang;
    if (isi.lebar && kamera.aspect < NISBAH_CERITA) fov = T.MathUtils.radToDeg(2 * Math.atan((Math.tan(T.MathUtils.degToRad(fov / 2)) * NISBAH_CERITA) / kamera.aspect));
    if (parameter.kamera) {
      const [a, b, c, d, e, f, z] = parameter.kamera;
      kamera.position.set(a, b, c);
      kamera.lookAt(d, e, f);
      fov = z ?? fov;
    }
    if (Math.abs(kamera.fov - fov) > 1e-4) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
    kamera.updateMatrixWorld();
  }, 30);
  return isi;
}
export const sutradara = buatSutradara();
