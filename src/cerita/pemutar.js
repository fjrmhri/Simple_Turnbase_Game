import { U } from '../adegan/bahan.js';
import { dunia, pakaiSet, aturPalet } from '../adegan/dunia.js';
import { daftarkan, scene } from '../adegan/panggung.js';
import { jam, lampu, partikel, pasca } from '../adegan/putaran.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { pengacak } from '../adegan/alam/dasar.js';
import { tirai } from '../ui/tirai.js';
import { ubah, gudang } from '../gudang.js';
import { kunci } from './gerak.js';

const AWAL_LINGKUNGAN = 20;

/** Pemutar umum: memainkan satu data adegan pada detik mana pun. Urutan dan durasi ada di adegan.js. */
function buatPemutar() {
  let def = null;
  let t = 0;
  let klip = [];
  let pelaku = [];
  let efek = null;
  let naga = null;
  let kameraKunci = null;
  let akhir = null;

  const konteks = () => ({
    tokoh: dunia.tokoh, warga: dunia.warga, naga: dunia.naga, arena: dunia.arena, P: partikel, lampu, acak: pengacak(500 + def.no),
    tumbang: gudang().hasil?.tumbang ?? [],
    tambahBenda: (o) => scene.add(o), buangBenda: (o) => { o.removeFromParent(); o.geometry?.dispose(); },
  });

  function pasang(d, sambung = false) {
    efek?.buang?.();
    def = d;
    t = 0;
    const c = konteks();
    if (!sambung) jam.lingkungan = AWAL_LINGKUNGAN;
    const geser = jam.lingkungan;
    const lokal = (f) => (f ? (te) => f(te - geser) : null);
    pakaiSet({ ...d, palet: Array.isArray(d.palet) ? d.palet[0] : d.palet });
    if (Array.isArray(d.palet)) aturPalet(d.palet, d.cahaya, 0);
    klip = [];
    pelaku = [];
    const peran = [...Object.entries(d.tokoh?.(c) ?? {}).map(([n, p]) => [dunia.tokoh[n], p]), ...Object.entries(d.warga?.(c) ?? {}).map(([i, p]) => [dunia.warga[i], p])];
    const tampil = new Set(peran.map(([o]) => o));
    for (const o of [...Object.values(dunia.tokoh), ...dunia.warga]) if (!d.biarkanTokoh || dunia.warga.includes(o)) o.akar.visible = tampil.has(o);
    for (const [o, p] of peran) {
      if (!o) continue;
      o.hentikan();
      o.sandang(!!p.sandang);
      o.ulangKain();
      o.lemaskan();
      o.pegang = p.pegang ? Object.fromEntries(Object.entries(p.pegang).map(([s, f]) => [s, (te, k) => f(te - geser, k)])) : null;
      o.raut = lokal(p.raut);
      // pandang boleh mengembalikan titik atau fungsi titik
      o.pandang = p.pandang ? (te) => { const v = p.pandang(te - geser); return typeof v === 'function' ? v() : v; } : null;
      o.u.uRedup.value = o.u.uKena.value = o.u.uAura.value = 0;
      for (const s of Object.values(o.senjata)) s.nyala = 0;
      klip.push({ o, daftar: p.klip, i: 0 });
      pelaku.push({ o, p });
    }
    naga = d.naga?.(c) ?? null;
    if (dunia.naga) {
      dunia.naga.akar.visible = !!naga;
      if (naga) {
        if (!d.hancurTetap) dunia.naga.pulihkan(); else dunia.naga.gerak.ulangTapak();
        dunia.naga.perankan((te) => naga.pose(te - geser));
        if (naga.diArena) dunia.naga.diArena();
        dunia.naga.gerak.saatLangkah(() => {});
      }
    }
    dunia.cahayaMulut = naga?.cahayaMulut ?? 0;
    kameraKunci = typeof d.kamera === 'function' ? d.kamera() : d.kamera;
    efek = d.efek?.(c) ?? null;
    akhir = null;
    sutradara.lebar = true;
    sutradara.parallax.s.kuat = 0.6;
    sutradara.condong.set(0, 0, 0);
    sutradara.pengikut = null;
    if (dunia.arena) { dunia.arena.angkat.value = 0; for (const g of dunia.arena.gempa) g.w = 0; dunia.arena.motif.uDenyut.value = 0; dunia.arena.motif.uRetak.value = 0; }
    U.hembus.value.w = 0;
    U.siluet.value = 0;
    tirai.gelap(0);
    ubah({ teks: null, bilah: true });
    peragakan();
  }

  // menempatkan pelaku pada detik t sebelum tokoh dan naga dilangkahkan
  function peragakan() {
    for (const k of klip) {
      while (k.i < k.daftar.length && t >= k.daftar[k.i][0]) {
        const [, nama, o] = k.daftar[k.i];
        k.o.putar(nama, { ...o, pudar: k.i === 0 ? 0 : undefined });
        k.i += 1;
      }
    }
    for (const { o, p } of pelaku) {
      o.letak(...p.jalur(t));
      o.bertarung = typeof p.bertarung === 'function' ? p.bertarung(t) : !!p.bertarung;
      if (p.nyala && o.senjata.r) o.senjata.r.nyala = p.nyala(t);
    }
    if (naga) {
      naga.letak?.(dunia.naga, t);
      dunia.naga.u.uRetak.value = naga.retak?.(t) ?? 0;
    }
    if (Array.isArray(def.palet)) aturPalet(def.palet, def.cahaya, def.palet[2](t));
    const k = kunci(kameraKunci, t, !def.berhenti);
    sutradara.tulis(k);
    dunia.waktuAdegan = t;
    const x = def.teks;
    const tampil = x && t >= x.dari && t < x.sampai;
    const kini = gudang().teks;
    if (!!kini !== !!tampil || (tampil && kini.isi !== x.isi)) ubah({ teks: tampil ? { oleh: x.oleh ?? null, isi: x.isi } : null });
  }

  function sesudah() {
    if (!def || !efek) return;
    const h = efek(t) ?? {};
    akhir = h;
    sutradara.guncang.v = h.guncang ?? 0;
    if (dunia.set === 'arena') {
      dunia.arena.keadaan.suluh = h.suluh ?? 0;
      if (h.tungkuUtuh !== undefined) dunia.arena.tungku.visible = h.tungkuUtuh;
      if (h.pecahan !== undefined) dunia.arena.sisa.visible = h.pecahan;
      dunia.arena.motif.uRetak.value = h.retakLantai ?? 0;
    }
    if (h.berkas !== undefined || def.panas) pasca.atur({ ...def.pasca, berkas: h.berkas ?? def.pasca.berkas ?? null, panas: def.panas ? dunia.koto?.titikPanas() ?? [] : [] });
    if (h.gelap !== undefined) tirai.gelap(h.gelap);
  }
  daftarkan(() => { if (def) sesudah(); }, 15);

  return {
    get def() { return def; },
    get t() { return t; },
    get akhir() { return akhir; },
    pasang,
    /** Memajukan adegan ke detik `baru`; dipanggil sebelum bingkai digambar. */
    ke(baru) { t = baru; peragakan(); },
    lepas() { efek?.buang?.(); def = null; efek = null; naga = null; pelaku = []; klip = []; sutradara.guncang.v = 0; },
  };
}
export const pemutar = buatPemutar();
