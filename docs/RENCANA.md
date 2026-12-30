# Rencana Lengkap: Kampar Clash 3D

Dokumen ini adalah spesifikasi tunggal untuk dieksekusi Claude Code dalam satu paket, tanpa pembagian tahap.
Bila dokumen ini berbeda dengan berkas di `docs/acuan/`, dokumen ini yang berlaku.

Diselaraskan dengan gim yang sudah dibangun pada 29 Desember 2026, sesudah masukan dan hasil ukur pertama dari pemilik. Riwayat perubahannya ada di `docs/KEMAJUAN.md`.

Label: **TERVERIFIKASI** = sudah diukur atau dibaca dari sumbernya (28 Desember 2026). **ASUMSI** = angka atau keputusan rancangan yang boleh disetel. **UNKNOWN** = belum ada data.

**Berkas acuan di `docs/acuan/`**

| Berkas | Isi |
|---|---|
| `cutscene-acuan.mp4` | Cutscene pembuka 75 detik **dengan suara**: batas mutu gambar dan gerak, serta acuan waktu setiap bunyi |
| `musik-tarung-acuan.mp3` | Contoh musik pertarungan: fase 1 (0–42 dtk), fase 2 (42–83 dtk), fase 3 (83–125 dtk) |
| `audio/` | Skrip pembuat semua musik dan bunyi, bila perlu diubah |
| `gambar/konsep-1` sampai `konsep-3` | Arena, tangkisan, dan palet tiga fase |
| `gambar/konsep-4` sampai `konsep-7` | Giliran keempat tokoh. Bentuk dan warna tombolnya berlaku; letak tombol, HP, dan kamera mengikuti bagian 7 dan 9 |
| `gambar/konsep-8`, `gambar/cerita/` | Storyboard cutscene pembuka |
| `gambar/konsep-10` sampai `konsep-13` | Layar judul, dua adegan penutup, layar hasil |
| `gambar/cutscene/` | 24 gambar cutscene, tiga per adegan; nama berkas memuat detik sejak adegan mulai |
| `purwarupa/` | Purwarupa yang **bisa dijalankan**: naga, gerak, lingkungan, tokoh, senjata, dan antarmuka. Cara memakai ada di `purwarupa/BACA.md`; bisa memotret adegan mana pun pada detik dan sudut mana pun |
| `simulasi-tempur.mjs`, `uji-waktu-tangkis.mjs` | Seluruh angka pertarungan, simulasinya, dan uji waktu tangkis |
| `warna.py` | Alat ukur warna. Butuh `pip install numpy opencv-python-headless` |

## 1. Tujuan

Gim browser satu pemain: cutscene low-poly 75 detik, lalu langsung satu pertarungan bos turn-based 3D melawan Naga Kampar. Seluruh usaha diarahkan ke mekanik pertarungan, rasa kendali, dan grafik.

**Termasuk:** layar judul, cutscene pembuka 8 adegan, satu pertarungan tiga fase, cutscene penutup singkat, layar hasil, menu jeda dan pengaturan.

**Tidak termasuk:** peta, level, toko, item, sistem perlengkapan, simpanan permainan, pilihan kesulitan, akun, backend, multipemain, dukungan HP, dukungan gamepad.

**Kendala**

- Biaya Rp0 dan hosting statis.
- **Mutu gambar didahulukan.** Kerjakan versi termegah dulu, baru ukur, lalu ringankan bila perlu (bagian 12). Perangkat uji pertama: ASUS VivoBook M1403QA (Ryzen 7 5800HS, RAM 16 GB, iGPU Radeon, layar 1920x1200), Chrome.
- Kontrol hanya mouse dan keyboard.
- Persona dan Clair Obscur: Expedition 33 hanya inspirasi rasa bermain. Dilarang meniru nama, karakter, musik, aset, atau tata letak UI khas keduanya.
- Bahasa antarmuka: Indonesia.

## 2. Keputusan yang sudah final

| Hal | Keputusan |
|---|---|
| Repo | `fjrmhri/Simple_Turnbase_Game`, dikerjakan di `rombak-3d`, digabung ke `main` atas perintah pemilik. Versi 2D tersimpan di riwayat `main` sampai commit `9f1e512` |
| Tokoh | Aruna, Meer, Khade, Zabx; proporsi mungil, model KayKit |
| Bos | Naga barat: empat kaki, dua sayap, dibuat lewat kode |
| Kamera | Berpindah ke belakang tokoh yang sedang mendapat giliran, cukup jauh supaya tokoh dan naga terlihat utuh; naga menoleh ke tokoh itu |
| UI aksi | Tombol melayang di ruang 3D di sisi kanan bawah layar, bentuk berbeda per tokoh. Tidak ada antarmuka yang saling menutupi |
| Tangkis | Gim melambat sesaat sesudah tangkisan berhasil; semua pukulan ditangkis berbuah serangan balik |
| Parallax | Mengikuti mouse, dengan batas pada bagian 8 |
| Gaya visual | Low-poly, bayangan bertingkat, garis tepi gelap, motif pucuk rebung |
| Cerita | Naga dari negeri jauh membakar koto dan merebut Suluh; empat bersaudara menghentikannya |
| Cutscene | Dirender langsung oleh mesin gim dengan model low-poly yang sama, bukan video dan bukan gambar diam. Mutu gambar dan geraknya **harus setara dengan pertarungan** (bagian 10.7) |
| Akhir | Naga dikalahkan, koto selamat |
| Musik | Orisinal, sudah jadi di `public/audio/`. Calempong Kampar memimpin; irama cepat dan vokal wanita tanpa kata terinspirasi rasa lagu "Zoltraak", bukan melodinya |
| Urutan mutu | Semegah mungkin dulu, uji di laptop, lalu ringankan menurut 12.4 |
| Tempat kerja | Claude Code cloud, dengan setelan pada bagian 17 |
| Penulis commit | Hanya `fjrmhri`. Tidak ada penanda atau nama Claude pada commit dan PR |

## 3. Teknologi

Versi berikut TERVERIFIKASI dari registry npm.

| Paket | Versi | Lisensi | Guna |
|---|---|---|---|
| three | **0.187.0** (kunci persis) | MIT | Render WebGL 2 |
| @react-three/fiber | 9.8.2 | MIT | Three.js di React |
| @react-three/drei | 10.7.9 | MIT | Terpasang, tidak dipakai; model dimuat oleh `tokoh/muat.js` |
| postprocessing | 6.39.6 | Zlib | Bloom, vignette, koreksi warna |
| @react-three/postprocessing | 3.2.2 | MIT | Terpasang, tidak dipakai; `postprocessing` dipakai langsung |
| react, react-dom | 19.3.1 | MIT | UI |
| zustand | 5.1.1 | MIT | Status aplikasi |
| vite | 8.4.6 | MIT | Build |
| vitest | 5.1.2 | MIT | Uji logika |
| playwright | 1.66.1 | Apache-2.0 | Uji tampilan |
| @gltf-transform/cli | 4.5.1 | MIT | Kompresi model |
| @vitejs/plugin-react | 6.4.0 | MIT | React di Vite |
| @fontsource/grenze-gotisch, @fontsource/barlow-condensed | 6.0.1 | OFL-1.1 | Fon |
| eslint, @eslint/js | 10.17.0, 10.0.1 | MIT | Pemeriksaan kode |
| eslint-plugin-react-hooks, globals | 7.1.1, 17.15.1 | MIT | Aturan React dan daftar variabel global |

- **Jangan naikkan three ke 0.188.** `postprocessing` 6.39.6 mensyaratkan three di bawah 0.188.0.
- React harus di bawah 19.4 sesuai syarat `@react-three/fiber` 9.8.2.
- Bahasa: JavaScript dengan JSX, bukan TypeScript. Nama variabel, fungsi, dan berkas berbahasa Indonesia, kecuali yang diwajibkan pustaka.
- Gunakan `WebGLRenderer`, bukan WebGPU.
- Audio memakai Web Audio API bawaan browser, tanpa pustaka. Tiga lapisan musik harus mulai pada sampel yang sama dan berputar tanpa celah; itu dikendalikan langsung lewat `AudioBufferSourceNode`.
- Node: 22.12 ke atas pada jalur 22 atau 24. TERVERIFIKASI: Vitest 5.1.2 tidak mendukung Node 20.
- Semua versi dikunci persis (tanpa `^`). `package.json` dan `package-lock.json` **sudah ada di repo**. TERVERIFIKASI: `npm install` berhasil tanpa bentrok versi.
- Tidak boleh ada unduhan dari alamat lain saat gim berjalan. Bila `useGLTF` dari drei suatu saat dipakai, panggil `useGLTF(alamat, false, true)`, karena bawaannya mengambil dekoder Draco dari `gstatic.com`. Fon berasal dari paket `@fontsource`.

| Skrip npm | Fungsi |
|---|---|
| `dev`, `build`, `preview` | Menjalankan, membangun, dan memeriksa hasil bangun |
| `uji` | Vitest |
| `uji:tampilan` | `playwright test`, dengan `executablePath` dari `CHROME_PATH` |
| `simulasi` | 9.000 pertarungan terhadap `src/tempur/` |
| `model` | Menyiapkan model dari berkas asli ke `public/model/` |
| `periksa` | ESLint (mengabaikan `docs/` dan `dist/`), `uji`, `simulasi`, lalu `build` |
| `acuan` | Merakit dan memotret purwarupa acuan |

## 4. Struktur proyek

```
index.html  vite.config.js  eslint.config.js  playwright.config.js
package.json, package-lock.json
KREDIT.md  README.md  DOCUMENTATION.md
docs/RENCANA.md
docs/KEMAJUAN.md             catatan kemajuan, diperbarui setiap push (bagian 17.5)
docs/acuan/                  berkas acuan visual, suara, dan simulasi
aset/model-asli/             lima model KayKit asli dan lisensinya
public/model/                aruna.glb, meer.glb, khade.glb, zabx.glb, warga.glb (dari Rogue)
public/audio/                37 bunyi, masing-masing .webm dan .mp3
public/lisensi/  public/ikon.svg
src/main.jsx
src/Aplikasi.jsx             memasang kanvas, antarmuka, pengukur, dan penurunan kualitas otomatis
src/alur.js                  perpindahan layar dan urutan muat
src/gudang.js                status aplikasi (zustand)
src/tempur/                  LOGIKA MURNI, tanpa impor three, react, atau DOM
  data.js                    semua angka pada bagian 5
  mesin.js                   mesin status pertarungan
  aturan.js                  damage, kelemahan, Break, Energi
  naga.js                    pemilihan serangan dan fase
  pertahanan.js              penilaian tangkis dan hindar
  acak.js                    pengacak dengan seed
src/adegan/
  Adegan.jsx  putaran.js     kanvas dan satu putaran frame yang urutannya pasti
  panggung.js  dunia.js      kamera, bayangan, isi panggung, dan pergantian set
  kualitas.js                empat tingkat kualitas (12.4)
  rapat.js                   menyatukan titik geometri yang kembar
  bahan.js  palet.js         material toon, garis tepi, tekstur, warna per fase
  arena.js  langit.js  lampu.js  partikel.js  Pascaproses.jsx  rakitan.js
  naga/                      bentuk.js, gerak.js, naga.js
  tokoh/                     tokoh.js, lentur.js, rakit.js, muat.js, pose.js, senjata.js, tangan.js, wajah.js, rambut.js, pakaian.js
  alam/                      rumah, tumbuhan, sungai, medan, kain, candi, awan, api, barang
  kamera/                    sutradara.js, tata.js (pose giliran), parallax.js
src/ui/
  Melayang.jsx               tombol aksi lewat CSS3DRenderer dan portal React
  tombolTata.js              letak tombol; keterangan.js: satu kalimat guna tiap jurus
  TombolAruna.jsx  TombolMeer.jsx  TombolKhade.jsx  TombolZabx.jsx
  DaftarSasaran.jsx  Penanda.jsx  Hud.jsx  AngkaDamage.jsx  Tulisan.jsx  Petunjuk.jsx  TeksCerita.jsx
  Muat.jsx  Judul.jsx  Pengaturan.jsx  Kredit.jsx  Jeda.jsx  Kalah.jsx  Hasil.jsx  TidakDidukung.jsx
  Fps.jsx  Kabar.jsx  PanelUkur.jsx
  Tombol.jsx  ikon.jsx  angka.js  tirai.js  gaya.css
src/cerita/                  adegan.js (data adegan), pemutar.js, alurCerita.js, gerak.js, judul.js, koto.js, tangga.js
src/koreografi/              tarung.js, jurus.js, ayunan.js, peranNaga.js, efek.js, lambat.js, pilihan.js, peran.js, tampil.js
src/audio/                   daftar.js (nama bunyi, berkas, volume), pemutar.js (Web Audio)
src/masukan/                 mouse dan keyboard menjadi perintah
src/pengaturan.js            nilai awal, simpan, dan baca localStorage
src/waktu.js                 satu jam permainan yang berhenti saat dijeda dan melambat sesudah tangkisan
src/otomatis.js              penurunan kualitas otomatis
src/ukur.js  src/ukurGpu.js  src/ukurRinci.js  waktu frame, waktu GPU, dan uji rinci untuk ?ukur=1
src/parameter.js  src/uji.js pembaca parameter alamat dan pembekuan satu saat (bagian 13)
alat/                        model.mjs, simulasi.mjs, potret.mjs, cutscene.mjs, pemain.mjs, periksa-penulis.sh
uji/                         Vitest; uji/tampilan/ Playwright
```

**Aturan arsitektur**

1. `src/tempur/` hanya menerima perintah dan mengembalikan daftar peristiwa, misalnya `{jenis:'kena', sasaran:'sayap', jumlah:54, lemah:true}`. Modul ini tidak tahu apa pun tentang tampilan.
2. `src/koreografi/` memutar peristiwa itu secara berurutan. Status tempur sudah final sebelum animasi dimulai, kecuali serangan naga yang menunggu hasil tangkis pemain.
3. Pembaruan per frame memakai satu putaran di `adegan/putaran.js`, yang dipanggil satu `useFrame`: peran dan pose, efek, lalu kamera. Dengan urutan pasti, satu saat bisa dibekukan untuk uji. Dilarang memanggil `setState` atau mengubah store setiap frame.
4. Semua keacakan memakai pengacak dengan seed agar pertarungan dapat diulang saat pengujian.

**Berkas lama di branch `rombak-3d`**

| Berkas | Tindakan |
|---|---|
| `game.js`, `game_config.js`, `styles.css`, `style_guide.md`, `gif/`, `fonts/` | Sudah dihapus. Semuanya ada di riwayat `main` sampai commit `9f1e512` |
| `index.html` | Ganti dengan titik masuk Vite |
| `README.md`, `DOCUMENTATION.md` | Tulis ulang untuk versi 3D: cara menjalankan, kontrol, kredit |
| `LICENSE` | Pertahankan |

## 5. Aturan pertarungan

Seluruh angka ada di `docs/acuan/simulasi-tempur.mjs` dan sudah disimulasikan (hasil di bagian 5.8). Nilainya ASUMSI awal dan boleh disetel selama syarat 5.8 tetap terpenuhi.

