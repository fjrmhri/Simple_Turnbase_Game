import { useCallback, useEffect, useState } from 'react';
import { Adegan } from './adegan/Adegan.jsx';
import { aturKualitas, dunia, pasangPutaranDunia } from './adegan/dunia.js';
import { KUALITAS, TINGKAT } from './adegan/kualitas.js';
import { pasca, tiapBingkai } from './adegan/putaran.js';
import { alurCerita } from './cerita/alurCerita.js';
import { cobaLagi, keCerita, keJudul, keTarung, kePenutup, muatAwal } from './alur.js';
import { gudang, useGudang } from './gudang.js';
import { pasangMasukan } from './masukan/index.js';
import { buatPenjaga, turunkan } from './otomatis.js';
import { parameter } from './parameter.js';
import { bekukan, keadaanUji } from './uji.js';
import { ukuran } from './ukur.js';
import { AngkaDamage } from './ui/AngkaDamage.jsx';
import { DaftarSasaran } from './ui/DaftarSasaran.jsx';
import { Fps } from './ui/Fps.jsx';
import { Hasil } from './ui/Hasil.jsx';
import { Hud } from './ui/Hud.jsx';
import { Jeda } from './ui/Jeda.jsx';
import { Judul } from './ui/Judul.jsx';
import { Kabar } from './ui/Kabar.jsx';
import { Kalah } from './ui/Kalah.jsx';
import { Kredit } from './ui/Kredit.jsx';
import { Melayang } from './ui/Melayang.jsx';
import { Muat } from './ui/Muat.jsx';
import { PanelUkur } from './ui/PanelUkur.jsx';
import { Penanda } from './ui/Penanda.jsx';
import { Pengaturan } from './ui/Pengaturan.jsx';
import { Petunjuk } from './ui/Petunjuk.jsx';
import { TeksCerita } from './ui/TeksCerita.jsx';
import { TidakDidukung, useDukungan } from './ui/TidakDidukung.jsx';
import { Tulisan } from './ui/Tulisan.jsx';

const NILAI_UJI = { menang: true, waktu: 442, tangkisan: 31, pukulan: 44, hancur: 3, berdiri: 4, tumbang: [] };

function mulaiMenurutAlamat() {
  if (parameter.beku) return bekukan(parameter);
  if (parameter.layar === 'cerita') return keCerita();
  if (parameter.layar === 'tarung' || parameter.giliran || parameter.serangan) return keTarung(parameter.giliran || parameter.serangan || parameter.fase || parameter.hancur.length ? keadaanUji(parameter) : null);
  if (parameter.layar === 'menang' || parameter.layar === 'hasil') return kePenutup(NILAI_UJI);
  if (parameter.layar === 'kalah') return keTarung((s) => { keadaanUji({ ...parameter, fase: 3, serangan: 'semburan' })(s); for (const n of ['meer', 'khade', 'aruna']) s.tokoh[n].hp = 0; s.tokoh.zabx.hp = 1; });
  return muatAwal();
}

function Isi() {
  const layar = useGudang((s) => s.layar);
  const menu = useGudang((s) => s.menu);
  const galat = useGudang((s) => s.galat);
  const teks = useGudang((s) => s.pengaturan.teks);
  const kualitas = useGudang((s) => s.pengaturan.kualitas);
  const otomatis = useGudang((s) => s.pengaturan.otomatis);
  const [siap, setSiap] = useState(false);
  const [dpr, setDpr] = useState(1);

  const onSiap = useCallback((gl) => {
    if (dunia.renderer) return;
    dunia.renderer = gl;
    ukuran.pasang(gl);
    pasangPutaranDunia();
    setDpr(aturKualitas(gudang().pengaturan.kualitas));
    setSiap(true);
  }, []);
  useEffect(() => { if (siap) mulaiMenurutAlamat(); }, [siap]);
  useEffect(() => { if (siap) setDpr(aturKualitas(kualitas)); }, [siap, kualitas]);
  useEffect(() => {
    const g = document.documentElement.style;
    g.setProperty('--teks', teks / 100);
  }, [teks]);
  useEffect(pasangMasukan, []);
  useEffect(() => {
    if (!parameter.ukur || !siap) return undefined;
    ukuran.aktif = true;
    ukuran.pasangGpu(pasca.tahap);
    const bagian = () => {
      const g = gudang();
      return `${g.pengaturan.kualitas}, ${g.layar === 'cerita' ? `cutscene adegan ${alurCerita.adegan}` : g.layar === 'tarung' ? `tarung fase ${g.tarung?.fase ?? 1}` : g.layar}`;
    };
    const amat = { mulai: () => ukuran.mulai(bagian()), selesai: (kini) => ukuran.catat(kini, bagian()) };
    tiapBingkai.add(amat);
    return () => tiapBingkai.delete(amat);
  }, [siap]);
  // hanya di layar judul dan saat memilih aksi: mengganti kualitas mengompilasi ulang shader, jadi tidak boleh terjadi saat menangkis atau di tengah cerita
  useEffect(() => {
    if (!siap || !otomatis || parameter.ukur || parameter.beku || parameter.kualitas || parameter.tanpaGambar) return undefined;
    const penjaga = buatPenjaga();
    const amat = {
      selesai: (kini) => {
        const g = gudang();
        const k = g.pengaturan.kualitas;
        const boleh = !g.menu && !document.hidden && k !== TINGKAT[0] && (g.layar === 'judul' || (g.layar === 'tarung' && g.tahap === 'pilihAksi'));
        if (!penjaga.catat(kini, `${g.layar} ${k}`, boleh)) return;
        const baru = turunkan(k, TINGKAT);
        g.atur({ kualitas: baru });
        g.ubah({ kabar: `Kualitas grafis diturunkan ke ${KUALITAS[baru].nama} supaya lebih lancar` });
      },
    };
    tiapBingkai.add(amat);
    return () => tiapBingkai.delete(amat);
  }, [siap, otomatis]);
  // kanvas selalu memiliki fokus halaman kecuali saat menu terbuka
  useEffect(() => { if (!menu && layar === 'tarung') document.activeElement?.blur?.(); }, [menu, layar]);

  return (
    <>
      <Adegan onSiap={onSiap} dpr={dpr} />
      <Melayang />
      <DaftarSasaran />
      <Penanda />
      <Hud />
      <AngkaDamage />
      <div id="tepi-merah" />
      <Tulisan />
      <Petunjuk />
      <div id="tirai" />
      <TeksCerita />
      {layar === 'judul' && !menu && <Judul />}
      {layar === 'hasil' && <Hasil />}
      {layar === 'kalah' && <Kalah />}
      {(layar === 'muat' || galat) && <Muat />}
      {(menu === 'jeda' || menu === 'jedaCerita') && <Jeda />}
      {menu === 'pengaturan' && <Pengaturan />}
      {menu === 'kredit' && <Kredit />}
      <Fps />
      <Kabar />
      {parameter.ukur && <PanelUkur />}
    </>
  );
}

export function Aplikasi() {
  const sebab = useDukungan();
  return sebab ? <TidakDidukung sebab={sebab} /> : <Isi />;
}
if (parameter.uji) window.ALUR = { cobaLagi, keCerita, keJudul, keTarung, kePenutup };
