import { audio } from '../audio/pemutar.js';
import { BUNYI_PENUTUP } from '../audio/daftar.js';
import { dunia } from '../adegan/dunia.js';
import { daftarkan } from '../adegan/panggung.js';
import { jam } from '../adegan/putaran.js';
import { parameter } from '../parameter.js';
import { waktu } from '../waktu.js';
import { KALAH, MULAI, PEMBUKA, PENUTUP, adeganPada, DURASI_PEMBUKA } from './adegan.js';
import { pemutar } from './pemutar.js';

const MAKS_SUSUL = 0.05;

/**
 * Memutar deretan adegan mengikuti satu jam. Pembuka memakai jam audio bila suara berjalan, selain itu jam permainan.
 */
function buatAlurCerita() {
  let naskah = null; // { adegan, mulai: [detik], selesai }
  let detik = 0;
  let ke = -1;
  let dasar = 0; // jam permainan (ms) pada detik 0
  let memakaiAudio = false;
  let dijeda = false;
  let saatSelesai = null;

  function target() {
    if (dijeda) return detik;
    if (memakaiAudio) {
      const d = audio.detikCerita();
      if (d !== null) { dasar = waktu.kini() - d * 1000; return d; }
      if (audio.konteks?.state === 'suspended') memakaiAudio = false; // suara berhenti: lanjut dengan jam permainan
    }
    return (waktu.kini() - dasar) / 1000;
  }
  function sumber() {
    const lewat = Math.max(0, target() - detik);
    if (lewat === 0) return [0];
    const n = Math.min(60, Math.ceil(lewat / MAKS_SUSUL));
    return Array(n).fill(lewat / n);
  }
  function terapkan() {
    if (!naskah) return;
    const { adegan, mulai, akhir } = naskah;
    if (detik >= akhir) { const f = saatSelesai; const sisa = detik - akhir; isi.hentikan(); f?.(sisa); return; }
    let i = 0;
    while (i < adegan.length - 1 && detik >= mulai[i + 1]) i += 1;
    if (i !== ke) { ke = i; pemutar.pasang(adegan[i]); }
    const t = detik - mulai[i];
    pemutar.ke(t);
    jam.lingkungan = 20 + t;
    naskah.setiap?.(t, i);
  }
  daftarkan((_, dt) => { if (naskah) { detik += dt; terapkan(); } }, 0);

  function mulaiNaskah(n, dari = 0) {
    naskah = n;
    detik = dari;
    ke = -1;
    dijeda = false;
    dasar = waktu.kini() - dari * 1000;
    jam.sumber = sumber;
    terapkan();
  }

  const isi = {
    get detik() { return detik; },
    get adegan() { return ke + 1; },
    get berjalan() { return naskah !== null; },
    get naskah() { return naskah?.nama ?? null; },
    pembuka(selesai, dari = 0) {
      saatSelesai = selesai;
      memakaiAudio = !parameter.cepat && audio.mulaiCerita(dari, DURASI_PEMBUKA);
      mulaiNaskah({ nama: 'pembuka', adegan: PEMBUKA, mulai: MULAI, akhir: DURASI_PEMBUKA }, dari);
    },
    /** Maju satu adegan; musik ikut pindah ke detik awal adegan tujuan. */
    maju() {
      if (naskah?.nama !== 'pembuka' || dijeda) return;
      const i = adeganPada(detik);
      const tujuan = MULAI[i + 1];
      if (tujuan >= DURASI_PEMBUKA) { isi.lewati(); return; }
      memakaiAudio = !parameter.cepat && audio.mulaiCerita(tujuan, DURASI_PEMBUKA);
      detik = tujuan;
      dasar = waktu.kini() - tujuan * 1000;
      terapkan();
    },
    lewati() {
      if (naskah?.nama !== 'pembuka') return;
      const f = saatSelesai;
      audio.hentikanCerita(0.4);
      audio.hentikanTarung(0.05);
      isi.hentikan();
      f?.(null);
    },
    penutup(selesai, setiap = null) {
      saatSelesai = null;
      audio.musik('musik-menang', { berulang: false, masuk: 0, pudar: 0.3 });
      for (const [k, d, db, pan, laju] of BUNYI_PENUTUP) audio.bunyikan(k, { saat: audio.kini() + d, db, pan, laju });
      memakaiAudio = false;
      let sudah = false;
      mulaiNaskah({
        nama: 'penutup', adegan: PENUTUP, mulai: [0, PENUTUP[0].durasi], akhir: Infinity,
        setiap(t, i) { setiap?.(t, i); if (i === 1 && t >= PENUTUP[1].durasi && !sudah) { sudah = true; selesai(); } },
      });
    },
    kalah(selesai) {
      saatSelesai = null;
      audio.musik('musik-kalah', { berulang: false, masuk: 0, pudar: 0.3 });
      memakaiAudio = false;
      let sudah = false;
      mulaiNaskah({ nama: 'kalah', adegan: [KALAH], mulai: [0], akhir: Infinity, setiap(t) { if (t >= KALAH.durasi && !sudah) { sudah = true; selesai(); } } });
    },
    jeda(ya) {
      if (!naskah || ya === dijeda) return;
      dijeda = ya;
      if (ya) { waktu.jeda(); audio.tidur(); } else { waktu.lanjut(); audio.bangunkan().then(() => { if (!memakaiAudio) dasar = waktu.kini() - detik * 1000; }); }
    },
    hentikan() {
      naskah = null;
      ke = -1;
      if (jam.sumber === sumber) jam.sumber = null;
      pemutar.lepas();
      dunia.cahayaMulut = 0;
    },
    /** Membekukan satu adegan pada satu detik: dilangkahkan dari awal adegan tanpa merender. */
    bekukan(daftar, i, t, langkah) {
      const a = daftar[i];
      pemutar.pasang(a);
      const n = Math.round(t * 30);
      jam.lingkungan = 20;
      for (let k = 1; k <= n; k += 1) { const tk = (t * k) / n; pemutar.ke(tk); jam.lingkungan = 20 + tk - t / n; langkah(t / n); }
      pemutar.ke(t);
      if (!n) langkah(1e-4);
    },
  };
  return isi;
}
export const alurCerita = buatAlurCerita();
