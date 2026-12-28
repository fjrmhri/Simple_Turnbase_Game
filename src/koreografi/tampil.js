import { DATA } from '../tempur/data.js';

/** Status yang ditampilkan. Status mesin sudah final sebelum animasi mulai, jadi HUD berubah mengikuti peristiwa. */
export function tampilDari(s) {
  return {
    fase: s.fase, giliran: s.giliran, ekstra: !!s.ekstra, urutan: s.urutanBerikut, niat: s.niat, berkedip: 0, jaga: s.jaga, rapuh: s.naga.rapuh > 0,
    naga: { hp: s.naga.hp, break: s.naga.break, jatuh: s.naga.jatuh, bagian: Object.fromEntries(Object.entries(s.naga.bagian).map(([k, b]) => [k, b.hp])) },
    tokoh: Object.fromEntries(Object.entries(s.tokoh).map(([k, t]) => [k, { ...t }])),
  };
}

export function terapkanTampil(p, e) {
  const naga = { ...p.naga, bagian: { ...p.naga.bagian } };
  const tokoh = (id, x) => ({ ...p.tokoh, [id]: { ...p.tokoh[id], ...x } });
  switch (e.jenis) {
    case 'giliran': return { ...p, giliran: e.siapa, urutan: e.urutan, ekstra: e.ekstra };
    case 'aksiTambahan': return { ...p, ekstra: true };
    case 'niat': return { ...p, niat: { serangan: e.serangan, sasaran: e.sasaran }, berkedip: e.berubah ? p.berkedip + 1 : p.berkedip };
    case 'pakaiEnergi': return { ...p, tokoh: tokoh(e.tokoh, { energi: e.kini }) };
    case 'kena':
      naga.hp = Math.max(0, naga.hp - e.keInti);
      if (e.sasaran !== 'inti') naga.bagian[e.sasaran] = Math.max(0, naga.bagian[e.sasaran] - e.jumlah);
      return { ...p, naga };
    case 'balasan': naga.hp = Math.max(0, naga.hp - e.jumlah); return { ...p, naga };
    case 'breakNaik': naga.break = e.kini; return { ...p, naga };
    case 'breakPenuh': naga.break = 0; naga.jatuh = true; naga.hp = Math.max(0, naga.hp - e.jumlah); return { ...p, naga };
    case 'breakSelesai': naga.jatuh = false; return { ...p, naga };
    case 'bagianHancur': naga.bagian[e.bagian] = 0; return { ...p, naga };
    case 'kenaTokoh': return { ...p, tokoh: tokoh(e.sasaran, { hp: e.hp }) };
    case 'tumbang': return { ...p, tokoh: tokoh(e.tokoh, { hp: 0, bungkam: false }) };
    case 'pulih': return { ...p, tokoh: tokoh(e.tokoh, { hp: e.hp }) };
    case 'bangkit': return { ...p, tokoh: tokoh(e.tokoh, { hp: e.hp, bungkam: false }) };
    case 'status':
      if (e.nama === 'jaga') return { ...p, jaga: e.aktif };
      if (e.nama === 'zirah') return { ...p, rapuh: e.aktif };
      return { ...p, tokoh: tokoh(e.sasaran, { bungkam: e.aktif }) };
    case 'gantiFase': return { ...p, fase: e.fase };
    default: return p;
  }
}

/** Kelompok peristiwa satu aksi: awal (Energi), tiap pukulan, dan sesudahnya (fase, Break, giliran). */
export function kelompokkan(ev) {
  const SESUDAH = new Set(['gantiFase', 'breakPenuh', 'menang', 'kalah', 'aksiTambahan', 'giliran', 'breakSelesai', 'balasan']);
  const awal = [];
  const pukulan = [];
  let i = 0;
  while (i < ev.length && ev[i].jenis === 'pakaiEnergi') { awal.push(ev[i]); i += 1; }
  for (; i < ev.length && !SESUDAH.has(ev[i].jenis); i += 1) {
    const e = ev[i];
    if (e.jenis === 'kena' || !pukulan.length) pukulan.push([e]); else pukulan.at(-1).push(e);
  }
  return { awal, pukulan, sesudah: ev.slice(i) };
}
export const namaBagian = (b) => (b === 'inti' ? 'Inti' : DATA.bagian[b].nama);
