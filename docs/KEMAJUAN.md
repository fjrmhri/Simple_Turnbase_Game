# Kemajuan

Diperbarui bersama setiap push. Aturannya ada di `RENCANA.md` bagian 17.5. Butir hanya ditandai selesai setelah ujinya dijalankan; tulis angka hasilnya.

Versi Megah selesai dan sudah dirilis. Yang tersisa adalah pengukuran ulang di laptop pemilik (tabel manual bagian 13).

## Gerak serangan tokoh, atas masukan pemilik

Masukan: tokoh terlihat kaku saat meloncat dan menebas. Sebabnya: klip bawaan hanya menggerakkan lengan dengan badan tegak dan kaki lurus, dan pada sasaran tinggi tokoh berdiri diam di udara sambil menebas.

| Ukuran | Sebelum | Sesudah |
|---|---|---|
| Diam di udara, Tebas ke sayap | 680 ms | 180 ms, termasuk henti pukulan 80 ms |
| Diam di udara, Hantam ke sayap | 720 ms | 180 ms, termasuk henti pukulan 100 ms |
| Ayunan condong badan, Tebas ke cakar | 25 derajat | 57 derajat |
| Ayunan condong badan, Belah Zirah ke cakar | 35 derajat | 74 derajat |
| Naik turun pinggul, Tebas ke cakar | 0,19 | 0,46 |
| Ayunan condong badan, Percik dan Sinar | 0 derajat | 17–18 derajat |

Yang ditambahkan: lapisan gerak badan (`tokoh/lentur.js`), jalur tangan tiap jurus (`koreografi/ayunan.js`), klip `Jump_Start` dan `Jump_Idle` dari model asli, jejak senjata yang melengkung halus, kamera yang mengikuti lari dan loncatan pulang, serta reaksi badan saat menangkis dan terkena pukulan. Serangan balik dan serangan bersama ikut memakai gerak baru. Aturan tempur tidak berubah.

## Hasil ukur ketiga di laptop pemilik, 30 Desember 2026: Sedang lulus

Laptop yang sama, sesudah peringanan kedua dan gerak serangan baru.

| Tingkat dan keadaan | p50 (ms) | p95 (ms) | p99 (ms) | Waktu GPU (ms) | Batas p95 18, p99 34 |
|---|---|---|---|---|---|
| Rendah, fase 1 | 16,7 | 17,0 | 17,3 | 5,4 (sebelumnya 9,5) | Lulus |
| Rendah, fase 2 | 16,7 | 17,1 | 17,3 | 5,3 | Lulus |
| Rendah, fase 3 | 16,7 | 17,0 | 17,3 | 5,3 | Lulus |
| **Sedang, fase 1** | 16,7 | **16,8** | 17,0 | 12,8 (sebelumnya 16,2) | **Lulus** |
| Tinggi, fase 1 | 16,7 | 33,2 | 33,4 | 17,7 (sebelumnya 23,6) | Belum; GPU 1 ms di atas jatah 16,7 |
| Megah, fase 1 | 16,7 | 66,6 | 67,0 | 25,1 (sebelumnya 31,5) | Belum |

- **Nilai awal: Sedang**, tingkat tertinggi yang lulus. Peringanan 12.4 berhenti di sini sesuai aturannya.
- Rendah turun 43% walau pikselnya bertambah 56%.
- Sedang baru diukur 7 detik pada giliran tokoh di fase 1. Pertarungan 5 menit, fase 2 dan 3, serta cutscene pada Sedang: UNKNOWN. Pada Rendah, ketiga fase sudah dimainkan.
- Penutup pada Rendah: p95 17,1 ms, tetapi p99 50,1 ms, jadi ada sekitar 3 frame yang tersendat.

Uji rinci pada Tinggi, waktu GPU seluruh frame 18,4 ms di awal dan 17,7 ms di akhir. Selisih di bawah 1 ms tidak bermakna.

| Yang dimatikan | Hemat (ms) |
|---|---|
| Separuh resolusi | 8,5 |
| Naga | 6,7 |
| Semua bayangan | 5,6 |
| SSAO dan NormalPass | 5,0 |
| Bloom dan warna akhir | 1,8 |
| Tokoh; langit dan awan | 1,4 |
| Partikel | 1,3 |
| Tumbuhan | 1,1 |

