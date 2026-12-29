import { dunia, pakaiSet } from '../adegan/dunia.js';
import { daftarkan } from '../adegan/panggung.js';
import { jam } from '../adegan/putaran.js';
import { sutradara } from '../adegan/kamera/sutradara.js';
import { ubah } from '../gudang.js';

/** Layar judul: koto dan gunung dirender langsung dengan parallax penuh. */
const KAMERA = [-0.9, 5.5, 21.5, 0.2, 6.1, -16, 42];
let aktif = false;
export const judul = {
  pasang() {
    aktif = true;
    jam.sumber = null;
    pakaiSet({ set: 'koto', susunan: 'utama', keadaan: 'siang', palet: 'siang', cahaya: { tanah: '#6b7a64', arah: [-9, 12, 9] }, pasca: { terang: -0.035, kontras: 0.07, jenuh: -0.12 } });
    for (const o of [...Object.values(dunia.tokoh), ...dunia.warga]) o.akar.visible = false;
    if (dunia.naga) dunia.naga.akar.visible = false;
    sutradara.lebar = false;
    sutradara.pengikut = null;
    sutradara.condong.set(0, 0, 0);
    sutradara.guncang.v = 0;
    sutradara.parallax.s.kuat = 1;
    dunia.cahayaMulut = 0;
    ubah({ teks: null, bilah: false });
    perbarui();
  },
  lepas() { aktif = false; },
};
function perbarui() {
  const t = jam.lingkungan;
  const [x, y, z, a, b, c, f] = KAMERA;
  sutradara.tulis([x + 0.35 * Math.sin(t * 0.09), y + 0.18 * Math.sin(t * 0.07 + 1), z, a + 0.2 * Math.sin(t * 0.08), b, c, f]);
  dunia.waktuAdegan = t;
}
daftarkan(() => { if (aktif) perbarui(); }, 0);
