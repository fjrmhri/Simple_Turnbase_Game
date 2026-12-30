# Skrip musik dan bunyi

Hanya diperlukan bila musik atau bunyi ingin diubah. Hasil jadinya sudah ada di `public/audio/`.

Butuh Python 3 dengan `numpy` dan `scipy`, serta `ffmpeg`. Skrip mencari sampel di folder `vsco/` dan `vcsl/` yang sejajar dengan folder skrip, jadi salin dulu keluar dari repo:

```bash
mkdir -p ~/suara && cp -r docs/acuan/audio ~/suara/skrip && cd ~/suara
git clone --depth 1 https://github.com/sgossner/VSCO-2-CE vsco
git clone --depth 1 https://github.com/sgossner/VCSL vcsl
cd skrip
python3 tarung.py && python3 tarung_campur.py    # tiga lapisan pertarungan
python3 pembuka.py && python3 pembuka_campur.py  # musik cutscene
python3 lain.py                                  # judul, menang, kalah
python3 efek.py                                  # efek dan suasana
python3 gabung.py                                # campuran video acuan, contoh tiga fase
mkdir -p ../audio && python3 ekspor.py ../audio && python3 uji_audio.py ../audio
```

| Berkas | Isi |
|---|---|
| `tema.py` | Melodi dan akor |
| `tarung_campur.py`, `pembuka_campur.py` | Keras tiap instrumen (tabel `TG`, dalam dB) |
| `efek.py` | Bunyi pertarungan; keras tiap bunyi pada tabel `KERAS` |
| `gabung.py` | Waktu setiap bunyi di cutscene |

Kedua pustaka sampel berlisensi CC0. Unduhan sampel lebih dari 1 GB.
