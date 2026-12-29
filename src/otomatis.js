// Penurunan kualitas otomatis (RENCANA 12.4): turun satu tingkat bila p95 waktu frame di atas 22 ms selama 5 detik.
export const BATAS_P95 = 22;
export const LAMA_JENDELA = 5000;
export const LAMA_TENANG = 3000; // sesudah layar atau kualitas berganti, shader masih dikompilasi

export function buatPenjaga() {
  let kunci = null;
  let mulai = 0;
  let lalu = null;
  let jendela = [];
  let jumlah = 0;
  const ulang = (kini) => { mulai = kini; lalu = null; jendela = []; jumlah = 0; };
  return {
    /** Mengembalikan true sekali bila kualitas perlu diturunkan. `boleh` false menahan pencatatan, misalnya selama serangan naga. */
    catat(kini, kunciBaru, boleh) {
      if (kunciBaru !== kunci) { kunci = kunciBaru; ulang(kini); return false; }
      const ms = lalu === null ? 0 : kini - lalu;
      lalu = boleh ? kini : null;
      // jeda panjang berarti tab disembunyikan atau berkas sedang disiapkan, bukan beban gambar
      if (!boleh || ms <= 0 || ms > 250 || kini - mulai < LAMA_TENANG) return false;
      jendela.push(ms);
      jumlah += ms;
      if (jumlah < LAMA_JENDELA) return false;
      const urut = [...jendela].sort((a, b) => a - b);
      const p95 = urut[Math.floor(urut.length * 0.95)];
      ulang(kini - LAMA_TENANG);
      return p95 > BATAS_P95;
    },
  };
}
export const turunkan = (kualitas, tingkat) => tingkat[Math.max(0, tingkat.indexOf(kualitas) - 1)];
