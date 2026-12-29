import * as T from 'three';
import { DATA, cariJurus } from '../tempur/data.js';
import { buatMesin } from '../tempur/mesin.js';
import { bagianUtuh } from '../tempur/aturan.js';
import { U } from '../adegan/bahan.js';
import { NAMA_TOKOH, aturPalet, dunia, pakaiSet } from '../adegan/dunia.js';
import { FOV_GILIRAN, TEMPAT, poseGiliran } from '../adegan/kamera/tata.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { daftarkan, kamera, scene } from '../adegan/panggung.js';
import { jam, partikel, pasca, lampu } from '../adegan/putaran.js';
import { buatSemburan } from '../adegan/alam/api.js';
import { pengacak } from '../adegan/alam/dasar.js';
import { audio } from '../audio/pemutar.js';
import { gudang, ubah } from '../gudang.js';
import { parameter } from '../parameter.js';
import { waktu } from '../waktu.js';
import { angka } from '../ui/angka.js';
import { tirai } from '../ui/tirai.js';
import { JURUS, gerakkan, hentikanGerakan, langkahGerakan, serempak, siaga, titikBagian } from './jurus.js';
import { lajuLambat, nyataUntuk, PULIH_LAMBAT } from './lambat.js';
import { bersihkanEfek, buatCincinGiliran, buatCincinTangkis, buatPerisaiTim, cincin, debu, efek, kilat, percikan, retakLantai, sabitCakar, serpihan } from './efek.js';
import { buatPeran } from './peran.js';
import { PIJAK } from './ayunan.js';
import { PULIH, WILAYAH, buatPeranNaga, waktuKena } from './peranNaga.js';
import { kelompokkan, namaBagian, tampilDari, terapkanTampil } from './tampil.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { smoothstep: halus, lerp } = T.MathUtils;
const acak = pengacak(301);
const WARNA_PECAH = { kepala: ['#d8c8a4', '#26977f'], sayap: ['#f08038', '#8a2a1a'], cakar: ['#d8c8a4', '#186e6c'], ekor: ['#26977f', '#ffb347'] };
const BUNYI_SERANGAN = { semburan: 'naga-sembur', cakaran: 'naga-cakar', gelombang: 'naga-sembur', sapuan: 'naga-ekor', auman: 'naga-auman' };
const KALIMAT = {
  fase2: { oleh: 'Naga Kampar', isi: 'Kekuatan ini... lebih, aku mau lebih!' }, fase3: { oleh: 'Naga Kampar', isi: 'Kalau bukan milikku, biarlah jadi abu!' },
  break: { oleh: 'Aruna', isi: 'Sekarang, bersama!' }, tumbang: { isi: 'Bertahan! Kita pulang berempat!' }, fajar: { oleh: 'Khade', isi: 'Bangun. Rumah kita menunggu.' },
};
// kamera serangan tunggal berada di sisi yang lebih terbuka; satu saudara yang menghalangi melompat mundur
const SISI_KAMERA = { meer: -1, aruna: -1, zabx: 1, khade: 1 };
const PENGHALANG = { aruna: 'meer', zabx: 'khade' };
const TERTUA = ['zabx', 'aruna', 'khade', 'meer'];

