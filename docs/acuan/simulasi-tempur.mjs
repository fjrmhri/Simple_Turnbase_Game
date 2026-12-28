// Simulasi aturan tempur Kampar Clash 3D. Jalankan: node simulasi-tempur.mjs
export const DATA = {
  energiAwal: 2, energiMaks: 6, terusBagian: 0.5, zirahPerBagian: 0.1, kaliLemah: 1.5, bonusOper: 1.2,
  naga: { hp: 1900, fase: [1, 0.66, 0.33], kaliFase: [1, 1.2, 1.45], aksiPerRonde: [1, 2, 2] },
  break: { maks: 100, dasar: 4, jurus: 9, lemah: 5, tangkis: 4, bagianHancur: 18, kaliRusak: 1.3, seranganSerentak: 0.05 },
  tokoh: {
    meer: { hp: 110, daya: 40, elemen: 'api' }, aruna: { hp: 150, daya: 36, elemen: 'tebas' },
    khade: { hp: 140, daya: 26, elemen: 'cahaya' }, zabx: { hp: 220, daya: 26, elemen: 'hantam' } },
  jurus: {
    aruna: [{ id: 'dasar', e: -1, x: 1 }, { id: 'zirah', e: 2, x: 1.6, rapuh: 2 }, { id: 'langit', e: 4, x: 3.1 }],
    meer: [{ id: 'dasar', e: -1, x: 1 }, { id: 'badai', e: 3, x: 1.0, semuaBagian: true }, { id: 'meteor', e: 4, x: 3.1 }],
    khade: [{ id: 'dasar', e: -1, x: 1 }, { id: 'pulih', e: 2, sembuh: 0.4 }, { id: 'fajar', e: 4, sembuhTim: 0.3, bangkit: 0.35 }],
    zabx: [{ id: 'dasar', e: -1, x: 1 }, { id: 'jaga', e: 2, jaga: true }, { id: 'guncang', e: 4, x: 2.4, break: 30 }] },
  bagian: { kepala: { hp: 130, elemen: 'cahaya' }, sayap: { hp: 170, elemen: 'api' }, cakar: { hp: 130, elemen: 'hantam' }, ekor: { hp: 165, elemen: 'tebas' } },
  serangan: [
    { id: 'semburan', bagian: null, kena: 3, d: 34 }, { id: 'cakaran', bagian: 'cakar', kena: 4, d: 34 },
    { id: 'gelombang', bagian: 'sayap', kena: 2, d: 32, semua: true }, { id: 'sapuan', bagian: 'ekor', kena: 1, d: 60, semua: true },
    { id: 'auman', bagian: 'kepala', kena: 1, d: 38, bungkam: true } ] };
