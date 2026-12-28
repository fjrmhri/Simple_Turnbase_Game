import * as T from 'three';

export const { lerp, clamp } = T.MathUtils;
export const halus = T.MathUtils.smoothstep;
/** Ayunan yang melunak di awal dan akhir. */
export const lunak = (x) => { const u = clamp(x, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
export const antara = (t, a, b) => lunak((t - a) / (b - a));
/** Naik lalu turun kembali di antara a dan b. */
export const denyut = (t, a, b, c = 0.4) => halus(t, a, a + c) * (1 - halus(t, b - c, b));
export const V = (x, y, z) => new T.Vector3(x, y, z);

/** Nilai pada bingkai kunci [detik, ...nilai]; kurva Hermite atau berhenti lunak di tiap kunci. */
export function kunci(K, t, mengalir = true) {
  const n = K.length;
  if (t <= K[0][0]) return K[0].slice(1);
  if (t >= K[n - 1][0]) return K[n - 1].slice(1);
  let i = 0;
  while (t > K[i + 1][0]) i += 1;
  const a = K[i];
  const b = K[i + 1];
  const u = (t - a[0]) / (b[0] - a[0]);
  if (!mengalir) { const k = lunak(u); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); }
  const p = K[Math.max(0, i - 1)];
  const q = K[Math.min(n - 1, i + 2)];
  const [u2, u3] = [u * u, u * u * u];
  return a.slice(1).map((v, j) => {
    const m1 = i ? ((b[j + 1] - p[j + 1]) / (b[0] - p[0])) * (b[0] - a[0]) : 0;
    const m2 = i < n - 2 ? ((q[j + 1] - v) / (q[0] - a[0])) * (b[0] - a[0]) : 0;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * b[j + 1] + (u3 - u2) * m2;
  });
}

/** Meletakkan naga pada lintasan terbang: arah mengikuti gerak, badan miring saat berbelok. */
export function terbangkan(naga, K, t, { skala = 1, angguk = 0 } = {}) {
  const a = V(...kunci(K, t));
  const b = V(...kunci(K, t + 0.12));
  const c = V(...kunci(K, t + 0.5));
  const d = b.clone().sub(a);
  const e = c.sub(b);
  const yaw = Math.atan2(d.x, d.z);
  let belok = Math.atan2(e.x, e.z) - yaw;
  belok = Math.atan2(Math.sin(belok), Math.cos(belok));
  naga.letakkan(a, yaw, skala, clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.8 + angguk, -0.6, 0.6), -clamp(belok * 1.1, -0.6, 0.6));
}
