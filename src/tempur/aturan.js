import { BAGIAN } from './data.js';

export const bulat = (x) => Math.max(1, Math.round(x));
export const bagianUtuh = (naga) => BAGIAN.filter((b) => naga.bagian[b].hp > 0);

export function hitungDasar(data, { daya, kali, oper, acak, jatuh, rapuh }) {
  const [bawah, atas] = data.acak;
  return daya * kali * (oper ? data.kaliOper : 1) * (bawah + acak * (atas - bawah))
    * (jatuh ? data.break.kaliDamage : 1) * (rapuh ? data.kaliRapuh : 1);
}

export const damageBagian = (data, dasar, lemah) => dasar * (lemah ? data.kaliLemah : 1);
export const terusanInti = (data, bagian) => data.terusBagian * bagian;
export const damageInti = (data, dasar, utuh) => dasar * (1 - data.zirahPerBagian * utuh);

export const damageNaga = (data, serangan, fase, jaga) =>
  serangan.damage * data.naga.kaliFase[fase - 1] * (jaga ? data.jaga.kaliDamage : 1);

export function nilaiBreak(data, jurus) {
  if (jurus.break) return jurus.break;
  return jurus.energi === 0 ? data.break.dasar : data.break.jurus;
}
