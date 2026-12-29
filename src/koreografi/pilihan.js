import { Vector3 } from 'three';
import { DATA } from '../tempur/data.js';
import { NAMA_TOKOH, dunia } from '../adegan/dunia.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { audio } from '../audio/pemutar.js';
import { gudang, ubah } from '../gudang.js';
import { titikBagian } from './jurus.js';
import { WILAYAH } from './peranNaga.js';
import { tarung } from './tarung.js';

// seluruh tim terlihat dari belakang saat memilih rekan
const POSE_REKAN = { pos: new Vector3(1.6, 4.6, 15), tatap: new Vector3(2, 1.7, 1.2), fov: 45 };

/** Empat tombol aksi tokoh yang sedang mendapat giliran beserta alasan bila redup. */
export function daftarTombol(p) {
  if (!p || p.giliran === 'naga') return [];
  const t = p.tokoh[p.giliran];
  const semuaSehat = NAMA_TOKOH.every((n) => p.tokoh[n].hp <= 0 || p.tokoh[n].hp >= DATA.tokoh[n].hp);
  const jurus = DATA.jurus[p.giliran].map((j) => {
    let alasan = null;
    if (j.energi > 0 && t.bungkam) alasan = 'Terkena Bungkam';
    else if (t.energi < j.energi) alasan = `Kurang ${j.energi - t.energi} Energi`;
    else if (j.sasaran === 'rekan' && semuaSehat) alasan = 'Semua masih sehat';
    return { id: j.id, nama: j.nama, biaya: j.energi ? `${j.energi} Energi` : '+1 Energi', alasan, jurus: j };
  });
  const bisaOper = p.ekstra && punyaTambahan() && penerimaOper(p).length > 0;
  return [...jurus, { id: 'oper', nama: 'Oper giliran', biaya: '', alasan: bisaOper ? null : 'Perlu aksi tambahan' }];
}
const punyaTambahan = () => tarung.mesin?.lihat()?.status === 'aksiTambahan';
const penerimaOper = (p) => NAMA_TOKOH.filter((n) => n !== p.giliran && p.tokoh[n].hp > 0 && !p.tokoh[n].bungkam);
const urutKiriKanan = (d) => ['meer', 'aruna', 'zabx', 'khade'].filter((n) => d.includes(n));
const bagianHidup = (p) => ['sayap', 'cakar', 'kepala', 'ekor'].filter((b) => p.naga.bagian[b] > 0);

function sorotSasaran(x) {
  const u = dunia.naga.u.uSorot.value;
  u.fill(0);
  for (const n of NAMA_TOKOH) dunia.tokoh[n].u.uAura.value = 0;
  if (!x) { sutradara.condong.set(0, 0, 0); return; }
  if (dunia.tokoh[x]) { dunia.tokoh[x].u.uAuraWarna.value.set(dunia.tokoh[x].ciri.warna); dunia.tokoh[x].u.uAura.value = 0.8; sutradara.condong.set(0, 0, 0); return; }
  const id = gudang().tarung.giliran;
  u[WILAYAH[x]] = 1;
  dunia.naga.u.uKenaWarna.value.set(dunia.tokoh[id].ciri.warna);
  // kamera condong 10% ke bagian yang disorot
  sutradara.condong.copy(titikBagian(x)).sub(sutradara.kini.tatap).multiplyScalar(0.1);
}

