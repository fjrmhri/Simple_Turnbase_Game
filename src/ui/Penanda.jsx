import { useEffect, useRef } from 'react';
import * as T from 'three';
import { DATA } from '../tempur/data.js';
import { dunia } from '../adegan/dunia.js';
import { daftarkan, kamera } from '../adegan/panggung.js';
import { pilihan } from '../koreografi/pilihan.js';
import { titikBagian } from '../koreografi/jurus.js';
import { useGudang } from '../gudang.js';
import { Bidik } from './ikon.jsx';

const BAGIAN = ['kepala', 'sayap', 'cakar', 'ekor'];
const ATAS_DAHI = new T.Vector3(-2.7, 1.5, 0);
const GESER_CAKAR = new T.Vector3(-1.5, 0.3, 0);
const GESER_INTI = new T.Vector3(2.3, -0.9, 0.6);
const _v = new T.Vector3();

/** Ruang aman penanda: di luar kartu tim, tombol aksi, dan bilah naga (satuan rem). */
const AMAN = { kiri: 20.5, kanan: 35, atas: 9.6, bawah: 5.5 };

/** Saat memilih aksi hanya bagian yang lemah terhadap tokoh ini yang ditandai; saat memilih sasaran semuanya. */
export function Penanda() {
  const akar = useRef(null);
  const p = useGudang((s) => s.tarung);
  const tahap = useGudang((s) => s.tahap);
  const layar = useGudang((s) => s.layar);
  const pilih = useGudang((s) => s.pilihan);
  const memilih = tahap === 'pilihSasaran';
  const tampil = layar === 'tarung' && p && p.giliran !== 'naga' && (tahap === 'pilihAksi' || memilih);
  const rekan = memilih && pilih?.jenis === 'rekan';

  useEffect(() => {
    if (!tampil) return undefined;
    // diletakkan langsung pada elemen setiap bingkai; penanda yang berdekatan saling mendorong
    return daftarkan(() => {
      const [l, t] = [window.innerWidth, window.innerHeight];
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const d = [...(akar.current?.children ?? [])].map((el) => {
        const n = el.dataset.letak;
        if (dunia.tokoh[n]) dunia.tokoh[n].titikTulang('head', _v).add(new T.Vector3(0, 1.15, 0)); else titikBagian(n, _v);
        // penanda kepala berada di samping dahi supaya mata dan mulut naga tetap terlihat
        if (n === 'kepala') _v.copy(dunia.naga.titik('dahi')).add(ATAS_DAHI);
        else if (n === 'cakar') dunia.naga.titik('betisdki', _v).add(GESER_CAKAR);
        else if (n === 'inti') dunia.naga.titik('p7', _v).add(GESER_INTI);
        _v.project(kamera);
        const w = el.offsetWidth / 2;
        const h = el.offsetHeight / 2;
        return { el, w, h, x: T.MathUtils.clamp((_v.x * 0.5 + 0.5) * l, w + AMAN.kiri * rem, l - w - AMAN.kanan * rem), y: T.MathUtils.clamp((-_v.y * 0.5 + 0.5) * t, AMAN.atas * rem + h, t - h - AMAN.bawah * rem) };
      });
      for (let n = 0; n < 6; n += 1) {
        for (let i = 0; i < d.length; i += 1) {
          for (let j = i + 1; j < d.length; j += 1) {
            const [a, b] = [d[i], d[j]];
            const dx = a.w + b.w + 10 - Math.abs(a.x - b.x);
            const dy = a.h + b.h + 8 - Math.abs(a.y - b.y);
            if (dx > 0 && dy > 0) { const s = a.y <= b.y ? 1 : -1; a.y -= (s * dy) / 2; b.y += (s * dy) / 2; }
          }
        }
      }
      for (const q of d) q.el.style.transform = `translate(${q.x - q.w}px,${q.y - q.h}px)`;
    }, 41);
  }, [tampil, memilih, rekan, p]);

  if (!tampil) return null;
  const tokoh = DATA.tokoh[p.giliran];
  const warna = dunia.tokoh[p.giliran].ciri.warna;
  const lemah = BAGIAN.find((b) => p.naga.bagian[b] > 0 && DATA.bagian[b].elemen === tokoh.elemen);
  if (!memilih) {
    if (!lemah) return null;
    return <div ref={akar} className="penanda-wadah"><div data-letak={lemah} className="tanda lemah" style={{ '--w': warna }}><Bidik warna={warna} /><span className="papan">Lemah: {DATA.bagian[lemah].nama}</span></div></div>;
  }
  return (
    <div ref={akar} className="penanda-wadah memilih">
      {pilih.daftar.map((x) => {
        const on = pilih.sorot === x;
        return (
          <button
            type="button" key={x} data-letak={x} tabIndex={-1} className={`tanda${on ? ' on' : ''}${x === lemah ? ' lemah' : ''}`} style={{ '--w': rekan ? dunia.tokoh[x].ciri.warna : warna }}
            onPointerEnter={() => pilihan.sorotSasaran(x)} onClick={(e) => { e.stopPropagation(); pilihan.pastikan(x); }}
          >
            {on && !rekan && <Bidik warna={warna} />}
            <span className="papan">{rekan ? DATA.tokoh[x].nama : x === 'inti' ? 'Badan' : DATA.bagian[x].nama}</span>
          </button>
        );
      })}
    </div>
  );
}
