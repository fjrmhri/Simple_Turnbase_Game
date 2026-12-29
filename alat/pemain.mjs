// Pemain buatan untuk simulasi dan uji: memilih aksi, sasaran, oper, dan cara bertahan.
import { DATA, TOKOH, cariJurus } from '../src/tempur/data.js';
import { bagianUtuh } from '../src/tempur/aturan.js';

export const PEMAIN = {
  pemula: { tangkis: 0.25, hindar: 0.3 },
  sedang: { tangkis: 0.5, hindar: 0.3 },
  mahir: { tangkis: 0.85, hindar: 0.1 },
};
export const STRATEGI = ['bagian', 'inti', 'acak'];
const KALI_JAGA = 1.18;

const berdiri = (s) => TOKOH.filter((id) => s.tokoh[id].hp > 0);
const nisbah = (s, id) => s.tokoh[id].hp / DATA.tokoh[id].hp;

function bagianLemah(s, id) {
  return bagianUtuh(s.naga).find((b) => DATA.bagian[b].elemen === DATA.tokoh[id].elemen) ?? null;
}

function pilihJurus(s, id, strategi, r) {
  const t = s.tokoh[id];
  const daftar = DATA.jurus[id];
  const bisa = daftar.filter((j) => j.energi <= t.energi && (!t.bungkam || j.energi === 0));
  const punya = (nama) => bisa.find((j) => j.id === nama);
  if (strategi === 'acak') return bisa[Math.floor(r() * bisa.length)];
  if (id === 'khade') {
    const hidup = berdiri(s);
    const adaTumbang = hidup.length < 4;
    const rata = hidup.reduce((a, x) => a + nisbah(s, x), 0) / hidup.length;
    if (punya('fajar') && (adaTumbang || rata < 0.6)) return punya('fajar');
    if (punya('pulihkan') && !adaTumbang && hidup.some((x) => nisbah(s, x) < 0.45)) return punya('pulihkan');
    return daftar[0];
  }
  const besar = bisa.find((j) => j.energi === 4);
  if (id === 'meer' && strategi === 'bagian' && punya('badai') && bagianUtuh(s.naga).length >= 3) return punya('badai');
  if (besar) return besar;
  if (id === 'zabx' && !s.jaga && punya('jaga') && r() < 0.4) return punya('jaga');
  if (id === 'aruna' && !s.naga.rapuh && punya('zirah') && r() < 0.4) return punya('zirah');
  return daftar[0];
}

export function pilihAksi(s, strategi, r) {
  const id = s.giliran;
  let jurus = pilihJurus(s, id, strategi, r);
  if (jurus.sasaran === 'rekan') {
    const luka = berdiri(s).filter((x) => nisbah(s, x) < 1).sort((a, b) => nisbah(s, a) - nisbah(s, b));
    if (luka.length) return { jenis: 'aksi', tokoh: id, jurus: jurus.id, sasaran: luka[0] };
    jurus = cariJurus(id, DATA.jurus[id][0].id);
  }
  let sasaran = 'inti';
  if (strategi === 'bagian') sasaran = bagianLemah(s, id) ?? 'inti';
  if (strategi === 'acak') sasaran = ['inti', ...Object.keys(DATA.bagian)][Math.floor(r() * 5)];
  return { jenis: 'aksi', tokoh: id, jurus: jurus.id, sasaran };
}

export function pilihOper(s, strategi, r) {
  const teman = berdiri(s).filter((x) => x !== s.giliran && !s.tokoh[x].bungkam);
  if (strategi === 'acak') return teman.length && r() < 0.5 ? teman[Math.floor(r() * teman.length)] : null;
  if (strategi !== 'bagian') return null;
  const bobot = (x) => DATA.tokoh[x].daya * (s.tokoh[x].energi >= 4 ? 3 : 1);
  return teman
    .filter((x) => bagianLemah(s, x) || (s.tokoh[x].energi >= 4 && x !== 'khade'))
    .sort((a, b) => bobot(b) - bobot(a))[0] ?? null;
}

export function pilihTahan({ tangkis, hindar }, jaga, r) {
  const kali = jaga ? KALI_JAGA : 1;
  const u = r();
  if (u < Math.min(0.97, tangkis * kali)) return 'tangkis';
  if (u < Math.min(0.985, (tangkis + hindar) * kali)) return 'hindar';
  return null;
}
