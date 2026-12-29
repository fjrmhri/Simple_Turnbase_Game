/** Bilah pedang yang menyebar dari gagang. */
export function TombolAruna({ nomor, nama, biaya, alasan }) {
  return <><kbd>{nomor}</kbd><span>{nama}</span><small>{alasan ?? biaya}</small></>;
}
