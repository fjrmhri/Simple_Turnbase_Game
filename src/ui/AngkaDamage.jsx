import { useEffect, useRef } from 'react';
import { daftarkan } from '../adegan/panggung.js';
import { angka } from './angka.js';

export function AngkaDamage() {
  const el = useRef(null);
  useEffect(() => {
    angka.pasang(el.current);
    return daftarkan(() => angka.langkah(window.innerWidth, window.innerHeight), 42);
  }, []);
  return <div ref={el} className="angka-wadah" aria-hidden="true" />;
}
