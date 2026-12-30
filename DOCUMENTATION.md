# Dokumentasi teknis Kampar Clash 3D

## Susunan

```
src/
  main.jsx, Aplikasi.jsx   masuk, menyatukan kanvas dan antarmuka
  alur.js                  perpindahan layar dan urutan muat
  gudang.js                status aplikasi (zustand); hanya berubah oleh kejadian, tidak pernah tiap frame
  waktu.js, pengaturan.js  jam permainan yang bisa dijeda, pengaturan di localStorage
  parameter.js, uji.js     parameter alamat dan keadaan beku untuk pengujian
  ukur.js                  pengumpul waktu frame untuk ?ukur=1
  tempur/                  mesin aturan murni: tanpa three, react, atau DOM
  adegan/                  panggung 3D: set, naga, tokoh, kamera, partikel, lampu, pasca-proses
  koreografi/              menghubungkan mesin dengan gerak, efek, kamera, dan bunyi saat bertarung
  cerita/                  data delapan adegan pembuka, penutup, kalah, dan pemutarnya
  audio/                   daftar bunyi dan pemutar berlapis
  masukan/                 mouse dan keyboard menjadi perintah
  ui/                      komponen React dan gaya.css
alat/                      model, simulasi, potret, dan audio/ (skrip pembuat musik dan bunyi)
aset/model-asli/           model KayKit asli untuk `npm run model`
uji/                       Vitest (tempur, pengaturan, audio) dan Playwright (tampilan)
```

## Alur satu frame

`adegan/putaran.js` memegang satu putaran. Setiap frame:

1. `jam.sumber(dt)` menentukan berapa detik yang harus dimajukan. Cutscene mengikuti jam audio, pertarungan mengikuti `waktu.js`. Bila satu frame terlambat, sisanya dipecah menjadi langkah paling besar 50 ms.
2. Setiap langkah menjalankan semua fungsi yang didaftarkan lewat `daftarkan(fungsi, urutan)`:

| Urutan | Isi |
|---|---|
| 0 | Cerita, koreografi, layar judul: menentukan peran setiap pelaku |
| 10 | Tokoh, warga, dan naga: pose, IK, kain, wajah |
| 15, 16 | Efek adegan cerita dan efek koreografi |
| 20 | Set lingkungan, lampu senjata dan mulut naga |
| 30 | Kamera |
| 40–42 | Tombol CSS3D, penanda, angka damage |

3. Partikel dan lampu yang ditulis selama langkah itu diunggah, bayangan disegarkan, lalu pasca-proses menggambar.

Semua gerak adalah fungsi waktu, dan partikel ditulis ulang setiap langkah, sehingga satu saat selalu bisa dibekukan dan digambar ulang dengan hasil yang sama.

## Gerak serangan tokoh

Gerak serangan terdiri dari klip KayKit, gerak badan di atasnya, dan jalur tangan. Untuk mengubah rasa satu jurus, sunting angkanya di `koreografi/ayunan.js`:

- `BADAN` dan `PIJAK`: deret `[ms, pose, irama]`. Isi pose dijelaskan di awal `adegan/tokoh/lentur.js`.
- `AYUN`: deret `[ms, { p, d }, irama]`; `p` letak tangan dan `d` arah senjata dalam ruang tokoh (hadap +z, tangan kanan di -x).
- Irama: `lunak`, `rata`, `cepat` (melambat di akhir), `tarik` (makin cepat, untuk ayunan), `pegas`.

Urutan lari, loncat, pukul, dan pulang ada di `koreografi/jurus.js`. Setelah mengubahnya, jalankan `npx playwright test gerak-jurus`.

## Tangkisan dan gerak lambat

`waktu.lajukan(k)` memperlambat jam permainan untuk seluruh gim. Bentuk perlambatannya ada di `koreografi/lambat.js`, dan `nyataUntuk` menghitung kapan satu saat permainan akan tiba di jam nyata; `jadwalkanBunyi` di `tarung.js` memakainya untuk menggeser bunyi yang belum berbunyi. Kekuatan dan lamanya diatur di `hasilTahan`.

