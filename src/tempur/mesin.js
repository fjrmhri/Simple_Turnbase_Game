import { DATA, TOKOH, cariJurus } from './data.js';
import { langkahAcak } from './acak.js';
import { bagianUtuh, bulat, damageBagian, damageInti, damageNaga, hitungDasar, nilaiBreak, terusanInti } from './aturan.js';
import { faseDari, pilihSerangan } from './naga.js';
import { batasAkhir, lebarJendela, nilaiTekanan, pukulanTerdekat } from './pertahanan.js';

export function buatMesin(data = DATA) {
  let s = null;
  let potret = null;
  let ev = [];

  const catat = (jenis, isi = {}) => ev.push({ jenis, ...isi });
  const acak = () => {
    const [keadaan, nilai] = langkahAcak(s.keadaanAcak);
    s.keadaanAcak = keadaan;
    return nilai;
  };
  const berdiri = () => TOKOH.filter((id) => s.tokoh[id].hp > 0);
  const urutanTokoh = (daftar) => data.urutan[0].filter((id) => daftar.includes(id));

  function ubahEnergi(id, biaya) {
    const t = s.tokoh[id];
    const lama = t.energi;
    t.energi = Math.min(data.energiMaks, Math.max(0, t.energi - biaya));
    if (t.energi !== lama) catat('pakaiEnergi', { tokoh: id, jumlah: lama - t.energi, kini: t.energi });
  }

  function tambahBreak(jumlah) {
    const n = s.naga;
    if (n.jatuh || s.breakTunggu || jumlah <= 0) return;
    const lama = n.break;
    n.break = Math.min(data.break.maks, n.break + jumlah);
    catat('breakNaik', { jumlah: n.break - lama, kini: n.break });
    if (n.break >= data.break.maks) s.breakTunggu = true;
  }

  function tetapkanNiat(berubah = false) {
    const id = pilihSerangan(data, s.naga, s.riwayat, acak());
    s.niat = { serangan: id, sasaran: pilihSasaran(id) };
    catat('niat', { ...salin(s.niat), berubah });
  }

  function pilihSasaran(id) {
    const hidup = urutanTokoh(berdiri());
    if (data.serangan[id].semua) return hidup;
    return [hidup[Math.floor(acak() * hidup.length)]];
  }

  function segarkanSasaran() {
    const { serangan, sasaran } = s.niat;
    const hidup = urutanTokoh(berdiri());
    if (data.serangan[serangan].semua) {
      if (hidup.join() !== sasaran.join()) {
        s.niat.sasaran = hidup;
        catat('niat', { ...salin(s.niat), berubah: true });
      }
    } else if (s.tokoh[sasaran[0]].hp <= 0) {
      s.niat.sasaran = [hidup[Math.floor(acak() * hidup.length)]];
      catat('niat', { ...salin(s.niat), berubah: true });
    }
  }

  function urutanBerikut() {
    let lewati = s.naga.jatuh;
    const bisa = (id) => {
      if (id !== 'naga') return s.tokoh[id].hp > 0;
      if (!lewati) return true;
      lewati = false;
      return false;
    };
    const lanjutan = [...s.urutan.slice(s.indeks + 1), ...data.urutan[s.fase - 1]].filter(bisa);
    return [s.giliran, ...lanjutan].slice(0, 6);
  }

  function mulaiRonde() {
    s.ronde += 1;
    s.indeks = -1;
    s.urutan = [...data.urutan[s.fase - 1]];
  }

  function akhirRonde() {
    if (s.naga.rapuh > 0) {
      s.naga.rapuh -= 1;
      if (s.naga.rapuh === 0) catat('status', { sasaran: 'naga', nama: 'zirah', aktif: false });
    }
    mulaiRonde();
  }

  function giliranBerikut() {
    for (;;) {
      s.indeks += 1;
      if (s.indeks >= s.urutan.length) { akhirRonde(); continue; }
      const id = s.urutan[s.indeks];
      if (id === 'naga') {
        if (s.naga.jatuh) {
          s.naga.jatuh = false;
          catat('breakSelesai');
          continue;
        }
        segarkanSasaran();
        s.status = 'seranganNaga';
        s.giliran = 'naga';
        s.ekstra = null;
        s.serangan = null;
        catat('giliran', { siapa: 'naga', urutan: urutanBerikut(), ekstra: false });
        return;
      }
      if (s.tokoh[id].hp <= 0) continue;
      if (id === 'zabx' && s.jaga) {
        s.jaga = false;
        catat('status', { sasaran: 'tim', nama: 'jaga', aktif: false });
      }
      s.status = 'pilihAksi';
      s.giliran = id;
      s.pemilikGiliran = id;
      s.ekstra = null;
      catat('giliran', { siapa: id, urutan: urutanBerikut(), ekstra: false });
      return;
    }
  }

  function ringkasan() {
    return {
      tangkisan: s.catatan.tangkisan,
      pukulan: s.catatan.pukulan,
      hancur: 4 - bagianUtuh(s.naga).length,
      berdiri: berdiri().length,
      sisaHp: Math.max(0, s.naga.hp),
      ronde: s.ronde,
      aksi: s.catatan.aksi,
      oper: s.catatan.oper,
      serempak: s.catatan.serempak,
    };
  }

  function periksaSelesai() {
    if (s.naga.hp <= 0) {
      s.naga.hp = 0;
      s.status = 'menang';
      s.breakTunggu = false;
      catat('menang', ringkasan());
      return true;
    }
    if (!berdiri().length) {
      s.status = 'kalah';
      s.breakTunggu = false;
      catat('kalah', ringkasan());
      return true;
    }
    return false;
  }

  function periksaFase() {
    const fase = faseDari(data, s.naga.hp);
    if (fase > s.fase) {
      s.fase = fase;
      catat('gantiFase', { fase });
    }
  }

  // mengembalikan true bila pertarungan berakhir
  function bereskan() {
    if (periksaSelesai()) return true;
    periksaFase();
    if (s.breakTunggu) {
      s.breakTunggu = false;
      const jumlah = bulat(data.naga.hp * data.break.seranganBersama);
      s.naga.break = 0;
      s.naga.jatuh = true;
      s.naga.hp -= jumlah;
      s.catatan.serempak += 1;
      catat('breakPenuh', { jumlah, oleh: berdiri() });
      if (periksaSelesai()) return true;
      periksaFase();
    }
    return false;
  }

  function pukul(id, jurus, sasaran, oper) {
    const n = s.naga;
    const t = data.tokoh[id];
    const bagian = n.bagian[sasaran];
    const utuh = bagian && bagian.hp > 0;
    const dasar = hitungDasar(data, {
      daya: t.daya, kali: jurus.kali, oper, acak: acak(), jatuh: n.jatuh, rapuh: n.rapuh > 0,
    });
    if (!utuh) {
      const keInti = bulat(damageInti(data, dasar, bagianUtuh(n).length));
      n.hp -= keInti;
      catat('kena', { oleh: id, sasaran: 'inti', jumlah: keInti, keInti, lemah: false });
      return false;
    }
    const lemah = data.bagian[sasaran].elemen === t.elemen;
    const penuh = damageBagian(data, dasar, lemah);
    const jumlah = bulat(penuh);
    const keInti = bulat(terusanInti(data, penuh));
    bagian.hp = Math.max(0, bagian.hp - jumlah);
    n.hp -= keInti;
    catat('kena', { oleh: id, sasaran, jumlah, keInti, lemah });
    if (lemah) tambahBreak(data.break.lemah);
    if (bagian.hp <= 0) {
      const hilang = Object.keys(data.serangan).filter((k) => data.serangan[k].bagian === sasaran);
      catat('bagianHancur', { bagian: sasaran, seranganHilang: hilang });
      tambahBreak(data.break.bagianHancur);
      if (hilang.includes(s.niat.serangan) && n.hp > 0) tetapkanNiat(true);
    }
    return lemah;
  }

  function sembuhkan(id, bagian) {
    const t = s.tokoh[id];
    const maks = data.tokoh[id].hp;
    const lama = t.hp;
    t.hp = Math.min(maks, t.hp + bulat(maks * bagian));
    catat('pulih', { tokoh: id, jumlah: t.hp - lama, hp: t.hp });
  }

  function aksiSah({ tokoh, jurus: idJurus, sasaran }) {
    if (s.status !== 'pilihAksi' && s.status !== 'aksiTambahan') return null;
    if (tokoh !== s.giliran) return null;
    const jurus = cariJurus(tokoh, idJurus, data);
    if (!jurus) return null;
    const t = s.tokoh[tokoh];
    if (t.energi < jurus.energi) return null;
    if (t.bungkam && jurus.energi > 0) return null;
    if (jurus.sasaran === 'naga' && sasaran !== 'inti' && !data.bagian[sasaran]) return null;
    if (jurus.sasaran === 'rekan') {
      if (!s.tokoh[sasaran] || s.tokoh[sasaran].hp <= 0) return null;
      if (berdiri().every((id) => s.tokoh[id].hp >= data.tokoh[id].hp)) return null;
    }
    return jurus;
  }

  function jalankanAksi(perintah) {
    const jurus = aksiSah(perintah);
    if (!jurus) return;
    const id = perintah.tokoh;
    const oper = s.ekstra?.jenis === 'oper';
    const sudahEkstra = s.ekstra !== null;
    let lemah = false;
    s.catatan.aksi += 1;
    ubahEnergi(id, jurus.energi);

    if (jurus.kali) {
      if (jurus.semuaBagian) {
        const utuh = bagianUtuh(s.naga);
        for (const b of utuh.length ? utuh : ['inti']) lemah = pukul(id, jurus, b, oper) || lemah;
      } else {
        lemah = pukul(id, jurus, perintah.sasaran, oper);
      }
      tambahBreak(nilaiBreak(data, jurus));
      if (jurus.rapuh) {
        s.naga.rapuh = data.rondeRapuh;
        catat('status', { sasaran: 'naga', nama: 'zirah', aktif: true });
      }
    } else if (jurus.sembuh) {
      sembuhkan(perintah.sasaran, jurus.sembuh);
    } else if (jurus.sembuhTim) {
      for (const r of urutanTokoh(TOKOH)) {
        if (s.tokoh[r].hp > 0) { sembuhkan(r, jurus.sembuhTim); continue; }
        s.tokoh[r].hp = bulat(data.tokoh[r].hp * jurus.bangkit);
        s.tokoh[r].bungkam = false;
        catat('bangkit', { tokoh: r, hp: s.tokoh[r].hp });
      }
    } else if (jurus.jaga) {
      s.jaga = true;
      catat('status', { sasaran: 'tim', nama: 'jaga', aktif: true });
    }
    if (jurus.dapat) ubahEnergi(id, -jurus.dapat);

    if (bereskan()) return;
    if (lemah && !sudahEkstra) {
      s.status = 'aksiTambahan';
      s.ekstra = { jenis: 'sendiri' };
      catat('aksiTambahan', { tokoh: id });
      return;
    }
    akhiriGiliranTokoh();
  }

  function akhiriGiliranTokoh() {
    const pemilik = s.pemilikGiliran;
    if (s.tokoh[pemilik].bungkam) {
      s.tokoh[pemilik].bungkam = false;
      catat('status', { sasaran: pemilik, nama: 'bungkam', aktif: false });
    }
    giliranBerikut();
  }

  function jalankanOper({ dari, ke }) {
    if (s.status !== 'aksiTambahan' || dari !== s.giliran || dari === ke) return;
    const t = s.tokoh[ke];
    if (!t || t.hp <= 0 || t.bungkam) return;
    s.catatan.oper += 1;
    s.status = 'pilihAksi';
    s.giliran = ke;
    s.ekstra = { jenis: 'oper', dari };
    catat('oper', { dari, ke });
    catat('giliran', { siapa: ke, urutan: urutanBerikut(), ekstra: true });
  }

  function mulaiSerangan({ waktu, laju = 1, lebar = 1 }) {
    if (s.status !== 'seranganNaga' || s.serangan) return;
    potret = salin(s);
    const id = s.niat.serangan;
    s.serangan = {
      id,
      sasaran: [...s.niat.sasaran],
      mulai: waktu,
      lebar: lebarJendela(data, lebar, s.jaga),
      kunciSampai: -Infinity,
      pukulan: data.serangan[id].kena.map((ms) => ({ waktu: waktu + ms / laju, hasil: null })),
    };
  }

  function nyatakanKena(i) {
    const { id, sasaran, pukulan } = s.serangan;
    const serangan = data.serangan[id];
    pukulan[i].hasil = 'kena';
    s.catatan.pukulan += 1;
    for (const r of sasaran) {
      const t = s.tokoh[r];
      if (t.hp <= 0) continue;
      const jumlah = bulat(damageNaga(data, serangan, s.fase, s.jaga));
      t.hp = Math.max(0, t.hp - jumlah);
      catat('kenaTokoh', { serangan: id, pukulan: i, sasaran: r, jumlah, hp: t.hp });
      if (t.hp <= 0) {
        t.bungkam = false;
        catat('tumbang', { tokoh: r, hp: 0 });
      } else if (serangan.bungkam) {
        t.bungkam = true;
        catat('status', { sasaran: r, nama: 'bungkam', aktif: true });
      }
    }
  }

  function lewatkan(waktu) {
    const g = s.serangan;
    if (!g) return;
    const batas = batasAkhir(data, g.lebar);
    for (let i = 0; i < g.pukulan.length; i += 1) {
      const p = g.pukulan[i];
      if (p.hasil || waktu <= p.waktu + batas) continue;
      nyatakanKena(i);
      if (!berdiri().length) break;
    }
    akhiriSerangan();
  }

  function tahan({ cara, waktu }) {
    if (!s.serangan || !data.tahan[cara] || !Number.isFinite(waktu)) return;
    lewatkan(waktu);
    const g = s.serangan;
    if (!g || waktu < g.kunciSampai) return;
    const i = pukulanTerdekat(g.pukulan, waktu);
    if (i < 0) return;
    const selisih = waktu - g.pukulan[i].waktu;
    const nilai = nilaiTekanan(data, cara, selisih, g.lebar);
    if (nilai !== 'berhasil') {
      g.kunciSampai = waktu + data.tahan.kunciMeleset;
      catat('meleset', { alasan: nilai, pukulan: i, selisih });
      return;
    }
    g.kunciSampai = waktu + data.tahan.kunciBerhasil;
    g.pukulan[i].hasil = cara;
    s.catatan.pukulan += 1;
    catat('ditahan', { cara, pukulan: i, sasaran: [...g.sasaran], selisih });
    if (cara === 'tangkis') {
      s.catatan.tangkisan += 1;
      tambahBreak(data.break.tangkis);
      if (i === 0) for (const r of g.sasaran) if (s.tokoh[r].hp > 0) ubahEnergi(r, -1);
    }
    akhiriSerangan();
  }

  function akhiriSerangan() {
    const g = s.serangan;
    if (!g) return;
    if (berdiri().length && g.pukulan.some((p) => !p.hasil)) return;
    const penuh = g.pukulan.every((p) => p.hasil === 'tangkis');
    s.serangan = null;
    potret = null;
    s.riwayat.push(g.id);
    if (penuh) {
      const oleh = g.sasaran.find((r) => s.tokoh[r].hp > 0);
      const jumlah = bulat(data.tokoh[oleh].daya * data.kaliBalasan);
      s.naga.hp -= jumlah;
      catat('balasan', { tokoh: oleh, jumlah });
    }
    if (bereskan()) return;
    tetapkanNiat();
    giliranBerikut();
  }

  function ulangiSerangan() {
    if (s.status !== 'seranganNaga' || !potret) return;
    s = potret;
    potret = null;
    catat('giliran', { siapa: 'naga', urutan: urutanBerikut(), ekstra: false, ulang: true });
  }

  const PERINTAH = {
    aksi: jalankanAksi,
    oper: jalankanOper,
    mulaiSerangan,
    tahan,
    lewat: ({ waktu }) => lewatkan(waktu),
    ulangiSerangan,
  };

  function mulai(seed = 1) {
    ev = [];
    potret = null;
    s = {
      status: 'pilihAksi',
      keadaanAcak: seed | 0,
      ronde: 0,
      indeks: -1,
      urutan: [],
      fase: 1,
      giliran: null,
      pemilikGiliran: null,
      ekstra: null,
      jaga: false,
      breakTunggu: false,
      niat: null,
      serangan: null,
      riwayat: [],
      tokoh: Object.fromEntries(TOKOH.map((id) => [id, { hp: data.tokoh[id].hp, energi: data.energiAwal, bungkam: false }])),
      naga: {
        hp: data.naga.hp,
        break: 0,
        jatuh: false,
        rapuh: 0,
        bagian: Object.fromEntries(Object.keys(data.bagian).map((b) => [b, { hp: data.bagian[b].hp }])),
      },
      catatan: { tangkisan: 0, pukulan: 0, aksi: 0, oper: 0, serempak: 0 },
    };
    mulaiRonde();
    tetapkanNiat();
    giliranBerikut();
    return ev;
  }

  function kirim(perintah) {
    ev = [];
    const jalankan = s && perintah && PERINTAH[perintah.jenis];
    if (jalankan) jalankan(perintah);
    return ev;
  }

  function lihat() {
    if (!s) return null;
    const salinan = salin(s);
    salinan.urutanBerikut = urutanBerikut();
    return salinan;
  }

  return { mulai, kirim, lihat, ...(data.uji ? { ubah: (f) => f(s) } : {}) };
}

const salin = (x) => JSON.parse(JSON.stringify(x, (_, v) => (v === -Infinity ? null : v)));
