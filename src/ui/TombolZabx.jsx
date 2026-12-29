/** Lempeng perisai segi enam. */
export function TombolZabx({ nomor, nama, biaya, alasan }) {
  return <><span className="atas"><kbd>{nomor}</kbd>{(alasan ?? biaya) && <small>{alasan ?? biaya}</small>}</span><span>{nama}</span></>;
}
