// Letak tangan dan arah senjata per keadaan, dalam ruang tokoh.
// p letak tangan, d arah senjata, n hadap datar, w kuat lengan, o kuat arah, g genggaman (0 terbuka, 1 menutup)
export const PEGANG = {
  aruna: {
    r: { diam: { p: [-0.54, 1.02, 0.3], d: [-0.3, -0.8, 0.52], n: [0.85, -0.45, -0.2], w: 1, o: 1, g: 1 }, jalan: { p: [-0.52, 1.05, -0.02], d: [-0.22, -0.42, -0.88], w: 0.55, o: 1, g: 1 }, siaga: { p: [-0.5, 1.22, 0.4], d: [0.22, 0.8, 0.5], w: 1, o: 1, g: 1 } },
    l: { diam: { p: [0.5, 1.04, 0.17], d: [0, 0.35, 1], w: 0.8, o: 0.7, g: 0.45 }, jalan: { w: 0, o: 0, g: 0.8 }, siaga: { p: [0.4, 1.14, 0.4], d: [0, 0.3, 1], w: 0.9, o: 0.6, g: 0.75 } },
  },
  meer: {
    r: { diam: { p: [-0.6, 1.2, 0.34], d: [-0.04, 1, 0.02], w: 1, o: 1, g: 1 }, jalan: { p: [-0.52, 1.22, 0.3], d: [0.1, 0.8, 0.55], w: 0.8, o: 1, g: 1 }, siaga: { p: [-0.58, 1.3, 0.38], d: [-0.1, 0.98, 0.12], w: 1, o: 1, g: 1 } },
    l: { diam: { p: [0.46, 1.02, 0.2], d: [0.1, 0.3, 1], w: 0.75, o: 0.6, g: 0.3 }, jalan: { w: 0, o: 0, g: 0.7 }, siaga: { p: [0.5, 1.46, 0.5], d: [0.1, 0.35, 1], n: [0, 0.3, -1], w: 1, o: 0.8, g: 0.12 } },
  },
  khade: {
    r: { diam: { p: [-0.46, 1.04, 0.18], d: [0, 0.3, 1], w: 0.75, o: 0.6, g: 0.3 }, jalan: { w: 0, o: 0, g: 0.7 }, siaga: { p: [-0.52, 1.4, 0.46], d: [-0.1, 0.3, 1], w: 1, o: 0.7, g: 0.12 } },
    l: { diam: { p: [0.5, 1.14, 0.36], d: [0, 0.12, 1], w: 0.95, o: 0.95, g: 1 }, jalan: { p: [0.5, 1.2, 0.38], d: [0, 0.15, 1], w: 0.85, o: 0.95, g: 1 }, siaga: { p: [0.5, 1.52, 0.44], d: [0, 0.12, 1], w: 1, o: 1, g: 1 } },
  },
  zabx: {
    r: { diam: { p: [-0.57, 1.38, 0.36], d: [-0.32, 0.84, -0.43], n: [0.3, 0.55, 0.85], w: 1, o: 1, g: 1 }, jalan: { p: [-0.54, 1.4, 0.32], d: [-0.28, 0.8, -0.53], n: [1, 0.1, 0], w: 0.92, o: 1, g: 1 }, siaga: { p: [-0.62, 1.52, 0.24], d: [-0.22, 0.93, -0.28], n: [1, 0.1, 0], w: 1, o: 1, g: 1 } },
    l: { diam: { p: [0.56, 1.12, 0.34], d: [-0.1, 1, 0.05], n: [0.42, 0.05, 0.9], w: 1, o: 1, g: 1 }, jalan: { p: [0.55, 1.12, 0.32], d: [-0.1, 1, 0.05], n: [0.62, 0.05, 0.78], w: 0.9, o: 1, g: 1 }, siaga: { p: [0.46, 1.2, 0.5], d: [-0.08, 1, 0.04], n: [0.12, 0.04, 1], w: 1, o: 1, g: 1 } },
  },
};
/** Kelompok klip: IK hanya aktif pada diam, jalan, dan siaga; pada klip serangan gerak bawaan dibiarkan utuh. */
export function kelompokKlip(nama, bertarung) {
  if (/^(Walking|Running)/.test(nama)) return 'jalan';
  if (/^(Idle|Unarmed_Idle)/.test(nama)) return bertarung ? 'siaga' : 'diam';
  if (/^Blocking/.test(nama)) return 'siaga';
  return null;
}