Keputusan pemilik, 30 Desember 2026: cukup di Sedang, Tinggi tidak diringankan lagi. Bila suatu saat ingin dilanjutkan, bayangan dan SSAO adalah tempat pertama; keduanya bisa dikurangi tanpa menyentuh naga dan tokoh.

## Hasil ukur kedua di laptop pemilik, 29 Desember 2026

AMD Radeon Graphics (0x1638, Direct3D 11), Chrome 159, DPR 1,5, layar 60 Hz. Pertarungan fase 1, giliran tokoh, sesudah peringanan pertama.

| Tingkat | p50 (ms) | p95 (ms) | p99 (ms) | Waktu GPU (ms) | Keterangan |
|---|---|---|---|---|---|
| Rendah | 16,7 | 18,7 | 21,4 | 9,5 | 60 FPS; p95 lewat 0,7 ms dari batas 18 |
| Sedang | 18,4 | 36,6 | 41,0 | 16,2 | Sekitar 54 FPS, GPU persis di batas |
| Tinggi | 24,3 | 31,8 | 38,8 | 23,6 | Sekitar 41 FPS |
| Megah | 33,4 | 42,1 | 49,8 | 31,5 | Sekitar 30 FPS |

- Belum ada tingkat yang memenuhi p95 18 ms. Rendah paling dekat, dan GPU-nya hanya terpakai 9,5 dari 16,7 ms, jadi kelebihannya lebih mungkin berasal dari cara mencatat waktu: jarak antarframe dicatat di akhir JavaScript, sehingga lamanya JavaScript ikut terhitung (ASUMSI). Sekarang dicatat dari jam frame browser.
- 68–87% waktu GPU ada di tahap `benda`, yaitu menggambar isi adegan. Waktu `ssao` dan `akhir` tercatat 0,0 ms, yang tidak masuk akal; pembagian antartahap pada GPU ini tidak bisa dipercaya penuh, tetapi jumlahnya cocok dengan waktu frame.

Peringanan kedua tidak mengubah gambar. Sembilan tangkapan sebelum dan sesudah dibandingkan piksel demi piksel, dan bedanya sama dengan beda dua tangkapan dari kode yang sama (derau bayangan dan SSAO).

| Pemborosan yang ditemukan | Perbaikan |
|---|---|
| Semua lampu titik dihitung di setiap piksel, termasuk yang padam atau tidak menjangkau | Dilewati |
| Gradasi toon membaca tekstur sekali untuk setiap lampu | Dihitung langsung |
| Langit, tanah, dan candi digambar sebelum naga dan tokoh yang menutupinya | Naga dan tokoh digambar dulu, langit paling akhir |
| Retakan naga dan lantai dihitung walau belum ada retakan | Dilewati |
| Titik kembar dikirim ke GPU: 606 ribu titik saat bertarung, 2,96 juta di koto | Disatukan menjadi 384 ribu dan 1,54 juta |

| Waktu satu frame di perender perangkat lunak | Sebelum | Sesudah |
|---|---|---|
| Rendah, fase 1 (skala 0,6 menjadi 0,75, piksel bertambah 56%) | 618 ms | 519 ms |
| Sedang, fase 1 | 1.280 ms | 1.092 ms |
| Sedang, fase 3 | 1.276 ms | 1.092 ms |
| Sedang, judul | 2.044 ms | 1.577 ms |

Angka itu hanya pembanding. Hasil di laptop ada pada hasil ukur ketiga di atas.

## Hasil ukur pertama di laptop pemilik dan peringanan, 29 Desember 2026

Pemilik melaporkan rata-rata 45 FPS pada tingkat Rendah. Sebabnya: tingkat Rendah hanya menurunkan resolusi dan MSAA, sedangkan jumlah benda yang digambar hampir sama dengan Megah (363 berbanding 367 draw call saat bertarung). Sebanyak 73% segitiga dipakai untuk bayangan, terbanyak bayangan lampu api yang digambar ke enam arah.

