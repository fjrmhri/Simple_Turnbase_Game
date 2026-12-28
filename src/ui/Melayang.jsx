import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as T from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { DATA } from '../tempur/data.js';
import { dunia } from '../adegan/dunia.js';
import { TEMPAT, poseGiliran } from '../adegan/kamera/tata.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { daftarkan, kamera } from '../adegan/panggung.js';
import { daftarTombol, pilihan } from '../koreografi/pilihan.js';
import { useGudang } from '../gudang.js';
import { Pucuk } from './ikon.jsx';
import { TATA_ARUNA, TombolAruna } from './TombolAruna.jsx';
import { TATA_KHADE, TombolKhade } from './TombolKhade.jsx';
import { TATA_MEER, TombolMeer } from './TombolMeer.jsx';
import { TATA_ZABX, TombolZabx } from './TombolZabx.jsx';

const GAYA = { aruna: ['bilah', TATA_ARUNA, TombolAruna], meer: ['bola', TATA_MEER, TombolMeer], khade: ['sinar', TATA_KHADE, TombolKhade], zabx: ['plat', TATA_ZABX, TombolZabx] };
const SKALA = 0.0037;
const SKALA_STAT = 0.0042;

/** Jembatan CSS3DRenderer dan portal React: tombol berada di ruang 3D di sekitar tokoh yang aktif. */
export function Melayang() {
  const wadah = useRef(null);
  const [siap, setSiap] = useState(false);
  const benda = useMemo(() => {
    const adegan = new T.Scene();
    const buat = () => { const o = new CSS3DObject(document.createElement('div')); o.element.style.pointerEvents = 'none'; adegan.add(o); return o; };
    return { adegan, tombol: [0, 1, 2, 3].map(buat), stat: buat() };
  }, []);
  const giliran = useGudang((s) => s.tarung?.giliran);
  const tahap = useGudang((s) => s.tahap);
  const layar = useGudang((s) => s.layar);
  const sorot = useGudang((s) => s.sorot);
  const p = useGudang((s) => s.tarung);
  const pilih = useGudang((s) => s.pilihan);
  const tolak = useGudang((s) => s.tolak);
  const menu = useGudang((s) => s.menu);
  const tampil = layar === 'tarung' && giliran && giliran !== 'naga' && (tahap === 'pilihAksi' || tahap === 'pilihSasaran');

  useEffect(() => {
    const r = new CSS3DRenderer();
    r.domElement.id = 'css3d';
    wadah.current.append(r.domElement);
    const ukur = () => r.setSize(window.innerWidth, window.innerHeight);
    ukur();
    window.addEventListener('resize', ukur);
    const lepas = daftarkan(() => { if (wadah.current && !wadah.current.hidden) r.render(benda.adegan, kamera); }, 40);
    setSiap(true);
    return () => { lepas(); window.removeEventListener('resize', ukur); r.domElement.remove(); };
  }, [benda]);

  // letak tombol dihitung dari pose kamera giliran tanpa parallax, jadi parallax menggesernya secara alami
  useEffect(() => {
    if (!tampil) return;
    const [, tata] = GAYA[giliran];
    const q = poseGiliran(giliran);
    const k = new T.PerspectiveCamera();
    k.position.copy(q.pos);
    k.lookAt(q.tatap);
    const kanan = new T.Vector3(1, 0, 0).applyQuaternion(k.quaternion);
    const maju = new T.Vector3(0, 0, -1).applyQuaternion(k.quaternion);
    const [x, z] = TEMPAT[giliran];
    const taruh = (o, a, b, c, putar, s) => {
      o.position.set(x, 0.02, z).addScaledVector(kanan, a).addScaledVector(maju, c);
      o.position.y += b;
      o.quaternion.copy(k.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(...putar)));
      o.scale.setScalar(s);
    };
    benda.tombol.forEach((o, i) => { const g = tata[i]; taruh(o, g.x, g.y, g.z[i === sorot ? 1 : 0], g.putar, SKALA); });
    taruh(benda.stat, -1.06, 1.19, 0.25, [0, 0.45, 0], SKALA_STAT);
  }, [tampil, giliran, sorot, benda]);

  const daftar = tampil ? daftarTombol(p) : [];
  const [kelas, , Isi] = tampil ? GAYA[giliran] : ['', null, null];
  const warna = tampil ? dunia.tokoh[giliran].ciri.warna : '#fff';
  const memilih = tahap === 'pilihSasaran';
  return (
    <div ref={wadah} className="melayang" hidden={!tampil}>
      {siap && tampil && daftar.map((t, i) => {
        const terpilih = memilih ? pilih?.aksi === t.id : sorot === i;
        return createPortal(
          <button
            key={`${giliran}${t.id}`}
            type="button"
            className={`p ${kelas}${terpilih ? ' on' : ''}${t.alasan ? ' redup' : ''}${memilih && !terpilih ? ' surut' : ''}${tolak?.i === i ? ' tolak' : ''}`}
            style={{ '--w': warna, '--i': i }}
            data-nomor={i + 1}
            aria-disabled={!!t.alasan}
            tabIndex={memilih || menu ? -1 : 0}
            onPointerEnter={() => { sutradara.parallax.s.atasTombol = true; pilihan.sorotTombol(i); }}
            onPointerLeave={() => { sutradara.parallax.s.atasTombol = false; }}
            onFocus={() => pilihan.sorotTombol(i)}
            onClick={(e) => { e.stopPropagation(); if (memilih) pilihan.batal(); else pilihan.pilih(i); }}
          >
            <Isi nomor={i + 1} terpilih={terpilih} warna={warna} {...t} />
          </button>,
          benda.tombol[i].element, `t${i}`);
      })}
      {siap && tampil && createPortal(<Stat id={giliran} t={p.tokoh[giliran]} warna={warna} />, benda.stat.element, 'stat')}
    </div>
  );
}

function Stat({ id, t, warna }) {
  const maks = DATA.tokoh[id].hp;
  return (
    <div className="stat" style={{ '--w': warna, '--p': `${(t.hp / maks) * 100}%` }}>
      {DATA.tokoh[id].nama}<span>{t.hp}/{maks}</span><i />
      <div><Pucuk jumlah={DATA.energiMaks} isi={t.energi} lebar={32} tinggi={26} warna={warna} kelas="tetap" /><em>Energi</em></div>
      {t.bungkam && <b className="bungkam">Bungkam: hanya serangan dasar</b>}
    </div>
  );
}
