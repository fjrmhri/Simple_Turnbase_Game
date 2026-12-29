// Peluang menangkis SEMUA pukulan dengan galat reaksi acak. Jalankan: node uji-waktu-tangkis.mjs
import { acak } from './simulasi-tempur.mjs';
const S = { semburan: [900, 1350, 1800], cakaran: [700, 1000, 1450, 1750], gelombang: [1200, 1900], sapuan: [1100], auman: [1300] };
const JENDELA = [-120, 30];
export function peluang(kena, sigma, kunciGagal, kunciBerhasil, lebar = 1, n = 20000) {
  const r = acak(9), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r()); let penuh = 0;
  for (let i = 0; i < n; i++) { let bebas = -1, ok = 0;
    for (const k of kena) { const t = k - 45 * lebar + gauss() * sigma; if (t < bebas) continue; const kenaTepat = t >= k + JENDELA[0] * lebar && t <= k + JENDELA[1] * lebar; if (kenaTepat) ok++; bebas = t + (kenaTepat ? kunciBerhasil : kunciGagal) }
    if (ok === kena.length) penuh++ }
  return penuh / n }
if (process.argv[1]?.endsWith('uji-waktu-tangkis.mjs')) for (const sigma of [15, 30, 45]) { console.log(`galat ${sigma} ms`);
  for (const [n, k] of Object.entries(S)) console.log(' ', n.padEnd(10), 'aturan lama (350/350)', (100 * peluang(k, sigma, 350, 350)).toFixed(1) + '%', '| aturan baru (350/100)', (100 * peluang(k, sigma, 350, 100)).toFixed(1) + '%') }
