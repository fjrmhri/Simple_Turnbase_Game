import { expect, test } from 'vitest';
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, TorusKnotGeometry } from 'three';
import { rapatkan } from '../src/adegan/rapat.js';

// isi tiap sudut segitiga sesuai urutan gambarnya; harus sama persis sebelum dan sesudah
const bentang = (g) => {
  const n = g.index ? g.index.count : g.attributes.position.count;
  return Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, Array.from({ length: n }, (_, i) => { const j = g.index ? g.index.getX(i) : i; return Array.from({ length: a.itemSize }, (_x, d) => a.getComponent(j, d) + 0); })]));
};
test('titik kembar disatukan tanpa mengubah satu segitiga pun', () => {
  const g = new TorusKnotGeometry(1, 0.3, 40, 8).toNonIndexed();
  const awal = bentang(g);
  const n = g.attributes.position.count;
  rapatkan(g);
  expect(g.attributes.position.count).toBeLessThan(n * 0.3);
  expect(bentang(g)).toEqual(awal);
});
test('titik yang berbeda pada satu atribut saja tidak disatukan', () => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute('color', new Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5, 1, 1, 1, 1, 1, 1], 3));
  rapatkan(g);
  expect(g.attributes.position.count).toBe(4);
  expect(Array.from(g.index.array)).toEqual([0, 1, 2, 3, 1, 2]);
});
test('bentuk dengan normal bidang tetap sama', () => {
  const g = new IcosahedronGeometry(1, 2); // normal bidang: hampir semua titik berbeda
  g.computeVertexNormals();
  const n = g.attributes.position.count;
  const awal = bentang(g);
  rapatkan(g);
  expect(g.attributes.position.count).toBeLessThanOrEqual(n);
  expect(bentang(g)).toEqual(awal);
});
