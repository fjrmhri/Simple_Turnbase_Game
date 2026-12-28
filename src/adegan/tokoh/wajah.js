import * as T from 'three';
import { W } from '../alam/dasar.js';

const POLOS = { aN: [1, 0] };
const KULIT = { aN: [0, 0.22] };
const { lerp } = T.MathUtils;
const SUMBU_Z = new T.Vector3(0, 0, 1);
const _q = new T.Quaternion();

/** Mencari letak mata dari warna vertex kepala, lalu memasang kelopak, bulu mata, kilau, alis, dan mulut. */
export function pasangWajah(perakit, { posisi, warna, bagian }, { alis = '#2a1c18', janggut = false, lentik = false, kulit: kulitTetap = null }) {
  const { R, tulangAnak, ikatKe, bobot } = perakit;
  const mata = { l: [], r: [] };
  const kulit = new T.Color(0, 0, 0);
  const c = new T.Color();
  let n = 0;
  for (let i = 0; i < posisi.count; i += 1) {
    if (bagian.getX(i) !== 0) continue;
    const [x, y, z] = [posisi.getX(i), posisi.getY(i), posisi.getZ(i)];
    if (z < 0.2 || y > 1.95 || y < 1.35) continue;
    c.setRGB(warna.getX(i), warna.getY(i), warna.getZ(i)).convertLinearToSRGB();
    const [r, g, b] = [c.r * 255, c.g * 255, c.b * 255];
    const l = r * 0.3 + g * 0.59 + b * 0.11;
    if (l < 48 && g > r + 4 && Math.abs(x) > 0.07 && Math.abs(x) < 0.36) mata[x > 0 ? 'l' : 'r'].push([x, y, z]);
    else if (l > 150 && r > b + 25) { kulit.r += c.r; kulit.g += c.g; kulit.b += c.b; n += 1; }
  }
  if (!n || !mata.l.length || !mata.r.length) return null;
  kulit.multiplyScalar(1 / n).convertSRGBToLinear();
  if (kulitTetap) kulit.set(kulitTetap);
  const isi = [];
  for (const s of ['l', 'r']) {
    const a = mata[s];
    const q = s === 'l' ? 1 : -1;
    const mn = [0, 1, 2].map((j) => Math.min(...a.map((v) => v[j])));
    const mx = [0, 1, 2].map((j) => Math.max(...a.map((v) => v[j])));
    const cx = (mn[0] + mx[0]) / 2;
    const cy = (mn[1] + mx[1]) / 2;
    const cz = mx[2];
    const rx = Math.max(0.05, (mx[0] - mn[0]) / 2);
    const ry = Math.max(0.07, (mx[1] - mn[1]) / 2);
    const m = (p, ry0 = 0) => new T.Matrix4().makeRotationY(ry0).setPosition(...p);

    const kelopak = tulangAnak(`kelopak${s}`, 'head', ikatKe('head', m([cx, cy + ry * 1.16, cz - 0.012], q * 0.32)));
    const g = new T.SphereGeometry(1, 14, 8, 0, 6.2832, 0, 1.5708);
    g.rotateX(Math.PI / 2);
    g.scale(rx * 1.42, ry * 1.18, 0.045);
    g.translate(0, -ry * 1.16, 0);
    g.computeBoundingBox();
    const dasar = g.boundingBox.min.y * 0.96;
    R.tambah(g, { matriks: kelopak.ikat, bobot: bobot(kelopak), warna: kulit, isi: KULIT });

    const bulu = tulangAnak(`bulu${s}`, 'head', ikatKe('head', m([cx, cy + ry * 1.16, cz - 0.012], q * 0.32)));
    const b = new T.TorusGeometry(rx * 1.12, lentik ? 0.0125 : 0.0095, 5, 12, 2.5);
    b.rotateZ(Math.PI + 0.32);
    b.scale(1, 0.42, 1);
    b.translate(0, 0, 0.036);
    R.tambah(b, { matriks: bulu.ikat, bobot: bobot(bulu), warna: '#2a1512', isi: POLOS });
    if (lentik) {
      for (const k of [0, 1]) {
        const e = new T.ConeGeometry(0.014, 0.062, 4);
        e.rotateZ(-q * (1.25 + k * 0.35));
        e.translate(q * (rx * 1.16 + 0.018), -0.014 + k * 0.02, 0.03);
        R.tambah(e, { matriks: bulu.ikat, bobot: bobot(bulu), warna: '#2a1512', isi: POLOS });
      }
    }

    const kilau = tulangAnak(`kilau${s}`, 'head', ikatKe('head', m([cx, cy, cz + 0.012], q * 0.3)));
    const k1 = new T.CircleGeometry(rx * 0.36, 8);
    k1.translate(-0.018, ry * 0.42, 0);
    const k2 = new T.CircleGeometry(rx * 0.18, 8);
    k2.translate(0.022, -ry * 0.38, 0);
    for (const k of [k1, k2]) R.tambah(k, { matriks: kilau.ikat, bobot: bobot(kilau), warna: '#ffffff', isi: POLOS });

    let al = null;
    if (!janggut) {
      al = tulangAnak(`alis${s}`, 'head', ikatKe('head', m([cx, cy + ry * 2.05, cz + 0.022], q * 0.3)));
      const e = new T.BoxGeometry(rx * 3.1, lentik ? 0.03 : 0.04, 0.035, 5, 1, 1);
      const p = e.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const k = p.getX(i) / (rx * 1.55);
        p.setY(i, p.getY(i) * (1 - 0.45 * Math.abs(k)) - 0.022 * k * k);
        p.setZ(i, p.getZ(i) - 0.035 * k * k);
      }
      R.tambah(e, { matriks: al.ikat, bobot: bobot(al), warna: W(alis), datar: true, isi: KULIT });
    }
    isi.push({ kelopak: kelopak.tulang, bulu: bulu.tulang, kilau: kilau.tulang, alis: al?.tulang ?? null, dasar, q, y0: bulu.tulang.position.y, ya: al?.tulang.position.y ?? 0, qAlis: al ? al.tulang.quaternion.clone() : null });
  }
  let mulut = null;
  if (!janggut) {
    const y = (mata.l[0][1] + mata.r[0][1]) / 2 - 0.27;
    const z = Math.max(mata.l[0][2], mata.r[0][2]) + 0.035;
    const m = new T.Matrix4().makeTranslation(0, y, z);
    const senyum = tulangAnak('senyum', 'head', ikatKe('head', m));
    const s0 = new T.TorusGeometry(0.05, 0.0095, 5, 12, Math.PI * 0.8);
    s0.rotateZ(Math.PI * 1.1);
    R.tambah(s0, { matriks: senyum.ikat, bobot: bobot(senyum), warna: lentik ? '#a8443c' : '#8a3f34', isi: POLOS });
    const buka = tulangAnak('mulut', 'head', ikatKe('head', m));
    R.tambah(new T.CircleGeometry(0.045, 14), { matriks: buka.ikat, bobot: bobot(buka), warna: '#6a1f22', isi: POLOS });
    const lidah = new T.CircleGeometry(0.026, 10);
    lidah.translate(0, -0.016, 0.002);
    R.tambah(lidah, { matriks: buka.ikat, bobot: bobot(buka), warna: '#c05a55', isi: POLOS });
    mulut = { senyum: senyum.tulang, buka: buka.tulang };
  }

  const keadaan = { kedip: 1 };
  /** raut: { marah, naik, sedih, sipit, pejam, bicara, lega }, masing-masing 0..1 */
  const raut = (t, acak, e = {}) => {
    if (t > keadaan.kedip + 0.16 || t < keadaan.kedip - 6) keadaan.kedip = t + acak.antara(1.6, 4.2);
    const k = t >= keadaan.kedip ? Math.sin(Math.PI * Math.min(1, (t - keadaan.kedip) / 0.16)) : 0;
    const m = Math.min(1, Math.max(k, e.pejam ?? 0));
    for (const q of isi) {
      const s = lerp(0.24 + (e.sipit ?? 0) * 0.3 + (e.marah ?? 0) * 0.1 - (e.naik ?? 0) * 0.05, 1.03, m);
      q.kelopak.scale.y = Math.max(0.03, s);
      q.bulu.position.y = q.y0;
      q.bulu.translateY(s * q.dasar);
      q.kilau.scale.setScalar(m < 0.4 ? 1 : 0.001);
      if (q.alis) {
        q.alis.position.y = q.ya + 0.045 * (e.naik ?? 0) - 0.03 * (e.marah ?? 0) - 0.02 * m;
        q.alis.quaternion.copy(q.qAlis).multiply(_q.setFromAxisAngle(SUMBU_Z, q.q * (0.34 * (e.marah ?? 0) - 0.26 * (e.sedih ?? 0) + 0.05)));
      }
    }
    if (mulut) {
      const bicara = e.bicara ? Math.max(0, 0.45 + 0.55 * Math.sin(t * 15) * Math.sin(t * 6.3 + 1)) * e.bicara : 0;
      const b = Math.max(bicara, e.teriak ?? 0);
      mulut.buka.scale.set(b > 0.05 ? 1.05 : 0.001, b > 0.05 ? 0.25 + b * 0.95 : 0.001, 1);
      const tutup = b <= 0.05;
      const cemberut = (e.marah ?? 0) + (e.sedih ?? 0) > 0.55;
      mulut.senyum.scale.set(tutup ? 1 : 0.001, tutup ? (cemberut ? -0.45 : 0.6 + 0.35 * (e.lega ?? 0)) : 0.001, 1);
    }
  };
  return { raut, keadaan };
}
