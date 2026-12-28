// Memotret gim pada satu saat. Pakai: node alat/potret.mjs <keluar.png> "<kueri>" [lebar] [tinggi] [skala]
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const PORT = process.env.PORT_UJI || 5199;
const alamat = `http://127.0.0.1:${PORT}/`;
export const BENDERA = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function hidup() { try { return (await fetch(alamat)).ok; } catch { return false; } }
export async function pastikanServer() {
  if (await hidup()) return null;
  const s = spawn('npx', ['vite', '--port', PORT, '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 60; i += 1) { if (await hidup()) return s; await new Promise((r) => setTimeout(r, 250)); }
  throw new Error('server vite tidak menyala');
}
export const bukaBrowser = () => chromium.launch({ executablePath: CHROME, args: BENDERA });

const daftar = [];
const a = process.argv.slice(2);
if (a[0] === '--banyak') for (let i = 1; i < a.length; i += 2) daftar.push([a[i], a[i + 1], 1280, 800, 1]);
else if (a.length) daftar.push([a[0], a[1] ?? '', +(a[2] ?? 1280), +(a[3] ?? 800), +(a[4] ?? 1)]);
if (daftar.length) {
  await pastikanServer();
  const b = await bukaBrowser();
  for (const [keluar, kueri, w, h, s] of daftar) {
    const mulai = Date.now();
    const g = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
    g.on('pageerror', (e) => { console.log('GALAT', String(e).slice(0, 1500)); process.exitCode = 1; });
    g.on('console', (m) => { if (['error', 'warning', 'timeEnd'].includes(m.type())) console.log(m.type(), m.text().slice(0, 1800)); });
    await g.goto(`${alamat}?${kueri}`);
    try { await g.waitForFunction('window.SIAP===1', null, { timeout: 300000 }); await g.waitForTimeout(150); await g.screenshot({ path: keluar, timeout: 240000 }); } catch (e) { console.log(String(e).slice(0, 300)); process.exitCode = 1; }
    console.log(keluar, `${((Date.now() - mulai) / 1000).toFixed(1)} dtk`, await g.evaluate('window.INFO||""'));
    await g.close();
  }
  await b.close();
}
