import { jeda, lanjutkan, masukanPertama } from '../alur.js';
import { alurCerita } from '../cerita/alurCerita.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { gudang, ubah } from '../gudang.js';
import { pilihan } from '../koreografi/pilihan.js';
import { tarung } from '../koreografi/tarung.js';

const diKendali = (e) => e.target instanceof Element && e.target.closest('button, input, a, .panel, .ukur');

/** Mouse dan keyboard diterjemahkan menjadi perintah menurut layar dan tahap yang sedang berjalan. */
export function pasangMasukan() {
  const tahan = (cara, e) => { tarung.tahan(cara, e.timeStamp); };

  const tombol = (e) => {
    masukanPertama();
    const g = gudang();
    if (e.repeat && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') { if (e.key === ' ') e.preventDefault(); return; }
    if (g.menu) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (g.pastikan) ubah({ pastikan: null });
        else if (g.menu === 'pengaturan' && g.layar === 'tarung') ubah({ menu: 'jeda' });
        else if (g.menu === 'pengaturan' || g.menu === 'kredit') ubah({ menu: null });
        else lanjutkan();
      } else if ((e.key === 'p' || e.key === 'P') && g.menu === 'jeda') lanjutkan();
      return;
    }
    if (g.layar === 'cerita') {
      if (e.key === ' ' || e.key === 'Enter') { if (!(e.target instanceof HTMLButtonElement)) { e.preventDefault(); alurCerita.maju(); } } else if (e.key === 'Escape') { e.preventDefault(); alurCerita.lewati(); } else if (e.key === 'p' || e.key === 'P') jeda();
      return;
    }
    if (g.layar !== 'tarung') return;
    if (e.key === 'p' || e.key === 'P') { jeda(); return; }
    if (g.tahap === 'seranganNaga') {
      if (e.key === ' ') { e.preventDefault(); tahan('tangkis', e); } else if (e.key === 'q' || e.key === 'Q') tahan('hindar', e); else if (e.key === 'Escape') { e.preventDefault(); jeda(); }
      return;
    }
    if (g.tahap === 'pilihAksi') {
      if (e.key >= '1' && e.key <= '4') { e.preventDefault(); pilihan.pilih(+e.key - 1); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pilihan.geserTombol(e.key === 'ArrowDown' ? 1 : -1); document.activeElement?.blur?.(); } else if (e.key === 'Enter') {
        if (!(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); pilihan.pilih(g.sorot); }
      } else if (e.key === 'Escape') { e.preventDefault(); jeda(); }
      return;
    }
    if (g.tahap === 'pilihSasaran') {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); pilihan.geserSasaran(d); document.activeElement?.blur?.(); } else if (e.key === 'Enter') {
        if (!(document.activeElement instanceof HTMLButtonElement && document.activeElement.classList.contains('tanda'))) { e.preventDefault(); pilihan.pastikan(); }
      } else if (e.key === 'Escape') { e.preventDefault(); pilihan.batal(); }
      return;
    }
    if (e.key === ' ') { e.preventDefault(); tarung.percepat(); } else if (e.key === 'Escape') { e.preventDefault(); jeda(); }
  };

  const tekan = (e) => {
    masukanPertama();
    const g = gudang();
    if (g.menu || diKendali(e)) return;
    if (g.layar === 'cerita') { if (e.button === 0) alurCerita.maju(); return; }
    if (g.layar !== 'tarung') return;
    if (g.tahap === 'seranganNaga') { if (e.button === 0) tahan('tangkis', e); else if (e.button === 2) tahan('hindar', e); } else if (g.tahap === 'pilihSasaran' && e.button === 2) pilihan.batal(); else if (g.tahap === 'mainkan' && e.button === 0) tarung.percepat();
  };
  const gerak = (e) => sutradara.parallax.gerakkan(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
  const keluar = () => sutradara.parallax.keluar();
  const konteks = (e) => { if (!e.target.closest?.('input')) e.preventDefault(); };
  const lepasFokus = () => { keluar(); const { layar } = gudang(); if (layar === 'tarung' || layar === 'cerita') jeda(); };
  const sembunyi = () => { if (document.hidden) lepasFokus(); };

  const daftar = [[window, 'keydown', tombol], [window, 'pointerdown', tekan], [window, 'pointermove', gerak], [document.documentElement, 'pointerleave', keluar], [window, 'contextmenu', konteks], [window, 'blur', lepasFokus], [document, 'visibilitychange', sembunyi]];
  for (const [t, n, f] of daftar) t.addEventListener(n, f);
  return () => { for (const [t, n, f] of daftar) t.removeEventListener(n, f); };
}
