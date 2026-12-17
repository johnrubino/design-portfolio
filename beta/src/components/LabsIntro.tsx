import { useEffect, useLayoutEffect, useState } from 'react';
import GradientASCII from './GradientASCII';

const HOLD_MS = 2900;   // GradientASCII's own intro takes 2.4s; hold a beat, then lift away
const FADE_MS = 700;

/** Full-screen ASCII intro that plays when Labs opens, then fades to reveal the page.
 *  Mounted only after hydration (so the prerendered page never ships a cover), skipped
 *  for reduced motion and for deep links into the Navori story. Click, scroll or any key skips it. */
export function LabsIntro() {
  const [phase, setPhase] = useState<'off' | 'on' | 'out'>('off');

  useLayoutEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || location.hash.startsWith('#navori')) return;
    setPhase('on');
  }, []);

  useEffect(() => {
    if (phase === 'on') {
      const skip = () => setPhase('out');
      const timer = setTimeout(skip, HOLD_MS);
      window.addEventListener('keydown', skip);
      window.addEventListener('wheel', skip, { passive: true });
      window.addEventListener('touchmove', skip, { passive: true });
      return () => {
        clearTimeout(timer);
        window.removeEventListener('keydown', skip);
        window.removeEventListener('wheel', skip);
        window.removeEventListener('touchmove', skip);
      };
    }
    if (phase === 'out') {
      const timer = setTimeout(() => setPhase('off'), FADE_MS);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  if (phase === 'off') return null;
  return (
    <div className={phase === 'out' ? 'labs-intro out' : 'labs-intro'} aria-hidden="true"
      onPointerDown={() => setPhase('out')}>
      <GradientASCII lightMode shape="pinch" scale={2} clickEffect="none"
        colors={['#F2EFE8', '#D4C09A', '#E8A317', '#FF6B4A']}
        fontFamily="'Google Sans', ui-monospace, monospace" cellSize={18} glow={0.15} grain={0.05} />
    </div>
  );
}
