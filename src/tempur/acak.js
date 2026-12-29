// Pengacak mulberry32. Keadaannya satu bilangan supaya bisa disalin dan dipulihkan.
export function langkahAcak(keadaan) {
  const s = (keadaan + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

export function buatAcak(seed) {
  let keadaan = seed | 0;
  return () => {
    const [berikut, nilai] = langkahAcak(keadaan);
    keadaan = berikut;
    return nilai;
  };
}
