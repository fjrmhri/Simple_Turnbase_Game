import { useCallback } from 'react';
import { Adegan } from './adegan/Adegan.jsx';
import { bangunArena } from './adegan/arena.js';
import { buatLangit } from './adegan/langit.js';
import { terapkanPalet } from './adegan/palet.js';
import { daftarkan, kamera, scene } from './adegan/panggung.js';
import { bingkai, jam, lampu, partikel, pasca } from './adegan/putaran.js';
import { parameter } from './parameter.js';

const q = new URLSearchParams(location.search);
export function Aplikasi() {
  const siap = useCallback(() => {
    console.time('arena');
    const langit = buatLangit();
    scene.add(langit.akar);
    const arena = bangunArena();
    scene.add(arena.akar);
    console.timeEnd('arena');
    const siang = q.get('mode') === 'upacara';
    terapkanPalet(siang ? 'siang' : `fase${parameter.fase ?? 1}`, undefined, 0, siang ? { tanah: '#6b7a64' } : {});
    langit.atur({ bulan: !siang });
    arena.atur({ mode: siang ? 'upacara' : 'tarung', suluh: siang ? 1 : 0 });
    arena.warnaiBukit(siang);
    arena.motif.uRetak.value = ((parameter.fase ?? 1) - 1) / 2;
    partikel.bara.atur({ jumlah: siang ? 0 : 1200 });
    if (siang) pasca.atur({ terang: -0.035, kontras: 0.07, jenuh: -0.12, berkas: { di: [0, 3.4, -1.2], besar: 0.8 } });
    daftarkan((_t) => arena.tik(jam.lingkungan, partikel, lampu), 20);
    const [x, y, z, a, b, c, f] = parameter.kamera ?? [-3.7, 2.35, 13.2, 0.1, 4.15, -1.2, 43];
    kamera.position.set(x, y, z);
    kamera.lookAt(a, b, c);
    kamera.fov = f;
    kamera.updateProjectionMatrix();
    bingkai(0.03, true);
    window.INFO = JSON.stringify(window.__gl?.info?.render ?? {});
    window.SIAP = 1;
  }, []);
  return <Adegan onSiap={siap} dpr={1} />;
}
