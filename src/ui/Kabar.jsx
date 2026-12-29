import { useEffect } from 'react';
import { ubah, useGudang } from '../gudang.js';

/** Pemberitahuan singkat di atas layar, hilang sendiri. */
export function Kabar() {
  const kabar = useGudang((s) => s.kabar);
  useEffect(() => {
    if (!kabar) return undefined;
    const i = setTimeout(() => ubah({ kabar: null }), 5000);
    return () => clearTimeout(i);
  }, [kabar]);
  return kabar ? <div className="kabar" role="status">{kabar}</div> : null;
}
