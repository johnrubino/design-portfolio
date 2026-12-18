import { useEffect, useState } from 'react';
import GradientASCII from './GradientASCII';

const WAVE_MS = 7500;   // keep in step with the labs-wave animation in pages.css

/** The Labs arrival: React Bits' GradientASCII as a wave across the sheet, behind the title,
 *  intro and cards, in a spectrum of the site's line colours (plus a teal). Each time Labs opens
 *  it flows up from the bottom to the top, then sinks slowly back down and fades out, and stops.
 *  Left out for reduced motion. */
export function LabsSky() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setOn(false); return; }
    const done = setTimeout(() => setOn(false), WAVE_MS);
    return () => clearTimeout(done);
  }, []);

  if (!on) return null;
  return (
    <div className="labs-sky" aria-hidden="true">
      <GradientASCII className="labs-wave" lightMode shape="pinch" scale={2.5} softness={1} clickEffect="none"
        colors={['#F2EFE8', '#3CC8B4', '#5B8CFF', '#B57BFF', '#FF6B4A', '#E8A317']}
        fontFamily="'Google Sans', ui-monospace, monospace" cellSize={18} glow={0.15} grain={0.05} />
    </div>
  );
}
