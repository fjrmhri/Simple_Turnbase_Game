# Kampar Clash 3D

Gim bos turn-based 3D di browser. Empat bersaudara dari koto di tepi Sungai Kampar mendaki ke candi untuk merebut kembali Suluh dari Naga Kampar.

![Giliran Aruna](docs/tangkapan/giliran-aruna.jpg)

| | |
|---|---|
| ![Koto siang](docs/tangkapan/cerita-koto.jpg) | ![Naga datang](docs/tangkapan/cerita-naga.jpg) |
| ![Tangkis](docs/tangkapan/tangkis.jpg) | ![Fase 3](docs/tangkapan/fase-3.jpg) |

## Isi

- Cutscene pembuka 75 detik dan penutup yang dirender langsung oleh gim, pas dengan musiknya.
- Naga dengan empat bagian yang bisa dihancurkan, tiga fase, dan lima serangan yang harus ditangkis atau dihindari pada waktunya.
- Empat tokoh dengan dua belas jurus, sistem kelemahan, aksi tambahan, oper giliran, dan serangan bersama saat Break.
- Tangkisan memperlambat gim sesaat. Bila semua pukulan ditangkis, tokoh membalas dengan serangan balik.
- Bisa diselesaikan hanya dengan keyboard atau hanya dengan mouse. Jendela tangkis, cincin penunjuk, pengukur FPS, guncangan, parallax, dan ukuran teks bisa diatur.

## Menjalankan

Butuh Node.js 22.12 atau lebih baru, dan browser dengan WebGL 2 di layar selebar 1024 piksel atau lebih.

```bash
npm ci
```

```bash
npm run dev
```

Buka alamat yang tertulis di terminal (biasanya `http://127.0.0.1:5173/`).

Untuk versi jadi:

```bash
npm run build
```

```bash
npm run preview
```

Hasil `npm run build` ada di `dist/`, berupa berkas statis dengan alamat relatif, jadi bisa dipasang di subfolder.

## Kualitas grafis

Ada empat tingkat di Pengaturan: Rendah, Sedang, Tinggi, dan Megah. Nilai awalnya Sedang. Kualitas turun sendiri satu tingkat bila gim terasa berat, kecuali tingkatnya dipilih sendiri atau penurunan otomatis dimatikan.

## Mengukur di laptop

Angka FPS tampil di kiri bawah pada semua layar dan bisa dimatikan di Pengaturan. Untuk hasil yang lengkap:

Buka dengan `?ukur=1`, misalnya `http://127.0.0.1:4173/?ukur=1`. Tekan **Uji lengkap** dan tunggu sekitar 90 detik, lalu **Salin hasil**. Uji itu mengukur Rendah sampai Megah bergantian, kemudian mematikan satu hal demi satu (naga, tumbuhan, bayangan, dan seterusnya) untuk mencari yang paling berat bagi GPU.

Panel yang sama menampilkan p50, p95, dan p99 waktu frame, draw call, dan segitiga, dipisah per layar, per adegan, per fase, dan per tingkat kualitas. Untuk mengukur bagian lain, ganti tingkat lewat tombol di panel, mainkan sampai cukup lama, lalu tekan **Salin hasil**.

## Kontrol

| Masukan | Guna |
|---|---|
| 1–4, panah atas dan bawah, Enter, atau klik | Memilih serangan |
| Panah kiri dan kanan, Enter, atau klik penanda | Memilih sasaran |
| Klik kiri atau Spasi saat naga menyerang | Tangkis, saat cincin yang mengecil bertemu cincin tetap |
| Klik kanan atau Q saat naga menyerang | Hindar |
| Klik kanan atau Esc | Batal |
| P, Esc, atau tombol jeda | Jeda |
| Spasi atau klik saat cerita | Maju satu adegan |

## Perintah

| Perintah | Guna |
|---|---|
| `npm run periksa` | ESLint, Vitest, simulasi 9.000 pertarungan, dan build |
| `npm run uji:tampilan` | Uji Playwright: alur penuh, gerak, audio, tombol, gagal muat |
| `npm run simulasi` | Simulasi keseimbangan pada mesin asli |
| `npm run model` | Menyiapkan ulang `public/model/` dari `aset/model-asli/` |

Penjelasan susunan kode ada di [DOCUMENTATION.md](DOCUMENTATION.md), hasil uji di [docs/KEMAJUAN.md](docs/KEMAJUAN.md), dan rancangan lengkap di [docs/RENCANA.md](docs/RENCANA.md).

## Lisensi

Kode berlisensi [MIT](LICENSE). Aset lain dan atribusinya ada di [KREDIT.md](KREDIT.md).
