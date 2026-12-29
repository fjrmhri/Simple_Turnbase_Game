import { useEffect, useRef, useState } from 'react';
import { TINGKAT } from '../adegan/kualitas.js';
import { keTarung } from '../alur.js';
import { alurCerita } from '../cerita/alurCerita.js';
import { ukuran } from '../ukur.js';
import { daftarRinci } from '../ukurRinci.js';
import { dunia } from '../adegan/dunia.js';
import { gudang, useGudang } from '../gudang.js';

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const [LAMA_SIAP, LAMA_UKUR, LAMA_COBA] = [4000, 7000, 1600];
/** Mengukur keempat tingkat bergantian pada giliran tokoh yang sama, lalu mematikan satu hal demi satu pada tingkat Tinggi untuk mencari yang paling berat. */
async function ujiSemua(kabari) {
  if (gudang().layar !== 'tarung') { kabari('Membuka pertarungan…'); keTarung(); }
  while (gudang().layar !== 'tarung' || gudang().tahap !== 'pilihAksi') await tidur(300);
  const semula = gudang().pengaturan.kualitas;
  ukuran.ulang();
  for (const [i, k] of TINGKAT.entries()) {
    kabari(`Mengukur ${k} (${i + 1} dari ${TINGKAT.length})…`);
    ukuran.tahan(true);
    gudang().atur({ kualitas: k });
    await tidur(LAMA_SIAP);
    ukuran.tahan(false);
    await tidur(LAMA_UKUR);
  }
  if (ukuran.adaGpu()) {
    ukuran.tahan(true);
    gudang().atur({ kualitas: 'tinggi' });
    await tidur(LAMA_SIAP);
    const daftar = daftarRinci(dunia.renderer);
    for (const [i, [nama, matikan]] of daftar.entries()) {
      kabari(`Uji rinci (${i + 1} dari ${daftar.length}): ${nama}`);
      const pulihkan = matikan();
      await tidur(300);
      ukuran.percobaan(nama);
      ukuran.tahan(false);
      await tidur(LAMA_COBA);
      ukuran.tahan(true);
      pulihkan();
      await tidur(200);
      ukuran.percobaan(null);
    }
  }
  ukuran.tahan(true);
  gudang().atur({ kualitas: semula });
  await tidur(LAMA_SIAP);
  ukuran.tahan(false);
}

/** Panel ?ukur=1: p50, p95, p99 waktu frame, draw call, segitiga, dan tombol salin hasil. */
export function PanelUkur() {
  const el = useRef(null);
  const kualitas = useGudang((s) => s.pengaturan.kualitas);
  const [pesan, setPesan] = useState('Salin hasil');
  const [uji, setUji] = useState(null);
  useEffect(() => {
    const i = setInterval(() => { if (el.current) el.current.textContent = ukuran.teks(gudang(), alurCerita.adegan); }, 500);
    return () => clearInterval(i);
  }, []);
  const salin = async (e) => {
    e.stopPropagation();
    const isi = ukuran.laporan();
    try { await navigator.clipboard.writeText(isi); setPesan('Tersalin'); } catch { console.log(isi); setPesan('Lihat konsol'); }
    setTimeout(() => setPesan('Salin hasil'), 1600);
  };
  const mulaiUji = async (e) => {
    e.stopPropagation();
    await ujiSemua(setUji);
    setUji('Selesai. Tekan Salin hasil, lalu tempel.');
  };
  const sibuk = !!uji && !uji.startsWith('Selesai');
  return (
    <aside className="ukur" onClick={(e) => e.stopPropagation()}>
      <pre ref={el}>Mengukur…</pre>
      {uji && <p role="status">{uji}</p>}
      <div>
        <button type="button" className="on" disabled={sibuk} onClick={mulaiUji}>Uji lengkap (90 detik)</button>
        {TINGKAT.map((k) => <button type="button" key={k} disabled={sibuk} className={k === kualitas ? 'on' : ''} onClick={() => { gudang().atur({ kualitas: k }); ukuran.ulang(); }}>{k}</button>)}
        <button type="button" onClick={() => ukuran.ulang()}>Ulang</button>
        <button type="button" onClick={salin}>{pesan}</button>
      </div>
    </aside>
  );
}
