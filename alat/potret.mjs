// Memotret gim pada satu saat (RENCANA 17.4). Halaman dipakai ulang supaya banyak gambar selesai dalam satu menit.
// node alat/potret.mjs [--ukuran 1280x800] [--skala 1] <keluar.png> "<kueri>" [<keluar.png> "<kueri>" ...]
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const PORT = process.env.PORT_UJI || 5199;
const SEJAJAR = 3;
const ABAI = /Clock|GPU stall|toNonIndexed|INVALID_OPERATION/;
export const alamat = `http://127.0.0.1:${PORT}/`;
export const BENDERA = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function hidup() { try { return (await fetch(alamat)).ok; } catch { return false; } }
export async function pastikanServer() {
  if (await hidup()) return null;
  const s = spawn('npx', ['vite', '--port', PORT, '--strictPort'], { stdio: 'ignore', detached: true, env: { ...process.env, TANPA_HMR: '1' } });
  s.unref();
  for (let i = 0; i < 60; i += 1) { if (await hidup()) return s; await new Promise((r) => setTimeout(r, 250)); }
  throw new Error('server vite tidak menyala');
}
export const bukaBrowser = (tambahan = []) => chromium.launch({ executablePath: CHROME, args: [...BENDERA, ...tambahan] });

async function potretSemua(argumen) {
  let [w, h, skala] = [1280, 800, 1];
  const a = [...argumen];
  while (a[0]?.startsWith('--')) { const [k, v] = a.splice(0, 2); if (k === '--ukuran') [w, h] = v.split('x').map(Number); if (k === '--skala') skala = +v; }
  const daftar = [];
  for (let i = 0; i < a.length; i += 2) daftar.push([a[i], a[i + 1] ?? '']);
  await pastikanServer();
  const b = await bukaBrowser();
  const pekerja = async () => {
    let g = null;
    let rusak = null;
    while (daftar.length) {
      const [keluar, kueri] = daftar.shift();
      try {
        if (!g) {
          g = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: skala });
          let gagal;
          rusak = new Promise((_, tolak) => { gagal = tolak; });
          rusak.catch(() => {});
          g.on('pageerror', (e) => { gagal(new Error(String(e.stack ?? e).slice(0, 900))); process.exitCode = 1; });
          g.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !ABAI.test(m.text())) console.log(m.type(), m.text().slice(0, 700)); });
          await g.goto(`${alamat}?${kueri}`);
          await Promise.race([rusak, g.waitForFunction('window.SIAP===1', null, { timeout: 50000 })]);
        } else await Promise.race([rusak, g.evaluate((q) => window.UJI.saat(q), kueri)]);
        await g.waitForTimeout(150);
        await g.screenshot({ path: keluar, timeout: 60000 });
      } catch (e) { console.log(keluar, String(e).slice(0, 700)); process.exitCode = 1; daftar.length = 0; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(SEJAJAR, daftar.length) }, pekerja));
  await b.close();
}
if (process.argv[1]?.endsWith('potret.mjs') && process.argv.length > 2) await potretSemua(process.argv.slice(2));