### 5.1 Urutan giliran

- Fase 1: Meer, Aruna, **Naga**, Khade, Zabx.
- Fase 2 dan 3: Meer, Aruna, **Naga**, Khade, Zabx, **Naga**.
- Fase berganti saat HP naga mencapai 66% dan 33%. Urutan baru berlaku mulai ronde berikutnya.
- Tokoh yang tumbang dilewati tanpa jeda.

### 5.2 Energi

- Mulai 2, maksimal 6, dimiliki masing-masing tokoh.
- Serangan dasar gratis dan memberi +1. **Serangan dasar tidak pernah bisa terkunci**, sehingga tidak ada keadaan buntu.
- Tangkisan sempurna pada pukulan pertama sebuah serangan memberi +1 kepada setiap tokoh yang menjadi sasaran.
- Tidak ada MP, cooldown, atau meter Limit.

### 5.3 Tokoh dan jurus

| Tokoh | HP | Daya | Elemen | 1. Dasar (+1) | 2. Jurus | 3. Jurus besar (4 Energi) |
|---|---|---|---|---|---|---|
| Aruna | 150 | 36 | Tebas | Tebas, x1,0 | Belah Zirah (2), x1,6 dan naga menerima damage +20% selama 2 ronde | Belah Langit, x3,1 |
| Meer | 110 | 40 | Api | Percik, x1,0 | Badai Api (3), x1,0 ke semua bagian yang masih utuh | Meteor, x3,1 |
| Khade | 140 | 26 | Cahaya | Sinar, x1,0 | Pulihkan (2), memulihkan 40% HP satu tokoh | Restu Fajar, memulihkan 30% HP tim dan membangkitkan yang tumbang dengan 35% HP |
| Zabx | 220 | 26 | Hantam | Hantam, x1,0 | Jaga Tim (2), jendela tangkis x1,4 dan damage diterima -25% sampai giliran Zabx berikutnya | Guncang Bumi, x2,4 dan Break +30 |

Tombol 4 adalah **Oper giliran**:

- Aktif hanya saat tokoh memegang aksi tambahan dari serangan ke kelemahan.
- Pemain memilih rekan yang masih berdiri dan tidak terkena Bungkam. Rekan itu langsung beraksi dengan damage +20%.
- Oper sendiri tidak memakan Energi, tetapi jurus yang dipakai rekan tetap memakai Energi rekan itu. Giliran rekan pada ronde itu tidak hilang.
- Aksi hasil oper tidak memberi aksi tambahan lagi, sehingga tidak bisa berantai tanpa akhir.
- Saat tidak aktif, tombol terlihat redup dengan keterangan "Butuh aksi tambahan".

### 5.4 Bagian tubuh naga

HP inti naga 1.900.

| Bagian | HP | Lemah terhadap | Serangan yang hilang bila hancur | Perubahan visual |
|---|---|---|---|---|
| Kepala | 130 | Cahaya (Khade) | Auman | Satu tanduk patah |
| Sayap | 170 | Api (Meer) | Gelombang Api | Membran robek dan terkulai |
| Cakar | 130 | Hantam (Zabx) | Cakaran | Cakar depan patah |
| Ekor | 165 | Tebas (Aruna) | Sapuan Ekor | Ujung ekor putus |

- Menyerang bagian utuh: damage penuh ke bagian, dan 50% diteruskan ke HP inti.
- Elemen yang tepat: damage x1,5, Break tambahan, dan **satu aksi tambahan** (maksimal satu per giliran).
- Menyerang inti: damage dikurangi 10% untuk setiap bagian yang masih utuh.
- Bagian yang hancur tidak bisa menjadi sasaran bagian lagi dan tidak memberi aksi tambahan.
- Damage tokoh bervariasi acak antara 92% dan 108%. Damage naga tetap.

**Urutan hitung damage tokoh**

```
dasar   = Daya x pengali jurus x (1,2 bila hasil Oper) x acak(0,92..1,08)
              x (1,3 bila naga sedang Break) x (1,2 bila Belah Zirah masih aktif)
bagian  = dasar x (1,5 bila elemen tepat)          -> mengurangi HP bagian
inti    = 0,5 x bagian                             -> bila yang diserang bagian utuh
inti    = dasar x (1 - 0,1 x jumlah bagian utuh)   -> bila yang diserang inti
```

- Bulatkan hanya saat menerapkan ke HP dan menampilkan angka, ke bilangan bulat terdekat, minimal 1.
- Damage naga = damage per pukulan x pengali fase x (0,75 bila Jaga Tim aktif).
- Sasaran: semua serangan tokoh mengenai satu bagian atau inti pilihan pemain, kecuali Badai Api yang mengenai semua bagian utuh. Bila semua bagian sudah hancur, Badai Api mengenai inti sekali.
- Belah Zirah aktif pada sisa ronde itu dan satu ronde berikutnya; dihitung mundur setiap akhir ronde.

### 5.5 Break

- Meter 0 sampai 100.

| Sumber | Break |
|---|---|
| Serangan dasar | +4 |
| Jurus | +9 |
| Mengenai kelemahan | +5 tambahan |
| Tangkisan sempurna per pukulan | +4 |
| Bagian hancur | +18 |
| Guncang Bumi | +30, menggantikan +9 dari jurus |

- Saat penuh: naga jatuh, keempat tokoh menyerang bersama sebesar 5% HP maksimal, naga melewatkan satu giliran, dan menerima damage x1,3 sampai giliran yang terlewat itu. Meter kembali ke 0 dan tidak terisi selama naga masih jatuh.

### 5.6 Serangan naga

Pengali damage per fase: 1,0, lalu 1,2, lalu 1,45. Naga memilih acak dari serangan yang masih tersedia dan tidak mengulang serangan yang sama tiga kali berturut-turut. **Semburan Api selalu tersedia.** Serangan berikutnya selalu ditampilkan sebagai niat.

| Serangan | Sasaran | Pukulan | Damage per pukulan | Waktu kena sejak isyarat (ms) |
|---|---|---|---|---|
| Semburan Api | Satu | 3 | 34 | 900, 1350, 1800 |
| Cakaran | Satu | 4 | 34 | 700, 1000, 1450, 1750 |
| Gelombang Api | Semua | 2 | 32 | 1200, 1900 |
| Sapuan Ekor | Semua | 1 | 60 | 1100 |
| Auman | Satu | 1 | 38, lalu Bungkam: hanya serangan dasar pada satu giliran berikutnya | 1300 |

Satu tekanan tombol melindungi semua sasaran pada pukulan tersebut.

### 5.7 Tangkis dan hindar

| Aksi | Tombol | Jendela terhadap waktu kena | Hasil |
|---|---|---|---|
| Tangkis | Klik kiri atau Spasi | -120 ms sampai +30 ms | Damage 0, Break +4, Energi sesuai 5.2 |
| Hindar | Klik kanan atau Q | -250 ms sampai +50 ms | Damage 0, tanpa hadiah |

- Bila semua pukulan ditangkis, sasaran pertama membalas sebesar Daya x1,2 ke HP inti.
- Jeda tombol: **350 ms bila tekanan meleset, 100 ms bila berhasil.** Jeda ini mencegah tombol ditekan terus-menerus tanpa menghalangi pukulan beruntun.
- TERVERIFIKASI dengan `docs/acuan/uji-waktu-tangkis.mjs`: bila jedanya 350 ms untuk semua keadaan, keempat pukulan Cakaran hanya bisa ditangkis penuh pada 0–1,5% percobaan, karena jarak pukulannya 300 ms. Dengan aturan ini menjadi 67% (galat waktu pemain 45 ms) sampai 100% (15 ms).
- Penilaian memakai jam permainan di `src/waktu.js` dan `timeStamp` peristiwa masukan, **bukan jumlah frame**. Jam itu berhenti saat dijeda dan melambat sesudah tangkisan (6.4), jadi pukulan berikutnya ikut mundur dan tetap adil.
- Satu tekanan hanya menilai satu pukulan: yang paling dekat waktunya dan belum dinilai.
- Lebar jendela adalah hasil kali pengaturan dan Jaga Tim (x1,4), paling besar x2. Pada x2, jendela Cakaran tepat bersebelahan dan tidak tumpang tindih.
- Pukulan yang tidak ditangkis atau dihindari dinyatakan kena begitu batas akhir jendelanya lewat. Hindar pada pukulan yang sama tidak bisa diubah menjadi tangkis.
- Isyarat harus terbaca dari gerak naga, nyala pada bagian yang menyerang, dan suara. Cincin penunjuk (6.4) hanya membantu dan bisa dimatikan.
- Serangan naga pertama dalam permainan diputar dengan kecepatan 0,6x disertai petunjuk tombol (bagian 9.7): semua waktu kena dibagi 0,6, sedangkan lebar jendela dan nada bunyi tetap.
- Pengaturan jendela waktu: normal, 1,5x, 2x.
- Cegah menu konteks klik kanan di dalam kanvas. Jangan memakai Shift, karena memicu Sticky Keys di Windows.

### 5.8 Hasil simulasi dan syarat keseimbangan

TERVERIFIKASI: 1.000 pertarungan per baris. Tingkat pemain adalah model peluang tangkis dan hindar, bukan data pemain nyata.

| Pemain | Strategi | Menang | Median aksi pemain | Buntu |
|---|---|---|---|---|
| Pemula (tangkis 25%, hindar 30%) | Serang kelemahan | 61,0% | 41 | 0 |
| Pemula | Serang inti saja | 5,6% | 58 | 0 |
| Pemula | Acak | 22,2% | 51 | 0 |
| Sedang (50%, 30%) | Serang kelemahan | 100% | 38 | 0 |
| Sedang | Serang inti saja | 87,5% | 53 | 0 |
| Sedang | Acak | 97,7% | 48 | 0 |
| Mahir (85%, 10%) | Serang kelemahan | 100% | 33 | 0 |
| Mahir | Serang inti saja | 100% | 42 | 0 |
| Mahir | Acak | 100% | 41 | 0 |

Pemain yang menyerang kelemahan memakai Oper sekitar 4 kali per kemenangan.

Setiap perubahan angka harus tetap memenuhi:

- Buntu 0 dari semua kombinasi.
- Pemula yang menyerang kelemahan menang 50–75%.
- Sedang yang menyerang kelemahan: median 35–45 aksi.
- Menyerang inti saja tidak pernah lebih cepat atau lebih sering menang daripada menyerang kelemahan.

Simulasi sudah memuat Oper dan larangan mengulang serangan tiga kali. Larangan itu tidak berlaku bila hanya Semburan Api yang tersisa. Setelah `src/tempur/` selesai, jalankan simulasi yang sama terhadap mesin asli dan gunakan hasil itu.

Target durasi 6–8 menit. ASUMSI, harus diukur saat dimainkan.

### 5.9 Mesin status dan bentuk data

| Status | Masuk saat | Keluar saat |
|---|---|---|
| `pilihAksi` | Giliran tokoh dimulai | Aksi dipilih |
| `pilihSasaran` | Aksi butuh bagian naga atau rekan | Sasaran dipilih, atau batal kembali ke `pilihAksi` |
| `mainkan` | Aksi dikirim ke mesin | Seluruh peristiwa selesai diputar |
| `aksiTambahan` | Kelemahan dikenai | Dipakai sendiri atau dioper |
| `seranganNaga` | Giliran naga | Semua pukulan dinilai |
| `gantiFase` | HP inti melewati 66% atau 33% | Animasi selesai |
| `menang`, `kalah` | HP inti habis, atau semua tokoh tumbang | Layar berikutnya |

Status `jeda` menumpuk di atas status mana pun dan menghentikan waktu tangkis.

```js
// perintah dari antarmuka dan koreografi ke mesin
{ jenis: 'aksi', tokoh: 'aruna', jurus: 'zirah', sasaran: 'ekor' }   // sasaran: bagian, 'inti', atau id rekan
{ jenis: 'oper', dari: 'meer', ke: 'zabx' }
{ jenis: 'mulaiSerangan', waktu: 48000 }              // isyarat tampil; semua waktu kena dihitung dari sini
{ jenis: 'tahan', cara: 'tangkis', waktu: 48813.4 }   // jam permainan
{ jenis: 'lewat', waktu: 48940 }                      // jam maju; pukulan yang jendelanya habis dinyatakan kena
{ jenis: 'ulangiSerangan' }                           // setelah jeda di tengah serangan; hasil serangan itu dibatalkan
```

| Peristiwa dari mesin | Isi |
|---|---|
| `giliran` | `siapa`, `urutan` (untuk HUD), `ekstra` |
| `niat` | `serangan`, `sasaran` (daftar id), `berubah` |
| `pakaiEnergi` | `tokoh`, `jumlah` (boleh negatif), `kini` |
| `kena` | `oleh`, `sasaran`, `jumlah`, `keInti`, `lemah` |
| `kenaTokoh` | `serangan`, `pukulan`, `sasaran`, `jumlah` |
| `ditahan` | `cara`, `pukulan`, `sasaran`, `selisih` (ms) |
| `meleset` | `alasan`: `terlaluCepat` atau `terlambat` |
| `balasan` | `tokoh`, `jumlah` |
| `pulih`, `bangkit`, `tumbang` | `tokoh`, `jumlah` atau `hp` |
| `status` | `sasaran`, `nama` (`zirah`, `jaga`, `bungkam`), `aktif` |
| `breakNaik`, `breakPenuh`, `breakSelesai` | `jumlah`, `kini`; `breakPenuh` memuat damage serangan bersama |
| `bagianHancur` | `bagian`, `seranganHilang` |
| `aksiTambahan`, `oper` | `tokoh`; `dari`, `ke` |
| `gantiFase` | `fase` |
| `menang`, `kalah` | ringkasan untuk layar hasil |

`mesin.js` hanya membuka tiga fungsi: `mulai(seed)`, `kirim(perintah)` yang mengembalikan daftar peristiwa berurutan, dan `lihat()` yang mengembalikan salinan status untuk antarmuka. Perintah yang tidak sah pada status itu mengembalikan daftar kosong dan tidak mengubah apa pun. Mesin tidak pernah membaca jam sendiri; waktu selalu datang lewat perintah, sehingga bisa diuji tanpa browser.

### 5.10 Kasus tepi

| Kasus | Aturan |
|---|---|
| Bagian hancur di tengah serangan | Sisa damage tidak dipindahkan ke bagian lain |
| Bagian sasaran sudah hancur saat jurus dipilih | Sasaran otomatis pindah ke inti |
| Badai Api mengenai beberapa bagian | Damage dihitung per bagian; aksi tambahan tetap maksimal satu |
| Niat naga memakai bagian yang baru hancur | Niat langsung diganti dan penandanya berkedip |
| HP melewati dua batas fase sekaligus | Putar satu pergantian fase, langsung ke fase terakhir |
| Break terjadi bersamaan dengan pergantian fase | Pergantian fase dulu, lalu Break |
| HP naga habis saat serangan bersama | Menang; sisa serangan tidak dihitung |
| Tokoh tumbang di tengah serangan beruntun | Pukulan sisa tetap bisa ditangkis untuk Break, tanpa damage |
| Sasaran tunggal tumbang sebelum giliran naga | Pilih sasaran baru secara acak dari yang masih berdiri |
| Pulihkan saat semua HP penuh | Tombol redup dengan keterangan "Semua masih sehat" |
| Restu Fajar pada tokoh yang tumbang | Bangkit dengan 35% HP, Energi tetap, dapat giliran mulai ronde berikutnya |
| Kalah dan naga kalah pada peristiwa yang sama | Menang |

