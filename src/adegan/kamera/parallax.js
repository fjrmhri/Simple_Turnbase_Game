import { parameter } from '../../parameter.js';
import { KEKUATAN } from '../../pengaturan.js';

export const MAKS_X = 0.38;
export const MAKS_Y = 0.12;
export const LAJU = 6;

/** Parallax mouse: nilai dihaluskan bebas FPS, kekuatannya ditentukan keadaan permainan. */
export function buatParallax() {
  const s = { mx: 0, my: 0, x: 0, y: 0, kuat: 1, kuatKini: 1, atasTombol: false, di: false, diam: 0 };
  return {
    s,
    gerakkan(px, py, l, t) { s.mx = (px / l) * 2 - 1; s.my = (py / t) * 2 - 1; s.di = true; s.diam = 0; },
    keluar() { s.di = false; },
    langkah(dt, pengaturan) {
      s.diam += dt;
      const kuat = s.kuat * KEKUATAN[pengaturan.parallax];
      const [tx, ty] = parameter.mx !== null || parameter.my !== null ? [parameter.mx ?? 0, parameter.my ?? 0] : s.di ? [s.mx, s.my] : [0, 0];
      const beku = parameter.beku;
      const k = beku ? 1 : 1 - Math.exp(-LAJU * (s.atasTombol ? 0.4 : 1) * dt);
      s.kuatKini += (kuat - s.kuatKini) * (beku ? 1 : 1 - Math.exp(-LAJU * dt));
      s.x += (tx * s.kuatKini - s.x) * k;
      s.y += (ty * s.kuatKini - s.y) * k;
      return s;
    },
  };
}