| Keadaan | Rendah sebelum | Rendah sesudah | Sedang sesudah | Tinggi sesudah |
|---|---|---|---|---|
| Bertarung, draw call | 363 | 156 | 216 | 246 |
| Bertarung, segitiga | 1.912 ribu | 598 ribu | 935 ribu | 1.097 ribu |
| Koto terbakar (adegan 5), draw call | 669 | 295 | 387 | 443 |
| Koto terbakar, segitiga | 8.532 ribu | 3.166 ribu | 4.095 ribu | 5.361 ribu |
| Judul, draw call | 470 | 300 | 386 | 444 |
| Judul, segitiga | 4.267 ribu | 2.604 ribu | 3.378 ribu | 4.047 ribu |

Angka rata-rata empat frame pada 1366x768. Waktu satu frame pertarungan di perender perangkat lunak turun dari 1.279 ms menjadi 690 ms (46%); ini hanya pembanding, bukan perkiraan FPS laptop. FPS sesudah peringanan: UNKNOWN sampai diukur pemilik.

| Yang diringankan | Tinggi | Sedang | Rendah |
|---|---|---|---|
| Bayangan lampu api | Hanya tokoh dan naga, tiap 2 frame | Sama, peta 512 | Tanpa bayangan |
| Jenjang bayangan bulan | Terjauh tiap 2 frame | 1 / 2 / 4 frame | 1 / 2 / 4 frame |
| Lampu titik | 10 | 6 | 4 |
| SSAO dan NormalPass | Setengah resolusi | Setengah resolusi | Mati |
| Rumput | Penuh | 67% | 50% |
| Lidah api | 1.144 segitiga | 336 segitiga | 336 segitiga |
| Pantulan sungai | Semua | Tanpa semak dan rumput | Tanpa semak dan rumput |

Megah tidak dikurangi. Detail naga, tokoh, wajah, senjata, gerak, dan bunyi sama pada semua tingkat. Nilai awal menjadi Sedang, dan kualitas turun sendiri satu tingkat bila p95 waktu frame di atas 22 ms selama 5 detik. Penurunan hanya terjadi di layar judul atau saat memilih aksi, dan bisa dimatikan di Pengaturan.

## Perbaikan atas masukan pemilik, 29 Desember 2026

| Masukan | Sebab yang ditemukan | Perbaikan | Hasil uji |
|---|---|---|---|
| Layar putih di cutscene | Bidang yang dilihat tepat dari sisinya menghasilkan normal nol, lalu NaN; bloom menyebarkannya ke seluruh layar. Terjadi pada adegan 3 detik 7,0 (7 piksel rusak dari bahan rumah, layar 90% putih) dan adegan 6 detik 6,5 | Normal dijaga dari pembagian nol, dan piksel rusak disaring sebelum bloom | 0 piksel rusak pada 10 saat uji di adegan 1, 3, 5, 6 |
| Poligon pucat pada naga dan tokoh | Cahaya tepi dihitung dari normal bidang, jadi satu poligon penuh ikut memucat | Dihitung dari normal halus dan mengikuti warna bendanya | Dilihat pada tangkapan |
| Badan naga berkedip putih saat menyerang | Kilatan tanda mewarnai seluruh bagian: 7–13% layar menjadi putih | Tanda dan pukulan menyala di tepi badan dengan warna api, dibantu cincin penunjuk | Putih 0,3–4,1% layar, sebagian besar bulan |
| Kelopak putih di adegan 2 | Kelopak berbentuk bujur sangkar krem | Bentuk kelopak dengan warna bata dan emas | Dilihat pada tangkapan |
| Antarmuka sempit dan bertumpuk | Tombol, HP melayang, dan lima penanda berebut tempat di sekitar tokoh | Kartu tim di kiri, tombol berjarak di kanan bawah dengan keterangan jurus, daftar sasaran menggantikan tombol, dan hanya bagian lemah yang ditandai | 0 tumpang tindih pada 4 tokoh, 4 ukuran layar, 5 parallax, 3 ukuran teks, dan saat memilih sasaran; mata dan mulut naga serta tokoh aktif tidak tertutup |
| Terlalu dekat dengan naga dan tokoh | Kamera giliran 4,35 satuan di belakang tokoh | Mundur ke 9,2 satuan dan lebih tinggi; kamera serangan dan jurus ikut mundur; saudara yang berada di balik tombol larut selama memilih, dan saudara yang terlalu dekat dengan lensa atau menutupi penyerang larut selama jurus | Dilihat pada tangkapan |
| Pengukur FPS | Hanya ada di `?ukur=1` | Angka FPS kecil di kiri bawah pada semua layar, bisa dimatikan di Pengaturan | Uji tampil, berisi angka, dan tersimpan saat dimatikan |
| HUD diam, padahal rencana bagian 8 meminta geseran tipis | Terlewat pada versi pertama | Kartu tim, bilah naga, niat serangan, tombol jeda, FPS, dan petunjuk bergeser paling banyak 6 piksel berlawanan arah mouse; diam saat naga menyerang dan mengikuti pengaturan Parallax | 6 piksel di keempat sudut dan 3 pada Setengah (toleransi 0,5), 0 pada Mati dan saat naga menyerang; tetap tidak ada yang bertumpuk |
| Tangkisan kurang terasa | Tidak ada perubahan tempo, dan balasan hanya satu gerakan kecil | Gerak lambat 0,3x sesaat, 0,12x bila seluruh serangan ditangkis; gelombang kejut, dorongan kamera, cincin penunjuk waktu, dan serangan balik penuh dengan bidikan lebar | Cakaran dan Gelombang Api tertangkis penuh pada kecepatan asli; bunyi tanda berjarak 33–44 ms dari saatnya pada jam audio, bergeser paling banyak 11 ms karena gerak lambat |

