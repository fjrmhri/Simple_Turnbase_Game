import { useEffect, useRef } from 'react';
import * as T from 'three';
import { DATA } from '../tempur/data.js';
import { dunia } from '../adegan/dunia.js';
import { daftarkan, kamera } from '../adegan/panggung.js';
import { pilihan } from '../koreografi/pilihan.js';
import { titikBagian } from '../koreografi/jurus.js';
import { useGudang } from '../gudang.js';
import { Bidik, Segitiga } from './ikon.jsx';

const BAGIAN = ['kepala', 'sayap', 'cakar', 'ekor'];
const ATAS_DAHI = new T.Vector3(0, 2.1, 0);
const _v = new T.Vector3();

/** Penanda bagian naga dan rekan yang mengikuti letaknya di layar. */
export function Penanda() {
  const akar = useRef(null);
  const p = useGudang((s) => s.tarung);
  const tahap = useGudang((s) => s.tahap);
  const layar = useGudang((s) => s.layar);
  const pilih = useGudang((s) => s.pilihan);
  const tampil = layar === 'tarung' && p && p.giliran !== 'naga' && (tahap === 'pilihAksi' || tahap === 'pilihSasaran');
  const memilih = tahap === 'pilihSasaran';
  const rekan = memilih && pilih?.jenis === 'rekan';

  useEffect(() => {
    if (!tampil) return undefined;
    // diletakkan langsung pada elemen setiap bingkai; penanda yang berdekatan saling mendorong
    return daftarkan(() => {
      const [l, t] = [window.innerWidth, window.innerHeight];
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const d = [...(akar.current?.children ?? [])].map((el) => {
        const n = el.dataset.letak;
        if (dunia.tokoh[n]) dunia.tokoh[n].titikTulang('head', _v).add(new T.Vector3(0, 0.95, 0)); else titikBagian(n, _v);
        // penanda kepala berada di atas dahi supaya mata dan mulut naga tetap terlihat
        if (n === 'kepala') _v.copy(dunia.naga.titik('dahi')).add(ATAS_DAHI);
        else if (n === 'cakar') dunia.naga.titik('betisdki', _v).y += 0.7;
        _v.project(kamera);
        const w = el.offsetWidth / 2;
        const h = el.offsetHeight / 2;
        return { el, w, h, x: T.MathUtils.clamp((_v.x * 0.5 + 0.5) * l, w + 12 * rem, l - w - 1.6 * rem), y: T.MathUtils.clamp((-_v.y * 0.5 + 0.5) * t, 10.4 * rem + h, t - h - 6 * rem) };
      });
      for (let n = 0; n < 4; n += 1) {
        for (let i = 0; i < d.length; i += 1) {
          for (let j = i + 1; j < d.length; j += 1) {
            const [a, b] = [d[i], d[j]];
            const dx = a.w + b.w + 8 - Math.abs(a.x - b.x);
            const dy = a.h + b.h + 6 - Math.abs(a.y - b.y);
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
  const kejadian = (x) => (memilih ? { onPointerEnter: () => pilihan.sorotSasaran(x), onFocus: () => pilihan.sorotSasaran(x), onClick: (e) => { e.stopPropagation(); pilihan.pastikan(x); } } : {});
  if (rekan) {
    return (
      <div ref={akar} className="penanda-wadah memilih">
        {pilih.daftar.map((n) => {
          const t = p.tokoh[n];
          return (
            <button type="button" key={n} data-letak={n} className={`tanda rekan${pilih.sorot === n ? ' on' : ''}`} style={{ '--w': dunia.tokoh[n].ciri.warna }} {...kejadian(n)}>
              <b>{DATA.tokoh[n].nama}</b><span>{t.hp}/{DATA.tokoh[n].hp} · {t.energi} Energi</span>
            </button>
          );
        })}
      </div>
    );
  }
  const daftar = BAGIAN.filter((b) => p.naga.bagian[b] > 0);
  return (
    <div ref={akar} className={`penanda-wadah${memilih ? ' memilih' : ''}`}>
      {[...daftar, ...(memilih ? ['inti'] : [])].map((b) => {
        const d = DATA.bagian[b];
        const lemah = d?.elemen === tokoh.elemen;
        const on = memilih ? pilih.sorot === b : lemah;
        const isi = d ? p.naga.bagian[b] / d.hp : p.naga.hp / DATA.naga.hp;
        const Bungkus = memilih ? 'button' : 'div';
        return (
          <Bungkus key={b} {...(memilih ? { type: 'button' } : {})} data-letak={b} className={`tanda${lemah ? ' lemah' : ''}${on ? ' on' : ''}`} style={{ '--w': warna }} {...kejadian(b)}>
            {on ? <Bidik warna={warna} /> : null}
            <span className="papan">
              <Segitiga isi={isi} warna={lemah || on ? warna : '#ffb45e'} />
              {d ? <>{d.nama}, lemah <em>{DATA.elemen[d.elemen]}</em></> : <>Inti <em>HP {p.naga.hp}</em></>}
              {d && <u>{p.naga.bagian[b]}</u>}
            </span>
          </Bungkus>
        );
      })}
    </div>
  );
}
