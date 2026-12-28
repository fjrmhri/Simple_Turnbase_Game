/** Lempeng perisai segi enam. */
export const TATA_ZABX = [[1.24, 2.08], [2.28, 1.86], [1.36, 1.38], [2.32, 1.24]].map(([x, y]) => ({ x, y, putar: [0, -0.4, 0], z: [0.1, 0.16] }));
export function TombolZabx({ nomor, nama, biaya, alasan }) {
  return <><span className="atas"><kbd>{nomor}</kbd>{(alasan ?? biaya) && <small>{alasan ?? biaya}</small>}</span><span>{nama}</span></>;
}
