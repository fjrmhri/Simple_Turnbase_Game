/**
 * Pemutar urutan berbasis generator. `yield 300` menunggu 300 ms, `yield () => syarat` menunggu sampai benar.
 * Waktu bangun dihitung dari jadwal, bukan dari saat bingkai digambar, sehingga urutan panjang tidak bergeser.
 */
export function buatPeran() {
  const daftar = new Set();
  let jam = 0;
  return {
    get jam() { return jam; },
    mulai(gen) {
      const p = { gen, bangun: jam, syarat: null, selesai: false, henti() { p.selesai = true; daftar.delete(p); } };
      daftar.add(p);
      return p;
    },
    langkah(ms) {
      jam += ms;
      for (const p of [...daftar]) {
        for (let i = 0; i < 400 && !p.selesai; i += 1) {
          if (p.syarat) { if (!p.syarat()) break; p.syarat = null; p.bangun = jam; } else if (p.bangun > jam) break;
          const { value, done } = p.gen.next(p.bangun);
          if (done) { p.selesai = true; daftar.delete(p); break; }
          if (typeof value === 'function') p.syarat = value;
          else p.bangun += Math.max(0, value ?? 0);
          if (value === undefined) { p.bangun = jam + 1e-6; break; }
        }
      }
    },
    kosongkan() { for (const p of [...daftar]) p.henti(); },
    get sibuk() { return daftar.size > 0; },
  };
}
