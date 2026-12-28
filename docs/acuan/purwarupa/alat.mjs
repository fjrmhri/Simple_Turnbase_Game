// Merakit dan memotret purwarupa acuan. Pemakaian ada di BACA.md
import { cp, mkdir, writeFile, access } from 'node:fs/promises';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { chromium } from 'playwright';

const SINI = dirname(fileURLToPath(import.meta.url)), AKAR = join(SINI, '../../..'), HASIL = join(SINI, 'hasil');
const FASE = [0, 4, 4, 4, 1, 5, 5, 1, 1], TOKOH = ['aruna', 'meer', 'khade', 'zabx'];
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const FON = { 'barlow-condensed': ['500-normal', '600-italic', '600-normal', '700-normal'], 'grenze-gotisch': ['500-normal', '700-normal'] };
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

async function rakit() {
  await build({ root: SINI, configFile: false, logLevel: 'error', build: { outDir: HASIL, emptyOutDir: true, lib: { entry: join(SINI, 'adegan-konsep.js'), formats: ['es'], fileName: () => 'a.js' } } });
  await mkdir(join(HASIL, 'f'), { recursive: true });
  for (const n of ['index.html', 'ui-konsep.js', 'ui-konsep.css']) await cp(join(SINI, n), join(HASIL, n));
  for (const n of ['Knight', 'Mage', 'Rogue', 'Rogue_Hooded', 'Barbarian']) await cp(join(AKAR, 'aset/model-asli', n + '.glb'), join(HASIL, n + '.glb'));
  for (const [k, v] of Object.entries(FON)) for (const g of v) await cp(join(AKAR, `node_modules/@fontsource/${k}/files/${k}-latin-${g}.woff2`), join(HASIL, `f/${k}-latin-${g}.woff2`));
}
const layani = () => new Promise(jadi => {
  const s = createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
    try { const d = await readFile(join(HASIL, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': JENIS[extname(p)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); }
  }).listen(0, '127.0.0.1', () => jadi(s));
});
async function buka(b, s, kueri, w, h) {
  const g = await b.newPage({ viewport: { width: w, height: h } });
  g.on('pageerror', e => { console.log('galat', String(e).slice(0, 400)); process.exitCode = 1; });
  await g.goto(`http://127.0.0.1:${s.address().port}/index.html?${kueri}`);
  await g.waitForFunction('window.SIAP===1', null, { timeout: 240000 });
  return g;
}
async function cerita(b, s, keluar, n, detik, w = 1280, kam = null) {
  const g = await buka(b, s, `shot=cerita&n=${n}&fase=${FASE[n]}`, w, Math.round(w * 548 / 1280));
  const d = await g.evaluate(([t, k]) => { if (k) window.KAM = k; for (let q = 0; q < t - 1 / 30; q += 1 / 30) LANGKAH(q, false); LANGKAH(t); return KANVAS(); }, [detik, kam]);
  await writeFile(keluar, Buffer.from(d.split(',')[1], 'base64')); await g.close(); console.log(keluar);
}
async function foto(b, s, keluar, kueri, w = 1600, h = 1000) {
  const g = await buka(b, s, kueri, w, h); await g.waitForTimeout(400); await g.screenshot({ path: keluar, timeout: 120000 }); await g.close(); console.log(keluar);
}
async function tepi(b, s) {
  let kecil = Infinity, n = 0;
  for (const [w, h] of [[1366, 768], [1600, 1000], [1920, 1080], [1920, 1200]]) for (const tk of TOKOH) for (const [mx, my] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const g = await buka(b, s, `shot=pov&ui=pov&tk=${tk}&mx=${mx}&my=${my}`, w, h); await g.waitForTimeout(250);
    const v = await g.evaluate(() => Math.min(...[...document.querySelectorAll('#css3d .p')].map(e => { const r = e.getBoundingClientRect(); return Math.min(r.left, r.top, innerWidth - r.right, innerHeight - r.bottom); })));
    kecil = Math.min(kecil, v); n++; await g.close();
  }
  console.log(`jarak tombol terkecil ${kecil.toFixed(1)} px dari ${n} kombinasi`); if (kecil < 24) process.exitCode = 1;
}
async function klik(b, s) {
  let ok = 0, n = 0;
  for (const tk of TOKOH) for (const m of [0, -1, 1]) {
    const g = await buka(b, s, `shot=pov&ui=pov&tk=${tk}&mx=${m}&my=${m}`, 1920, 1200); await g.waitForTimeout(250);
    const c = await g.evaluate(() => { window.LOG = []; return [...document.querySelectorAll('button.p')].map(e => { const k = e.querySelector('kbd'), r = k.getBoundingClientRect(); e.addEventListener('click', () => LOG.push(+k.innerText)); return [+k.innerText, r.x + r.width / 2, r.y + r.height / 2]; }); });
    for (const [no, x, y] of c) { await g.evaluate(() => { LOG.length = 0; }); await g.mouse.click(x, y); n++; ok += await g.evaluate(q => LOG.length === 1 && LOG[0] === q, no) ? 1 : 0; }
    await g.close();
  }
  console.log(`klik benar ${ok} dari ${n}`); if (ok !== n) process.exitCode = 1;
}
const [perintah, ...a] = process.argv.slice(2);
if (!['rakit', 'cerita', 'giliran', 'foto', 'tepi', 'klik'].includes(perintah)) { console.log('Perintah: rakit | cerita <keluar.jpg> <adegan 1-8> <detik> [lebar] [x,y,z,tx,ty,tz,fov] | giliran <keluar.png> <tokoh> [lebar] [tinggi] | foto <keluar.png> "<kueri>" [lebar] [tinggi] | tepi | klik'); process.exit(1); }
if (perintah === 'rakit' || !(await access(join(HASIL, 'a.js')).then(() => true, () => false))) await rakit();
if (perintah !== 'rakit') {
  const s = await layani(), b = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    if (perintah === 'cerita') await cerita(b, s, a[0], +a[1], +a[2], a[3] ? +a[3] : undefined, a[4]?.split(',').map(Number));
    if (perintah === 'giliran') await foto(b, s, a[0], `shot=pov&ui=pov&tk=${a[1]}`, a[2] ? +a[2] : undefined, a[3] ? +a[3] : undefined);
    if (perintah === 'foto') await foto(b, s, a[0], a[1], a[2] ? +a[2] : undefined, a[3] ? +a[3] : undefined);
    if (perintah === 'tepi') await tepi(b, s);
    if (perintah === 'klik') await klik(b, s);
  } finally { await b.close(); s.close(); }
}
