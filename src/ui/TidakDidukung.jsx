import { useEffect, useState } from 'react';

const LEBAR_MIN = 1024;
let webgl = null;
function adaWebgl2() {
  if (webgl === null) { try { const c = document.createElement('canvas').getContext('webgl2'); webgl = !!c; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { webgl = false; } }
  return webgl;
}
export function periksaDukungan() {
  if (!adaWebgl2()) return 'Browser ini tidak menyediakan WebGL 2, yang dibutuhkan untuk menggambar gim.';
  if (window.innerWidth < LEBAR_MIN) return `Lebar jendela ini ${window.innerWidth} piksel, sedangkan gim membutuhkan paling sedikit ${LEBAR_MIN} piksel.`;
  if (!window.matchMedia('(any-pointer: fine)').matches) return 'Gim ini dimainkan dengan mouse dan keyboard, dan tidak ada mouse yang terdeteksi.';
  return null;
}
export function useDukungan() {
  const [sebab, setSebab] = useState(periksaDukungan);
  useEffect(() => { const f = () => setSebab(periksaDukungan()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return sebab;
}
export function TidakDidukung({ sebab }) {
  return <div className="layar tidak-didukung" role="alert"><h1>Kampar Clash</h1><p>{sebab}</p></div>;
}
