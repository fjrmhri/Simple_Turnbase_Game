import { DATA, cariJurus } from '../tempur/data.js';

const persen = (x) => `${Math.round(x * 100)}%`;
/** Satu kalimat tentang guna tiap aksi; angkanya diambil dari data tempur supaya tidak pernah berbeda. */
export function terangkan(tokoh, id) {
  if (id === 'oper') return `Berikan giliran ini ke saudara lain. Damage serangannya +${persen(DATA.kaliOper - 1)}.`;
  const j = cariJurus(tokoh, id);
  const besar = j.kali >= 3 ? 'Serangan terkuat' : j.kali >= 1.5 ? 'Serangan kuat' : 'Serangan dasar';
  switch (id) {
    case 'zirah': return `${besar}. Naga menerima damage +${persen(DATA.kaliRapuh - 1)} selama ${DATA.rondeRapuh} ronde.`;
    case 'badai': return 'Mengenai semua bagian tubuh naga sekaligus.';
    case 'pulihkan': return `Memulihkan ${persen(j.sembuh)} HP satu saudara.`;
    case 'fajar': return `Memulihkan ${persen(j.sembuhTim)} HP semua saudara dan membangkitkan yang tumbang.`;
    case 'jaga': return `Damage ke tim -${persen(1 - DATA.jaga.kaliDamage)} dan menangkis lebih mudah sampai giliran Zabx berikutnya.`;
    case 'guncang': return `${besar} ke satu bagian. Break naik banyak.`;
    default: return j.dapat ? `${besar} ke satu bagian. Menambah ${j.dapat} Energi.` : `${besar} ke satu bagian.`;
  }
}