Gerak lambat memperlambat jam permainan itu sendiri, jadi gerak naga, jadwal pukulan, penilaian tangkis, dan bunyi tetap sejalan. Ini menggantikan aturan 6.4 yang melarang perlambatan. Aturan tempur dan simulasi 5.8 tidak berubah.

## Kriteria selesai (bagian 13)

Semua angka diukur di mesin cloud dengan Chrome dan SwiftShader (tanpa GPU), 28 Desember 2026.

| Butir | Status | Hasil |
|---|---|---|
| Logika tempur dan kasus tepi (Vitest) | Lulus | 103 uji lulus, termasuk 40 pertarungan penuh yang tampilannya sama dengan mesin |
| Simulasi mesin asli memenuhi 5.8 | Lulus | 9.000 pertarungan, buntu 0. Menang menurut strategi bagian / inti / acak: pemula 62,4 / 4,8 / 23,7%; sedang 99,9 / 84,4 / 98,1%; mahir 100 / 100 / 100% |
| Uji waktu tangkis | Lulus | Tekanan tepat waktu menangkis penuh kelima serangan pada lebar 1x, 1,5x, dan 2x |
| Alur penuh, kalah, lewati, tanpa galat konsol | Lulus | Judul sampai hasil, kalah lalu coba lagi, dan lewati pada kedelapan adegan; galat konsol 0 |
| Delapan adegan pembuka setara acuan | Lulus (dilihat) | 24 tangkapan pada detik yang sama dibuka dan dibandingkan dengan `docs/acuan/gambar/cutscene/` |
| Durasi cutscene pembuka | Lulus | 75,02 detik |
| Penutup, judul, hasil setara acuan | Lulus (dilihat) | Dibandingkan dengan konsep 10, 11, 12, 13 |
| Gerak | Lulus | Tidak ada tokoh, naga, atau kamera yang diam 0,5 detik pada kedelapan adegan |
| Telapak naga | Lulus | Geser terbesar 0,000 pada cutscene dan 0,036 selama serangan (batas 0,05) |
| Genggaman | Lulus | Jarak terbesar 0,029 (batas 0,03); bilah tidak menembus kepala atau badan pada keadaan diam, bergerak, dan siaga |
| Wajah | Lulus | Sudut kepala terbesar 60,0 derajat (batas 63) |
| Warna | Lulus | Kroma rata-rata per adegan 23,6 / 25,6 / 25,0 / 20,6 / 20,0 / 27,4 / 21,2 / 24,1 (batas 18–28); detail terang tertinggi 7,5 (batas 9). Dua tangkapan tunggal berada di luar rentang: adegan 5 detik 1,98 = 14,3 (acuannya 12,1) dan adegan 6 detik 7,38 = 29,6 (acuannya 28,8) |
| Giliran empat tokoh, jarak tombol | Lulus | Tidak ada yang bertumpuk; jarak terdekat dari tepi 24,1 piksel pada 1366x768, 31,7 pada 1600x1000, 34,0 pada 1920x1080, 38,0 pada 1920x1200 |
| Klik dan fokus | Lulus | 48 dari 48 klik benar, 20 dari 20 sasaran bisa diklik di naga dan di daftar, Tab berurutan 1–4 pada keempat tokoh |
| Lima serangan naga dan dua belas jurus | Lulus (dilihat) | Semua dipotret pada beberapa saat, termasuk serangan bersama dan kedua pergantian fase |
| Mutu Megah (12.1) lengkap | Lulus | Tabel di bawah |
| Audio dan sinkronisasi | Lulus | 74 berkas terbaca; tiga lapisan mulai pada waktu yang sama persis dan tepat di detik 75; selisih gambar dan musik 11,6 ms pada detik 70 (batas 20); `naga-tanda` tepat 250 ms sebelum pukulan; kunci sama dengan berkas |
| Hanya keyboard, hanya mouse | Lulus | Masing-masing satu pertarungan dari judul sampai menang |
| Gagal muat dan suara diblokir | Lulus | Satu model gagal: pesan dan tombol Muat ulang; semua audio gagal atau suara diblokir: gim tetap jalan |
| Build dan ukuran `dist/` | Lulus | 22 MB, 91 berkas; JS 1.697 KB (496 KB gzip). Audio `.webm` 8,0 MB dan `.mp3` 9,4 MB, browser hanya mengunduh salah satu |
| `KREDIT.md`, `README.md`, `DOCUMENTATION.md` | Selesai | Teks lisensi fon, model, dan pustaka ikut di `public/lisensi/` |
| Penulis commit | Lulus | `alat/periksa-penulis.sh` bersih |
| Hasil `?ukur=1` di laptop pemilik | Lulus sebagian: Sedang p95 16,8 dan p99 17,0 ms saat bertarung | Pertarungan 5 menit dan cutscene pada Sedang, penurunan sesudah 15 menit, waktu muat pada 20 Mbps, durasi pertarungan oleh manusia, dan lima penguji baru belum diukur |

