/** Berkas sinar yang memancar dari pelita. */
export function TombolKhade({ nomor, nama, biaya, alasan }) {
  return <><kbd>{nomor}</kbd><span>{nama}</span><small>{alasan ?? biaya}</small></>;
}
