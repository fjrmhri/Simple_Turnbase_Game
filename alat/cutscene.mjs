// Memotret 24 saat cutscene (3 per adegan) pada detik yang sama dengan docs/acuan/gambar/cutscene, ke hasil-uji/cutscene/.
// Pakai: node alat/cutscene.mjs [adegan awal] [adegan akhir]
import { mkdirSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [dari = 1, sampai = 8] = process.argv.slice(2).map(Number);
const keluar = 'hasil-uji/cutscene';
mkdirSync(keluar, { recursive: true });
const a = readdirSync('docs/acuan/gambar/cutscene').sort().flatMap((n) => {
  const [, adegan, detik] = n.match(/adegan-(\d)-detik-([\d_]+)/);
  return +adegan < dari || +adegan > sampai ? [] : [`${keluar}/${n.replace('.jpg', '.png')}`, `adegan=${adegan}&bingkai=${detik.replace('_', '.')}`];
});
process.exitCode = spawnSync('node', ['alat/potret.mjs', '--ukuran', '1280x720', ...a], { stdio: 'inherit' }).status ?? 1;
