/** Berkas sinar yang memancar dari tangan. */
export const TATA_KHADE = [0.36, 0.11, -0.1, -0.31].map((t) => ({ x: Math.cos(t) * 1.62 + 0.06, y: 1.82 + Math.sin(t) * 1.62 * 0.92, putar: [0, -0.36, t * 0.75], z: [0.1, 0.16] }));
export function TombolKhade({ nomor, nama, biaya, alasan }) {
  return <><kbd>{nomor}</kbd><span>{nama}</span><small>{alasan ?? biaya}</small></>;
}