## 6. Arah visual

Acuan utama: gambar di `docs/acuan/gambar/`. Semua gambar sudah memakai tokoh, senjata, dan candi yang sama dengan cutscene. Isi HUD pada gambar (urutan giliran, HP, niat) hanya contoh; urutan yang benar ada pada 5.1.

**Palet per fase**

| | Fase 1 | Fase 2 | Fase 3 |
|---|---|---|---|
| Langit atas | `#080c1c` | `#1b1226` | `#0c0508` |
| Langit tengah | `#1f3a56` | `#6b3344` | `#54141a` |
| Cakrawala | `#7fa3a8` | `#e39a5e` | `#d6482a` |
| Kabut | `#27465c` | `#63364a` | `#431218` |
| Cahaya kunci | `#c3dcea` | `#ffc48a` | `#ff8a6a` |
| Menyala | `#ff8a2e` | `#ff7a1e` | `#ffb03a` |

Pergantian fase meleburkan palet selama 1,5 detik, bersamaan dengan auman naga dan guncangan kamera.

**Material**

- `MeshToonMaterial` dengan gradasi 4 tingkat, ditambah cahaya tepi berwarna. Cahaya tepi dihitung dari normal halus, bukan normal bidang, supaya tidak ada satu poligon penuh yang memucat.
- Normal bidang dijaga dari pembagian nol dan piksel rusak disaring sebelum bloom; tanpa itu satu layar bisa memutih.
- Kilatan tanda dan pukulan memakai warna api di tepi badan. Badan naga dan tokoh tidak boleh memutih.
- Garis tepi memakai cangkang terbalik: 0,017 untuk tokoh dan 0,03–0,055 untuk naga.
- Bloom 0,7 dengan ambang 0,88, vignette, dan kontras tipis. SSAO, berkas cahaya, dan kedalaman bidang mengikuti batas pada 12.1. Tidak memakai motion blur.

**Arena:** teras bata melingkar beradius sekitar 10 satuan di puncak Kampar, candi bata merah berundak yang sebagian runtuh, pohon dan rumput di tepi teras, lautan awan, tiga lapis bukit jauh, bulan besar, dan bara melayang. Titik awalnya fungsi `candi`, `bukit`, `pohon`, dan `rumput` pada `alam.js`.

**Motif pucuk rebung** (segitiga songket) dipakai pada cincin lantai, meter Break, Energi, penanda bagian tubuh, dan tepi jubah.

**Fon:** Grenze Gotisch untuk nama naga dan judul besar, Barlow Condensed untuk lainnya. Keduanya OFL-1.1 dari paket `@fontsource`.

### 6.1 Naga barat

Titik awal bentuknya ada di `docs/acuan/purwarupa/adegan-konsep.js`: fungsi `loft`, `tab`, `bidang`, dan `kaki`, serta daftar titik `TB`. Bentuk itu sudah terbukti tampil baik dari depan dan samping. Purwarupa geraknya ada pada fungsi `RIG.pakai`, `tbDarat`, `tbTerbang`, dan `jalurNaga`; hasilnya terlihat pada `docs/acuan/cutscene-acuan.mp4`.

- Tubuh hijau laut, perut dan dada bersisik keemasan, membran sayap jingga ke merah tua, tanduk dan cakar warna tulang, mata menyala.
- Yang harus dihaluskan dari versi konsep: alis yang tampak seperti pipa melingkar, sambungan leher ke kepala, sendi bahu dan paha, serta lubang hidung yang terlalu besar.
- **Tulang:** satu `SkinnedMesh` dengan sekitar 40 tulang.
  - Tulang punggung 14 (ekor, badan, leher), kepala 1, rahang 1.
  - Tiap sayap 6: lengan atas, lengan bawah, dan 4 jari.
  - Tiap kaki 3.
- Punggung, leher, ekor, dan membran memakai bobot campuran. Kepala, tanduk, dan cakar memakai bobot tunggal.
- Bagian yang patah disembunyikan dengan mengecilkan tulangnya menjadi 0 atau menukar potongan mesh kecil.

**Gerak naga (prosedural, dikendalikan dari kode)**

| Gerak | Isi |
|---|---|
| Diam | Dada bernapas, leher mengayun, ekor bergelombang, sayap naik turun pelan |
| Menoleh | Kepala dan leher mengarah ke tokoh aktif, 0,5 detik |
| Kena pukul | Sentakan ke arah pukulan, 0,25 detik |
| Lima serangan | Isyarat, hantaman, pemulihan sesuai waktu pada 5.6 |
| Bagian hancur | Raungan, tubuh terhuyung, serpihan |
| Break | Kaki depan menekuk, kepala jatuh ke teras, sayap terbuka lemas |
| Ganti fase | Berdiri dengan dua kaki, sayap terbentang penuh, menyembur ke langit |
| Kalah | Ambruk, cahaya mata dan retakan padam |
| Terbang | Sayap mengepak sekitar 0,6–0,7 kali per detik dan ujungnya menyusul pangkalnya; badan naik turun berlawanan dengan kepakan, badan miring saat berbelok, kaki terlipat, ekor menyusul |
| Hinggap | Sayap terbuka menahan laju, kaki menyentuh tanah, badan turun lalu kembali tegak, kamera berguncang singkat |
| Mengisap Suluh | Leher menjulur dan menunduk ke tungku, rahang terbuka, retakan tubuh menyala bertahap |

### 6.2 Tokoh

Sumber: KayKit Adventurers 1.0 (CC0). TERVERIFIKASI: keempat model memakai 76 klip animasi yang sama.

| Tokoh | Model | Senjata | Tampilan tambahan |
|---|---|---|---|
| Aruna | Knight, tanpa helm | Pedang lurus bergagang emas, sarung di pinggang kiri | Rambut hitam dikuncir dengan pita merah, jubah merah, sarung tangan baja |
| Meer | Mage | Tongkat kayu bercabang dengan kristal biru kehijauan dan kain songket | Jubah ungu |
| Khade | Rogue_Hooded | Pelita di tangan kiri, keris di pinggang | Tudung dan baju hijau, jubah krem |
| Zabx | Barbarian, tanpa topi | Kapak bilah sabit dan perisai bundar bermotif pucuk rebung | Rambut panjang dan janggut cokelat, jubah hijau |

- Senjata bawaan KayKit **tidak dipakai**. Senjata di atas dibuat lewat kode pada `docs/acuan/purwarupa/raga.js`: `pedang`, `kapak`, `perisai`, `tongkat`, `pelita`, dan `keris`. Bentuk pelita dan keris untuk Khade adalah usulan. ASUMSI.
- Pertarungan memakai tokoh dan senjata yang sama. Pose siaga saat bertarung ada pada tabel `PT` di `adegan-konsep.js`.

**Tangan dan cara memegang**

- Tangan bola bawaan model diganti tangan berjari: 4 jari dengan 3 ruas, ditambah ibu jari. Jari menutup di sekeliling gagang (`buatTangan`).
- Lengan memakai IK dua ruas (`tanganTik`): posisi tangan, arah senjata, dan hadap senjata ditentukan per keadaan pada tabel `PG`.
- Saat klip serangan, sihir, tangkis, atau sorak berjalan, pengaruh IK turun ke 0 supaya gerak klip tetap utuh. Perpindahannya melebur, tidak melompat.

| Tokoh | Diam | Bergerak |
|---|---|---|
| Aruna | Ujung pedang menghadap serong ke bawah | Pedang terseret di belakang badan |
| Zabx | Kapak tegak condong di dekat bahu, perisai menghadap depan | Kapak di bahu, perisai menutup samping |
| Meer | Tongkat ditancapkan tegak | Tongkat condong ke depan |
| Khade | Pelita digantung di depan badan dan berayun | Pelita diangkat |

Saat bertarung, pose diam diganti pose siaga: pedang Aruna terangkat ke arah naga, tongkat Meer tegak dengan tangan kiri terbuka, pelita Khade diangkat, serta kapak Zabx terangkat dengan perisai di depan dada.

**Wajah:** mata berkilau, kelopak berkedip setiap 1,6 sampai 4,2 detik, alis bergerak sesuai emosi, dan mulut terbuka saat bicara (`wajah`, `raut`).

- Proporsi: kepala diperkecil menjadi 0,54–0,6, tungkai diperpanjang. Caranya ada di fungsi `tokoh` pada berkas acuan. Penyesuaian tulang diterapkan **setelah** `mixer.update` setiap frame, atau lebih baik dibakar ke klip saat persiapan model.
- Senjata tetap terlihat sepanjang pertarungan.

| Kebutuhan | Klip |
|---|---|
| Diam | `Idle`; Zabx `Blocking` |
| Loncatan semua serangan | `Jump_Start`, `Jump_Idle` |
| Serangan di tanah | `Running_A`, lalu `1H_Melee_Attack_Chop` sebagai dasar; lengan digerakkan jalur tangan |
| Percik, Badai Api, Meteor | `Spellcast_Shoot`, `Spellcasting`, `Spellcast_Long` |
| Sinar, Pulihkan, Restu Fajar | `Spellcast_Shoot`, `Spellcast_Raise`, `Spellcast_Long` |
| Jaga Tim | `Block` |
| Tangkis, hindar, kena | `Block_Hit`, `Dodge_Backward`, `Hit_A` |
| Oper, menang, tumbang | `Interact`, `Cheer`, `Death_A` |
| Mendekat dan mundur | `Running_A`, `Walking_Backwards` |
| Khusus cutscene | `Running_A`, `Running_B`, `PickUp`, `Cheer` (menahan balok), `Interact` (menunjuk), `Walking_A` |

Persiapan model: buang klip yang tidak dipakai, gabungkan enam mesh tubuh menjadi satu, lalu kompres dengan Meshopt dan WebP.

### 6.3 Koreografi jurus tokoh

Setiap aksi punya enam bagian: lari condong, menekuk, ancang-ancang, kena, ikutan yang ditahan, lalu loncat pulang dan mendarat dengan lutut menekuk. Waktu dalam milidetik sejak aksi dimulai, sebelum henti pukulan.

Klip KayKit menggerakkan lengan dengan badan tegak dan kaki diam. Karena itu gerak serangan disusun dari tiga lapis:

1. **Klip** sebagai dasar.
2. **Gerak badan** (`tokoh/lentur.js`): menekuk lutut dengan telapak tetap menapak, memuntir pinggang, condong, melangkah, memipih dan memanjang, salto, dan berputar.
3. **Jalur tangan** (`koreografi/ayunan.js`): letak tangan dan arah senjata per milidetik. Ancang-ancang pelan, ayunan 60–90 ms, lalu ikutan ditahan. Jejak senjata mengikuti kurva lintasannya.

Syarat yang diuji pada setiap jurus: tokoh tidak pernah diam di udara lebih dari 200 ms termasuk henti pukulan (kecuali Badai Api, saat Meer memang terapung), bilah tidak menembus pemiliknya, dan tokoh kembali tepat ke tempat serta pose semula.

| Jurus | Gerak dan klip | Kena | Selesai | Efek |
|---|---|---|---|---|
| Tebas | Sasaran rendah: lari, mengerem dalam kuda-kuda, sabetan balik lalu tebasan silang. Sasaran tinggi: lari, menekuk, meloncat, menebas di puncak, lalu menolak dari badan naga dengan salto ke belakang | 760 | 1.560–1.590 | Jejak pedang jingga, percikan |
| Belah Zirah | Loncatan dengan pedang dua tangan di atas kepala, dibelahkan ke bawah; pada sasaran tinggi didahului salto ke depan | 880 | 1.690–1.790 | Retakan jingga menempel di sisik selama 2 ronde |
| Belah Langit | Menekuk dalam, melesat, salto di puncak, menukik dengan pedang di atas kepala, mendarat dalam kuda-kuda rendah | 1.500 | 2.700 | Kamera rendah, garis tebasan dari langit, bata terangkat |
| Percik | `Spellcast_Shoot`; tongkat ditarik ke belakang, ditusukkan sambil melangkah, badan tersentak saat api lepas | 700 | 1.200 | Bola api kecil dari kristal tongkat |
| Badai Api | `Spellcast_Raise`; Meer terangkat dari tanah dan mengayun tongkat di atas kepala, lalu turun menghentak | 1.300, 1.450, 1.600, 1.750 | 2.500 | Pusaran api mengenai bagian satu per satu |
| Meteor | `Spellcast_Long`; tongkat diangkat tinggi, lalu ditunjukkan ke sasaran sambil melangkah | 2.100 | 3.000 | Langit memerah, batu menyala jatuh, cincin debu |
| Sinar | `Spellcast_Shoot`; pelita ditarik lalu disorongkan sambil melangkah | 650 | 1.200 | Berkas cahaya dari pelita |
| Pulihkan | `Spellcast_Raise`, dipercepat 1,4x | 900 | 1.600 | Butir cahaya mengitari penerima, angka hijau pucat |
| Restu Fajar | `Spellcast_Long` | 1.800 | 2.800 | Cahaya fajar menyapu teras, yang tumbang bangkit |
| Hantam | Lari, perisai ditarik ke samping, lalu ditumbukkan dengan bahu; pada sasaran tinggi sambil meloncat | 730 | 1.500–1.600 | Cincin debu, percikan logam |
| Jaga Tim | `Block` (1,07 dtk) dengan hentakan kaki | 600 | 1.100 | Empat perisai cahaya melayang di depan tim |
| Guncang Bumi | Menekuk, meloncat sambil berputar dengan kapak terentang, lalu menghantam lantai | 1.400 | 2.530 | Bata bergelombang ke arah naga |
| Serangan bersama saat Break | Keempatnya melompat dari empat arah, dua bersalto dan dua berputar | 1.200, 1.350, 1.500, 1.700 | 3.220 | Siluet gelap dan latar satu warna selama 400 ms |

- Pemain bisa menekan Spasi untuk mempercepat animasi jurusnya sendiri 2x setelah pernah melihatnya sekali.
- Saudara yang terlalu dekat dengan lensa atau menutupi penyerang larut sebentar selama jurus berjalan.
- Kamera menyusul pelari dari belakang, dan ikut mundur saat tokoh meloncat pulang, jadi seluruh gerak terlihat.

### 6.4 Koreografi serangan naga

Waktu kena mengikuti tabel 5.6 dan tidak boleh digeser oleh animasi.