export const acak = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export function tarung(seed, { tangkis, hindar }, gaya, D = DATA) {
  const r = acak(seed), T = Object.entries(D.tokoh).map(([id, t]) => ({ id, ...t, maks: t.hp, e: D.energiAwal, bungkam: 0 }));
  const N = { hp: D.naga.hp, br: 0, rusak: 0, rapuh: 0, b: Object.fromEntries(Object.entries(D.bagian).map(([k, b]) => [k, { ...b }])) };
  let aksi = 0, ronde = 0, jaga = 0, aksiNaga = 0, serentak = 0, oper = 0; const riwayat = []; const hidup = () => T.filter(t => t.hp > 0), utuh = () => Object.entries(N.b).filter(([, b]) => b.hp > 0);
  const fase = () => N.hp / D.naga.hp <= D.naga.fase[2] ? 2 : N.hp / D.naga.hp <= D.naga.fase[1] ? 1 : 0;
  const tambahBreak = v => { if (N.rusak) return; N.br += v; if (N.br >= D.break.maks) { N.br = 0; N.rusak = 1; serentak++; N.hp -= D.naga.hp * D.break.seranganSerentak } };
  const pukul = (t, x, sasar, kali = 1) => { const b = sasar && N.b[sasar]; const ut = b && b.hp > 0, lemah = b && b.elemen === t.elemen; let d = t.daya * x * kali * (0.92 + r() * .16) * (N.rusak ? D.break.kaliRusak : 1) * (N.rapuh ? 1.2 : 1);
    if (ut) { const p = d * (lemah ? D.kaliLemah : 1); b.hp -= p; N.hp -= p * D.terusBagian; if (lemah) tambahBreak(D.break.lemah); if (b.hp <= 0) tambahBreak(D.break.bagianHancur) } else N.hp -= d * (lemah ? 1.15 : 1) * (1 - D.zirahPerBagian * utuh().length); return ut && lemah };
  const giliran = (t, kali = 1, ekstra = false) => { aksi++; const js = D.jurus[t.id], bisa = t.bungkam ? [js[0]] : js.filter(j => j.e <= t.e); let j; const lemahku = utuh().find(([, b]) => b.elemen === t.elemen)?.[0]; let sasar = gaya === 'inti' ? null : lemahku ?? null;
    if (gaya === 'acak') { j = bisa[Math.floor(r() * bisa.length)]; const o = [null, ...Object.keys(N.b)]; sasar = o[Math.floor(r() * o.length)] }
    else { j = bisa.find(k => k.e === 4) ?? js[0]; if (t.id === 'khade') { const luka = hidup().some(q => q.hp / q.maks < .45), mati = T.some(q => q.hp <= 0), rata = hidup().reduce((a, q) => a + q.hp / q.maks, 0) / hidup().length; j = bisa.find(k => k.id === 'fajar' && (mati || rata < .6)) ?? (!mati && bisa.find(k => k.id === 'pulih' && luka)) ?? js[0]; if (!j) j = js[0] }
      if (t.id === 'zabx' && !jaga && r() < .4 && bisa.some(k => k.id === 'jaga') && j.e !== 4) j = js[1]; if (t.id === 'meer' && gaya === 'bagian' && utuh().length >= 3 && t.e >= 3 && !t.bungkam) j = js[1]; if (t.id === 'aruna' && t.e >= 2 && !N.rapuh && r() < .4 && !t.bungkam && j.e !== 4) j = js[1] }
    t.e = Math.min(D.energiMaks, t.e - j.e); let ek = false;
    if (j.sembuh) { const q = hidup().sort((a, b) => a.hp / a.maks - b.hp / b.maks)[0]; q.hp = Math.min(q.maks, q.hp + q.maks * j.sembuh) } else if (j.sembuhTim) for (const q of T) q.hp = q.hp <= 0 ? q.maks * j.bangkit : Math.min(q.maks, q.hp + q.maks * j.sembuhTim);
    else if (j.jaga) jaga = 1; else { ek = j.semuaBagian && utuh().length ? utuh().map(([k]) => pukul(t, j.x, k, kali)).some(Boolean) : pukul(t, j.x, sasar, kali); tambahBreak(j.break ?? (j.e < 0 ? D.break.dasar : D.break.jurus)); if (j.rapuh) N.rapuh = j.rapuh }
    if (ek && !ekstra && N.hp > 0) { const teman = hidup().filter(q => q !== t && !q.bungkam), cocok = teman.filter(q => utuh().some(([, b]) => b.elemen === q.elemen) || (q.e >= 4 && q.id !== 'khade')); let p = null;
      if (gaya === 'bagian') p = cocok.sort((a, b) => b.daya * (b.e >= 4 ? 3 : 1) - a.daya * (a.e >= 4 ? 3 : 1))[0] ?? null; else if (gaya === 'acak' && teman.length && r() < .5) p = teman[Math.floor(r() * teman.length)];
      if (p) { oper++; giliran(p, D.bonusOper, true) } else giliran(t, 1, true) } };
  const naga = () => { if (N.rusak) { N.rusak = 0; return } aksiNaga++; const sedia = D.serangan.filter(s => !s.bagian || N.b[s.bagian].hp > 0), ulang = riwayat.length > 1 && riwayat.at(-1) === riwayat.at(-2) ? riwayat.at(-1) : null, sisa = sedia.filter(q => q.id !== ulang), op = sisa.length ? sisa : sedia, s = op[Math.floor(r() * op.length)]; riwayat.push(s.id); const h = hidup(), kena = s.semua ? h : [h[Math.floor(r() * h.length)]]; const lebar = jaga ? 1.18 : 1; let penuh = true;
    for (let k = 0; k < s.kena; k++) { const u = r(), ok = u < Math.min(.97, tangkis * lebar), hi = !ok && u < Math.min(.985, (tangkis + hindar) * lebar); if (ok) { tambahBreak(D.break.tangkis); for (const t of kena) t.e = Math.min(D.energiMaks, t.e + (k === 0 ? 1 : 0)) } else { penuh = false; if (!hi) for (const t of kena) { t.hp -= s.d * D.naga.kaliFase[fase()] * (jaga ? .75 : 1); if (s.bungkam) t.bungkam = 1 } } }
    if (penuh) { const t = kena.filter(q => q.hp > 0)[0]; if (t) N.hp -= t.daya * 1.2 } };
  while (ronde++ < 200) { const f = fase(); for (const id of D.naga.aksiPerRonde[f] === 2 ? ['meer', 'aruna', 'naga', 'khade', 'zabx', 'naga'] : ['meer', 'aruna', 'naga', 'khade', 'zabx']) {
      if (id === 'naga') naga(); else { const t = T.find(q => q.id === id); if (t.hp > 0) { if (id === 'zabx') jaga = 0; giliran(t); t.bungkam = 0 } }
      if (N.hp <= 0) return { hasil: 'menang', aksi, ronde, aksiNaga, serentak, oper, riwayat, hancur: 4 - utuh().length, hidup: hidup().length }; if (!hidup().length) return { hasil: 'kalah', aksi, ronde, aksiNaga, serentak, hancur: 4 - utuh().length, hidup: 0 } } if (N.rapuh) N.rapuh-- }
  return { hasil: 'buntu', aksi, ronde } }
export const MAIN = { pemula: { tangkis: .25, hindar: .3 }, sedang: { tangkis: .5, hindar: .3 }, mahir: { tangkis: .85, hindar: .1 } };
if (process.argv[1]?.endsWith('simulasi-tempur.mjs')) for (const [m, p] of Object.entries(MAIN)) for (const g of ['bagian', 'inti', 'acak']) { const a = Array.from({ length: 1000 }, (_, i) => tarung(i + 1, p, g)), md = (k, z = a) => z.map(x => x[k]).sort((x, y) => x - y)[z.length >> 1], v = a.filter(x => x.hasil === 'menang');
  console.log(m.padEnd(7), g.padEnd(7), 'menang', (v.length / 10).toFixed(1) + '%', 'buntu', a.filter(x => x.hasil === 'buntu').length, '| saat menang: aksi', md('aksi', v), 'ronde', md('ronde', v), 'aksi naga', md('aksiNaga', v), 'break', md('serentak', v), 'bagian hancur', md('hancur', v), 'oper', md('oper', v)) }