## Mutu Megah (12.1)

| Unsur | Terpasang |
|---|---|
| Skala render, MSAA | `min(devicePixelRatio, 2)`, MSAA 8 |
| Bayangan | CSM tiga jenjang 2048 dan satu cahaya api berbayang |
| SSAO, Bloom, berkas cahaya, kedalaman bidang | Terpasang; berkas pada adegan 2, 8, dan penutup; kedalaman bidang pada cutscene dan jurus 4 Energi |
| Sungai | `Reflector` memantulkan rumah, pohon, gunung, dan api |
| Api, asap, udara panas | Shader sendiri; udara panas di koto terbakar |
| Bara | 3.000 di koto terbakar, 1.050–1.350 di arena menurut fase |
| Rumput | 4.200 rumpun berisi 8 helai di koto |
| Warga | 7 orang: 5 bentuk badan, 6 pakaian, 3 penutup kepala |
| Arena | Lantai retak menyala mengikuti fase, puing terangkat saat naga mengaum |

Kekurangan di akhir 10.7 yang diperbaiki: poni Aruna panjang membingkai wajah, rambut Zabx ditahan ikat kepala sehingga wajahnya terbuka, alis naga menjadi tonjolan bersegi, badan warga beragam, sungai memantulkan rumah dan pohon.

## Draw call dan segitiga (tingkat Megah, 1280x800)

Belum ada batas lulus; angkanya dipakai untuk 12.4. Segitiga sudah menghitung semua putaran gambar (bayangan, pantulan, normal, utama).

