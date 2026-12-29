import * as T from 'three';
import { LAPIS_PELAKU, berselang, kamera } from './panggung.js';
import { warnaDari } from './partikel.js';

// Jumlah lampu titik tetap supaya shader tidak dikompilasi ulang. Lampu pertama berbayang.
export function buatLampu(jumlah = 10) {
  const akar = new T.Group();
  const kolam = Array.from({ length: jumlah }, (_, i) => {
    const l = new T.PointLight('#ffffff', 0, 20, 1.6);
    if (i === 0) {
      l.castShadow = true;
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.camera.near = 0.35;
      l.shadow.bias = -0.004;
      l.shadow.normalBias = 0.06;
      l.shadow.radius = 2;
    }
    akar.add(l);
    return l;
  });
  let minta = [];
  let pakaiLampu = jumlah;
  let selangApi = 1;
  return {
    akar,
    /** Tingkat kualitas menentukan banyaknya lampu dan bayangan lampu api. Shader dikompilasi ulang hanya bila jumlahnya berubah. */
    atur({ lampu, api }) {
      pakaiLampu = lampu;
      kolam.forEach((l, i) => { l.visible = i < lampu; });
      const { shadow } = kolam[0];
      kolam[0].castShadow = !!api;
      if (!api) { shadow.map?.dispose(); shadow.map = null; return; }
      selangApi = api.selang;
      shadow.camera.layers.set(api.pelaku ? LAPIS_PELAKU : 0);
      if (shadow.mapSize.width !== api.peta) { shadow.mapSize.set(api.peta, api.peta); shadow.map?.dispose(); shadow.map = null; }
    },
    mulai() { minta = []; },
    /** `utama` meminta slot berbayang */
    tambah(x, y, z, warna, kuat, jangkau = 18, luruh = 1.6, utama = false) {
      if (kuat <= 0.02) return;
      const jarak = Math.hypot(x - kamera.position.x, y - kamera.position.y, z - kamera.position.z);
      minta.push({ x, y, z, warna, kuat, jangkau, luruh, nilai: kuat / (12 + jarak * 0.6) + (utama ? 1e3 : 0), utama });
    },
    selesai() {
      minta.sort((a, b) => b.nilai - a.nilai);
      const pakai = minta.slice(0, pakaiLampu);
      const adaUtama = pakai[0]?.utama;
      kolam.forEach((l, i) => {
        const m = pakai[adaUtama ? i : i - 1];
        if (!m) { l.intensity = 0; l.distance = 1e-3; if (i === 0) l.shadow.autoUpdate = l.shadow.needsUpdate = false; return; }
        l.position.set(m.x, m.y, m.z);
        l.color.copy(warnaDari(m.warna));
        l.intensity = m.kuat;
        l.distance = m.jangkau;
        l.decay = m.luruh;
        if (i === 0) berselang(l.shadow, selangApi, 1);
      });
    },
  };
}