| Serangan | Isyarat yang harus terbaca | Saat kena | Pulih |
|---|---|---|---|
| Semburan Api | Kepala mundur, dada membesar dan menyala dari dalam selama 700 ms | Tiga embusan terpisah, rahang menutup sebentar di antaranya | 700 ms, asap dari hidung |
| Cakaran | Satu kaki depan terangkat dan cakar menyala | Empat ayunan kiri, kanan, jeda lebih panjang, lalu ganda cepat | 600 ms, kaki kembali menapak |
| Gelombang Api | Sayap naik penuh, bara tertarik ke arah naga | Dua kibasan; gelombang api setinggi lutut melintasi teras | 800 ms, sayap turun |
| Sapuan Ekor | Tubuh berputar, ekor hilang ke belakang, bata bergetar dari samping | Satu sapuan dari kanan ke kiri | 700 ms |
| Auman | Kepala terangkat ke bulan, semua suara lain meredup | Cincin suara melebar dari mulut | 900 ms |

- Setiap pukulan punya nyala tepi berwarna api pada bagian penyerang, tepat 250 ms sebelum kena, disertai bunyi `naga-tanda` yang sama untuk semua serangan. Pada serangan 0,6x, jaraknya tetap 250 ms.
- **Cincin penunjuk:** cincin yang mengecil di sekitar sasaran bertemu cincin tetap tepat saat tombol sebaiknya ditekan, dan menjadi keemasan selama jendela tangkis terbuka. Bisa dimatikan di Pengaturan.
- **Hasil tangkis:** cincin cahaya dan percikan di titik benturan, tokoh membeku 60 ms, gelombang kejut dengan warna yang memudar sekejap, dan dorongan sudut pandang 3,5–7 derajat.
- **Gerak lambat:** jam permainan melambat, lalu kembali ke laju biasa dalam 130 ms. Gerak naga, jadwal pukulan, penilaian tangkis, dan bunyi ikut bergeser bersama jam itu, jadi iramanya tetap sejalan. Pukulan yang tidak ditangkis tidak memperlambat apa pun.

| Kejadian | Laju | Ditahan |
|---|---|---|
| Tangkisan yang masih disusul pukulan lain | 0,3x | 90 ms |
| Tangkisan pukulan terakhir | 0,2x | 220 ms |
| Seluruh pukulan ditangkis | 0,12x | 380 ms |
| Hindar | 0,5x | 60 ms |

- **Serangan balik:** bila seluruh pukulan ditangkis, naga terhuyung dan sasaran pertama memainkan serangan dasarnya ke badan naga, dengan tulisan "Serangan balik" dan bidikan lebar. Besarnya tetap Daya x1,2 (5.7).
- Tokoh yang menangkis merendah dan bergeser menahan benturan; tokoh yang kena terdorong ke belakang lalu menahan diri dengan lutut.
- Hasil hindar: tokoh melompat mundur (`Dodge_Backward`, 0,40 dtk) dengan bayangan sisa.
- Hasil kena: `Hit_A` (0,67 dtk), layar bertepi merah 200 ms.

### 6.5 Efek yang dipakai ulang

| Efek | Cara |
|---|---|
| Jejak senjata | Pita dari 12 posisi terakhir ujung bilah, memudar 200 ms |
| Percikan | Satu `InstancedMesh` berisi 200 butir untuk semua jurus |
| Api | Lathe bergradasi yang tepinya digerus noise (`lidah` dan `apiMat`) |
| Debu | Bola halus yang memudar (`debu`) |
| Retakan lantai | Tempelan bermotif pucuk rebung, hilang dalam 4 detik |
| Angka damage | Teks HTML yang diproyeksikan ke layar, maksimal 8 sekaligus |

## 7. Kamera

Posisi tokoh pada bidang X, Z: Meer (-4,6, 3,2), Aruna (-1,7, 4,7), Zabx (1,5, 4,6), Khade (4,5, 3,0). Kepala naga berada di Z -3,5 dan bergeser pada sumbu X: Meer -0,6, Aruna 0,9, Zabx 2,6, Khade 3,9.

| Keadaan | Kamera |
|---|---|
| Giliran pemain | 9,2 satuan di belakang tokoh, 3,1 ke kanan, tinggi 3,7, FOV 41. Tokoh aktif di kiri bawah, naga utuh di tengah, sisi kanan kosong untuk tombol. Saudara yang berada di balik tombol larut selama memilih |
| Ganti tokoh | Meluncur 0,4 detik mengikuti lengkung di belakang tim, tanpa menembus tokoh |
| Memilih sasaran | Condong 10% ke bagian yang disorot |
| Tokoh menyerang | Mengikuti dari belakang serong, 7–8 satuan di belakang penyerang, lalu diam saat pukulan kena |
| Naga menyerang satu tokoh | Dari samping, 11,6 satuan, FOV 57. Sisinya dipilih menurut sasaran, dan satu saudara yang menghalangi melompat mundur |
| Serangan balik | Lebar dari sisi yang sama dengan kamera serangan |
| Naga menyerang semua | Dari belakang tim, lebih tinggi dan lebar |
| Break | Dari bawah menghadap naga yang jatuh, lalu keempat tokoh melompat |
| Ganti fase | Mendorong ke wajah naga, lalu mundur cepat |

- Pukulan tokoh yang kena: jeda 60–90 ms dan guncangan maksimal 0,12 satuan. Pukulan besar maksimal 140 ms.
- **Selama jendela tangkis aktif, kamera tidak boleh berpotongan, berguncang, atau membeku.** Dorongan sudut pandang singkat sesudah tangkisan (6.4) diperbolehkan.

## 8. Mouse parallax

- Masukan: posisi mouse dinormalkan menjadi -1 sampai 1 pada kedua sumbu.
- Pergeseran kamera: mendatar maksimal **0,38** satuan, tegak maksimal **0,12** satuan. Kamera tetap menatap titik sasaran, dengan 35% pergeseran dibiarkan sebagai geseran murni.
- Syarat: tombol dan daftar sasaran berjarak minimal 24 piksel dari tepi layar, dan tidak ada antarmuka yang saling menutupi. TERVERIFIKASI pada 4 tokoh, 4 ukuran layar, 5 posisi mouse, dan 3 ukuran teks: jarak terkecil **24,1 piksel** (1366x768), tidak ada yang bertumpuk. Ujinya `npx playwright test tombol`.
- Penghalusan bebas FPS: `nilai += (sasaran - nilai) * (1 - Math.exp(-6 * dt))`.
- Tombol melayang berada di ruang 3D, sedikit di depan titik pandang kamera, sehingga ikut parallax tetapi hanya bergeser beberapa piksel. HUD tetap bergeser berlawanan arah maksimal 6 piksel, dengan kekuatan yang sama seperti tabel di bawah.
- Saat mouse diam, tambahkan ayunan halus 0,03 satuan dengan periode 6 detik.

| Keadaan | Kekuatan parallax |
|---|---|
| Layar judul | 100% |
| Cerita | 60% |
| Memilih aksi dan sasaran | 100% |
| Tokoh menyerang | 30% |
| Naga menyerang | **0%**, agar waktu tangkis tidak terganggu |
| Menu jeda, atau kursor keluar jendela | Kembali ke 0 |

- Arah hover tombol harus tetap tepat. Saat kursor berada di atas tombol, kecepatan parallax diturunkan menjadi 40% agar tombol tidak lari dari kursor.
- Pengaturan parallax: mati, setengah, penuh. Bila sistem meminta `prefers-reduced-motion`, nilai awalnya mati dan guncangan kamera dimatikan.

## 9. Antarmuka

### 9.1 Tombol melayang

- Memakai `CSS3DRenderer` dari Three.js dengan kamera yang sama, dan isinya dirender lewat portal React. TERVERIFIKASI pada purwarupa: 48 dari 48 klik mengenai tombol yang benar (4 tokoh, 3 posisi parallax), urutan Tab mengikuti nomor tombol, dan Enter memilih tombol yang terfokus. Uji itu memakai Chromium tanpa kepala, jadi ulangi di Chrome laptop.
- Setiap tombol adalah elemen `<button>` asli dan urutan di DOM selalu 1 sampai 4.
- Letaknya diukur dari sudut kanan bawah layar (`ui/tombolTata.js`), jadi jaraknya sama pada semua ukuran layar.
- Elemen HUD memakai `pointer-events: none` agar tidak menghalangi tombol, kecuali tombol jeda.
- Tombol selalu tampil di atas kanvas, tidak pernah tertutup tokoh.

| Tokoh | Bentuk | Warna |
|---|---|---|
| Aruna | Bilah pedang menyebar tipis dari gagang | `#ff7a55` |
| Meer | Bola sihir tersusun melengkung | `#b995ff` |
| Khade | Berkas sinar dari pelita | `#ffdf94` |
| Zabx | Lempeng perisai segi enam, dua kali dua | `#66dcb6` |

- Urutan selalu sama: 1 dasar, 2 jurus, 3 jurus besar, 4 oper.
- Muncul berurutan dengan selisih 50 ms, total di bawah 300 ms. Masukan diterima sejak tombol pertama muncul.
- Terpilih: membesar dan berisi warna tokoh. Tidak cukup Energi: redup dan menampilkan kekurangannya.
- Di atas tombol ada satu kotak keterangan: giliran siapa dan satu kalimat guna jurus yang disorot. Angkanya diambil dari `data.js`.
- Saat memilih sasaran, tombol diganti **daftar sasaran** di tempat yang sama: nama, kelemahan, dan sisa HP tiap bagian naga, atau HP dan Energi tiap saudara. Sasaran juga bisa diklik langsung di badan naga.
- Tombol tidak boleh menutupi mata dan mulut naga, dan tidak boleh keluar layar pada 1366x768, 1600x1000, 1920x1080, dan 1920x1200.

### 9.2 HUD tetap

- Tengah atas: nama naga, HP, dan meter Break berbentuk segitiga.
- Kiri atas: tiga giliran berikutnya, lalu kartu keempat tokoh berisi nama, HP, dan Energi. Tokoh yang aktif dan yang sedang diincar naga ditandai pada kartunya.
- Kanan atas: niat serangan berikutnya dan sasarannya.
- Kiri bawah: tombol jeda, pengukur FPS, dan petunjuk tombol yang sedang berlaku.
- Pada naga: saat memilih aksi hanya bagian yang lemah terhadap tokoh aktif yang ditandai; saat memilih sasaran semua bagian diberi nama.
- Tidak ada yang berada di tengah layar.

### 9.3 Kontrol

| Masukan | Fungsi |
|---|---|
| Mouse, atau panah atas dan bawah | Menyorot tombol |
| Klik kiri, Enter, atau 1–4 | Memilih |
| Panah, atau arahkan mouse ke penanda atau daftar sasaran | Memilih sasaran |
| Klik kanan atau Esc | Batal; Esc di menu utama aksi membuka jeda |
| P, atau tombol jeda di sudut kiri bawah | Jeda kapan saja. P disediakan karena Esc juga keluar dari layar penuh browser |
| Klik kiri atau Spasi, saat naga menyerang | Tangkis |
| Klik kanan atau Q, saat naga menyerang | Hindar |

Bila jendela kehilangan fokus, permainan dijeda otomatis. Keluar dari layar penuh tidak menghentikan permainan dan tata letak menyesuaikan diri.

### 9.4 Pengaturan

| Pengaturan | Pilihan | Nilai awal |
|---|---|---|
| Volume musik, volume efek dan suasana | 0–100 | 80, 80 |
| Jendela tangkis | Normal, 1,5x, 2x | Normal |
| Cincin penunjuk tangkis | Nyala, mati | Nyala |
| Parallax | Mati, setengah, penuh | Penuh |
| Guncangan kamera | Mati, setengah, penuh | Penuh |
| Kualitas grafis | Rendah, Sedang, Tinggi, Megah | Sedang, dari hasil ukur di laptop (12.4) |
| Turunkan kualitas bila berat | Nyala, mati | Nyala; mati sendiri bila pemain memilih tingkatnya |
| Ukuran teks | 100%, 115%, 130% | 100% |
| Pengukur FPS | Nyala, mati | Nyala |

Disimpan di `localStorage` dengan `try/catch`. Bila penyimpanan gagal, gim tetap berjalan dengan nilai awal.

### 9.5 Layar dan alurnya

```
Muat → Judul → Cutscene pembuka → Pertarungan → Penutup → Hasil
         │            └─ Lewati ──────┘   │  └─ Kalah → Coba lagi ─┐
         ├─ Tonton cerita                 └────────◄───────────────┘
         ├─ Pengaturan
         └─ Kredit
```

| Layar | Isi | Acuan |
|---|---|---|
| Muat | Garis pucuk rebung yang terisi sesuai kemajuan sebenarnya, bukan animasi palsu | |
| Judul | Koto dan gunung dirender langsung dengan parallax penuh. Empat menu: Mulai, Tonton cerita, Pengaturan, Kredit | `konsep-10-layar-judul` |
| Jeda | Latar pertarungan digelapkan 60%. Lanjutkan, Pengaturan, Ulangi pertarungan, Layar judul. Saat dilanjutkan pada giliran naga, serangan diulang dari isyarat | |
| Kalah | Kalimat penutup kalah, sisa HP naga, tombol Coba lagi dan Layar judul | |
| Hasil | Waktu, tangkisan sempurna, bagian dihancurkan, saudara yang berdiri | `konsep-13-layar-hasil` |
| Tidak didukung | Muncul bila WebGL 2 tidak tersedia, layar lebih sempit dari 1024 piksel, atau tidak ada mouse. Menjelaskan sebabnya dalam satu kalimat | |

Pertanyaan konfirmasi hanya muncul pada Ulangi pertarungan dan Layar judul.

### 9.6 Umpan balik saat bertarung

| Peristiwa | Tampilan |
|---|---|
| Damage biasa | Angka krem, 34 px |
| Mengenai kelemahan | Angka berwarna tokoh, 52 px, kata "Lemah!" |
| Tangkis | "Tangkis!" di dekat tokoh sasaran dengan hitungan, misalnya "2 dari 4", dan "+1 Energi" bila berlaku |
| Seluruh pukulan ditangkis | "Sempurna!", lalu "Serangan balik" |
| Hindar | "Hindar" kecil di dekat tokoh |
| Terlalu cepat atau terlambat | "Terlalu cepat" atau "Terlambat", agar pemain bisa belajar |
| Pulih | Angka hijau pucat dengan tanda plus |
| Bagian hancur | Nama bagian dan serangan yang hilang, misalnya "Ekor putus. Sapuan Ekor hilang" |
| Break penuh | Meter pecah dan tulisan "Break" memenuhi lebar layar selama 700 ms |

### 9.7 Petunjuk untuk pemain baru

Hanya pada permainan pertama, satu petunjuk pada satu waktu, dan hilang begitu tindakannya dilakukan:

1. Giliran pertama: "Pilih serangan. Serangan dasar mengisi Energi."
2. Setelah memilih serangan: "Serang bagian yang lemah untuk mendapat aksi tambahan."
3. Serangan naga pertama, diputar 0,6x: "Klik kiri atau Spasi tepat sebelum kena untuk menangkis."
4. Aksi tambahan pertama: "Pakai lagi, atau oper ke saudaramu."

### 9.8 Aksesibilitas

