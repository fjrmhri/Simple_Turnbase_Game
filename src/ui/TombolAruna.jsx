/** Bilah pedang yang menyebar dari bahu. */
export const TATA_ARUNA = [0, 1, 2, 3].map((i) => ({ x: [1.78, 1.64, 1.62, 1.55][i], y: [2.15, 1.8, 1.52, 1.265][i], putar: [0, -0.42, [0.15, 0.03, -0.09, -0.21][i]], z: [0.15, 0.2] }));
export function TombolAruna({ nomor, nama, biaya, alasan }) {
  return <><kbd>{nomor}</kbd><span>{nama}</span><small>{alasan ?? biaya}</small></>;
}
