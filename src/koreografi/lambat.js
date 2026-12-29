/**
 * Gerak lambat setelah tangkisan: ditahan sebentar lalu kembali ke laju biasa dengan lunak.
 * Bentuknya tetap, jadi waktu nyata untuk satu saat permainan bisa dihitung di muka dan bunyi tetap jatuh tepat pada pukulannya.
 */
export const PULIH_LAMBAT = 130;
const lunak = (u) => u * u * (3 - 2 * u);
export function lajuLambat({ dalam, tahan }, sejak) {
  if (sejak < 0) return 1;
  if (sejak < tahan) return dalam;
  const u = (sejak - tahan) / PULIH_LAMBAT;
  return u >= 1 ? 1 : dalam + (1 - dalam) * lunak(u);
}
/** Berapa milidetik nyata sampai `main` milidetik permainan berlalu, bila gerak lambat mulai `sejak` ms yang lalu. */
export function nyataUntuk(bentuk, sejak, main) {
  if (!bentuk || main <= 0) return main;
  const D = 2;
  let sisa = main;
  let n = 0;
  const habis = bentuk.tahan + PULIH_LAMBAT;
  while (sisa > 0 && sejak + n < habis) {
    const l = lajuLambat(bentuk, sejak + n + D / 2) * D;
    if (l >= sisa) return n + (sisa / l) * D;
    sisa -= l;
    n += D;
  }
  return n + sisa;
}