- Seluruh permainan bisa diselesaikan hanya dengan keyboard, atau hanya dengan mouse.
- Elemen tidak dibedakan oleh warna saja: setiap kelemahan juga ditulis namanya, dan setiap tokoh punya bentuk tombol sendiri.
- Kontras teks terhadap latarnya minimal 4,5 banding 1. Teks terkecil 18 px pada 1920x1080.
- Isyarat serangan selalu punya bentuk gerak, cahaya, dan bunyi.
- Tidak ada kilatan layar penuh lebih dari tiga kali per detik.

## 10. Cerita dan cutscene

### 10.1 Ringkasan cerita

Di tepi Sungai Kampar ada sebuah koto yang dijaga **Suluh**, api tua di candi puncak gunung. Seekor naga dari negeri yang jauh mencium kekuatan itu, membakar koto dalam satu malam, lalu terbang ke candi untuk merebutnya. Empat bersaudara, Zabx, Aruna, Khade, dan Meer, naik ke puncak untuk menghentikannya. Naga dikalahkan, Suluh menyala kembali, dan koto selamat.

- Nama "Suluh" dan urutan usia (Zabx tertua, lalu Aruna, Khade, dan Meer bungsu) adalah usulan. ASUMSI, boleh diganti tanpa mengubah sistem.
- Naga tetap bernama **Naga Kampar**. Nama itu baru muncul di layar pada adegan 8, sebagai sebutan warga sejak malam kebakaran.
- Cerita terhubung ke pertarungan: naga menelan sebagian Suluh pada adegan 8. Karena itu retakan di tubuhnya makin terang dan kekuatannya naik pada setiap fase.

### 10.2 Cutscene pembuka: 8 adegan, 75 detik

**Acuan utama: `docs/acuan/cutscene-acuan.mp4`** (75 detik, dengan suara). Gambar diamnya ada di `docs/acuan/gambar/konsep-8-storyboard-cerita.png` dan `docs/acuan/gambar/cerita/`. Video itu direkam dari purwarupa Three.js dan menjadi **batas mutu paling rendah**, bukan berkas yang diputar di gim.

| No | Durasi | Adegan | Kamera | Teks |
|---|---|---|---|---|
| 1 | 9 dtk | Koto pada siang hari: rumah lontiok, warga berjalan, ayam mematuk, kain songket dijemur, perahu berlayar di sungai, cahaya Suluh di puncak gunung | Rendah di tepi sungai, menyusuri rumah, lalu naik ke gunung | Narasi: "Di tepi Sungai Kampar, berdiri sebuah koto yang tak pernah gelap." |
| 2 | 8 dtk | Suluh menyala di tungku bata di tengah candi; umbul-umbul berkibar; Khade datang dan menaruh pelita | Mengitari Suluh sambil naik perlahan | Narasi: "Di puncaknya menyala Suluh, api tua yang menjaga tanah ini." |
| 3 | 10 dtk | Empat bersaudara di depan rumah: Zabx menguji perisai, Aruna berlatih pedang, Khade memungut bekal, Meer memercikkan api kecil; Zabx dan Meer bersorak | Bergeser menyamping, berhenti sejenak pada tiap tokoh, lalu mundur sampai berempat terlihat | Narasi: "Empat bersaudara tumbuh di bawah cahayanya: Zabx, Aruna, Khade, dan Meer." |
| 4 | 9 dtk | Malam. Naga terbang di atas awan melintasi bulan, lalu menukik ke arah kamera sambil membuka rahang | Mengikuti naga; naga memenuhi layar, lalu menggelap | Narasi: "Lalu dari negeri yang jauh, seekor naga mencium kekuatan itu." |
| 5 | 11 dtk | Naga menyembur koto; atap terbakar satu per satu; warga mengungsi ke perahu | Dari tanah, mengikuti naga, berguncang ringan | Narasi: "Dalam satu malam, koto menjadi lautan api." |
| 6 | 9 dtk | Zabx menahan balok yang runtuh, Khade menarik warga keluar, Aruna dan Meer datang berlari; Zabx melompat mundur, balok jatuh; berempat menatap naga yang menjauh | Mendorong pelan, lalu berputar ke belakang mereka | Aruna: "Ia terbang ke candi. Ia menginginkan Suluh!" |
| 7 | 9 dtk | Berempat berlari menaiki tangga batu berobor; naga hinggap di puncak lalu mengaum dan menyembur ke langit | Dari belakang, menanjak bersama mereka | Zabx: "Kita naik berempat. Kita pulang berempat." |
| 8 | 10 dtk | Naga mengisap Suluh; retakan tubuhnya menyala; cakarnya menghancurkan tungku; ia menoleh ke arah mereka; nama "Naga Kampar" muncul | Dari depan rendah, lalu meluncur ke belakang Meer | Naga Kampar: "Api ini milikku sekarang." |

- Adegan 8 **tidak berpotongan** ke pertarungan. Kamera langsung berhenti pada posisi giliran Meer (bagian 7), lalu tombol melayang muncul.
- Tungku hancur pada adegan 8, sehingga tengah arena kosong saat pertarungan. Beberapa bata pecahannya tetap tergeletak di arena.
- Tidak ada korban yang diperlihatkan. Warga hanya tampak mengungsi.

### 10.3 Cutscene penutup

Menang, 12 detik:

| No | Durasi | Adegan | Kamera | Teks | Acuan |
|---|---|---|---|---|---|
| 1 | 6 dtk | Naga ambruk dengan sayap terkulai. Cahaya Suluh keluar dari mulutnya, melayang, dan menyala lagi di atas puing tungku. Retakan tubuhnya padam. Keempat bersaudara menurunkan senjata | Dari belakang tim, bergeser pelan | Zabx: "Pulang." | `konsep-11-penutup-naga-ambruk` |
| 2 | 6 dtk | Fajar. Empat bersaudara dari belakang, memandang koto. Atap hangus, asap tipis, api sudah padam, Suluh terlihat di puncak | Naik perlahan | Narasi: "Suluh kembali menyala. Koto akan dibangun lagi." | `konsep-12-penutup-fajar` |

- Palet fajar: langit atas `#263f58`, langit tengah `#a98a86`, cakrawala `#ffc27a`, kabut `#a58f84`, cahaya kunci `#ffc890`.
- Bagian naga yang dihancurkan pemain tetap terlihat hancur pada adegan 1.
- Tokoh yang tumbang saat menang ikut hadir, berdiri dengan bantuan rekannya (`Hit_A` diperlambat, lalu `Idle`).
- Adegan 2 menyambung ke layar hasil tanpa potongan: kamera bergeser ke kanan dan panel hasil muncul.
- `musik-menang` dimulai bersama adegan 1. Titik yang harus pas: 0 naga ambruk (`naga-ambruk`), 3,4 Suluh menyala lagi (`tempur-pulih`), 6,0 fajar, 12,0 akor penutup saat panel hasil muncul. Mulai detik 18, `musik-judul` masuk perlahan selama 3 detik dengan volume 0,6.
- Purwarupa penutup dan layar judul bisa dipotret ulang; contoh perintahnya ada di `purwarupa/BACA.md`.

Setelah itu layar hasil menampilkan waktu, jumlah tangkisan sempurna, dan bagian yang dihancurkan.

Kalah, 4 detik: Suluh padam dan layar menggelap. Narasi: "Kampar menjadi gelap." Tombol "Coba lagi" langsung ke pertarungan tanpa mengulang cutscene.

### 10.4 Kalimat saat bertarung

Tampil singkat tanpa menghentikan permainan.

| Saat | Kalimat |
|---|---|
| Fase 2 | Naga Kampar: "Kekuatan ini... lebih, aku mau lebih!" |
| Fase 3 | Naga Kampar: "Kalau bukan milikku, biarlah jadi abu!" |
| Break pertama | Aruna: "Sekarang, bersama!" |
| Saudara pertama tumbang | Zabx, atau saudara tertua yang masih berdiri: "Bertahan! Kita pulang berempat!" |
| Restu Fajar | Khade: "Bangun. Rumah kita menunggu." |

### 10.5 Aturan pembuatan cutscene

- Seluruh cutscene dirender **langsung oleh Three.js** dengan material, tokoh, dan naga yang sama seperti pertarungan. Dilarang memakai video, GIF, atau gambar jadi.
- Data tiap adegan berada di `src/cerita/adegan.js`: durasi, palet, titik kamera, klip dan jalur tokoh, arah pandang, jalur naga, efek, dan teks. Angka awalnya ada di bagian 10.8. Pemutarnya umum, sehingga urutan dan durasi bisa diubah tanpa menulis ulang kode.
- Linimasa memakai waktu, bukan jumlah frame. Semua tokoh dan kamera harus terus bergerak; tidak boleh ada adegan yang diam seperti foto.
- Perpindahan antaradegan berupa potongan langsung atau pudar 0,3 detik.
- Bilah hitam atas 9% dan bawah 15% tinggi layar. Teks berada **di dalam bilah bawah**, karena teks di atas air dan langit terang sulit dibaca.
- Teks tampil sekaligus, minimal 2,5 detik, dengan kecepatan baca paling tinggi 15 karakter per detik. TERVERIFIKASI: dengan waktu tampil pada video acuan, teks paling cepat 8,8 karakter per detik.
- Klik kiri, Spasi, atau Enter maju ke adegan berikutnya; musik ikut pindah (11.2). Esc atau tombol "Lewati" langsung ke pertarungan. Saat jendela kehilangan fokus, cutscene dijeda.
- Cutscene hanya diputar otomatis pada permainan pertama. Setelahnya layar judul menawarkan "Mulai" (langsung bertarung) dan "Tonton cerita".
- Pada `prefers-reduced-motion`, guncangan dan gerak kamera cepat diganti potongan langsung.

### 10.6 Set dan detail

- Rumah mengikuti bentuk **Rumah Lontiok**, rumah tradisional Kampar: rumah panggung, atap melengkung ke atas di kedua ujung, dan dinding miring ke luar. Ciri ini TERVERIFIKASI dari sumber tertulis. Proporsi dan hiasannya masih tafsiran, jadi periksa dengan foto asli.
- Titik awal geometri ada di `docs/acuan/purwarupa/alam.js`: `buatRumah`, `buatPohon`, `buatKelapa`, `pisang`, `bambu`, `semak`, `alang`, `teratai`, `batu`, `sungai`, `bahanTanah`, `gunung`, `umbul`, `taliBendera`, `kainRinci`, `candi`, `awan`, dan `asap`. Barang lain (`lidah`, `perahu`, `ayam`, `tempayan`, `keranjang`) ada di `adegan-konsep.js`.
- Satu set koto dipakai untuk keadaan siang, terbakar, dan fajar. Yang berubah hanya palet, warna vertex, dan api.
- Warna Suluh emas pucat (`#ffd87a`), dibedakan jelas dari api naga yang jingga.

| Set | Detail yang wajib ada | Yang wajib bergerak |
|---|---|---|
| Rumah | Atap sirap berlapis satu per satu, tanduk silang di kedua ujung, singok berukir, dinding papan miring, jendela berdaun kisi, pintu berpanel, serambi berpagar bubut, tangga, umpak batu, lampu gantung | Lampu menyala saat malam |
| Pohon | Tiga jenis pohon rindang dengan batang, akar, dan cabang; kelapa berdaun sirip; pisang; bambu; semak berbunga; alang-alang; paku | Daun bergoyang dari pangkal ke ujung |
| Sungai | Air bertingkat dari dangkal ke dalam, buih di tepi, kilau, pasir basah, batu berlumut, teratai | Arus, buih, kilau, dan pantulan api saat malam |
| Gunung | Punggung dan tebing berbatu, hutan di lereng, tangga candi berkelok, air terjun, kabut, tiga lapis bukit di belakang | Kabut dan air terjun |
| Bendera | Umbul-umbul songket di tiang bambu melengkung dengan rumbai, tali bendera segitiga antar-rumah | Kain berombak dari sisi yang terikat ke ujung bebas |
| Candi (2, 8) | Undakan bata, relung, hiasan sudut, gelang stupa, lumut, sulur, paku, tungku, pelita | Api Suluh, umbul-umbul, percikan, bata yang pecah |
| Langit malam (4) | Bulan berkawah, lautan awan dua lapis, tiga lapis bukit, bintang | Awan tipis yang melintas, naga, bara |
| Koto terbakar (5, 6) | Seluruh isi koto, balok terbakar bergelang besi, puing | Api bergradasi yang robek di ujung, asap bergulung, bara, debu |
| Tangga (7) | Anak tangga tidak rata berumput, tiang obor berhias, tebing, pohon, semak, batu | Api obor, debu langkah, naga |

Warna umbul-umbul (bata dan biru kehijauan tua dengan motif emas) dipilih agar serasi dengan pertarungan. ASUMSI, cocokkan dengan adat Kampar.

| Palet | Langit atas | Langit tengah | Cakrawala | Kabut | Cahaya kunci |
|---|---|---|---|---|---|
| Siang (1–3) | `#1f4c60` | `#76a19e` | `#f0c890` | `#8ea59c` | `#ffdcaa` |
| Terbakar (5–6) | `#091120` | `#21394c` | `#d08650` | `#2d4150` | `#a6c2d6` |
| Malam (4, 7, 8) | Sama dengan Fase 1 pada bagian 6 | | | | |

Koto terbakar memakai langit biru tua kehijauan seperti Fase 1, bukan ungu atau merah, supaya api jingga dan naga tetap menonjol.

**Aturan warna: cutscene harus satu keluarga dengan pertarungan**

- Warna lingkungan hanya dari tiga kelompok: biru kehijauan (langit, air, kabut, daun), jingga ke bata (kayu, candi, kain, api), dan krem ke emas redup (hiasan, pasir, awan).
- Warna jenuh hanya untuk yang penting: jubah tokoh, naga, api, dan Suluh. Rumput, daun, air, langit, dan bendera tidak boleh lebih jenuh dari tokoh.
- Kain dan bendera memakai dua warna saja: bata dan biru kehijauan tua, dengan motif emas redup. Tidak ada tali bendera di belakang wajah tokoh.
- Beda terang antar-daun dan antar-sirap dibuat kecil. Garis tepi lingkungan lebih tipis dan lebih muda (`#15141f`) daripada garis tepi tokoh.
- Latar bidikan dekat dipudarkan dengan kabut agar tokoh menonjol.
- Penyeras warnanya ada di fungsi `serasi` pada `docs/acuan/purwarupa/alam.js`.

TERVERIFIKASI, diukur dengan `docs/acuan/warna.py` (kroma = kejenuhan rata-rata, detail = kontras kecil):

| | Kroma | Detail terang |
|---|---|---|
| Gambar pertarungan Fase 1 tanpa antarmuka | 22–28 | 4,9–5,4 |
| Cutscene sebelum disatukan, adegan 1, 2, 3, 5, 6 | 33–35 | 5,6–11,6 |
| Cutscene sesudah disatukan, delapan adegan | 20–27 | 2,1–8,4 |

Angka tertinggi 8,4 ada pada adegan 3, karena bidikannya dekat dan memuat empat tokoh.

### 10.7 Standar mutu dan gerak