export const pilihan = {
  sorotTombol(i, bunyi = true) {
    const g = gudang();
    if (g.tahap !== 'pilihAksi' || g.sorot === i) return;
    if (bunyi) audio.bunyikan('ui-sorot');
    ubah({ sorot: i });
  },
  geserTombol(d) { const g = gudang(); if (g.tahap === 'pilihAksi') pilihan.sorotTombol((g.sorot + d + 4) % 4); },
  /** Memilih tombol ke-i: langsung beraksi, atau masuk ke pemilihan sasaran. */
  pilih(i) {
    const g = gudang();
    if (g.tahap !== 'pilihAksi' || g.menu) return false;
    const tombol = daftarTombol(g.tarung)[i];
    if (!tombol) return false;
    ubah({ sorot: i });
    if (tombol.alasan) { audio.bunyikan('ui-batal'); ubah({ tolak: { i, k: performance.now() } }); return false; }
    audio.bunyikan('ui-pilih');
    const p = g.tarung;
    if (tombol.id === 'oper') { const d = urutKiriKanan(penerimaOper(p)); mulaiSasaran('oper', 'rekan', d, d[0]); return true; }
    const { jurus } = tombol;
    if (jurus.sasaran === 'tanpa') { tarung.perintahkan({ jenis: 'aksi', tokoh: p.giliran, jurus: jurus.id }); return true; }
    if (jurus.sasaran === 'rekan') {
      const d = urutKiriKanan(NAMA_TOKOH.filter((n) => p.tokoh[n].hp > 0));
      const paling = [...d].sort((a, b) => p.tokoh[a].hp / DATA.tokoh[a].hp - p.tokoh[b].hp / DATA.tokoh[b].hp)[0];
      mulaiSasaran(jurus.id, 'rekan', d, paling);
      return true;
    }
    const d = [...bagianHidup(p), 'inti'];
    const lemah = d.find((b) => DATA.bagian[b]?.elemen === DATA.tokoh[p.giliran].elemen);
    mulaiSasaran(jurus.id, 'naga', d, lemah ?? 'inti');
    return true;
  },
  geserSasaran(d) {
    const { pilihan: q, tahap } = gudang();
    if (tahap !== 'pilihSasaran') return;
    pilihan.sorotSasaran(q.daftar[(q.daftar.indexOf(q.sorot) + d + q.daftar.length) % q.daftar.length]);
  },
  sorotSasaran(x) {
    const { pilihan: q, tahap } = gudang();
    if (tahap !== 'pilihSasaran' || q.sorot === x || !q.daftar.includes(x)) return;
    audio.bunyikan('ui-sorot');
    ubah({ pilihan: { ...q, sorot: x } });
    sorotSasaran(x);
  },
  pastikan(x = null) {
    const { pilihan: q, tahap, tarung: p, menu } = gudang();
    if (tahap !== 'pilihSasaran' || menu) return false;
    const ke = x ?? q.sorot;
    if (!q.daftar.includes(ke)) return false;
    audio.bunyikan('ui-pilih');
    sorotSasaran(null);
    tarung.perintahkan(q.aksi === 'oper' ? { jenis: 'oper', dari: p.giliran, ke } : { jenis: 'aksi', tokoh: p.giliran, jurus: q.aksi, sasaran: ke });
    return true;
  },
  batal() {
    if (gudang().tahap !== 'pilihSasaran') return false;
    audio.bunyikan('ui-batal');
    if (gudang().pilihan.jenis === 'rekan') { tarung.rapikanTim(gudang().tarung.giliran); tarung.kameraGiliran(gudang().tarung.giliran); }
    sorotSasaran(null);
    ubah({ tahap: 'pilihAksi', pilihan: null });
    return true;
  },
};
function mulaiSasaran(aksi, jenis, daftar, sorot) {
  ubah({ tahap: 'pilihSasaran', pilihan: { aksi, jenis, daftar, sorot } });
  sorotSasaran(sorot);
  const { pengaturan, petunjuk } = gudang();
  if (petunjuk?.kunci === 'serang') gudang().atur({ petunjuk: { ...pengaturan.petunjuk, serang: true } });
  if (jenis === 'rekan') { tarung.rapikanTim(null); sutradara.pindah(POSE_REKAN, 0.4); }
  if (jenis === 'naga' && !pengaturan.petunjuk.sasaran) ubah({ petunjuk: { kunci: 'sasaran', isi: 'Serang bagian yang lemah untuk mendapat aksi tambahan.' } });
}
