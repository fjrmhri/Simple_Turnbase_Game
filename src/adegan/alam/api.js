import { halus } from './dasar.js';

export const kedip = (t, k = 0) => (Math.sin(t * 1.7 + k) + Math.sin(t * 2.9 + k * 2.3) * 0.6 + Math.sin(t * 5.3 + k * 3.1) * 0.3) / 1.9;
const pecahan = (x) => x - Math.floor(x);

/** Kobaran di atap atau balok: lidah api tiga lapis, percikan lidah yang lepas, dan bara. */
export function buatKobar(acak, x, y, z, s) {
  const titik = Array.from({ length: 6 }, () => {
    const a = acak() * 6.28;
    const d = acak.antara(0, 0.75) * s;
    return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d * 0.6, h: acak.antara(1.1, 2.4) * s, b: [acak(), acak(), acak(), acak()] };
  });
  const lepas = Array.from({ length: 5 }, (_, i) => ({ a: acak() * 6.28, f: acak() + i / 5, b: acak() }));
  const bara = Array.from({ length: 12 }, () => ({ a: acak() * 6.28, f: acak(), v: acak.antara(3, 6) * s }));
  const f = acak() * 9;
  return (P, t, nyala, lampu = null, kuatLampu = 34) => {
    if (nyala <= 0.01) return;
    for (const q of titik) {
      P.lidah.tambah(q.x, y, q.z - 0.06 * s, 0.68 * s, q.h * 1.08, '#c22a08', 0.95, q.b[3], nyala, 0.12);
      P.lidah.tambah(q.x, y, q.z, 0.6 * s, q.h, '#ff6218', 1.05, q.b[0], nyala, 0.12);
      P.lidah.tambah(q.x, y, q.z + 0.1 * s, 0.42 * s, q.h * 0.72, '#ff9a2a', 1.2, q.b[1], nyala, 0.12);
      P.lidah.tambah(q.x, y, q.z + 0.2 * s, 0.24 * s, q.h * 0.42, '#ffe07a', 1.45, q.b[2], nyala, 0.12);
    }
    for (const q of lepas) {
      const l = pecahan(t * 0.8 + q.f);
      P.lidah.tambah(x + Math.cos(q.a) * s * (0.3 + l * 0.5), y + s * (1.2 + l * 2.3), z + Math.sin(q.a) * s * 0.4, 0.22 * s, 0.55 * s, '#ffb040', 1.2, q.b, (1 - l) * nyala);
    }
    for (const q of bara) {
      const l = pecahan(t * 0.5 + q.f);
      P.percik.tambah(x + Math.cos(q.a) * l * 1.6 * s + Math.sin(t * 3 + q.a) * 0.2 + l * 0.8, y + l * q.v, z + Math.sin(q.a) * l * s, 0.13 * s * (1 - l) * nyala, '#ffb45a', 2.4);
    }
    if (lampu) lampu.tambah(x, y + 1, z + 1, '#ff7a2a', kuatLampu * nyala * (1 + 0.35 * kedip(t * 4, f)), 18, 1.6);
  };
}

/** Kolom asap bergulung yang mengembang dan memudar; `bawah` = terang api dari bawah. */
export function buatAsap(acak, x, y, z, s, { gelap, terang, n = 12, naik = 9, laju = 0.1, angin = 0.9, bawah = 0 }) {
  const d = Array.from({ length: n }, () => [acak() * 9, acak.antara(-0.5, 0.5), acak.antara(-0.5, 0.5), acak()]);
  return (P, t, nyala = 1) => {
    const kuat = typeof nyala === 'function' ? nyala : () => nyala;
    d.forEach((q, i) => {
      const l = pecahan(t * laju + i / n + 20);
      const k = kuat(t - (l / laju) * 0.6);
      if (k <= 0.01) return;
      P.kepul.tambah(x + angin * l * naik * 0.35 + Math.sin(l * 5 + q[0]) * s * 0.55 + q[1] * s, y + l * naik, z + q[2] * s, s * k * (0.32 + 1.5 * l ** 0.8), l * l * 0.95 + 0.02, q[3], gelap, terang, { putar: l * 1.5, bawah: bawah * (1 - l) ** 2 });
    });
  };
}