## Antarmuka pertarungan

Letak tombol melayang ada di `ui/tombolTata.js`, dalam piksel pada rancangan 1600x1000 dan diukur dari sudut kanan bawah. `titikLayar` di `adegan/kamera/tata.js` mengubahnya menjadi titik di ruang 3D, jadi jaraknya sama pada semua ukuran layar. Setelah mengubah letak apa pun, jalankan `npx playwright test tombol`.

## Mesin tempur

`buatMesin(data)` mengembalikan `mulai(seed)`, `kirim(perintah)`, dan `lihat()`. `kirim` mengembalikan daftar peristiwa; status mesin sudah final sebelum animasi dimulai. `koreografi/tampil.js` menyimpan salinan status yang ditampilkan dan mengubahnya peristiwa demi peristiwa supaya HUD mengikuti gerak.

Perintah: `aksi`, `oper`, `mulaiSerangan`, `tahan`, `lewat`, `ulangiSerangan`. Semua angka keseimbangan ada di `tempur/data.js`.

Penilaian tangkis memakai `event.timeStamp` yang diubah ke jam permainan, bukan waktu frame, jadi frame yang lambat tidak mengubah hasil.

## Keseimbangan

`npm run simulasi` menjalankan 9.000 pertarungan dan gagal bila salah satu syarat ini dilanggar:

- Tidak ada pertarungan yang buntu.
- Pemula yang menyerang kelemahan menang 50–75%.
- Pemain sedang yang menyerang kelemahan selesai dalam median 35–45 aksi.
- Menyerang inti saja tidak pernah lebih cepat atau lebih sering menang daripada menyerang kelemahan.

## Aturan yang dijaga

- `src/tempur/` tidak mengimpor three, react, atau DOM; semua keacakan memakai pengacak dengan seed.
- three tetap di bawah 0.188, karena `postprocessing` 6.39.6 mensyaratkannya.
- Tidak ada unduhan dari alamat lain saat gim berjalan.
- Tidak ada antarmuka yang saling menutupi, dan tombol berjarak minimal 24 piksel dari tepi layar.
- Selama jendela tangkis, kamera tidak berpindah dan tidak berguncang.
- Normal bidang dijaga dari pembagian nol (`bahan.js`) dan piksel rusak disaring sebelum bloom (`Pascaproses.jsx`). Tanpa itu satu layar bisa memutih.

## Kinerja

Diukur pada ASUS VivoBook M1403QA (Ryzen 7 5800HS, Radeon terintegrasi, DPR 1,5, 60 Hz), Chrome 159, 30 Desember 2026, saat bertarung.

| Tingkat | p50 (ms) | p95 (ms) | Waktu GPU (ms) |
|---|---|---|---|
| Rendah | 16,7 | 17,0 | 5,4 |
| Sedang (nilai awal) | 16,7 | 16,8 | 12,8 |
| Tinggi | 16,7 | 33,2 | 17,7 |
| Megah | 16,7 | 66,6 | 25,1 |

Yang paling berat pada Tinggi: naga 6,7 ms, bayangan 5,6 ms, dan SSAO 5,0 ms. Perbandingan isi tiap tingkat ada di `adegan/kualitas.js`.

## Menambah atau mengubah isi

| Ingin mengubah | Berkas |
|---|---|
| Angka damage, HP, jendela tangkis | `tempur/data.js`, lalu jalankan `npm run simulasi` |
| Gerak satu jurus | `koreografi/jurus.js`; `k.kena(i)` menandai pukulan ke-i |
| Gerak satu serangan naga | `SERANGAN` di `koreografi/peranNaga.js`; waktu kena tidak boleh digeser |
| Satu adegan cutscene | `cerita/adegan.js`: kamera, klip, jalur, pandangan, raut, efek, teks |
| Palet warna | `adegan/palet.js` |
| Bunyi | Letakkan `.webm` dan `.mp3` di `public/audio/`, tambah kuncinya di `audio/daftar.js`; cara membuat ulang musiknya ada di `alat/audio/BACA.md` |
| Tingkat kualitas | `adegan/kualitas.js` |
| Penurunan kualitas otomatis | `otomatis.js` |
| Waktu frame dan waktu GPU untuk `?ukur=1` | `ukur.js`, `ukurGpu.js`, `ukurRinci.js` |

