# Purwarupa acuan

Purwarupa Three.js di balik semua gambar konsep dan `cutscene-acuan.mp4`. Gunanya untuk melihat bentuk, warna, dan gerak dari detik atau sudut mana pun. Jangan mengimpornya dari `src/`: susunannya belum hemat dan tidak mengikuti arsitektur rencana.

Butuh `npm ci` di akar repo dan Chrome (`CHROME_PATH`, bawaan `/usr/bin/google-chrome`). Hasil rakitan masuk ke `hasil/` dan tidak ikut disimpan di git. Jalankan `rakit` lagi setelah mengubah berkas di folder ini.

```bash
npm run acuan rakit
npm run acuan cerita keluar.jpg 3 6.8                               # adegan 3, detik 6,8
npm run acuan cerita keluar.jpg 5 4 1600 "6,3,9,0,1.5,0,40"          # kamera bebas: posisi x,y,z, titik pandang x,y,z, FOV
npm run acuan giliran keluar.png meer 1920 1200
npm run acuan foto keluar.png "shot=utama&ui=tempur&fase=2"          # arena fase 2
npm run acuan foto keluar.png "shot=tangkis&ui=tangkis"              # tangkisan
npm run acuan tepi                                                   # jarak tombol ke tepi, 80 kombinasi
npm run acuan klik                                                   # ketepatan klik, 48 kali
```

| Berkas | Isi |
|---|---|
| `adegan-konsep.js` | Naga (`loft`, `tab`, `bidang`, `kaki`, `TB`, `RIG`), adegan, kamera, efek |
| `alam.js` | Rumah, pohon, sungai, gunung, candi, bendera, penyeras warna |
| `raga.js` | Tangan, senjata, IK, rambut, wajah, pakaian warga |
| `ui-konsep.js`, `ui-konsep.css` | Tombol melayang, HUD, layar judul dan hasil |
