import { useEffect, useState } from 'react';
import GradientASCII from './GradientASCII';

const HOLD_MS = 3600;   // the reveal takes 2.4s; let it glow a moment
const FADE_MS = 3000;   // keep in step with .labs-sky in pages.css

/** The Labs arrival: React Bits' GradientASCII filling the whole sheet, behind the
 *  title, intro and cards, in the site's warm line colours. It reveals each time Labs opens,
 *  then fades away and stops. Left out for reduced motion. */
export function LabsSky() {
  const [phase, setPhase] = useState<'on' | 'out' | 'off'>('on');

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setPhase('off'); return; }
    const out = setTimeout(() => setPhase('out'), HOLD_MS);
    const off = setTimeout(() => setPhase('off'), HOLD_MS + FADE_MS);
    return () => { clearTimeout(out); clearTimeout(off); };
  }, []);

  if (phase === 'off') return null;
  return (
    <div className={phase === 'out' ? 'labs-sky out' : 'labs-sky'} aria-hidden="true">
      <GradientASCII lightMode shape="pinch" scale={2.5} softness={1} clickEffect="none"
        colors={['#F2EFE8', '#D4C09A', '#E8A317', '#FF6B4A']}
        fontFamily="'Google Sans', ui-monospace, monospace" cellSize={18} glow={0.15} grain={0.05} />
    </div>
  );
}