| Saat | Draw call | Segitiga |
|---|---|---|
| Judul | 468 | 4.266.562 |
| Adegan 1 | 596 | 4.732.334 |
| Adegan 2 | 456 | 1.490.975 |
| Adegan 3 | 473 | 3.976.748 |
| Adegan 4 | 129 | 675.170 |
| Adegan 5 | 674 | 8.530.031 |
| Adegan 6 | 427 | 4.577.946 |
| Adegan 7 | 500 | 3.969.282 |
| Adegan 8 | 411 | 2.067.876 |
| Fase 1 | 367 | 1.923.271 |
| Fase 2 | 373 | 2.008.722 |
| Fase 3 | 380 | 2.022.586 |

Adegan 5 paling berat karena cahaya api berbayang menggambar koto ke enam sisi.

## Penyimpangan dari rencana

`RENCANA.md` sudah diselaraskan dengan tabel ini pada 29 Desember 2026, jadi keduanya kini sejalan. Tabel ini disimpan sebagai riwayat perubahan dan alasannya.

| Hal | Yang dibangun | Alasan |
|---|---|---|
| Berkas `.jsx` per benda (`Arena.jsx`, `Naga.jsx`, `Tokoh.jsx`, `Sutradara.jsx`, `PemutarCerita.jsx`, `Koto.jsx`, `Tangga.jsx`, `Suluh.jsx`) | Modul `.js` dengan nama yang sama maknanya, dilangkahkan oleh satu putaran di `putaran.js` | Urutan tiap frame harus pasti (peran, pose, efek, kamera), dan satu saat harus bisa dibekukan untuk uji |
| `@react-three/postprocessing`, `drei`, `useGLTF` | Memakai `postprocessing` langsung dan pemuat GLB sendiri | Putaran gambar imperatif di atas; paketnya tetap terpasang sesuai kunci versi |
| Tekstur KayKit menjadi WebP | Warna tekstur dibakar menjadi warna per titik | Tokoh menjadi satu `SkinnedMesh` tanpa tekstur; berkas lebih kecil (3,4 MB untuk lima model) |
| Fon Grenze Gotisch 500 | Tidak dimuat | Tidak ada teks yang memakainya |
| Kamera serangan tunggal selalu dari satu sisi | Sisi dipilih menurut sasaran, dan satu saudara yang menghalangi melompat mundur | Sasaran sebelumnya tertutup saudara lain |
| Bara 1.200 di arena | 1.050 / 1.200 / 1.350 pada fase 1 / 2 / 3 | Suasana naik mengikuti fase |
| HP dan Energi melayang di samping tokoh, jeda di kanan bawah | Kartu tim di kiri atas, jeda di kiri bawah | Atas masukan pemilik: antarmuka bertumpuk |
| Kamera giliran 4,35 satuan di belakang tokoh | 9,2 satuan | Atas masukan pemilik: terlalu dekat |
| Jadwal pukulan tidak ikut melambat sesudah tangkisan (6.4) | Seluruh jam permainan melambat sesaat | Atas permintaan pemilik: tangkisan lebih terasa |
| Kilatan putih 80 ms pada bagian penyerang (6.4) | Nyala tepi berwarna api | Atas masukan pemilik: poligon putih |
| SSAO mati dan bayangan lampu api mati pada Rendah (12.4 meminta setengah resolusi) | Dimatikan | Hasil ukur laptop: Rendah masih 45 FPS |
| Parameter alamat | Ditambah `tahan`, `sasaran`, `kamera`, `gambar`, `cepat`, `uji`, dan nilai `break`, `fase2`, `fase3` untuk `serangan` | Dibutuhkan untuk memotret dan uji otomatis |
| Skrip `uji:tampilan` | Memakai `playwright/test` dari paket `playwright` | `@playwright/test` tidak ada di kunci versi |

## Melanjutkan

1. Pemilik memainkan gim sampai selesai pada Sedang dengan `?ukur=1` terbuka, mulai dari cerita, lalu menekan **Salin hasil**. Yang diperiksa: p95 cutscene paling tinggi 22 ms, p95 pertarungan paling tinggi 18 ms, dan durasi pertarungan 6–8 menit.
2. Sisa tabel manual bagian 13: penurunan FPS sesudah 15 menit, waktu muat pada 20 Mbps, perpindahan adegan 8 ke pertarungan, dan lima penguji baru.
