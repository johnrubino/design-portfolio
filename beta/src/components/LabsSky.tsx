import { useEffect, useState } from 'react';
import GradientASCII from './GradientASCII';

const HOLD_MS = 3600;   // the reveal takes 2.4s; let it glow a moment, then settle (3s, in pages.css)

/** The Labs backdrop: React Bits' GradientASCII filling the sheet, behind the title, intro and
 *  the frosted cards, in a spectrum of the site's line colours (plus a teal). Each time Labs
 *  opens it reveals at full strength, then settles to a faint, slow drift that stays.
 *  With reduced motion it starts settled and still. */
export function LabsSky() {
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setCalm(true); return; }
    const settle = setTimeout(() => setCalm(true), HOLD_MS);
    return () => clearTimeout(settle);
  }, []);

  return (
    <div className={calm ? 'labs-sky calm' : 'labs-sky'} aria-hidden="true">
      <GradientASCII lightMode shape="pinch" scale={2.5} softness={1} clickEffect="none" speed={calm ? 0.35 : 1}
        colors={['#F2EFE8', '#3CC8B4', '#5B8CFF', '#B57BFF', '#FF6B4A', '#E8A317']}
        fontFamily="'Google Sans', ui-monospace, monospace" cellSize={18} glow={0.15} grain={0.05} />
    </div>
  );
}