Cutscene lulus hanya bila mutunya setara dengan pertarungan dan tidak lebih rendah dari `cutscene-acuan.mp4`.

**Tokoh**

- Setiap tokoh memainkan minimal dua klip berbeda pada adegan 3, 6, dan 8. Perpindahan klip melebur 0,28 detik.
- Awal gerak tiap tokoh digeser 0,1–0,6 detik. Dilarang ada dua tokoh yang bergerak serempak.
- Kepala dan mata menoleh ke lawan bicara atau kejadian, dengan batas 63 derajat ke samping dan kecepatan yang melunak.
- Jubah, kuncir, dan selendang menyusul gerak badan. Napas tetap terlihat saat diam.
- Kelopak mata berkedip secara acak. Ekspresi dibuat dari alis, kelopak, dan mulut: biasa, tegang, marah, sedih, lega.
- Senjata selalu terlihat digenggam: jari melingkari gagang, senjata tidak menembus badan, dan arahnya masuk akal untuk keadaan itu.
- Yang berbicara menghadap kamera minimal tiga perempat wajah, mengangguk mengikuti ucapan, dan mendapat bidikan setengah badan. Contohnya Aruna pada adegan 6.
- Saat berpindah tempat, kecepatan klip disamakan dengan kecepatan jalan supaya kaki tidak meluncur.

**Naga**

- Memakai satu kerangka yang sama untuk terbang, mendarat, dan bertarung (6.1).
- Setiap aksi punya ancang-ancang, aksi, lewat batas, lalu tenang. Leher, ekor, dan ujung sayap selalu menyusul badan.
- Kaki yang menapak tidak boleh bergeser.

**Kamera**

- Bergerak pada setiap adegan lewat kurva yang melunak di awal dan akhir, ditambah goyangan tangan halus 0,03 satuan.
- Berguncang hanya karena sebab yang terlihat: naga hinggap, balok jatuh, tungku hancur, semburan.
- Setiap adegan punya latar depan, tengah, dan belakang supaya terasa dalam.

**Lingkungan**

- Minimal tiga unsur latar bergerak pada setiap adegan.
- Api menerangi benda di dekatnya dan berkedip. Asap memudar dan membesar, tidak terlihat seperti tumpukan bola.

**Yang masih harus lebih baik daripada video acuan:** poni Aruna yang dari depan masih terbaca seperti rambut pendek, rambut Zabx yang menutupi sebagian wajah saat menoleh, alis naga yang masih seperti pipa, warga yang bentuk badannya seragam, dan air sungai yang belum memantulkan rumah dan pohon.

### 10.8 Urutan gerak per adegan

Waktu dalam detik sejak adegan mulai. Nama klip berasal dari model KayKit dan sudah dipakai pada purwarupa.

| No | Urutan |
|---|---|
| 1 | 0 dua warga berjalan (`Walking_A`) dan satu warga bekerja (`Interact`); 3,2 kamera menyusuri rumah; 6,4 kamera naik ke gunung |
| 2 | 0 Khade berjalan mendekat; 2,2 menaruh pelita (`Interact`); 3,8 menengadah ke Suluh |
| 3 | 0 Zabx `Block_Attack` lalu `Blocking`; 2,4 Aruna dua tebasan; 4,9 Khade `PickUp`; 6,4 Meer `Spellcast_Raise`; 7,35 api kecil meletup; 8,0 Zabx `Cheer`; 8,6 Meer `Cheer` |
| 4 | 0 naga jauh di depan bulan; 4,2 berbelok; 5,6 rahang membuka; 7,8 melintas dekat kamera; 8,3 menggelap |
| 5 | 0 dua warga berlari, satu warga menoleh ke langit; 1,8 ia ikut berlari; 3,2–8,2 naga menyembur dari kanan ke kiri; atap menyala mengikuti semburan; 10 naga menjauh |
| 6 | 0 Zabx menahan balok dengan kedua telapak, senjatanya di punggung, Khade menolong warga; 0,9 warga bangkit; 1,5 Aruna tiba; 1,9 Meer tiba; 2,1 Aruna berbalik ke kamera; 3,0 Aruna bicara sambil menunjuk candi dengan pedang; 5,0 warga lari; 5,35 Zabx melompat mundur; 6,1 balok jatuh, debu dan bara; 7,5 berempat menatap naga |
| 7 | 0 berempat berlari; 1,6 naga melayang datang dan Zabx bicara; 4,4 naga hinggap, guncangan; 6,0–8,4 naga mengaum dan menyembur ke langit |
| 8 | 0 berempat tiba dan berhenti pada waktu berbeda; 1,4–5,4 naga mengisap Suluh, retakan menyala; 5,5 cakar terangkat; 6,25 tungku hancur, tokoh terhuyung; 6,9 naga bicara; 8,8 kamera berhenti di posisi giliran Meer |

## 11. Audio

**Semua berkas sudah ada di `public/audio/`.** Musik digubah khusus untuk gim ini dan dirender dari sampel instrumen CC0 ditambah sintesis. Jangan mengganti, mengunduh, atau membuat bunyi lain kecuali diminta. TERVERIFIKASI lewat pengukuran: nada tiap instrumen, keras suara, dan sambungan putar. **UNKNOWN: penilaian telinga.** Pembuatnya tidak bisa mendengar, jadi keputusan rasa ada pada pemilik proyek.

### 11.1 Arah musik

| Unsur | Keputusan | Alasan |
|---|---|---|
| Suara utama | **Calempong** dalam pola saling mengunci: satu tangan melodi, satu tangan isian | Ciri musik Kampar, dan bunyinya langsung terasa "ajaib" |
| Rasa dari "Zoltraak" | Tempo cepat, irama rakyat yang melompat, dibuka alat musik pukul bernada, vokal wanita sebagai tokoh utama, gesek masuk belakangan sebagai pengangkat | Yang diambil hanya ciri umum. Melodi, urutan akor, dan aransemen ditulis baru |
| Tangga nada | D minor; naga memakai setengah nada dan tritonus (D–Es–D–As) | Naga terdengar asing terhadap koto |
| Tema Suluh | 8 birama; muncul di judul, cutscene, pertarungan, dan kemenangan (di sana berubah ke D mayor) | Satu lagu mengikat seluruh cerita |
| Tema Berempat | Puncak lagu pertarungan, dinyanyikan vokal tanpa kata | Terdengar penuh mulai fase 2 |

Vokal dibuat dengan sintesis, bukan rekaman orang. Bila terdengar terlalu tiruan, ganti hanya jalur `vokal` dan `vokalT` lewat skrip di `docs/acuan/audio/`.

### 11.2 Musik cutscene pembuka

Satu berkas, `musik-pembuka`, mulai tepat pada detik 0 cutscene dan mengikuti waktu tiap adegan.

| Adegan | Mulai (dtk) | Musik | Titik yang harus pas |
|---|---|---|---|
| 1 Koto siang | 0 | Harpa dan seruling memainkan Tema Suluh, tenang | |
| 2 Suluh | 9 | Calempong lembut, gesek, seruling kayu | 12,8 vokal masuk saat Khade menengadah |
| 3 Berempat | 17 | Tarian ringan: calempong penuh, gendang, tepuk tangan | 25,0 akor mayor saat bersorak |
| 4 Naga datang | 27 | Dengung rendah, motif naga pada kuningan, gesek bergetar menanjak | 34,8 puncak; 35,3 hening |
| 5 Koto terbakar | 36 | Gendang besar, gesek cepat, ratapan vokal | 36,0 hantaman pertama |
| 6 Menahan balok | 47 | Biola tunggal, lalu tekad pada horn | 53,1 balok jatuh |
| 7 Menaiki tangga | 56 | Tema Suluh gagah pada horn dan calempong | 60,4 naga hinggap; 62,0 auman |
| 8 Suluh diambil | 65 | Vokal dan gesek menanjak sumbang | 70,5 hening; 71,25 tungku hancur; 73,8 gendang menuju pertarungan |
| Pertarungan | 75,0 | Ketukan pertama `musik-tarung-*` | Harus jatuh tepat pada 75,000 |

- Cutscene digerakkan oleh `AudioContext.currentTime`, bukan penjumlahan delta frame, supaya gambar dan musik tidak bergeser. Bila audio tidak tersedia, pakai `performance.now()`.
- Jadwalkan ketiga lapisan pertarungan dengan `start(mulaiCutscene + 75, 0.25)` sejak awal cutscene. Buntut gema `musik-pembuka` sampai detik 80 dibiarkan berbunyi di bawahnya.
- Bila pemain maju satu adegan: pudarkan `musik-pembuka` 0,15 detik, mulai lagi dari detik awal adegan tujuan (`start(kini, awalAdegan)`), geser jam cutscene ke detik yang sama, lalu jadwalkan ulang lapisan pertarungan. Dari adegan 8, langsung ke pertarungan.
- Bila cutscene dilewati: redupkan `musik-pembuka` 0,4 detik, batalkan jadwal, lalu mulai lapisan pertarungan saat layar terbuka.
- Bila tab disembunyikan: `suspend()` pada `AudioContext`; cutscene ikut berhenti karena memakai jam yang sama.

### 11.3 Musik pertarungan

Satu lagu, 138 ketuk per menit, 48 birama, 83,478 detik, dibagi menjadi tiga berkas yang berputar bersamaan.

| Lapisan | Isi | Fase 1 | Fase 2 | Fase 3 |
|---|---|---|---|---|
| `musik-tarung-dasar` | Calempong, dawai petik, gendang, bas, seruling, biola | 1,25 | 1,10 | 1,00 |
| `musik-tarung-tegang` | Gesek cepat, tepuk tangan, horn, vokal utama | 0 | 1,00 | 1,00 |
| `musik-tarung-puncak` | Gendang besar, trombon, tuba, harmoni vokal tinggi | 0 | 0 | 1,00 |

- Ketiganya **selalu berputar sejak awal**; yang berubah hanya volume, dengan `linearRampToValueAtTime` selama 1,5 detik saat ganti fase.
- Putar tanpa celah: berkas berisi 0,25 detik musik tambahan di depan dan di belakang. Pakai `loop = true`, `loopStart = 0.25`, `loopEnd = 0.25 + durasiPutar`. Durasi putar: pertarungan 83,478271; `musik-judul` 57,142854; `suasana-sungai` 14; `suasana-api` 11; `suasana-angin` 13. TERVERIFIKASI: bentuk gelombang di kedua titik sambungan sama (korelasi 0,96 ke atas) dan tidak ada loncatan.
- Break: turunkan lapisan `tegang` dan `puncak` menjadi 0,35 selama 1 detik saat gong Break berbunyi, lalu kembalikan.
- Jendela tangkis: jalur musik turun 4,4 dB (kali 0,6) sejak isyarat naga sampai pukulan terakhir. Dialog: sama.
- Naga kalah: ketiga lapisan padam 0,6 detik, lalu `musik-menang`. Tim kalah: padam 0,8 detik, lalu `musik-kalah`.

### 11.4 Daftar bunyi dan waktu pakai

Berkas: `.webm` (Opus) dengan cadangan `.mp3`. Kunci di `daftar.js` sama dengan nama berkas.

| Berkas | Dipakai saat | Di cutscene (detik) |
|---|---|---|
| `musik-judul`, `musik-pembuka`, `musik-menang`, `musik-kalah` | Layar judul dan hasil; pembuka; penutup menang; kalah | |
| `suasana-sungai` | Koto siang, fajar | 0–9,6; 16,7–27,3 |
| `suasana-angin` | Candi, langit malam, arena | 6,2–17,4; 26,7–36; 55,6–75 |
| `suasana-api` | Suluh, koto terbakar, arena fase 3 | 9–17,3; 36–56,4 |
| `ui-sorot`, `ui-pilih`, `ui-batal` | Tombol | |
| `naga-isyarat` | Awal setiap serangan naga | 38,7; 70,5 |
| `naga-tanda` | 250 ms sebelum setiap pukulan naga kena, sama untuk semua serangan | |
| `naga-sayap` | Setiap kepakan ke bawah | 27,6 sampai 34,35 makin keras; 36,3; 37,4; 45,2; 46,1; 54,6; 55,4; 57,6; 58,5; 59,4 |
| `naga-sembur`, `naga-cakar`, `naga-ekor`, `naga-auman` | Serangan naga; cakar satu kali per pukulan | sembur 39,2, 41,5, 62,6; auman 32,55, 62,0, 71,95 (pelan) |
| `naga-langkah`, `naga-hinggap`, `naga-ambruk`, `naga-hisap` | Langkah; mendarat dan ganti fase; kalah; mengisap Suluh | hinggap 60,4, 71,25; hisap 66,4 |
| `tokoh-tebas`, `tokoh-api`, `tokoh-cahaya`, `tokoh-hantam`, `tokoh-langkah` | Jurus Aruna, Meer, Khade, Zabx; langkah | tebas 19,45, 20,3; api 24,3 |
| `tahan-tangkis`, `tahan-hindar`, `tahan-kena` | Bertahan | |
| `tempur-hancur`, `tempur-break`, `tempur-pulih`, `tempur-tambahan`, `tempur-balok` | Bagian hancur; Break; pulih; aksi tambahan; benda berat runtuh | balok 53,1; hancur 71,25 |

- Jurus besar menumpuk bunyi yang ada: Belah Langit = `tokoh-tebas` tiga kali (jeda 90 ms, nada 1,0, 1,08, 0,85) lalu `tokoh-hantam`; Meteor = `naga-hisap` dipercepat 1,8x lalu `tokoh-api` dan `naga-hinggap`; Restu Fajar = `tokoh-cahaya`, `tempur-pulih` 0,35 detik kemudian; Guncang Bumi = `tokoh-hantam` dan `naga-hinggap` bersamaan.
- Variasi: setiap pemutaran `tokoh-*`, `naga-langkah`, `naga-sayap`, dan `tahan-*` diberi `playbackRate` acak 0,95–1,05, kecuali `tahan-tangkis` (nada tetap supaya mudah dikenali).
- Tangkisan beruntun: nada `tahan-tangkis` naik lewat `playbackRate` 1; 1,122; 1,26; 1,335 untuk pukulan ke-1 sampai ke-4 dalam satu serangan.
- `naga-isyarat` diawali bunyi "ting" bernada tinggi. Bunyikan pada stempel waktu isyarat yang sama dengan penilaian tangkis (5.7), bukan pada frame animasi.

### 11.5 Jalur dan batas

`bunyi → jalur (musik / efek / suasana / antarmuka) → DynamicsCompressorNode → keluaran`

