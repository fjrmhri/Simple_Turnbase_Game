import { BUNYI_PEMBUKA, DAFTAR, DIALOG_PEMBUKA, LAPISAN, SUASANA_PEMBUKA, VOLUME_FASE } from './daftar.js';

const AWAL_PUTAR = 0.25; // setiap berkas yang diputar berulang punya 0,25 detik musik tambahan di depan dan belakang
const BATAS_SUARA = 24;
const KETUKAN = 60 / 138;
const kaliDb = (db) => 10 ** (db / 20);
const jepit = (x, a, b) => Math.min(b, Math.max(a, x));

const simpanan = new Map();
let konteksUrai = null;
let ekstensi = null;
const pilihEkstensi = () => (ekstensi ??= document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? ['webm', 'mp3'] : ['mp3', 'webm']);

async function ambil(kunci) {
  konteksUrai ??= new OfflineAudioContext(2, 48000, 48000);
  for (const e of pilihEkstensi()) {
    for (let coba = 0; coba < 3; coba += 1) {
      try {
        const r = await fetch(`./audio/${kunci}.${e}`);
        if (!r.ok) throw new Error(String(r.status));
        return await konteksUrai.decodeAudioData(await r.arrayBuffer());
      } catch { await new Promise((s) => setTimeout(s, 150 * (coba + 1))); }
    }
  }
  return null; // bunyi yang gagal dimuat dilewati, gim tetap jalan
}

export function muatBunyi(daftar) {
  return Promise.all(daftar.map((k) => {
    if (!simpanan.has(k)) simpanan.set(k, ambil(k).then((b) => { simpanan.set(k, b); return b; }));
    return simpanan.get(k);
  }));
}
const isiBunyi = (k) => { const b = simpanan.get(k); return b && !(b instanceof Promise) ? b : null; };