/** Embusan api naga: gumpal api yang mengembang sepanjang lintasan, percikan, dan asap di ujungnya. */
export function buatSemburan(acak, n = 90) {
  const d = Array.from({ length: n }, (_, i) => ({ f: i / n, x: acak.antara(-1, 1), y: acak.antara(-1, 1), z: acak.antara(-1, 1), s: acak.antara(0.55, 1), b: acak() }));
  const c = Array.from({ length: n * 2 }, () => ({ f: acak(), x: acak.antara(-1, 1), y: acak.antara(-1, 1), z: acak.antara(-1, 1), s: acak.antara(0.3, 0.8) }));
  return (P, t, a, b, kuat, { laju = 1.5, lengkung = 0, lebar = 1.2, awal = 0.14, asap = true } = {}) => {
    if (kuat <= 0.01) return;
    const arah = b.clone().sub(a);
    const di = (l, q, r) => [a.x + arah.x * l + q.x * r, a.y + arah.y * l + q.y * r + lengkung * Math.sin(l * Math.PI), a.z + arah.z * l + q.z * r];
    for (const q of d) {
      const l = pecahan(t * laju + q.f);
      const r = awal + lebar * l;
      P.kepul.tambah(...di(l, q, r * 0.55), q.s * (0.16 + r * 0.62) * kuat, l * 0.86 + (1 - kuat) * 0.4, q.b, null, null, { putar: t * 2 + q.b * 5, api: true });
    }
    for (const q of c) {
      const l = pecahan(t * laju * 1.15 + q.f);
      const r = awal + lebar * l * 1.15;
      P.percik.tambah(...di(l, q, r), q.s * (0.08 + 0.16 * l) * kuat, l < 0.5 ? '#ffc060' : '#ff7a1c', 1.6 * (1 - l * 0.6), arah.x * 0.02, arah.y * 0.02, arah.z * 0.02);
    }
    for (let i = 0; i < 26; i += 1) {
      const q = c[i];
      const l = pecahan(t * laju + q.f);
      P.percik.tambah(...di(l * 0.7, q, awal * 0.6 + lebar * l * 0.35), (0.7 + l * lebar * 1.3) * kuat, '#ff6a14', 0.16 * (1 - l));
    }
    if (asap) {
      for (let i = 0; i < 12; i += 1) {
        const q = d[i * 3 % d.length];
        const l = pecahan(t * laju * 0.45 + i / 12);
        P.kepul.tambah(...di(0.86 + l * 0.3, q, lebar * (0.8 + l)), (0.3 + l * 0.9) * lebar * 0.6 * kuat, 0.15 + l * 0.85, q.b, '#2a2028', '#6a4a44', { putar: l * 2, bawah: 0.6 * (1 - l) });
      }
    }
  };
}

/** Aliran cahaya Suluh yang diisap atau dilepas naga. */
export function buatAliran(acak, n = 230) {
  const d = Array.from({ length: n }, () => ({ f: acak(), x: acak.antara(-1, 1), y: acak.antara(-1, 1), z: acak.antara(-1, 1), s: acak.antara(0.3, 0.8), b: acak() }));
  const W = ['#ffe08a', '#fff0c0', '#ffc65a'];
  return (P, t, a, b, kuat, { laju = 1.3, lengkung = 0.55, lebar = 0.3 } = {}) => {
    if (kuat <= 0.01) return;
    d.forEach((q, i) => {
      const l = pecahan(t * laju * (0.8 + q.b * 0.4) + q.f);
      const r = 0.06 + lebar * l;
      const pilin = l * 9 + q.b * 6.28;
      P.percik.tambah(a.x + (b.x - a.x) * l + (q.x * 0.6 + Math.cos(pilin) * 0.7) * r, a.y + (b.y - a.y) * l + (q.y * 0.6 + Math.sin(pilin) * 0.7) * r + lengkung * Math.sin(l * Math.PI), a.z + (b.z - a.z) * l + q.z * r,
        q.s * (0.16 + l * lebar * 0.5) * kuat, W[i % 3], 0.75 * halus(l, 0, 0.1) * (1.1 - 0.5 * l));
    });
  };
}

/** Api Suluh: emas pucat, dibedakan jelas dari api naga yang jingga. */
export function buatApiSuluh(acak, n = 46) {
  const butir = Array.from({ length: n }, () => ({ a: acak() * 6.28, f: acak(), r: acak.antara(0.5, 1.8) }));
  const LAPIS = [['#f2a844', 0.94, 3.0, 1.05, 0.04, -0.12], ['#ffc65a', 0.86, 2.9, 1.15, 0, 0], ['#ffd87a', 0.6, 2.1, 1.3, 0.42, 0], ['#ffd87a', 0.56, 1.9, 1.3, -0.44, 0], ['#fff3c8', 0.5, 1.7, 1.7, 0.02, 0.25]];
  return (P, lampu, t, x, y, z, s, besar, { terang = 34, utama = true } = {}) => {
    if (besar <= 0.01) return;
    LAPIS.forEach(([w, r, h, k, dx, dz], i) => P.lidah.tambah(x + dx * s, y, z + dz * s, r * s, h * s, w, k, 0.13 + i * 0.17, besar));
    // lidah kecil yang lepas ke atas supaya kobaran tidak tampak sebagai satu bongkah
    for (let i = 0; i < 7; i += 1) {
      const l = pecahan(t * 0.62 + i / 7);
      const a = i * 2.4 + t * 0.7;
      const r = (0.5 - 0.28 * l) * s;
      P.lidah.tambah(x + Math.cos(a) * r, y + (0.5 + l * 2.5) * s, z + Math.sin(a) * r * 0.8, (0.3 - 0.12 * l) * s, (0.95 - 0.35 * l) * s, i % 2 ? '#ffc65a' : '#ffdf90', 1.25, i * 0.13, besar * Math.min(1, l * 5) * (1 - l) ** 0.6);
    }
    P.percik.tambah(x, y + 1.1 * s, z, 7.5 * s * besar * (1 + 0.07 * kedip(t * 2.6, 3)), '#ffd070', 0.42);
    P.percik.tambah(x, y + 0.9 * s, z, 3.2 * s * besar * (1 + 0.09 * kedip(t * 3.1, 1)), '#ffe9b0', 0.42);
    for (const q of butir) {
      const l = pecahan(t * 0.22 + q.f);
      const r = q.r * s * (1 - 0.4 * l);
      P.percik.tambah(x + Math.cos(q.a + l * 5) * r, y + l * 4.6 * s, z + Math.sin(q.a + l * 5) * r, 0.12 * s * Math.sin(l * 3.14) * besar, '#ffe9a8', 2);
    }
    lampu?.tambah(x, y + 1.2 * s, z + 0.3, '#ffd98a', terang * s * s * besar * (1 + 0.2 * kedip(t * 3, 1)), 18 * s, 1.6, utama);
  };
}