- Pembatas akhir: threshold -6 dB, ratio 12, attack 3 ms, release 120 ms.
- Volume efek dan suasana di dalam `daftar.js` mengikuti campuran video acuan: suasana 10–11 dB di bawah musik pada adegan tenang, efek besar 3–7 dB di bawah musik.
- Posisi kiri-kanan memakai `StereoPannerNode` dari posisi layar benda, dibatasi ±0,6.
- Batasi 24 bunyi bersamaan; buang `tokoh-langkah` dan retakan lebih dulu.
- Audio baru dibuat setelah masukan pertama pemain, karena browser memblokir suara otomatis. Layar judul tampil tanpa suara, lalu `musik-judul` masuk 1 detik setelah masukan pertama itu.
- Cutscene hanya boleh memakai jam audio bila `AudioContext.state` adalah `running`; selain itu pakai `src/waktu.js`, supaya gambar tidak pernah macet menunggu suara.
- Bunyi yang harus pas dengan gambar (`naga-isyarat`, `naga-tanda`, pukulan) dijadwalkan lebih awal sebesar `outputLatency`, paling banyak 80 ms.
- Bila satu berkas gagal dimuat, gim tetap berjalan tanpa bunyi itu dan tanpa galat.
- Ukuran: `.webm` 7,8 MB, `.mp3` 9,1 MB; browser hanya mengunduh salah satu. Urutan muat pada 12.3.

## 12. Mutu gambar dan performa

**Urutan yang wajib diikuti: bangun semegah mungkin, ukur di laptop, lalu ringankan bila perlu.** Megah sudah dibangun penuh dan tidak dikurangi. Hasil ukur di laptop ada di `docs/KEMAJUAN.md`: sesudah peringanan kedua, Rendah dan Sedang 60 FPS stabil saat bertarung, sedangkan Tinggi dan Megah masih melewatkan frame.

### 12.1 Target mutu penuh

Tingkat **Megah** adalah acuan mutu tertinggi. Nilai awal untuk pemain ada pada 12.4.

| Unsur | Target Megah | Sarana |
|---|---|---|
| Skala render | `min(devicePixelRatio, 2)` | |
| Tepi halus | MSAA 8 pada komposer, turun ke 4 bila perangkat tidak mendukung | `postprocessing` |
| Bayangan | Tiga jenjang bayangan 2048 untuk matahari atau bulan; satu cahaya api utama ikut berbayang | `three/addons/csm/CSM.js` |
| Bayangan sudut | Halus, hanya di celah dan bawah benda | `SSAOEffect` |
| Cahaya menyala | Bloom bertingkat pada Suluh, retakan naga, api, dan senjata | `BloomEffect` |
| Berkas cahaya | Dari Suluh pada adegan 2 dan 8, dan dari matahari pada penutup | `GodRaysEffect` |
| Kedalaman bidang | Hanya cutscene dan bidikan jurus besar; tidak saat memilih aksi atau menangkis | `DepthOfFieldEffect` |
| Air sungai | Memantulkan rumah, pohon, gunung, dan api, dengan riak bertingkat | `three/addons/objects/Reflector.js` dengan shader sendiri |
| Api dan asap | Api berlapis berbentuk tajam bergaya kartun; asap mengembang, diterangi api dari bawah; udara bergetar panas di atasnya | Shader sendiri |
| Bara | 3.000 butir saat koto terbakar; 1.050, 1.200, dan 1.350 di arena pada fase 1, 2, dan 3 | `Points` |
| Rumput dan daun | 20.000 helai di koto, condong mengikuti angin dan kepakan sayap | Instancing |
| Warga | Lima bentuk badan, enam pakaian, dan tiga ikat kepala yang berbeda | Set koto |
| Arena | Lantai retak menyala mengikuti fase; puing terangkat saat naga mengaum | |
| Warna akhir | Pemetaan warna dan koreksi ringan sesuai palet bagian 6 | `ToneMappingEffect`, `HueSaturationEffect` |

TERVERIFIKASI: semua sarana di atas ada pada `postprocessing` 6.39.6 dan `three` 0.187.0, dan gabungannya (CSM, `MeshToonMaterial`, Reflector, SSAO, God Rays, kedalaman bidang, Bloom, MSAA 8) sudah dirender bersama di Chrome tanpa galat shader. Jumlah butir dan resolusi: ASUMSI, boleh dinaikkan bila gambar masih terasa kosong.

- `csm.setupMaterial()` **menimpa** `material.onBeforeCompile`. Material yang juga punya shader sendiri (goyangan daun, cahaya tepi) harus menggabungkan keduanya: panggil fungsi CSM lebih dulu, lalu perubahan sendiri, dan isi `customProgramCacheKey` yang berbeda.
- `SSAOEffect` butuh `NormalPass`. Garis tepi, partikel, dan air tidak ikut ke `NormalPass`.
- Pemetaan warna hanya di `ToneMappingEffect`; `renderer.toneMapping` diset `NoToneMapping` supaya tidak dihitung dua kali.
- Kekurangan yang tercatat pada akhir bagian 10.7 wajib diperbaiki pada tingkat ini.
- Aturan warna 10.6 tetap berlaku. Megah berarti lebih banyak detail, cahaya, dan gerak, **bukan** warna yang lebih ramai.
- Efek tidak boleh menutupi isyarat serangan naga atau tombol melayang.

### 12.2 Cara menggambar yang hemat tanpa mengubah tampilan

Teknik ini dipakai sejak awal karena hasil gambarnya sama persis. TERVERIFIKASI: purwarupa yang tidak memakainya butuh 1.207–1.580 draw call saat bertarung dan sampai 2.680 draw call serta 1,59 juta segitiga di koto terbakar.

- Naga satu `SkinnedMesh` dengan warna per vertex. Setiap tokoh satu `SkinnedMesh` untuk badan, tangan, wajah, dan rambut, ditambah senjata.
- Benda sejenis (rumah, kelapa, semak, rumput, pagar, batu, awan, bata, puing) digabung lalu di-instance. Goyangan dihitung di vertex shader.
- Satu `Points` atau `InstancedMesh` per jenis partikel, bukan satu `Sprite` per butir.
- Yang menutupi banyak layar (tokoh, naga) digambar lebih dulu dan langit paling akhir, supaya piksel yang tertutup tidak dihitung.
- Lampu titik yang padam atau tidak menjangkau dilewati di shader, dan titik geometri yang persis sama disatukan (`adegan/rapat.js`).
- Benda diam mematikan `matrixAutoUpdate`. Set yang tidak terlihat tidak dirender. Yang di luar pandangan kamera tidak dikirim ke GPU.
- Set koto dilepas dari memori saat pertarungan mulai dan dimuat lagi untuk penutup.
- Semua shader dikompilasi dan tekstur diunggah sebelum dipakai (`compileAsync`), supaya jurus pertama tidak tersendat.

### 12.3 Urutan muat

| Waktu | Yang dimuat |
|---|---|
| Sebelum layar judul | HTML, JS inti, fon, set koto yang dibuat lewat kode, `ui-*` |
| Selama layar judul | Empat model tokoh, model warga, `musik-judul`, `musik-pembuka`, suasana |
| Selama cutscene | Naga, arena, efek, tiga lapisan musik pertarungan, bunyi lain |

Berkas yang gagal dimuat dicoba ulang dua kali. Bila model tetap gagal, tampilkan pesan dan tombol Muat ulang; bila audio gagal, lanjutkan tanpa suara. Bila lapisan musik pertarungan belum siap pada detik 75, mulai pada ketukan berikutnya setelah siap, selalu ketiganya bersamaan.

### 12.4 Setelah diukur: urutan meringankan

Lakukan **hanya** bila hasil `?ukur=1` di laptop tidak memenuhi tabel manual pada bagian 13. Kerjakan dari atas, ukur ulang setelah tiap langkah, dan berhenti begitu lulus.

| Langkah | Tindakan | Dampak pada tampilan |
|---|---|---|
| 1 | MSAA 8 menjadi 4, lalu 2 | Hampir tidak terlihat |
| 2 | Skala render 1,0, lalu 0,85 dengan teks dan tombol tetap tajam | Kecil |
| 3 | SSAO dihitung pada setengah resolusi | Kecil |
| 4 | Bayangan jauh diperbarui setiap dua frame, jenjang terjauh 1024 | Kecil |
| 5 | Pantulan sungai setengah resolusi, hanya benda besar | Kecil |
| 6 | Benda jauh memakai bentuk sederhana, tanpa garis tepi dan bayangan | Sedang di latar |
| 7 | Bara, rumput, dan asap dikurangi sepertiga, lalu separuh | Sedang |
| 8 | Getaran panas, berkas cahaya, dan kedalaman bidang dimatikan | Terlihat |

Yang **tidak boleh** dikurangi: detail naga, tokoh, wajah, genggaman senjata, gerak, dan bunyi.

Keempat tingkat di menu Kualitas grafis (`src/adegan/kualitas.js`):

| | Megah | Tinggi | Sedang | Rendah |
|---|---|---|---|---|
| Skala render | `min(DPR, 2)` | 1,0 | 0,85 | 0,75 |
| MSAA | 8 | 4 | 2 | Mati |
| SSAO | Penuh | Setengah resolusi | Setengah resolusi | Mati |
| Peta bayangan bulan | 2048 x3 | 2048 x3 | 2048, 2048, 1024 | 1024, 1024, 512 |
| Jenjang digambar tiap | 1 / 1 / 1 frame | 1 / 1 / 2 frame | 1 / 2 / 4 frame | 1 / 2 / 4 frame |
| Bayangan lampu api | Semua benda | Tokoh dan naga, tiap 2 frame | Sama, peta 512 | Mati |
| Lampu titik | 10 | 10 | 6 | 4 |
| Pantulan sungai | Penuh | Penuh | Setengah resolusi, tanpa semak dan rumput | Sama dengan Sedang |
| Benda jauh | Penuh | Penuh | Tanpa garis tepi dan bayangan | Sama dengan Sedang |
| Bara | 100% | 100% | 67% | 50% |
| Rumput | 100% | 100% | 67% | 50% |
| Lidah api | 1.144 segitiga | 1.144 segitiga | 336 segitiga | 336 segitiga |
| Getaran panas, berkas cahaya, kedalaman bidang | Ada | Ada | Ada | Mati |

- Nilai awal: Sedang. TERVERIFIKASI pada laptop M1403QA, 30 Desember 2026: tingkat tertinggi yang memenuhi p95 18 ms saat bertarung (Sedang 16,8 ms, Tinggi 33,2 ms).
- Penurunan otomatis satu tingkat bila p95 waktu frame di atas 22 ms selama 5 detik. Hanya di layar judul atau saat memilih aksi, karena mengganti tingkat mengompilasi ulang shader. Tidak berjalan pada `?ukur=1`, `?kualitas=`, dan pengujian.
- Tingkat baru harus benar-benar mengurangi benda yang digambar. Ujinya membandingkan draw call dan segitiga Rendah dengan Megah.

## 13. Pengujian dan kriteria selesai

**Otomatis**

- Uji waktu: setiap serangan naga bisa ditangkis penuh oleh masukan yang tepat waktu, pada ketiga pilihan lebar jendela.
- Vitest: setiap aturan pada bagian 5 termasuk seluruh kasus tepi 5.10, batas tepi jendela tangkis dan hindar, pergantian fase, bagian hancur yang menghapus serangan, dan Bungkam yang tidak mengunci serangan dasar.
- Simulasi 1.000 pertarungan per kombinasi terhadap mesin asli, dengan syarat pada 5.8.
- Jalankan Chrome uji dengan `--autoplay-policy=no-user-gesture-required` untuk uji audio, dan sekali tanpa bendera itu untuk memastikan gim tidak macet saat suara diblokir.
- Playwright: judul → cutscene → pertarungan → menang → penutup, jalur kalah → coba lagi, dan lewati cutscene pada setiap adegan, tanpa galat di konsol.
- Tangkapan layar judul, kedelapan adegan pembuka, dua adegan penutup, dan layar hasil, dibandingkan dengan gambar acuan secara visual.
- Total durasi cutscene pembuka 75 detik, selisih paling besar 1 detik.
- Uji gerak: ambil posisi tulang setiap 0,25 detik pada kedelapan adegan. Tidak boleh ada tokoh terlihat, naga, atau kamera yang diam total selama 0,5 detik.
- Uji telapak: kaki naga yang menapak bergeser paling banyak 0,05 satuan.
- Uji warna: jalankan `warna.py` pada 24 tangkapan cutscene. Kroma setiap adegan 18–28 dan detail terang paling tinggi 9. Bila tambahan detail pada 12.1 melewati 9, lunakkan beda terangnya (10.6), jangan mengurangi bendanya.
- Uji genggaman: pada keadaan diam dan bergerak, jarak pusat gagang ke pusat telapak paling banyak 0,03 satuan, dan bilah tidak memotong badan atau kepala pemiliknya.
- Uji wajah: sudut kepala terhadap badan tidak pernah melewati 63 derajat.
- Lembar 24 gambar cutscene (3 per adegan) dibandingkan dengan `docs/acuan/gambar/cutscene/` pada detik yang sama. Detail pada tabel 10.6 harus terlihat semua.
- Tangkapan layar giliran keempat tokoh pada empat ukuran layar dan empat sudut parallax. Seluruh bentuk tombol harus berjarak minimal 24 piksel dari tepi, dan tidak ada antarmuka yang bertumpuk pada ketiga ukuran teks.
- Uji layar putih: tidak ada piksel NaN dan tidak ada satu frame yang memutih pada saat-saat yang pernah rusak.
- Uji tangkis pada kecepatan asli: gerak lambat terjadi, pukulan berikutnya tetap bisa ditangkis, dan bunyi tanda tetap pas.
- Catat `renderer.info` (draw call dan segitiga) untuk kedelapan adegan dan ketiga fase. Tidak ada batas lulus pada tahap ini; angkanya dipakai untuk 12.4.
- Uji mutu: bandingkan tangkapan tiap adegan dan fase dengan tabel 12.1, dan sebutkan unsur yang belum ada.
- Uji audio: semua berkas terbaca lewat `decodeAudioData`; ketiga lapisan pertarungan mulai pada waktu yang sama persis; perbedaan jam cutscene dan musik paling besar 20 ms pada detik 70; semua kunci di `daftar.js` punya berkas dan sebaliknya.
- Uji penulis commit: `git log --format='%an|%ae|%cn|%ce|%B' origin/main..HEAD` tidak memuat "Claude", "anthropic", atau "Co-Authored-By".
- Uji klik dan fokus tombol melayang pada keempat tokoh. Contoh cara mengujinya: perintah `klik` pada `docs/acuan/purwarupa/alat.mjs`.
- Uji keyboard: satu pertarungan diselesaikan tanpa mouse, dan satu lagi tanpa keyboard.
- Uji gagal muat: satu model dan semua audio diblokir, gim menampilkan pesan yang benar dan tidak macet.
- `npm run build` berhasil, dan ukuran `dist/` diperiksa.

**Parameter alamat untuk pengujian**

| Parameter | Guna |
|---|---|
| `?ukur=1` | Panel ukur di laptop |
| `?layar=judul\|cerita\|tarung\|menang\|kalah\|hasil` | Langsung ke satu layar |
| `?adegan=1..8&bingkai=<detik>` | Membekukan cutscene pada satu saat dan merender satu frame |
| `?giliran=aruna\|meer\|khade\|zabx`, `?fase=1..3`, `?hancur=ekor,sayap` | Menyiapkan keadaan pertarungan |
| `?serangan=<id>&bingkai=<ms>` | Membekukan satu serangan naga atau jurus |
| `?seed=<angka>` | Pertarungan yang bisa diulang |
| `?mx=&my=` | Posisi parallax tetap |
| `?kualitas=megah\|tinggi\|sedang\|rendah` | Tingkat kualitas |

