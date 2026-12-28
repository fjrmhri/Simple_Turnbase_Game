import * as T from 'three';
import { kamera } from '../adegan/panggung.js';
import { jam } from '../adegan/putaran.js';

const MAKS = 8;
const LAMA = 1.05;
const _v = new T.Vector3();
let wadah = null;
let isi = [];
let nomor = 0;

/** Angka damage: teks HTML yang diproyeksikan ke layar, paling banyak delapan sekaligus, tanpa melewati React. */
export const angka = {
  pasang(el) { wadah = el; isi = []; },
  tambah({ teks, titik, kelas = '', warna = null, keterangan = null }) {
    if (!wadah) return;
    while (isi.length >= MAKS) isi.shift().el.remove();
    const el = document.createElement('div');
    el.className = `angka ${kelas}`;
    if (warna) el.style.color = warna;
    if (keterangan) { const k = document.createElement('small'); k.textContent = keterangan; el.append(k); }
    el.append(teks);
    wadah.append(el);
    nomor += 1;
    isi.push({ el, p: titik.clone(), mulai: jam.lingkungan, geser: ((nomor * 37) % 7) - 3 });
  },
  langkah(l, t) {
    for (const a of [...isi]) {
      const u = (jam.lingkungan - a.mulai) / LAMA;
      if (u >= 1 || u < 0) { a.el.remove(); isi = isi.filter((x) => x !== a); continue; }
      _v.copy(a.p).project(kamera);
      const x = Math.min(l - 90, Math.max(90, (_v.x * 0.5 + 0.5) * l + a.geser * 9));
      const y = Math.min(t - 90, Math.max(120, (-_v.y * 0.5 + 0.5) * t - 70 * (1 - (1 - u) ** 3)));
      const s = u < 0.12 ? 0.6 + (u / 0.12) * 0.62 : 1.22 - 0.22 * Math.min(1, (u - 0.12) / 0.12);
      a.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${s})`;
      a.el.style.opacity = u > 0.72 ? String(1 - (u - 0.72) / 0.28) : '1';
    }
  },
  kosongkan() { for (const a of isi) a.el.remove(); isi = []; },
};