## Parameter alamat

| Parameter | Guna |
|---|---|
| `?ukur=1` | Panel ukur |
| `?layar=judul\|cerita\|tarung\|menang\|kalah\|hasil` | Langsung ke satu layar |
| `?adegan=1..8&bingkai=<detik>` | Membekukan cutscene; dengan `layar=menang`, `adegan=1..2` memilih adegan penutup |
| `?giliran=<tokoh>`, `?fase=1..3`, `?hancur=ekor,sayap` | Keadaan pertarungan |
| `?serangan=<serangan naga atau jurus>&bingkai=<ms>` | Membekukan satu serangan. Selain id di `data.js`, tersedia `break`, `fase2`, dan `fase3` |
| `?tahan=tangkis\|hindar`, `?sasaran=<bagian atau tokoh>` | Pelengkap `serangan` |
| `?seed=<angka>` | Pertarungan yang bisa diulang |
| `?mx=&my=` | Posisi parallax tetap, -1 sampai 1 |
| `?kualitas=megah\|tinggi\|sedang\|rendah` | Tingkat kualitas |
| `?kamera=x,y,z,tx,ty,tz,fov` | Kamera bebas |
| `?gambar=0`, `?cepat=<kali>`, `?uji=1` | Hanya untuk uji otomatis: tanpa menggambar, jam dipercepat, kanvas bisa dibaca |

Setelah keadaan beku siap, halaman mengisi `window.SIAP = 1`. `window.UJI.saat('<kueri>')` membekukan saat lain tanpa memuat ulang.

## Memotret

```bash
node alat/potret.mjs hasil-uji/a.png "serangan=meteor&bingkai=2170"
```

## Uji

| Berkas | Isi |
|---|---|
| `uji/tempur/*` | Aturan, kasus tepi, waktu tangkis |
| `uji/tampil.test.js` | Tampilan sama dengan mesin selama 40 pertarungan penuh |
| `uji/umum.test.js` | Pengaturan, parallax, daftar audio dan tabel waktunya, tingkat kualitas |
| `uji/otomatis.test.js`, `uji/ukurGpu.test.js` | Penurunan kualitas otomatis, pembagian waktu GPU |
| `uji/rapat.test.js` | Penyatuan titik kembar tidak mengubah segitiga |
| `uji/tampilan/alur.spec.js` | Alur penuh keyboard dan mouse, kalah, lewati, jeda |
| `uji/tampilan/cerita.spec.js` | Durasi 75 detik dan selisih dengan musik |
| `uji/tampilan/gerak*.spec.js` | Tidak ada yang diam, telapak, genggaman, wajah |
| `uji/tampilan/gerak-jurus.spec.js`, `uji/lentur.test.js` | Gerak tiap jurus: tidak melayang diam, badan bergerak, bilah tidak menembus, kembali ke tempat semula |
| `uji/tampilan/tombol.spec.js` | Tidak ada antarmuka yang bertumpuk, jarak tepi, 48 klik, urutan Tab, sasaran |
| `uji/tampilan/geser.spec.js` | Geseran HUD mengikuti mouse |
| `uji/tampilan/tangkis.spec.js` | Gerak lambat, bunyi tetap pas, serangan balik, pengukur FPS |
| `uji/tampilan/putih.spec.js` | Tidak ada piksel rusak, layar putih, atau kilatan putih |
| `uji/tampilan/audio.spec.js`, `blokir.spec.js`, `gagal.spec.js` | Audio, suara diblokir, berkas gagal dimuat |
| `uji/tampilan/ukuran.spec.js` | Draw call dan segitiga tiap adegan dan fase, dicatat ke `hasil-uji/ukuran.json`; Rendah benar-benar lebih ringan dari Megah |