function buatPemutar() {
  let ctx = null;
  const jalur = {};
  const suara = new Set();
  const volume = { musik: 0.8, efek: 0.8 };
  let redam = null;
  let musikKini = null;
  let tarung = null;
  let cerita = null;
  const catatan = []; // jadwal setiap bunyi, dipakai uji waktu

  function pasang() {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    const batas = new DynamicsCompressorNode(ctx, { threshold: -6, ratio: 12, attack: 0.003, release: 0.12, knee: 4 });
    batas.connect(ctx.destination);
    for (const j of ['musik', 'efek', 'suasana', 'antarmuka']) { jalur[j] = ctx.createGain(); if (j !== 'musik') jalur[j].connect(batas); }
    redam = ctx.createGain();
    jalur.musik.connect(redam).connect(batas);
    aturVolume();
  }
  function aturVolume() {
    if (!ctx) return;
    jalur.musik.gain.value = volume.musik * 1.12;
    jalur.efek.gain.value = volume.efek * 0.62;
    jalur.suasana.gain.value = volume.efek * 0.62;
    jalur.antarmuka.gain.value = volume.efek * 0.7;
  }
  const berjalan = () => ctx?.state === 'running';

  function sumber(kunci, { saat = null, db = 0, pan = 0, laju = 1, potong = null, mulai = 0, berulang = false, masuk = 0, volumeAwal = null } = {}) {
    const isi = isiBunyi(kunci);
    if (!ctx || !isi) return null;
    const d = DAFTAR[kunci];
    const s = new AudioBufferSourceNode(ctx, { buffer: isi, playbackRate: laju });
    const g = ctx.createGain();
    const kuat = volumeAwal ?? kaliDb((d.db ?? 0) + db);
    const pada = Math.max(ctx.currentTime, saat ?? ctx.currentTime);
    if (masuk > 0) { g.gain.setValueAtTime(0.0001, pada); g.gain.linearRampToValueAtTime(kuat, pada + masuk); } else g.gain.value = kuat;
    s.connect(g);
    let ujung = g;
    if (pan) { const p = new StereoPannerNode(ctx, { pan: jepit(pan, -0.6, 0.6) }); g.connect(p); ujung = p; }
    ujung.connect(jalur[d.jalur]);
    if (berulang) { s.loop = true; s.loopStart = AWAL_PUTAR; s.loopEnd = AWAL_PUTAR + d.putar; }
    s.start(pada, berulang ? AWAL_PUTAR + mulai : mulai);
    if (potong) { g.gain.setValueAtTime(kuat, pada + potong - 0.25); g.gain.linearRampToValueAtTime(0.0001, pada + potong); s.stop(pada + potong + 0.02); }
    const h = {
      kunci, s, g, saat: pada, kuat, utama: d.utama ?? 9,
      henti(pudar = 0) {
        const t = ctx.currentTime;
        try {
          if (h.saat > t + 0.02) { s.stop(0); s.disconnect(); suara.delete(h); return; }
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.01, pudar));
          s.stop(t + pudar + 0.03);
        } catch { /* sudah berhenti */ }
      },
    };
    s.onended = () => suara.delete(h);
    suara.add(h);
    catatan.push({ kunci, saat: pada, laju, mulai });
    if (catatan.length > 600) catatan.splice(0, 200);
    return h;
  }

  function bunyikan(kunci, o = {}) {
    if (!berjalan()) return null;
    const bising = [...suara].filter((h) => DAFTAR[h.kunci].jalur === 'efek' && h.saat <= ctx.currentTime + 0.05);
    if (bising.length >= BATAS_SUARA) {
      const buang = bising.sort((a, b) => a.utama - b.utama)[0];
      if (buang.utama >= (DAFTAR[kunci].utama ?? 1)) return null;
      buang.henti(0.03);
    }
    const acak = /^(tokoh-|naga-langkah|naga-sayap|tahan-)/.test(kunci) && kunci !== 'tahan-tangkis' && !o.tetap;
    return sumber(kunci, { ...o, laju: (o.laju ?? 1) * (acak ? 0.95 + Math.random() * 0.1 : 1) });
  }

  const isi = {
    catatan, volume,
    get konteks() { return ctx; },
    berjalan,
    /** Dipanggil pada masukan pertama pemain; sebelum itu browser memblokir suara. */
    async bangunkan() {
      if (!ctx) { try { pasang(); } catch { return false; } }
      if (ctx.state === 'suspended' && !document.hidden) {
        // selama browser memblokir suara, janji resume() tidak pernah selesai, jadi gim tidak boleh menunggunya
        try { await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 300))]); } catch { /* tetap tanpa suara */ }
      }
      return berjalan();
    },
    tidur: () => { if (berjalan()) ctx.suspend(); },
    aturVolume(musik, efek) { volume.musik = musik; volume.efek = efek; aturVolume(); },
    kini: () => ctx?.currentTime ?? 0,
    /** Waktu audio untuk satu saat pada jam performa, dimajukan sebesar latensi keluaran (paling banyak 80 ms). */
    padaPerforma: (ms) => (ctx ? ctx.currentTime + (ms - performance.now()) / 1000 - Math.min(0.08, ctx.outputLatency || 0) : null),
    bunyikan,
    musik(kunci, { masuk = 0.4, pudar = 0.6, berulang = true, db = 0, saat = null } = {}) {
      if (musikKini?.kunci === kunci) return;
      isi.hentikanMusik(pudar);
      if (!berjalan() || !kunci) return;
      musikKini = sumber(kunci, { berulang: berulang && !!DAFTAR[kunci].putar, masuk, db, saat });
    },
    hentikanMusik(pudar = 0.6) { musikKini?.henti(pudar); musikKini = null; },
    suasana: (kunci, db = 0, masuk = 1) => (berjalan() ? sumber(kunci, { berulang: true, db, masuk }) : null),

    // ---- tiga lapisan pertarungan: selalu mulai bersamaan, hanya volumenya yang berubah ----
    mulaiTarung(fase = 1, saat = null) {
      isi.hentikanTarung(0.05);
      if (!berjalan() || LAPISAN.some((k) => !isiBunyi(k))) return false;
      const pada = saat ?? ctx.currentTime + 0.06;
      const v = VOLUME_FASE[fase];
      tarung = { pada, fase, lapis: LAPISAN.map((k, i) => sumber(k, { berulang: true, saat: pada, volumeAwal: v[i] })) };
      return true;
    },
    get tarung() { return tarung; },
    /** Bila lapisan belum siap tepat waktu, mulai pada ketukan berikutnya setelah siap. */
    susulkanTarung(fase, awal) {
      if (tarung || !berjalan()) return !!tarung;
      const n = Math.ceil((ctx.currentTime + 0.05 - awal) / KETUKAN);
      return isi.mulaiTarung(fase, awal + n * KETUKAN);
    },
    faseTarung(fase, lama = 1.5) {
      if (!tarung) return;
      tarung.fase = fase;
      tarung.lapis.forEach((h, i) => { const t = ctx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(VOLUME_FASE[fase][i], t + lama); });
    },
    redaBreak() {
      if (!tarung) return;
      const v = VOLUME_FASE[tarung.fase];
      for (const i of [1, 2]) { const g = tarung.lapis[i].g.gain; const t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v[i] * 0.35, t + 0.12); g.setValueAtTime(v[i] * 0.35, t + 1); g.linearRampToValueAtTime(v[i], t + 1.5); }
    },
    hentikanTarung(pudar = 0.6) { for (const h of tarung?.lapis ?? []) h.henti(pudar); tarung = null; },
    /** Jalur musik turun 4,4 dB saat jendela tangkis dan dialog. */
    redam(ya, lama = 0.12) { if (!ctx) return; const t = ctx.currentTime; redam.gain.cancelScheduledValues(t); redam.gain.setValueAtTime(redam.gain.value, t); redam.gain.linearRampToValueAtTime(ya ? 0.6 : 1, t + lama); },

    // ---- cutscene pembuka: seluruh bunyi dijadwalkan pada jam audio yang sama ----
    mulaiCerita(dari = 0, akhir = 75) {
      isi.hentikanCerita(0.15);
      isi.hentikanMusik(0.4);
      if (!berjalan()) return false;
      const awal = ctx.currentTime + (dari ? 0.02 : 0.08) - dari;
      const h = [sumber('musik-pembuka', { saat: awal + dari, mulai: dari, masuk: dari ? 0.05 : 0 })];
      for (const [k, detik, db, pan = 0, laju = 1, potong = null] of BUNYI_PEMBUKA) if (detik >= dari) h.push(sumber(k, { saat: awal + detik, db: db - DAFTAR[k].db, pan, laju, potong }));
      for (const [k, a, b, db, masuk, keluar] of SUASANA_PEMBUKA) {
        if (b <= dari + 0.5) continue;
        const s = sumber(k, { saat: awal + Math.max(a, dari), db, masuk: a >= dari ? masuk : 0.1, berulang: true });
        if (!s) continue;
        s.g.gain.setValueAtTime(s.kuat, awal + b - keluar);
        s.g.gain.linearRampToValueAtTime(0.0001, awal + b);
        s.s.stop(awal + b + 0.05);
        h.push(s);
      }
      const r = redam.gain;
      r.cancelScheduledValues(ctx.currentTime);
      r.setValueAtTime(1, ctx.currentTime);
      for (const [a, b] of DIALOG_PEMBUKA) if (a - 0.25 > dari) { r.setValueAtTime(1, awal + a - 0.25); r.linearRampToValueAtTime(0.6, awal + a); r.setValueAtTime(0.6, awal + b); r.linearRampToValueAtTime(1, awal + b + 0.4); }
      cerita = { awal, h: h.filter(Boolean), akhir };
      isi.hentikanTarung(0.02);
      isi.jadwalkanTarung();
      return true;
    },
    /** Tiga lapisan pertarungan mulai tepat saat cutscene berakhir; dipanggil lagi bila berkasnya baru selesai dimuat. */
    jadwalkanTarung() { if (cerita && !tarung) isi.mulaiTarung(1, cerita.awal + cerita.akhir); },
    detikCerita: () => (cerita && berjalan() ? ctx.currentTime - cerita.awal : null),
    awalCerita: () => cerita?.awal ?? null,
    /** `biarkanGema` membiarkan buntut musik pembuka berbunyi di bawah musik pertarungan. */
    hentikanCerita(pudar = 0.4, biarkanGema = false) {
      if (!cerita) return;
      for (const x of cerita.h) if (!(biarkanGema && x.kunci === 'musik-pembuka')) x.henti(pudar);
      redam.gain.cancelScheduledValues(ctx.currentTime);
      redam.gain.setValueAtTime(1, ctx.currentTime);
      cerita = null;
    },
    senyapkanSemua(pudar = 0.3) { for (const h of [...suara]) h.henti(pudar); musikKini = null; tarung = null; cerita = null; },
  };
  return isi;
}
export const audio = buatPemutar();
if (typeof document !== 'undefined') window.AUDIO_KAMPAR = audio;