/** Pengendali pertarungan: menghubungkan mesin tempur, antarmuka, dan koreografi. */
function buatTarung() {
  const peran = buatPeran();
  const peranNaga = buatPeranNaga();
  let mesin = null;
  let tampil = null;
  let aktif = false;
  let perintah = null;
  let antre = [];
  let laju = 1;
  let henti = 0;
  let terakhir = 0;
  let serangan = null; // keadaan serangan naga yang sedang diputar
  let ulang = false;
  let faseKini = { dari: 1, ke: 1, mulai: -9 };
  let mulaiMain = 0;
  let sudah = {};
  let akhir = null;
  let perisai = null;
  let cincinGiliran = null;
  let semburan = null;
  let dijeda = false;
  let bebasCepat = false;
  let suaraApi = null; // suasana api hanya pada fase 3

  // ---- gerak lambat setelah tangkisan: seluruh jam permainan melambat, jadi pukulan berikutnya ikut mundur dan tetap adil ----
  let lambat = null; // { dalam, tahan, mulai (ms nyata) }
  function lambatkan(dalam, tahan) {
    if (parameter.beku) return;
    lambat = { dalam, tahan, mulai: performance.now() };
    waktu.lajukan(dalam);
    if (serangan) jadwalkanBunyi();
  }
  function langkahLambat() {
    if (!lambat || dijeda) return;
    const sejak = performance.now() - lambat.mulai;
    waktu.lajukan(lajuLambat(lambat, sejak));
    if (sejak >= lambat.tahan + PULIH_LAMBAT) lambat = null;
  }
  function hentikanLambat() { lambat = null; waktu.lajukan(1); }

  // ---- jam: mengikuti jam permainan, melambat saat henti, dan dipercepat 2x untuk jurus yang sudah pernah dilihat ----
  function sumber() {
    langkahLambat();
    const kini = waktu.kini();
    let lewat = Math.max(0, kini - terakhir) / 1000;
    terakhir = kini;
    if (dijeda) return [0];
    if (serangan) { henti = 0; } else if (henti > 0) { const a = Math.min(henti, lewat); henti -= a; lewat -= a; if (lewat <= 0) return [0]; }
    lewat = Math.min(lewat * laju, 2.5);
    const n = Math.max(1, Math.ceil(lewat / 0.05));
    return Array(n).fill(lewat / n);
  }

  daftarkan((_, dt) => {
    if (!aktif) return;
    peran.langkah(dt * 1000);
    langkahGerakan(dt);
    peranNaga.langkah(dt);
    if (serangan) efekSerangan();
    if (penyerang) singkirkanPenghalang();
    const k = Math.min(1, (jam.lingkungan - faseKini.mulai) / 1.5);
    if (faseKini.dari !== faseKini.ke || k < 1) aturPalet([`fase${faseKini.dari}`, `fase${faseKini.ke}`], {}, halus(k, 0, 1));
    const m = dunia.arena.motif;
    m.uRetak.value += ([0, 0, 0.5, 1][tampil?.fase ?? 1] - m.uRetak.value) * Math.min(1, dt * 1.6);
    m.uDenyut.value *= Math.exp(-dt * 1.4);
    dunia.arena.angkat.value *= Math.exp(-dt * 2);
    U.hembus.value.w *= Math.exp(-dt * 2.6);
    sentuh.merah *= Math.exp(-dt * 7);
    tirai.merah(sentuh.merah);
  }, 0);
  // kedalaman bidang hanya pada bidikan jurus besar, tidak pernah saat memilih aksi atau menangkis
  let pokok = null;
  daftarkan(() => { if (aktif && pokok) pasca.atur({ fokus: { jarak: kamera.position.distanceTo(pokok()), lebar: 9, kabur: 1.7 } }); }, 31);
  const pusatkan = (f) => { pokok = f; if (!f) pasca.atur({}); };
  const cincinTangkis = buatCincinTangkis();
  const sentuh = { merah: 0 };

  /** Selama satu tokoh menyerang, saudara yang terlalu dekat dengan lensa atau menutupi penyerang larut sebentar. */
  let penyerang = null;
  const [DEKAT_LENSA, JARI_HALANG] = [4.6, 0.75];
  function singkirkanPenghalang() {
    const tuju = dunia.tokoh[penyerang].titikTulang('chest').sub(kamera.position);
    const jauh = tuju.length();
    tuju.divideScalar(jauh);
    for (const n of NAMA_TOKOH) {
      const o = dunia.tokoh[n];
      if (n === penyerang) { o.hilang = false; continue; }
      const p = o.titikTulang('chest').sub(kamera.position);
      const depan = p.dot(tuju);
      const longgar = o.hilang ? 1.15 : 1;
      o.hilang = p.length() < DEKAT_LENSA * longgar || (depan > 0 && depan < jauh - 0.6 && p.addScaledVector(tuju, -depan).length() < JARI_HALANG * longgar);
    }
  }
  function atasiPenyerang(id) {
    penyerang = id;
    if (!id) for (const o of Object.values(dunia.tokoh)) o.hilang = false;
  }

  /** Saudara yang akan berada di balik tombol aksi larut selama pemain memilih, lalu muncul lagi. */
  const BATAS_TOMBOL = 0.63;
  function rapikanTim(id) {
    const kam = id ? new T.PerspectiveCamera(FOV_GILIRAN, kamera.aspect, 0.1, 100) : null;
    if (kam) { const q = poseGiliran(id); kam.position.copy(q.pos); kam.lookAt(q.tatap); kam.updateMatrixWorld(); }
    for (const n of NAMA_TOKOH) {
      const o = dunia.tokoh[n];
      o.hilang = false;
      if (!kam || n === id) continue;
      const v = V(TEMPAT[n][0], 1.2, TEMPAT[n][1]).project(kam);
      o.hilang = v.z < 1 && v.x * 0.5 + 0.5 > BATAS_TOMBOL && v.x < 1.25;
    }
  }

  // ---- antarmuka ----
  const segarkan = (x = {}) => ubah({ tarung: tampil, ...x });
  function kalimat(k, oleh = null) {
    const isi = { oleh: oleh ?? KALIMAT[k].oleh, isi: KALIMAT[k].isi, k: Date.now() };
    ubah({ kalimat: isi });
    peran.mulai((function* () { yield 3200; if (gudang().kalimat === isi) ubah({ kalimat: null }); })());
  }
  function tulisan(isi, lama = 900) {
    ubah({ tulisan: { ...isi, k: `${performance.now()}` } });
    const milik = gudang().tulisan;
    peran.mulai((function* () { yield lama; if (gudang().tulisan === milik) ubah({ tulisan: null }); })());
  }
  function petunjuk(kunci, isi) {
    if (gudang().pengaturan.petunjuk[kunci] || parameter.beku) return false;
    ubah({ petunjuk: { kunci, isi } });
    return true;
  }
  function petunjukSelesai(kunci) {
    if (gudang().petunjuk?.kunci !== kunci) return;
    ubah({ petunjuk: null });
    gudang().atur({ petunjuk: { ...gudang().pengaturan.petunjuk, [kunci]: true } });
  }
  const nyalakanAura = (o, warna, lama = 0.5) => { o.u.uAuraWarna.value.set(warna); efek(lama, (u) => { o.u.uAura.value = 0.8 * (1 - u); }, { selesai: () => { o.u.uAura.value = 0; } }); };

  // ---- peristiwa mesin menjadi tampilan ----
  function terapkan(e, opsi = {}) {
    tampil = terapkanTampil(tampil, e);
    const { tokoh } = dunia;
    switch (e.jenis) {
      case 'kena': {
        const p = titikBagian(e.sasaran);
        const w = tokoh[e.oleh].ciri.warna;
        angka.tambah({ teks: String(e.jumlah), titik: p, kelas: e.lemah ? 'lemah' : '', warna: e.lemah ? w : null, keterangan: e.lemah ? 'Lemah!' : null });
        const besar = opsi.besar ?? 1;
        peranNaga.kena(e.sasaran, Math.min(1.7, 0.7 + besar * 0.35), p.x - tokoh[e.oleh].akar.position.x);
        peranNaga.kedip[WILAYAH[e.sasaran]] = e.lemah ? 0.42 : 0.32;
        percikan(p, { n: Math.round(24 + 18 * besar), laju: 4 + 2 * besar, warna: opsi.cahaya ? ['#fff4d0', '#ffe9a8'] : opsi.logam ? ['#d8e4ee', '#ffd890'] : ['#ffb45a', '#fff0c8'], ukuran: 0.1 + 0.03 * besar });
        kilat(p, { ukuran: 1.6 + besar, lampuKuat: 9 + 5 * besar, warna: opsi.cahaya ? '#fff0c0' : '#ffc070' });
        if (e.lemah) cincin(p, { warna: w, dari: 0.3, ke: 1.8, lama: 0.4 });
        if (opsi.api) serpihan(p, { n: 5, warna: ['#3a2420'], besar: 0.09 });
        break;
      }
      case 'bagianHancur': {
        const p = titikBagian(e.bagian);
        peranNaga.hancur(e.bagian);
        serpihan(p, { n: 34, warna: WARNA_PECAH[e.bagian], besar: 0.24, laju: 6, lama: 1.6 });
        percikan(p, { n: 50, laju: 9, lama: 0.8, ukuran: 0.17 });
        cincin(p, { warna: '#ffd27a', ke: 4.5, lama: 0.55, tebal: 0.09 });
        audio.bunyikan('tempur-hancur');
        audio.bunyikan('naga-auman', { db: -7, laju: 1.1, saat: audio.kini() + 0.16, potong: 1.3 });
        const hilang = e.seranganHilang.map((s) => DATA.serangan[s].nama).join(', ');
        tulisan({ jenis: 'hancur', isi: { kepala: 'Tanduk patah', sayap: 'Sayap robek', cakar: 'Cakar patah', ekor: 'Ekor putus' }[e.bagian], anak: `${hilang} hilang` }, 1700);
        sutradara.hentak(0.1);
        break;
      }
      case 'pakaiEnergi': if (e.jumlah < 0 && !serangan) angka.tambah({ teks: `+${-e.jumlah} Energi`, titik: tokoh[e.tokoh].akar.position.clone().add(V(0, 2.5, 0)), kelas: 'energi' }); break;
      case 'pulih': if (e.jumlah > 0) angka.tambah({ teks: `+${e.jumlah}`, titik: tokoh[e.tokoh].akar.position.clone().add(V(0, 2.3, 0)), kelas: 'pulih' }); break;
      case 'bangkit': bangkitkan(e.tokoh, e.hp); break;
      case 'balasan': {
        const p = titikBagian('inti');
        angka.tambah({ teks: String(e.jumlah), titik: p, warna: tokoh[e.tokoh].ciri.warna, keterangan: 'Balasan' });
        peranNaga.kena('inti', 1.3);
        peranNaga.kedip[0] = 0.7;
        percikan(p, { n: 34, laju: 8 });
        break;
      }
      case 'status':
        if (e.nama === 'jaga') { perisai.aktif(e.aktif); }
        if (e.nama === 'zirah') { const u = dunia.naga.u.uRapuh; const ke = e.aktif ? 1 : 0; const dari = u.value; efek(0.5, (x) => { u.value = lerp(dari, ke, x); }, { selesai: () => { u.value = ke; } }); }
        if (e.nama === 'bungkam' && e.aktif) angka.tambah({ teks: 'Bungkam', titik: tokoh[e.sasaran].akar.position.clone().add(V(0, 2.6, 0)), kelas: 'bungkam' });
        break;
      case 'niat': if (e.berubah) audio.bunyikan('ui-sorot', { db: 2 }); break;
      default:
    }
    segarkan();
  }

  function bangkitkan(id, hp) {
    const o = dunia.tokoh[id];
    o.putar('Death_A', { sekali: true, laju: -1.1, dari: 0.79, pudar: 0.05 });
    efek(0.8, (u) => { o.u.uRedup.value = 1 - u; }, { selesai: () => { o.u.uRedup.value = 0; } });
    angka.tambah({ teks: `+${hp}`, titik: o.akar.position.clone().add(V(0, 2.2, 0)), kelas: 'pulih', keterangan: 'Bangkit' });
    peran.mulai((function* () { yield 780; siaga(o); })());
  }
  function tumbangkan(id) {
    const o = dunia.tokoh[id];
    o.putar('Death_A', { sekali: true, pudar: 0.08 });
    efek(1, (u) => { o.u.uRedup.value = 0.75 * u; }, { selesai: () => { o.u.uRedup.value = 0.75; } });
    debu(o.akar.position.clone(), { n: 8, jari: 1.1, besar: 0.5 });
    if (!sudah.tumbang) {
      sudah.tumbang = true;
      const penutur = TERTUA.find((n) => tampil.tokoh[n].hp > 0);
      if (penutur) kalimat('tumbang', DATA.tokoh[penutur].nama);
    }
  }

  // ---- urutan utama ----
  function* alur() {
    yield* putarAntrean();
    for (;;) {
      const s = mesin.lihat();
      if (s.status === 'menang' || s.status === 'kalah') { yield* selesai(s.status); return; }
      if (s.status === 'seranganNaga') yield* giliranNaga(); else yield* giliranTokoh(s);
    }
  }
  const antrekan = (ev) => { antre.push(...ev); };

  function* putarAntrean() {
    while (antre.length) {
      const e = antre.shift();
      if (e.jenis === 'gantiFase') yield* gantiFase(e);
      else if (e.jenis === 'breakPenuh') yield* breakPenuh(e);
      else if (e.jenis === 'breakSelesai') { terapkan(e); peranNaga.bangkit(); audio.bunyikan('naga-auman', { db: -6 }); yield 650; } else if (e.jenis === 'aksiTambahan') {
        terapkan(e);
        audio.bunyikan('tempur-tambahan');
        tulisan({ jenis: 'tambahan', isi: 'Aksi tambahan', warna: dunia.tokoh[e.tokoh].ciri.warna }, 900);
        nyalakanAura(dunia.tokoh[e.tokoh], dunia.tokoh[e.tokoh].ciri.warna, 0.7);
        yield 260;
      } else if (e.jenis === 'balasan') yield* balas(e); else terapkan(e);
    }
  }

  /** Hadiah tangkisan penuh: naga terhuyung dan sasaran pertama langsung menyerang balik. */
  function* balas(e) {
    const o = dunia.tokoh[e.tokoh];
    segarkan({ tahap: 'mainkan' });
    peranNaga.hancurRingan();
    tulisan({ jenis: 'balasan', isi: 'Serangan balik', warna: o.ciri.warna }, 1100);
    nyalakanAura(o, o.ciri.warna, 0.6);
    // bidikan lebar dari sisi yang sama dengan kamera serangan, supaya naga dan saudara lain tetap utuh di layar
    sutradara.pindah({ pos: V(sutradara.kini.pos.x < 0 ? -9 : 9, 3.6, 11.6), tatap: V(dunia.naga.titik('p13').x * 0.6, 2.9, -2), fov: 48 }, 0.42);
    atasiPenyerang(e.tokoh);
    yield 220;
    let sudahKena = false;
    yield* JURUS[{ aruna: 'tebas', meer: 'percik', khade: 'sinar', zabx: 'hantam' }[e.tokoh]]({
      o, sasaran: 'inti', rekan: null, jumlah: 1, kameraTetap: true,
      kena: (_, opsi = {}) => { sudahKena = true; terapkan(e); henti = 0.1; sutradara.hentak(0.08); if (opsi.cahaya) kilat(titikBagian('inti'), { warna: '#fff0c0', ukuran: 3 }); },
    });
    atasiPenyerang(null);
    if (!sudahKena) terapkan(e);
    o.akar.position.set(TEMPAT[e.tokoh][0], 0.02, TEMPAT[e.tokoh][1]);
    o.akar.rotation.y = poseHadap(e.tokoh);
  }

  function kameraGiliran(id, lama = 0.4) {
    const ke = poseGiliran(id);
    // meluncur lewat lengkung di belakang tim supaya tidak menembus tokoh
    const a = sutradara.kini.pos;
    const geser = Math.abs(a.x - ke.pos.x);
    const lengkung = geser > 1.5 && a.z > 4 ? V(0, 0.35, Math.min(2.6, 0.35 * geser)) : null;
    sutradara.lebar = false;
    sutradara.parallax.s.kuat = 1;
    sutradara.pindah(ke, lama, { lengkung });
  }

  function* giliranTokoh(s) {
    const id = s.giliran;
    const o = dunia.tokoh[id];
    const awal = antre.length ? antre.shift() : null;
    if (awal) terapkan(awal);
    tampil = tampilDari(s);
    peranNaga.hadapi(id);
    pandangiNaga();
    o.akar.rotation.y = poseHadap(id);
    kameraGiliran(id);
    cincinGiliran.di(TEMPAT[id][0], TEMPAT[id][1], o.ciri.warna);
    U.siluet.value = 0;
    perintah = null;
    const tambahan = s.status === 'aksiTambahan';
    rapikanTim(id);
    segarkan({ tahap: 'pilihAksi', sorot: 0, pilihan: null });
    if (tambahan) petunjuk('oper', 'Pakai lagi, atau oper ke saudaramu.');
    else if (!petunjuk('serang', 'Pilih serangan. Serangan dasar mengisi Energi.')) { /* sudah pernah */ }
    yield () => perintah !== null;
    const p = perintah;
    perintah = null;
    petunjukSelesai('serang');
    petunjukSelesai('sasaran');
    petunjukSelesai('oper');
    rapikanTim(null);
    segarkan({ tahap: 'mainkan', pilihan: null });
    sutradara.condong.set(0, 0, 0);
    dunia.naga.u.uSorot.value.fill(0);
    cincinGiliran.mati();
    sutradara.parallax.s.kuat = 0.3;
    if (p.jenis === 'oper') { yield* oper(p); return; }
    yield* aksi(p);
  }

  function* oper(p) {
    const [a, b] = [dunia.tokoh[p.dari], dunia.tokoh[p.ke]];
    antrekan(mesin.kirim(p));
    a.akar.rotation.y = Math.atan2(b.akar.position.x - a.akar.position.x, b.akar.position.z - a.akar.position.z);
    a.putar('Interact', { sekali: true, pudar: 0.1, laju: 1.6 });
    audio.bunyikan('tempur-tambahan', { laju: 1.12 });
    const [x, y] = [a.akar.position.clone().add(V(0, 1.5, 0)), b.akar.position.clone().add(V(0, 1.5, 0))];
    efek(0.45, (u) => { for (let i = 0; i < 14; i += 1) { const k = Math.max(0, u - i * 0.02); const q = x.clone().lerp(y, k); partikel.percik.tambah(q.x, q.y + Math.sin(Math.PI * k) * 0.9, q.z, 0.5 * (1 - i / 15), b.ciri.warna, 1.4); } });
    yield 430;
    nyalakanAura(b, b.ciri.warna, 0.8);
    a.akar.rotation.y = poseHadap(p.dari);
    siaga(a);
    antre = antre.filter((e) => { if (e.jenis === 'giliran') return true; terapkan(e); return false; });
  }

  function* aksi(p) {
    const id = p.tokoh;
    const o = dunia.tokoh[id];
    const jurus = cariJurus(id, p.jurus);
    const { awal, pukulan, sesudah } = kelompokkan(mesin.kirim(p));
    for (const e of awal) if (e.jumlah > 0) terapkan(e); else pukulan.at(-1)?.push(e);
    const nyata = pukulan[0]?.find((e) => e.jenis === 'kena')?.sasaran ?? p.sasaran;
    const { jurusDilihat } = gudang().pengaturan;
    bebasCepat = !!jurusDilihat[p.jurus];
    laju = 1;
    if (p.jurus === 'fajar') kalimat('fajar');
    let sudahKena = 0;
    const kena = (i, opsi = {}) => {
      const tampilkan = jurus.semuaBagian ? [pukulan[i]] : pukulan;
      sudahKena = Math.max(sudahKena, i + 1);
      for (const g of tampilkan) for (const e of g ?? []) terapkan(e, opsi);
      if (opsi.henti) henti = opsi.henti / 1000;
      sutradara.hentak(Math.min(0.12, opsi.hentak ?? 0.05 * (opsi.besar ?? 1)));
    };
    if (jurus.energi >= 4) pusatkan(jurus.sasaran === 'naga' && p.jurus !== 'langit' ? () => titikBagian(nyata) : () => o.titikTulang('chest'));
    if (jurus.sasaran === 'naga' || jurus.semuaBagian) atasiPenyerang(id);
    yield* JURUS[p.jurus]({ o, sasaran: nyata, rekan: dunia.tokoh[p.sasaran], jumlah: pukulan.length, kena });
    atasiPenyerang(null);
    pusatkan(null);
    if (!sudahKena) kena(0);
    laju = 1;
    bebasCepat = false;
    if (!jurusDilihat[p.jurus]) gudang().atur({ jurusDilihat: { ...jurusDilihat, [p.jurus]: true } });
    o.akar.position.set(TEMPAT[id][0], 0.02, TEMPAT[id][1]);
    o.akar.rotation.y = poseHadap(id);
    antrekan(sesudah);
    yield* putarAntreanSampaiGiliran();
  }
  // giliran berikutnya diterapkan oleh pemiliknya supaya HUD berubah bersamaan dengan kamera
  function* putarAntreanSampaiGiliran() {
    const g = antre.findIndex((e) => e.jenis === 'giliran');
    if (g < 0) { yield* putarAntrean(); return; }
    const ekor = antre.splice(g);
    yield* putarAntrean();
    antre = ekor;
  }

  // ---- giliran naga ----
  function* giliranNaga() {
    const g = antre.find((e) => e.jenis === 'giliran');
    antre = [];
    if (g) terapkan(g);
    for (;;) {
      const asal = tampil;
      const hasil = yield* satuSerangan();
      if (hasil !== 'ulang') return;
      tampil = asal;
      bersihkanSerangan();
      for (const e of mesin.kirim({ jenis: 'ulangiSerangan' })) terapkan(e);
      segarkan({ tarung: tampil });
    }
  }

  function kameraNaga(sasaran, id) {
    sutradara.lebar = false;
    sutradara.parallax.s.kuat = 0;
    if (sasaran.length === 1) {
      const [x, z] = TEMPAT[sasaran[0]];
      const n = dunia.naga;
      const nk = n.gerak.pose().nk;
      // dari samping seperti konsep tangkis: sasaran di kiri, naga di kanan
      const tengah = V(lerp(x, nk, 0.5), 2.55, lerp(z, -3.5, 0.52));
      const maju = V(nk - x, 0, -3.5 - z).normalize();
      const kanan = V(-maju.z, 0, maju.x);
      sutradara.pindah({ pos: tengah.clone().addScaledVector(kanan, 11.6 * SISI_KAMERA[sasaran[0]]).addScaledVector(maju, -3.4).setY(2.1), tatap: tengah.clone().addScaledVector(maju, 0.9).setY(id === 'auman' ? 3.3 : 2.9), fov: 57 }, 0.45);
      const h = PENGHALANG[sasaran[0]];
      if (h && tampil.tokoh[h].hp > 0) {
        const o = dunia.tokoh[h];
        o.putar('Dodge_Backward', { sekali: true, pudar: 0.08 });
        gerakkan(o, V(TEMPAT[h][0], 0.02, TEMPAT[h][1]).addScaledVector(maju, -4.4), 360);
      }
    } else sutradara.pindah({ pos: V(0.3, 6, 17.4), tatap: V(0.6, 2.3, -1.6), fov: 49 }, 0.45);
  }

  function* satuSerangan() {
    const s = mesin.lihat();
    const { serangan: id, sasaran } = s.niat;
    const { pengaturan } = gudang();
    pandangiNaga();
    peranNaga.hadapi(sasaran.length === 1 ? sasaran[0] : 'aruna');
    segarkan({ tahap: 'seranganNaga', pilihan: null });
    cincinGiliran.mati();
    kameraNaga(sasaran, id);
    yield 480;
    const pertama = petunjuk('tangkis', 'Klik kiri atau Spasi tepat sebelum kena untuk menangkis.');
    const kecepatan = pertama ? 0.6 : 1;
    const isyarat = waktu.kini() + 120;
    mesin.kirim({ jenis: 'mulaiSerangan', waktu: isyarat, laju: kecepatan, lebar: pengaturan.jendela });
    const K = waktuKena(id, kecepatan);
    const mulai = jam.lingkungan + 0.12;
    serangan = { id, sasaran, K, isyarat, mulai, laju: kecepatan, hasil: K.map(() => null), lebar: mesin.lihat().serangan?.lebar ?? 1, tangkis: 0, dicatat: new Set(), bunyi: [], ulang: false, sisa: [] };
    peranNaga.serang(id, mulai, K, sasaran);
    for (const n of sasaran) if (tampil.tokoh[n].hp > 0) dunia.tokoh[n].putar('Blocking', { pudar: 0.3 });
    jadwalkanBunyi();
    audio.redam(true);
    if (id === 'gelombang') partikel.bara.u.uHisap.value.set(dunia.naga.titik('p7').x, 3.4, -5, 0);

    let sisa = [];
    for (;;) {
      if (ulang) { ulang = false; return 'ulang'; }
      const ev = mesin.kirim({ jenis: 'lewat', waktu: waktu.kini() });
      sisa = sisa.concat(tanggapi(ev), serangan.sisa.splice(0));
      if (!mesin.lihat().serangan) break;
      yield undefined;
    }
    audio.redam(false);
    petunjukSelesai('tangkis');
    const selesaiPada = mulai + K.at(-1) + PULIH[id];
    yield () => jam.lingkungan >= selesaiPada || ulang;
    if (ulang) ulang = false;
    bersihkanSerangan();
    for (const n of NAMA_TOKOH) if (tampil.tokoh[n].hp > 0) siaga(dunia.tokoh[n]);
    const h = sasaran.length === 1 ? PENGHALANG[sasaran[0]] : null;
    if (h && tampil.tokoh[h].hp > 0) { const o = dunia.tokoh[h]; o.putar('Running_A', { pudar: 0.1 }); gerakkan(o, V(TEMPAT[h][0], 0.02, TEMPAT[h][1]), 430, { selesai: () => siaga(o) }); }
    antrekan(sisa);
    yield* putarAntreanSampaiGiliran();
    return 'selesai';
  }
  function bersihkanSerangan() {
    cincinTangkis.sembunyi();
    if (serangan) for (const h of serangan.bunyi) if (h && h.saat > audio.kini()) h.henti(0);
    serangan = null;
    peranNaga.hentikanSerangan();
    audio.redam(false);
    partikel.bara.u.uHisap.value.w = 0;
    sentuh.merah = 0;
  }

  /** Menjadwalkan bunyi serangan pada jam audio. Dipanggil ulang saat gerak lambat mulai; yang belum berbunyi dijadwalkan kembali. */
  function jadwalkanBunyi() {
    const { id, K, isyarat, sasaran } = serangan;
    if (!audio.berjalan()) return;
    for (const h of serangan.bunyi) if (h && h.saat > audio.kini()) h.henti(0);
    serangan.bunyi = [];
    // satu titik acuan untuk seluruh serangan supaya jarak antarbunyi persis sama dengan jadwal mesin
    const kiniMain = waktu.kini() - isyarat;
    const acuan = audio.padaPerforma(performance.now());
    const sejak = lambat ? performance.now() - lambat.mulai : 0;
    const pada = (ms) => acuan + (lambat ? nyataUntuk(lambat, sejak, ms - kiniMain) : ms - kiniMain) / 1000;
    const b = (n, ms, o = {}) => { if (ms >= kiniMain - 60 || kiniMain < 0) serangan.bunyi.push(audio.bunyikan(n, { ...o, saat: pada(ms) })); };
    const pan = sasaran.length === 1 ? Math.max(-0.4, Math.min(0.4, TEMPAT[sasaran[0]][0] / 10)) : 0;
    b('naga-isyarat', 0);
    for (const k of K) b('naga-tanda', k * 1000 - 250);
    if (id === 'gelombang') { b('naga-sayap', 60); for (const k of K) { b('naga-sayap', k * 1000 - 380, { db: 3 }); b(BUNYI_SERANGAN[id], k * 1000 - 180, { db: -3, potong: 0.8 }); } } else if (id === 'semburan') for (const k of K) b('naga-sembur', k * 1000 - 170, { potong: 0.55 + 0.25 * (k === K.at(-1)), laju: 1.06 });
    else if (id === 'cakaran') for (const [i, k] of K.entries()) b('naga-cakar', k * 1000 - 90, { laju: 1 + (i % 2) * 0.06, pan });
    else if (id === 'sapuan') b('naga-ekor', K[0] * 1000 - 330);
    else b('naga-auman', K[0] * 1000 - 210);
  }

  /** Menanggapi peristiwa saat serangan berlangsung. Mengembalikan peristiwa yang diputar sesudahnya. */
  function tanggapi(ev) {
    const sisa = [];
    let tunda = false;
    for (const e of ev) {
      if (tunda || ['balasan', 'gantiFase', 'breakPenuh', 'menang', 'kalah', 'niat', 'giliran', 'breakSelesai'].includes(e.jenis)) { tunda = true; sisa.push(e); continue; }
      if (e.jenis === 'ditahan') { serangan.hasil[e.pukulan] = e.cara; terapkan(e); hasilTahan(e); } else if (e.jenis === 'kenaTokoh') { serangan.hasil[e.pukulan] = 'kena'; terapkan(e); hasilKena(e); } else if (e.jenis === 'meleset') tulisan({ jenis: 'meleset', isi: e.alasan === 'terlaluCepat' ? 'Terlalu cepat' : 'Terlambat' }, 520);
      else if (e.jenis === 'tumbang') { terapkan(e); tumbangkan(e.tokoh); } else terapkan(e);
    }
    return sisa;
  }

  function hasilTahan(e) {
    const { sasaran } = serangan;
    if (e.cara === 'tangkis') {
      serangan.tangkis += 1;
      const n = serangan.K.length;
      const terakhirIni = e.pukulan === n - 1;
      const penuh = terakhirIni && serangan.tangkis === n;
      audio.bunyikan('tahan-tangkis', { laju: [1, 1.122, 1.26, 1.335][Math.min(3, serangan.tangkis - 1)] });
      if (terakhirIni) audio.bunyikan('tokoh-hantam', { db: -4, laju: 0.7, tetap: true });
      const pusat = dunia.tokoh[sasaran.length === 1 ? sasaran[0] : 'aruna'].titikTulang('head').add(V(0, 1.1, 0));
      if (sasaran.length > 1) pusat.x = 0.3;
      tulisan({ jenis: 'tangkis', isi: penuh ? 'Sempurna!' : 'Tangkis!', anak: [n > 1 && `${serangan.tangkis} dari ${n}`, e.pukulan === 0 && '+1 Energi'].filter(Boolean).join(', ') || null, ...diLayar(pusat) }, penuh ? 900 : 620);
      // pukulan yang masih disusul pukulan lain hanya melambat sebentar supaya iramanya tetap terbaca
      if (penuh) lambatkan(0.12, 380); else if (terakhirIni) lambatkan(0.2, 220); else lambatkan(0.3, 90);
      pasca.kejut(titikTangkis(sasaran), penuh ? 1 : 0.6);
      sutradara.dorong(penuh ? 7 : 3.5);
      if (penuh) peranNaga.kena('inti', 1.5);
    } else { audio.bunyikan('tahan-hindar'); lambatkan(0.5, 60); tulisan({ jenis: 'hindar', isi: 'Hindar', ...diLayar(dunia.tokoh[sasaran.length === 1 ? sasaran[0] : 'aruna'].titikTulang('head').add(V(0, 1.1, 0))) }, 420); }
    const m = dunia.naga.titik('mulut');
    for (const id of sasaran) {
      const o = dunia.tokoh[id];
      if (tampil.tokoh[id].hp <= 0) continue;
      const p = o.akar.position.clone().add(V(0, 1.35, 0));
      const arah = m.clone().sub(p).setY(0).normalize();
      const q = p.clone().addScaledVector(arah, 0.75);
      if (e.cara === 'tangkis') {
        o.putar('Block_Hit', { sekali: true, pudar: 0.05 });
        o.lentur.mainkan(PIJAK.menahan);
        // tokoh membeku 60 ms di atas gerak lambat
        o.beku = 0.06;
        cincin(q, { hadap: arah, warna: '#bfe9ff', dari: 0.5, ke: 1.5, lama: 0.45, tebal: 0.055, kuat: 3 });
        cincin(q, { hadap: arah, warna: '#9fdcff', dari: 0.9, ke: 2.1, lama: 0.55, tebal: 0.022, kuat: 2 });
        percikan(q, { n: 40, laju: 8, lama: 0.42, arah: arah.clone().multiplyScalar(-0.15), warna: ['#d8f3ff', '#ffc27a', '#ffb45a'], ukuran: 0.12, garisan: 0.09 });
        segitigaPucuk(q, arah);
        kilat(q, { warna: '#ffe2a8', ukuran: 1.9, lampuKuat: 2.4 });
      } else {
        o.putar('Dodge_Backward', { sekali: true, pudar: 0.05 });
        const asal = V(TEMPAT[id][0], 0.02, TEMPAT[id][1]);
        gerakkan(o, asal.clone().addScaledVector(arah, -1.5), 180, { selesai: () => gerakkan(o, asal, 260) });
        bayangan(o);
      }
      peran.mulai((function* () { yield 430; if (tampil.tokoh[id].hp > 0 && serangan) o.putar('Blocking', { pudar: 0.16 }); })());
    }
    if (perisai && tampil.jaga) perisai.kena();
  }
  function hasilKena(e) {
    const o = dunia.tokoh[e.sasaran];
    const p = o.akar.position.clone().add(V(0, 1.2, 0));
    if (!serangan.dicatat.has(e.pukulan)) { serangan.dicatat.add(e.pukulan); audio.bunyikan('tahan-kena'); sentuh.merah = 1; }
    angka.tambah({ teks: String(e.jumlah), titik: p.clone().add(V(0, 1, 0)), kelas: 'sakit' });
    if (e.hp > 0) { o.putar('Hit_A', { sekali: true, pudar: 0.05 }); o.lentur.mainkan(PIJAK.tersentak); }
    o.u.uKenaWarna.value.set('#ff4a30').multiplyScalar(1.6);
    efek(0.22, (u) => { o.u.uKena.value = 0.75 * (1 - u); }, { selesai: () => { o.u.uKena.value = 0; } });
    percikan(p, { n: 18, laju: 5, warna: ['#ff7a4a', '#ffd890'], lama: 0.4 });
    if (e.serangan === 'sapuan' || e.serangan === 'cakaran') debu(o.akar.position.clone(), { n: 7, jari: 1, besar: 0.45 });
    if (tampil.jaga) perisai.kena();
  }
  /** Letak satu titik dunia sebagai persen layar, dijepit di luar kartu tim dan bilah naga. */
  function diLayar(p) {
    const v = p.clone().project(kamera);
    return { x: Math.min(82, Math.max(28, (v.x * 0.5 + 0.5) * 100)), y: Math.min(72, Math.max(24, (-v.y * 0.5 + 0.5) * 100)) };
  }
  function titikTangkis(sasaran) {
    const p = V();
    for (const id of sasaran) p.add(dunia.tokoh[id].akar.position);
    return p.divideScalar(sasaran.length).add(V(0, 1.35, 0));
  }

  // bayangan sisa saat menghindar: tiga jejak cahaya yang tertinggal
  function bayangan(o) {
    const c = o.ciri.warna;
    const jejak = [];
    efek(0.42, (u, t) => {
      if (jejak.length < 5 && t > jejak.length * 0.035) jejak.push({ p: o.titikTulang('chest'), h: o.titikTulang('head'), k: o.akar.position.clone(), t });
      for (const j of jejak) { const k = Math.max(0, 1 - (t - j.t) / 0.3) * 0.34; for (const [q, s] of [[j.p, 1.1], [j.h, 1], [j.k, 0.8]]) partikel.percik.tambah(q.x, q.y + 0.1, q.z, s, c, k, 0, 0.2, 0); }
    });
  }
  // cincin segitiga pucuk rebung di titik benturan
  function segitigaPucuk(p, arah) {
    const g = new T.Group();
    const bahan = new T.MeshBasicMaterial({ color: new T.Color('#ffd27a').multiplyScalar(2), side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const geo = new T.CircleGeometry(0.13, 3);
    for (let i = 0; i < 20; i += 1) { const m = new T.Mesh(geo, bahan); const a = (i / 20) * 6.283; m.position.set(Math.cos(a), Math.sin(a), 0); m.rotation.z = a; m.layers.set(1); g.add(m); }
    g.position.copy(p);
    g.lookAt(p.clone().add(arah));
    scene.add(g);
    const c = bahan.color.clone();
    efek(0.5, (u) => { g.scale.setScalar(lerp(0.7, 1.75, 1 - (1 - u) ** 2)); g.rotateZ(0.02); bahan.color.copy(c).multiplyScalar(1 - u); }, { selesai: () => { g.removeFromParent(); geo.dispose(); bahan.dispose(); } });
  }

  // efek berjalan selama serangan: api, sabit cakar, gelombang, sapuan, auman
  function efekSerangan() {
    const { id, K, mulai, sasaran, dicatat } = serangan;
    const t = jam.lingkungan - mulai;
    if (gudang().pengaturan.penunjuk) cincinTangkis.langkah(t, K, serangan.hasil, sasaran.filter((n) => tampil.tokoh[n].hp > 0), serangan.lebar);
    const naga = dunia.naga;
    if (t < 0) return;
    const sekali = (k, f) => { if (!dicatat.has(k)) { dicatat.add(k); f(); } };
    if (id === 'semburan') {
      const m = naga.titik('mulut');
      const o = dunia.tokoh[sasaran[0]];
      const tuju = o.akar.position.clone().add(V(0, 1.15, 0));
      const isap = halus(t, 0.05, 0.4) * (1 - halus(t, K[0] - 0.22, K[0] - 0.1));
      for (let i = 0; i < 26 && isap > 0; i += 1) { const l = 1 - ((t * 1.9 + i / 26) % 1); const w = i * 2.4; partikel.percik.tambah(m.x + Math.cos(w) * l * 2.2, m.y + Math.sin(w * 1.7) * l * 1.6, m.z + l * 1.8 + Math.sin(w) * l, 0.16 * isap * l, '#ffb45a', 2.2); }
      K.forEach((k, i) => {
        const kuat = halus(t, k - 0.17, k - 0.09) * (1 - halus(t, k + 0.13, k + 0.27));
        if (kuat <= 0) return;
        // api tertahan di titik benturan bila ditangkis
        const ditahan = serangan.hasil[i] === 'tangkis';
        const jauh = halus(t, k - 0.17, k - 0.03);
        const ujung = m.clone().lerp(tuju, ditahan ? 0.9 : jauh * 1.02);
        semburan(partikel, t * 1.6, m, ujung, kuat, { laju: 2.6, lebar: ditahan ? 0.75 : 1.05, lengkung: 0.12, asap: false });
        lampu.tambah(ujung.x, ujung.y + 0.3, ujung.z, '#ff8a3a', (ditahan ? 13 : 28) * kuat, 16, 1.5);
        if (t > k) sekali(`kena${i}`, () => { if (!ditahan) { kilat(tuju, { warna: '#ff8a3a', ukuran: 3, lampuKuat: 24 }); debu(o.akar.position.clone(), { n: 8, jari: 1.5, besar: 0.6, gelap: '#3a2420', terang: '#9a6a50' }); } });
      });
      const usai = t - K.at(-1) - 0.25;
      if (usai > 0 && usai < 1.1) for (let i = 0; i < 6; i += 1) { const l = (usai * 1.3 + i / 6) % 1; partikel.kepul.tambah(m.x + (i % 2 ? 0.35 : -0.35), m.y + 0.6 + l * 1.4, m.z + 0.3 + l * 0.5, 0.14 + l * 0.35, 0.2 + l * 0.8, i / 6, '#4a4048', '#a89aa0', { putar: l }); }
    }
    if (id === 'cakaran') {
      const o = dunia.tokoh[sasaran[0]];
      K.forEach((k, i) => {
        const kiri = i % 2 === 0;
        const n = kiri ? 'telapakdki' : 'telapakdka';
        const siap = halus(t, k - 0.34, k - 0.12) * (1 - halus(t, k + 0.02, k + 0.14));
        if (siap > 0.02) { const q = naga.titik(n); for (let j = -1.5; j <= 1.5; j += 1) partikel.percik.tambah(q.x + j * 0.55, q.y + 0.1, q.z + 1.9, 0.6, '#ffb04a', 0.8 * siap); lampu.tambah(q.x, q.y + 0.3, q.z + 2, '#ffa040', 4 * siap, 6); }
        if (t > k - 0.05) sekali(`cakar${i}`, () => { const p = o.akar.position.clone().add(V(0, 1.35, 0)); p.addScaledVector(naga.titik('mulut').sub(p).normalize(), 0.9); sabitCakar(p, (kiri ? -0.75 : 0.75) + (i > 1 ? 0.2 : 0), { besar: 1.55 }); });
        if (t > k + 0.03) sekali(`tapak${i}`, () => { debu(naga.titik(n).setY(0).add(V(0, 0, 1.4)), { n: 7, jari: 1.3, besar: 0.5 }); });
      });
    }
    if (id === 'gelombang') {
      const h = partikel.bara.u.uHisap.value;
      const c = naga.titik('p7');
      const awalTarik = Math.max(0, ...K.map((k, i) => halus(t, i ? K[i - 1] + 0.1 : 0.15, k - 0.4) * (1 - halus(t, k - 0.38, k - 0.22))));
      h.set(c.x, 3.6, c.z + 1.5, 0.9 * awalTarik);
      K.forEach((k, i) => {
        const u = (t - (k - 0.36)) / 0.62;
        if (u < 0 || u > 1.25) return;
        sekali(`kibas${i}`, () => { U.hembus.value.set(c.x, -5, 13, 2.2); const g = dunia.arena.gempa[i % 2]; efek(0.8, (q) => g.set(c.x, -6, q * 16, 0.42 * (1 - q)), { selesai: () => { g.w = 0; } }); sutradara.guncang.v = 0; });
        const z = lerp(-4.6, 9.8, u);
        const pudar = 1 - halus(u, 0.85, 1.25);
        for (let j = 0; j < 46; j += 1) {
          const x = lerp(-10.5, 11.5, j / 45);
          const zz = z - 0.05 * (x - c.x) ** 2 * 0.35 + 0.35 * Math.sin(j * 1.9 + i);
          const b = (j * 0.377 + i * 0.3) % 1;
          partikel.lidah.tambah(x, 0.03, zz, 0.42, 1.15 + 0.5 * Math.sin(j * 2.3 + t * 9), j % 3 ? '#ff6218' : '#c8380c', 1.1, b, pudar, -0.2);
          if (j % 2) partikel.lidah.tambah(x + 0.12, 0.03, zz + 0.16, 0.26, 0.75, '#ffb040', 1.35, b * 0.6, pudar, -0.2);
          if (j % 3 === 0) partikel.kepul.tambah(x, 0.45, zz - 0.5, 0.55 * pudar, 0.35 + 0.35 * u, b, null, null, { putar: t * 4, api: true });
          partikel.percik.tambah(x, 0.5 + 0.5 * Math.sin(j * 5.1 + t * 13), zz - 0.4 * b, 0.13 * pudar, '#ffc060', 2.4);
        }
        for (const x of [-5, 0.5, 6]) lampu.tambah(x, 1.1, z, '#ff7a2a', 24 * pudar, 12, 1.5);
      });
    }
    if (id === 'sapuan') {
      const k = K[0];
      if (t > 0.1 && t < k - 0.1) { const g = dunia.arena.gempa[0]; g.set(12, -3, 1 + 4 * ((t * 3) % 1), 0.12 * halus(t, 0.1, 0.5)); for (let i = 0; i < 4; i += 1) { const l = (t * 2 + i / 4) % 1; partikel.kepul.tambah(10 + Math.sin(i * 3) * 1.5, 0.1 + l * 0.6, -2 + i, 0.25 + l * 0.4, 0.15 + 0.8 * l, i / 4, '#4a3c44', '#b8a094'); } } else if (t >= k - 0.1) dunia.arena.gempa[0].w = 0;
      const s = halus(t, k - 0.3, k - 0.2) * (1 - halus(t, k + 0.22, k + 0.34));
      if (s > 0) {
        for (const [n, r] of [['p0', 1], ['p1', 1], ['p2', 0.9], ['p3', 0.7]]) { const q = naga.titik(n); partikel.kepul.tambah(q.x, 0.3, q.z, 0.8 * s * r, 0.3, r * 0.5, '#5a4a4c', '#c8b0a0', { putar: t * 3 }); partikel.percik.tambah(q.x, q.y, q.z, 1.2 * s, '#ffb45a', 0.5); }
        sekali('sapu', () => { sapuanAngin(); });
      }
    }
    if (id === 'auman') {
      const k = K[0];
      const redup = halus(t, 0.05, 0.5) * (1 - halus(t, k - 0.2, k));
      partikel.bara.u.uKuat.value = 1 - 0.6 * redup;
      if (t > k - 0.2) for (let i = 0; i < 9; i += 1) if (t > k - 0.2 + i * 0.065) sekali(`aum${i}`, () => { const m = naga.titik('mulut'); const p = dunia.tokoh[sasaran[0]].akar.position.clone().add(V(0, 1.2, 0)); const d = p.clone().sub(m).normalize(); cincinJalan(m, d, m.distanceTo(p) + 2, 0.36, i); });
      if (t > k - 0.16) sekali('getar', () => { dunia.arena.angkat.value = 0.5; U.hembus.value.set(naga.titik('mulut').x, -3, 12, 2.6); });
    }
  }
  function sapuanAngin() {
    const p = Array.from({ length: 40 }, () => ({ r: acak.antara(9, 15.5), y: acak.antara(0.2, 1.6), f: acak.antara(-0.16, 0.16), s: acak.antara(0.3, 0.7) }));
    efek(0.6, (u) => { const w = lerp(1.7, -1.9, u); for (const q of p) { const a = w + q.f; partikel.percik.tambah(dunia.naga.gerak.pose().nb + 1.1 + Math.sin(a) * q.r, q.y, -8.6 + Math.cos(a) * q.r, 0.07, '#ffe0b0', 1.6 * Math.sin(Math.PI * u), Math.cos(a) * 1.5 * q.s, 0, -Math.sin(a) * 1.5 * q.s); } });
  }
  function cincinJalan(asal, arah, jauh, lama, ke) {
    const tebal = [0.035, 0.014, 0.02][ke % 3];
    const m = new T.Mesh(new T.TorusGeometry(1, tebal, 5, 72), new T.MeshBasicMaterial({ color: new T.Color(['#ffe6c0', '#ffb070', '#ffd0a0'][ke % 3]).multiplyScalar(1.7), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    m.layers.set(1);
    m.lookAt(arah);
    scene.add(m);
    const c = m.material.color.clone();
    efek(lama, (u) => { m.position.copy(asal).addScaledVector(arah, jauh * u); m.scale.setScalar((0.45 + 2.3 * u) * (1 - 0.12 * (ke % 3))); m.material.color.copy(c).multiplyScalar(1 - u * 0.75); }, { selesai: () => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } });
  }

  // ---- fase, Break, akhir ----
  function* gantiFase(e) {
    segarkan({ tahap: 'mainkan' });
    cincinGiliran.mati();
    sutradara.parallax.s.kuat = 0;
    if (tampil.naga.jatuh) peranNaga.bangkit();
    const nx = dunia.naga.gerak.pose().nk;
    sutradara.pindah({ pos: V(nx - 2, 3.4, 6.6), tatap: V(nx, 4.9, -4), fov: 48 }, 0.4);
    peranNaga.gantiFase(e.fase);
    audio.bunyikan('naga-hinggap', { db: -2 });
    yield 420;
    terapkan(e);
    faseKini = { dari: faseKini.ke, ke: e.fase, mulai: jam.lingkungan };
    audio.faseTarung(e.fase);
    nyalakanSuaraApi(e.fase);
    audio.bunyikan('naga-auman', { db: 3, laju: 0.92 });
    partikel.bara.atur({ jumlah: 900 + 150 * e.fase });
    sutradara.pindah({ pos: V(nx * 0.3 - 0.6, 2.8, 15.4), tatap: V(nx, 6, -5), fov: 56 }, 0.5);
    dunia.arena.angkat.value = 0.7;
    dunia.arena.motif.uDenyut.value = 1;
    efek(1.7, (u) => { sutradara.guncang.v = 0.1 * (1 - u); }, { selesai: () => { sutradara.guncang.v = 0; } });
    efek(1.6, (u, t) => {
      const m = dunia.naga.titik('mulut');
      const k = halus(t, 0.32, 0.5) * (1 - halus(t, 1.3, 1.6));
      semburan(partikel, t, m, m.clone().addScaledVector(dunia.naga.arahMulut(), 13), k, { laju: 1.8, lebar: 2.4 });
      lampu.tambah(m.x, m.y + 3, m.z, '#ff9a4a', 70 * k, 34, 1.3, true);
    });
    kalimat(`fase${e.fase}`);
    tulisan({ jenis: 'fase', isi: `Fase ${e.fase}`, anak: e.fase === 2 ? 'Naga bergerak dua kali tiap ronde' : 'Naga murka' }, 1900);
    retakLantai(V(nx, 0, -2.5), { jari: 5, warna: '#ff9a3a' });
    yield 2250;
    if (tampil.naga.jatuh) { peranNaga.jatuh(); yield 300; }
  }

  function* breakPenuh(e) {
    segarkan({ tahap: 'mainkan' });
    sutradara.parallax.s.kuat = 0;
    audio.bunyikan('tempur-break');
    audio.redaBreak();
    tulisan({ jenis: 'break', isi: 'Break' }, 700);
    peranNaga.jatuh();
    const nx = dunia.naga.gerak.pose().nk;
    sutradara.pindah({ pos: V(-0.1, 1, 7.6), tatap: V(nx, 2, -1.6), fov: 54 }, 0.35);
    yield 480;
    sutradara.hentak(0.12);
    audio.bunyikan('naga-hinggap');
    debu(V(nx, 0, -0.4), { n: 24, jari: 4, besar: 1.1, lama: 1.5 });
    if (!sudah.break) { sudah.break = true; kalimat('break'); }
    yield 420;
    const tokoh = e.oleh.map((n) => dunia.tokoh[n]);
    yield* serempak({
      tokoh, naga: peranNaga, siluet,
      kena: (_, opsi) => {
        terapkan(e);
        angka.tambah({ teks: String(e.jumlah), titik: titikBagian('inti').add(V(0, 0.8, 0)), kelas: 'lemah', warna: '#ffd27a', keterangan: 'Bersama!' });
        henti = opsi.henti / 1000;
        sutradara.hentak(opsi.hentak);
      },
    });
    for (const n of NAMA_TOKOH) dunia.tokoh[n].akar.rotation.y = poseHadap(n);
  }
  function nyalakanSuaraApi(fase) {
    if (fase === 3 && !suaraApi) suaraApi = audio.suasana('suasana-api', -2, 2);
    if (fase < 3) { suaraApi?.henti(0.6); suaraApi = null; }
  }
  let latarLama = null;
  function siluet(ya) {
    if (ya) {
      latarLama = { arena: dunia.arena.akar.visible, langit: dunia.langit.akar.visible };
      dunia.arena.akar.visible = dunia.langit.akar.visible = false;
      partikel.bara.mesh.visible = false;
      scene.background = new T.Color('#e0a03c');
      scene.fog.density = 0;
      U.siluet.value = 1;
      U.warnaSiluet.value.set('#1a0a12');
    } else if (latarLama) {
      dunia.arena.akar.visible = latarLama.arena;
      dunia.langit.akar.visible = latarLama.langit;
      partikel.bara.mesh.visible = true;
      scene.background = null;
      U.siluet.value = 0;
      aturPalet(`fase${faseKini.ke}`);
      latarLama = null;
    }
  }

  function* selesai(status) {
    const s = mesin.lihat();
    const ringkas = antre.find((e) => e.jenis === status);
    antre = [];
    cincinGiliran.mati();
    const hasil = {
      menang: status === 'menang', waktu: (waktu.kini() - mulaiMain) / 1000, tangkisan: s.catatan.tangkisan, pukulan: s.catatan.pukulan, hancur: 4 - bagianUtuh(s.naga).length,
      berdiri: NAMA_TOKOH.filter((n) => s.tokoh[n].hp > 0).length, tumbang: NAMA_TOKOH.filter((n) => s.tokoh[n].hp <= 0), sisaHp: ringkas?.sisaHp ?? s.naga.hp, fase: tampil.fase,
    };
    segarkan({ tahap: 'selesai', hasil, petunjuk: null });
    if (status === 'menang') {
      audio.hentikanTarung(0.6);
      laju = 0.35;
      peranNaga.raung(0.9);
      kilat(dunia.naga.titik('p8'), { warna: '#fff0c0', ukuran: 9, lama: 0.5, lampuKuat: 60, jangkau: 30 });
      yield 260;
      laju = 1;
    } else { audio.hentikanTarung(0.8); yield 700; }
    akhir?.(hasil);
  }

  // ---- bantuan ----
  const poseHadap = (id) => { const [x, z] = TEMPAT[id]; const nk = dunia.naga?.gerak.pose()?.nk ?? 1.6; return Math.atan2(nk - x, -3.5 - z); };
  function pandangiNaga() {
    for (const n of NAMA_TOKOH) {
      const o = dunia.tokoh[n];
      o.pandang = () => (tampil.tokoh[n].hp > 0 ? dunia.naga.titik('mata') : null);
      o.raut = () => (tampil.tokoh[n].hp > 0 ? { marah: 0.7 } : { pejam: 1, sedih: 0.6 });
    }
  }

  const isi = {
    peranNaga, peran, get mesin() { return mesin; }, get tampil() { return tampil; }, get aktif() { return aktif; }, get serangan() { return serangan; }, kameraGiliran, rapikanTim, gantiLaju: (x) => { laju = x; },
    /** Menyiapkan arena dan mulai. `sambung` berarti datang dari adegan 8 tanpa potongan. */
    mulai({ seed = (Math.random() * 2 ** 31) | 0, sambung = false, keadaan = null, saatAkhir = null } = {}) {
      isi.hentikan();
      semburan ??= buatSemburan(acak, 80);
      perisai ??= buatPerisaiTim();
      cincinGiliran ??= buatCincinGiliran();
      akhir = saatAkhir;
      sudah = {};
      mesin = buatMesin(keadaan ? { ...DATA, uji: true } : DATA);
      antre = mesin.mulai(parameter.seed ?? seed);
      if (keadaan) { mesin.ubah(keadaan); antre = []; }
      const s = mesin.lihat();
      tampil = tampilDari(s);
      const { fase } = tampil;
      faseKini = { dari: fase, ke: fase, mulai: -9 };
      if (!sambung) pakaiSet({ set: 'arena', mode: 'tarung', palet: `fase${fase}`, bara: { jumlah: 900 + 150 * fase } });
      else { dunia.arena.atur({ mode: 'tarung' }); partikel.bara.atur({ jumlah: 1050 }); }
      pasca.atur({});
      dunia.arena.motif.uRetak.value = [0, 0, 0.5, 1][fase];
      dunia.cahayaMulut = 14;
      dunia.naga.akar.visible = true;
      dunia.naga.diArena();
      const g = dunia.naga.gerak;
      if (!sambung) { dunia.naga.pulihkan(); peranNaga.ulang(fase); peranNaga.hadapi(s.giliran === 'naga' ? 'aruna' : s.giliran, true); } else peranNaga.ulang(fase), peranNaga.hadapi('meer', true);
      for (const [b, hp] of Object.entries(tampil.naga.bagian)) g.patah[b] = hp > 0 ? 0 : 1;
      dunia.naga.u.uRapuh.value = tampil.rapuh ? 1 : 0;
      peranNaga.segeraRebah(tampil.naga.jatuh);
      dunia.naga.perankan(peranNaga.poseDi);
      g.saatLangkah((_, p) => { if (!aktif) return; audio.bunyikan('naga-langkah', { db: -4, pan: p.x / 14 }); debu(p.clone().setY(0), { n: 6, jari: 1, besar: 0.35, lama: 0.7 }); });
      if (!sambung) for (const w of dunia.warga) w.akar.visible = false;
      for (const n of NAMA_TOKOH) {
        const o = dunia.tokoh[n];
        const hidup = tampil.tokoh[n].hp > 0;
        o.akar.visible = true;
        o.sandang(false);
        o.hilang = false;
        o.pegang = null;
        o.lemaskan();
        o.bertarung = true;
        o.u.uRedup.value = hidup ? 0 : 0.75;
        o.u.uKena.value = o.u.uAura.value = 0;
        if (!sambung) { o.hentikan(); o.ulangKain(); o.letak(TEMPAT[n][0], 0.02, TEMPAT[n][1], poseHadap(n)); o.putar(hidup ? (n === 'zabx' ? 'Blocking' : 'Idle') : 'Death_A', { pudar: 0, sekali: !hidup, dari: hidup ? NAMA_TOKOH.indexOf(n) * 0.23 : 0.79 }); } else siaga(o);
      }
      perisai.pasang(NAMA_TOKOH.map((n) => { const [x, z] = TEMPAT[n]; const d = V(1.6 - x, 0, -3.5 - z).normalize(); return [x + d.x * 1.3, z + d.z * 1.3]; }));
      perisai.segera(tampil.jaga);
      pandangiNaga();
      sutradara.lebar = false;
      sutradara.guncang.v = 0;
      sutradara.condong.set(0, 0, 0);
      if (!sambung) sutradara.pindah(poseGiliran(s.giliran === 'naga' ? 'aruna' : s.giliran), 0);
      tirai.gelap(0);
      terakhir = waktu.kini();
      mulaiMain = waktu.kini();
      dijeda = false;
      aktif = true;
      jam.sumber = sumber;
      ubah({ tarung: tampil, tahap: 'mainkan', pilihan: null, teks: null, bilah: false, hasil: null, kalimat: null, tulisan: null, petunjuk: null });
      peran.mulai(alur());
      nyalakanSuaraApi(fase);
    },
    hentikan() {
      aktif = false;
      hentikanLambat();
      pasca?.kejut(null, 0);
      nyalakanSuaraApi(0);
      peran.kosongkan();
      if (pokok) pusatkan(null);
      atasiPenyerang(null);
      for (const o of Object.values(dunia.tokoh)) o.lemaskan();
      hentikanGerakan();
      bersihkanEfek();
      if (serangan) bersihkanSerangan();
      siluet(false);
      serangan = null;
      ulang = false;
      perintah = null;
      antre = [];
      laju = 1;
      henti = 0;
      bebasCepat = false;
      if (jam.sumber === sumber) jam.sumber = null;
      perisai?.segera(false);
      cincinGiliran?.mati();
      cincinGiliran?.segera();
      if (dunia.arena) for (const g of dunia.arena.gempa) g.w = 0;
      tirai.merah(0);
      angka.kosongkan();
      dunia.naga?.gerak.saatLangkah(() => {});
    },
    /** Dipanggil saat menang supaya bagian hancur tetap terlihat pada penutup. */
    perintahkan(p) { perintah = p; },
    jeda(ya) {
      if (ya === dijeda) return;
      dijeda = ya;
      hentikanLambat();
      if (ya) { waktu.jeda(); if (serangan) for (const h of serangan.bunyi) if (h && h.saat > audio.kini()) h.henti(0); } else {
        waktu.lanjut();
        terakhir = waktu.kini();
        // serangan naga yang terpotong jeda diulang dari isyarat
        if (serangan) { ulang = true; peran.langkah(0); }
      }
    },
    tahan(cara, stempel) {
      if (!serangan || dijeda) return;
      const w = waktu.dari(stempel);
      if (w < serangan.isyarat) return;
      serangan.sisa.push(...tanggapi(mesin.kirim({ jenis: 'tahan', cara, waktu: w })));
    },
    percepat() { if (bebasCepat) laju = 2; },
    namaBagian,
  };
  return isi;
}
export const tarung = buatTarung();