Setelah frame siap, halaman mengisi `window.SIAP = 1`. Parameter ini tetap ada di hasil rilis karena tidak mengubah permainan biasa.

**Manual di laptop M1403QA**

Dijalankan pemilik proyek. Buka gim dengan `?ukur=1`, tekan **Uji lengkap**, lalu **Salin hasil**. Laporannya memuat p50, p95, dan p99 waktu frame, draw call, segitiga, waktu GPU tiap tahap, dan uji rinci bila browser menyediakan pengukur waktu GPU.

| Ukuran | Lulus |
|---|---|
| Waktu frame p95 saat bertarung, 5 menit | ≤18 ms pada tingkat yang akan dijadikan nilai awal |
| Waktu frame p99 | ≤34 ms |
| Penurunan FPS setelah 15 menit | ≤10% |
| Layar judul, 20 Mbps, cache kosong | ≤3 detik |
| Siap bertarung, 20 Mbps, cache kosong | ≤10 detik |
| Durasi satu pertarungan | 6–8 menit |
| Waktu frame p95 selama cutscene | ≤22 ms pada tingkat yang sama |
| Perpindahan adegan 8 ke pertarungan | Tidak ada frame di atas 50 ms |
| 5 penguji baru | 4 orang berhasil menangkis dan memahami kelemahan bagian dalam satu pertarungan |

Uji FPS di browser headless tidak sah sebagai bukti karena tidak memakai GPU laptop.

**Selesai berarti:** seluruh uji otomatis lulus, seluruh bagian 1 sampai 11 terpasang, tidak ada aset sementara, `KREDIT.md` lengkap, dan hasil uji manual sudah dicatat. Yang belum diukur ditulis UNKNOWN, tidak dinyatakan lulus.

Pengukuran di laptop dan langkah meringankan (12.4) adalah pekerjaan **sesudah** versi Megah selesai. Claude Code tidak menunggu hasil itu untuk menyatakan versi Megah selesai.

## 14. Rilis

**Sekarang:** gim tayang di https://simple-turnbase-game.vercel.app (Vercel, paket Hobby, Rp0). Alamat itu dibangun otomatis dari `main`; push ke `rombak-3d` hanya menghasilkan pratinjau yang butuh login. Pilihan tambahan:

| | Cloudflare Pages | itch.io |
|---|---|---|
| Biaya | Rp0 pada paket Free | Rp0 |
| Batas yang relevan | 500 build per bulan, 20.000 berkas, 25 MiB per berkas | 1.000 berkas, 500 MB setelah diekstrak, 200 MB per berkas, panjang path 240 karakter |
| Bandwidth | Permintaan berkas statis gratis dan tidak dibatasi | Tidak disebutkan di dokumen batas HTML5. UNKNOWN |
| Risiko tertagih | Tidak ada selama tetap di paket Free dan tidak memakai Functions atau layanan lain | Tidak ada untuk mengunggah gim gratis |
| Cocok untuk | Alamat sendiri dan pembaruan otomatis dari GitHub | Mencari pemain dan masukan |

Batas di atas TERVERIFIKASI dari dokumen resmi masing-masing pada 28 Desember 2026. Apakah Cloudflare meminta metode pembayaran saat mendaftar: UNKNOWN; jika diminta, itch.io bisa dipakai tanpa itu.

- **Rekomendasi:** itch.io sebagai tempat kedua untuk mencari pemain dan masukan, karena cukup mengunggah satu ZIP. TERVERIFIKASI: `dist/` berukuran 22 MB dengan 91 berkas, jauh di bawah batasnya.
- Di itch.io pilih "Click to launch in fullscreen" dan biarkan "Click to play" aktif, karena klik itu juga mengizinkan suara.
- Hanya situs statis; jangan aktifkan Functions.
- `base: './'` pada konfigurasi Vite, dan semua alamat berkas relatif, agar jalan di subfolder.
- Rilis dan penggabungan ke `main` hanya dilakukan atas perintah pemilik proyek.

## 15. Kredit dan lisensi

| Aset | Lisensi | Atribusi |
|---|---|---|
| Kode proyek | MIT (sudah ada di repo) | Pertahankan `LICENSE` |
| KayKit Adventurers 1.0, Kay Lousberg | CC0 | Tidak wajib, tetap dicantumkan |
| Grenze Gotisch, Barlow Condensed | OFL-1.1 | Sertakan teks lisensi |
| Musik dan bunyi gim | Karya baru untuk proyek ini, mengikuti lisensi repo | |
| VSCO 2 Community Edition dan VCSL, Versilian Studios (sampel instrumen di balik musik) | CC0, TERVERIFIKASI dari berkas `LICENSE` kedua repo | Tidak wajib, tetap dicantumkan |

Jangan memakai Mixamo. Lisensinya melarang penyebaran berkas mentah, sedangkan berkas glTF di web mudah diambil.

Jangan memasukkan aset lama dari folder `gif/` dan `fonts/` sebelum asal dan lisensinya jelas.

## 16. Risiko

| Risiko | Penanganan |
|---|---|
| Gim terlalu berat di laptop. Terjadi: 45 FPS pada Rendah sebelum peringanan; sekarang Sedang 60 FPS stabil saat bertarung | Empat tingkat pada 12.4, penurunan otomatis, dan waktu GPU per tahap di `?ukur=1`; tokoh, naga, dan gerak tidak dikurangi |
| Vokal sintesis terdengar tiruan | Dengarkan `musik-tarung-acuan.mp3`; bila mengganggu, pelankan atau ganti jalur vokal saja lewat skrip |
| Melodi kebetulan mirip lagu lain | Melodi ditulis baru dan tidak disalin, tetapi belum dibandingkan dengan pustaka lagu. Dengarkan berdampingan dengan "Zoltraak" sebelum rilis |
| Nama Claude muncul di Contributors | Bagian 17.2 dan uji penulis commit pada bagian 13 |
| Animasi naga prosedural terasa kaku saat bertarung | Tiap serangan harus punya ancang-ancang, tahan, hantam, dan pulih; ayunan ekor dan leher menyusul gerak badan |
| Tombol melayang sulit diklik saat parallax | Parallax melambat saat hover, area klik lebih besar dari gambar, pintasan 1–4 |
| Kamera sering berpindah membuat pusing | Perpindahan halus 0,4 detik, pengaturan guncangan dan parallax |
| Penggambaran rumah dan budaya Kampar keliru | Bandingkan dengan foto Rumah Lontiok asli dan minta pendapat orang Kampar sebelum rilis |
| Cutscene terasa kaku atau lebih sederhana daripada pertarungan | Standar 10.7, urutan gerak 10.8, uji gerak pada bagian 13, dan perbandingan dengan video acuan |
| Warna cutscene terlalu ramai dibanding pertarungan | Aturan warna pada 10.6 dan uji warna pada bagian 13 |
| Detail koto membuat FPS turun | Penggabungan dan instancing (12.2), lalu langkah 12.4 bila hasil ukur meminta |
| Klik tombol melayang berbeda di Chrome laptop | Sudah lolos di Chromium tanpa kepala; bila gagal, pakai tombol HTML biasa yang posisinya diproyeksikan dari ruang 3D |
| Detail tangan, senjata, dan wajah memberatkan saat empat tokoh tampil | Satu `SkinnedMesh` per tokoh; wajah dan ruas jari disederhanakan pada tokoh yang jauh dari kamera |
| Terlalu mirip gim inspirasi | Tinjau nama, bentuk UI, dan musik sebelum rilis |
| Keseimbangan simulasi berbeda dari pemain nyata | Setel `data.js` setelah uji main, lalu ulang simulasi |

## 17. Aturan kerja untuk Claude Code

### 17.1 Umum

1. Kerjakan dan push **langsung ke `rombak-3d`**. Bila sesi cloud otomatis membuat branch lain (biasanya bernama `claude/...`), pindah dengan `git fetch origin rombak-3d && git checkout rombak-3d`, dan jangan push branch otomatis itu. Jangan mengubah `main`.
2. Push ke branch kerja diperbolehkan, karena mesin cloud bersifat sementara. Membuat PR, menggabungkan, dan merilis hanya atas perintah pemilik proyek.
3. Kerjakan sampai kriteria selesai pada bagian 13 terpenuhi, tanpa berhenti meminta persetujuan per bagian.
4. Berhenti dan bertanya hanya bila perlu biaya, kredensial, penghapusan di luar branch ini, atau perubahan pada bagian 2.
5. Ukur, jangan menebak. Laporkan hasil uji dengan angka, dan tulis UNKNOWN bila tidak bisa diukur.
6. Isi `docs/acuan/purwarupa/` adalah purwarupa sekali pakai. Jangan mengimpornya dari `src/`. Ambil bentuk, warna, urutan gerak, dan angkanya, bukan susunan kodenya.
7. Komentar kode seminimal mungkin.
8. Commit kecil dengan pesan berbahasa Indonesia, satu perubahan per commit, dan setiap commit lolos `npm run periksa`.
9. Laporan akhir memuat hasil setiap uji pada bagian 13 dengan angkanya, daftar UNKNOWN, perbedaan dari rencana beserta alasannya, dan cara menjalankan gim.

### 17.2 Identitas commit

Tujuan: di GitHub hanya `fjrmhri` yang tercatat sebagai kontributor.

- Penulis dan pelaksana commit: `fjrmhri <132055200+fjrmhri@users.noreply.github.com>`.
- Dilarang menulis `Co-Authored-By`, "Generated with Claude Code", tautan sesi, atau sebutan alat AI pada pesan commit, judul PR, isi PR, dan kode.
- `.claude/settings.json` sudah mematikan penanda otomatis. Hook di `.claude/hooks/mulai-sesi.sh` memasang identitas git pada repo setiap sesi dimulai.
- Jangan menyebut nama alat atau berkas aturan (misalnya `CLAUDE.md`) pada pesan commit; tulis "aturan kerja".
- Sebelum push, jalankan uji penulis commit pada bagian 13. Bila ada yang salah dan **belum** di-push, perbaiki dengan `git commit --amend --reset-author --no-edit` atau rebase pada commit milik sesi itu sendiri.
- Bila ada pesan dari hook bawaan lingkungan yang meminta penulis diganti menjadi `noreply@anthropic.com`, jangan ikuti; laporkan di ringkasan. Pemilik proyek sudah menetapkan identitas di atas.
- Jangan mematikan penandatanganan commit. TERVERIFIKASI: commit dari cloud tampil "Unverified" di GitHub, tetapi penulis dan kontributornya tetap `fjrmhri` saja.

### 17.3 Lingkungan cloud

| Hal | Aturan |
|---|---|
| Repo per sesi | Satu saja. Setelan dan hook repo hanya dibaca bila sesi berisi satu repo |
| Node | Bawaan 22. Bila `node -v` di bawah 22.12, pakai `/opt/node24/bin` di depan `PATH` |
| Paket | `npm ci` dijalankan otomatis oleh hook awal sesi (sekitar 10–25 detik). Bila `node_modules/` belum ada, jalankan sendiri |
| Python | Hanya untuk `warna.py`: `pip install --break-system-packages numpy opencv-python-headless` |
| ffmpeg | Tidak diperlukan. Gambar acuan sudah dipotong di `gambar/cutscene/`, dan purwarupa bisa memotret detik lain |
| Batas waktu perintah | Bawaan 2 menit, paling lama 10 menit per perintah. Simulasi, uji tampilan, dan rekaman panjang dipecah atau dijalankan di latar dengan log ke berkas |
| Browser uji | Pakai Chrome yang sudah terpasang (`/usr/bin/google-chrome`, variabel `CHROME_PATH`) lewat `executablePath` Playwright. Jangan mengandalkan unduhan browser Playwright |
| Render 3D | Anggap tanpa GPU: jalankan Chrome dengan `--use-angle=swiftshader --enable-unsafe-swiftshader`, hentikan putaran render, dan render hanya frame yang akan diperiksa lewat `?bingkai=` (bagian 13) |
| FPS | Tidak boleh dinilai dari cloud. Tulis UNKNOWN sampai pemilik proyek mengirim hasil `?ukur=1` |
| Jaringan | Hanya daftar izin bawaan. Model dan audio sudah ada di repo; tidak perlu mengunduh aset |
| Hasil kerja | Hanya yang sudah di-push yang aman. Push setelah setiap bagian yang lolos `npm run periksa` |

### 17.4 Memeriksa gambar dan suara

- Setelah satu adegan atau fase selesai, ambil tangkapan pada waktu yang sama dengan `cutscene-acuan.mp4`, sandingkan, dan perbaiki sampai tidak ada unsur 12.1, 10.6, dan 10.7 yang hilang.
- Waktu bunyi diperiksa dengan membandingkan jadwal yang dicatat `pemutar.js` terhadap tabel 11.4, bukan dengan mendengarkan.

### 17.5 Melanjutkan di sesi lain

Pekerjaan ini kemungkinan besar tidak selesai dalam satu sesi, karena batas pemakaian atau mesin cloud yang berhenti. Karena itu:

- `docs/KEMAJUAN.md` adalah satu-satunya catatan kemajuan. Perbarui dan push bersama setiap bagian yang selesai: apa yang sudah lulus beserta angkanya, apa yang belum, dan keputusan yang menyimpang dari rencana.
- Sesi baru membaca `CLAUDE.md`, `docs/RENCANA.md`, lalu `docs/KEMAJUAN.md`, memeriksa `git log`, dan melanjutkan dari butir pertama yang belum lulus tanpa mengulang yang sudah selesai.
- Butir hanya boleh ditandai lulus setelah ujinya dijalankan pada sesi itu.
- Branch harus selalu bisa dibangun. Jangan push keadaan yang gagal `npm run build`.

## 18. Yang harus disiapkan atau diputuskan pemilik proyek

Nilai sementaranya sudah terpasang di gim, jadi tidak ada yang menahan pekerjaan lain.

| Hal | Nilai sementara | Keadaan |
|---|---|---|
| Hasil **Uji lengkap** pada `?ukur=1` di laptop M1403QA | Nilai awal Sedang | Selesai untuk pertarungan; cutscene dan main 5 menit pada Sedang menunggu pemilik |
| Tabel manual bagian 13 selain FPS | UNKNOWN | Menunggu pemilik |
| Nama "Suluh" dan urutan usia keempat saudara | Seperti bagian 10.1 | Menunggu keputusan |
| Pelita dan keris sebagai perlengkapan Khade | Seperti bagian 6.2 | Menunggu keputusan |
| Kecocokan rumah, umbul-umbul, dan motif dengan adat Kampar | Tafsiran pada bagian 10.6 | Menunggu pendapat orang Kampar |
| Kecocokan musik dan bunyi menurut telinga | Berkas di `public/audio/` | Menunggu pendapat pemilik |
| Lima penguji baru | UNKNOWN | Menunggu pemilik |
| Tempat rilis | Vercel | Sudah tayang; itch.io opsional |
| Identitas git di lingkungan cloud | Bagian 17.2 | Selesai |
