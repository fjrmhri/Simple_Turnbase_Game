import { audio } from '../audio/pemutar.js';

/** Tombol menu berbentuk bilah; dipakai semua layar di luar pertarungan. */
export function Tombol({ children, utama = false, onClick, batal = false, ...lain }) {
  return (
    <button
      type="button"
      className={`bilah-menu${utama ? ' utama' : ''}`}
      onPointerEnter={(e) => { audio.bunyikan('ui-sorot'); e.currentTarget.focus({ preventScroll: true }); }}
      onClick={(e) => { audio.bunyikan(batal ? 'ui-batal' : 'ui-pilih'); onClick?.(e); }}
      {...lain}
    >
      {children}
    </button>
  );
}

/** Panah atas dan bawah memindahkan fokus antar kendali di dalam satu menu. */
export function panahMenu(e) {
  const maju = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  const sasaran = e.target;
  if (!maju) return;
  if (sasaran.type === 'range' || sasaran.getAttribute('role') === 'radio') { if (sasaran.type === 'range') return; }
  const daftar = [...e.currentTarget.querySelectorAll('button:not([disabled]), input, a[href]')].filter((x) => x.tabIndex >= 0 && x.offsetParent !== null);
  const i = daftar.indexOf(document.activeElement);
  daftar[(i + maju + daftar.length) % daftar.length]?.focus();
  e.preventDefault();
}
