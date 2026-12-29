// Tirai gelap dan tepi merah diubah langsung pada elemen, tanpa melewati React, karena berubah setiap frame.
const elemen = (id) => document.getElementById(id);
let hitam = null;
let merah = null;
export const tirai = {
  gelap(k) { hitam ??= elemen('tirai'); if (hitam) hitam.style.opacity = String(Math.min(1, Math.max(0, k))); },
  merah(k) { merah ??= elemen('tepi-merah'); if (merah) merah.style.opacity = String(Math.min(1, Math.max(0, k))); },
};
