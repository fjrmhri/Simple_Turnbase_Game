import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as T from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { DATA } from '../tempur/data.js';
import { dunia } from '../adegan/dunia.js';
import { poseGiliran, titikLayar } from '../adegan/kamera/tata.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { daftarkan, kamera } from '../adegan/panggung.js';
import { daftarTombol, pilihan } from '../koreografi/pilihan.js';
import { useGudang } from '../gudang.js';
import { terangkan } from './keterangan.js';
import { TATA } from './tombolTata.js';
import { TombolAruna } from './TombolAruna.jsx';
import { TombolKhade } from './TombolKhade.jsx';
import { TombolMeer } from './TombolMeer.jsx';
import { TombolZabx } from './TombolZabx.jsx';

const GAYA = { aruna: ['bilah', TombolAruna], meer: ['bola', TombolMeer], khade: ['sinar', TombolKhade], zabx: ['plat', TombolZabx] };
// sedikit di depan titik pandang kamera: parallax tetap terasa, tetapi hanya beberapa piksel
const DALAM = 0.9;
const BESAR_SOROT = 1.04;

/**
 * Jembatan CSS3DRenderer dan portal React. Tombol berada di ruang 3D di samping tokoh yang aktif, tetapi letaknya
 * dihitung dari sudut kanan bawah layar, jadi jaraknya sama pada semua ukuran layar dan tidak pernah saling menutupi.
 */
export function Melayang() {
  const wadah = useRef(null);
  const [siap, setSiap] = useState(false);
  const [layarKe, setLayarKe] = useState(0);
  const benda = useMemo(() => {
    const adegan = new T.Scene();
    const buat = () => { const o = new CSS3DObject(document.createElement('div')); o.element.style.pointerEvents = 'none'; adegan.add(o); return o; };
    return { adegan, tombol: [0, 1, 2, 3].map(buat) };
  }, []);
  const giliran = useGudang((s) => s.tarung?.giliran);
  const tahap = useGudang((s) => s.tahap);
  const layar = useGudang((s) => s.layar);
  const sorot = useGudang((s) => s.sorot);
  const p = useGudang((s) => s.tarung);
  const tolak = useGudang((s) => s.tolak);
  const menu = useGudang((s) => s.menu);
  const teks = useGudang((s) => s.pengaturan.teks);
  const tampil = layar === 'tarung' && !!giliran && giliran !== 'naga' && tahap === 'pilihAksi';

  useEffect(() => {
    const r = new CSS3DRenderer();
    r.domElement.id = 'css3d';
    wadah.current.append(r.domElement);
    const ukur = () => { r.setSize(window.innerWidth, window.innerHeight); setLayarKe((x) => x + 1); };
    ukur();
    window.addEventListener('resize', ukur);
    const lepas = daftarkan(() => { if (wadah.current && !wadah.current.hidden) r.render(benda.adegan, kamera); }, 40);
    setSiap(true);
    return () => { lepas(); window.removeEventListener('resize', ukur); r.domElement.remove(); };
  }, [benda]);

  // letak dihitung dari pose kamera giliran tanpa parallax, jadi parallax menggesernya secara alami
  useEffect(() => {
    if (!tampil) return;
    const pose = poseGiliran(giliran);
    const [l, t] = [window.innerWidth, window.innerHeight];
    const r = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const k = new T.PerspectiveCamera();
    k.position.copy(pose.pos);
    k.lookAt(pose.tatap);
    benda.tombol.forEach((o, i) => {
      const g = TATA[giliran][i];
      const { piksel } = titikLayar(pose, l / t, t, 1 - (g.kanan * r) / l, 1 - (g.bawah * r) / t, DALAM * pose.pos.distanceTo(pose.tatap), o.position);
      o.quaternion.copy(k.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(...g.putar)));
      o.scale.setScalar(piksel * r * (i === sorot ? BESAR_SOROT : 1));
    });
  }, [tampil, giliran, sorot, benda, layarKe, teks]);

  const daftar = tampil ? daftarTombol(p) : [];
  const [kelas, Isi] = tampil ? GAYA[giliran] : ['', null];
  const warna = tampil ? dunia.tokoh[giliran].ciri.warna : '#fff';
  const kini = daftar[sorot];
  return (
    <div ref={wadah} className="melayang" hidden={!tampil}>
      {siap && daftar.map((t, i) => createPortal(
        <button
          key={`${giliran}${t.id}`}
          type="button"
          className={`p ${kelas}${sorot === i ? ' on' : ''}${t.alasan ? ' redup' : ''}${tolak?.i === i ? ' tolak' : ''}`}
          style={{ '--w': warna, '--i': i }}
          data-nomor={i + 1}
          aria-disabled={!!t.alasan}
          tabIndex={menu ? -1 : 0}
          onPointerEnter={() => { sutradara.parallax.s.atasTombol = true; pilihan.sorotTombol(i); }}
          onPointerLeave={() => { sutradara.parallax.s.atasTombol = false; }}
          onFocus={() => pilihan.sorotTombol(i)}
          onClick={(e) => { e.stopPropagation(); pilihan.pilih(i); }}
        >
          <Isi nomor={i + 1} terpilih={sorot === i} warna={warna} {...t} />
        </button>,
        benda.tombol[i].element, `t${i}`))}
      {kini && (
        <div className="keterangan" style={{ '--w': warna }}>
          <b>Giliran {DATA.tokoh[giliran].nama}</b>
          <span>{terangkan(giliran, kini.id)}</span>
        </div>
      )}
    </div>
  );
}
