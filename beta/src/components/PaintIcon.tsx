import labs from '../assets/paint/icon-labs.webp';
import work from '../assets/paint/icon-work.webp';
import writing from '../assets/paint/icon-writing.webp';

/**
 * Pixel-art icons for the "Currently shipping for" cards on the home page only
 * (solarpunk test). Painted in code by design/solarpunk/paint.py, then cut to
 * a 24x24 grid and a 14-colour palette by design/solarpunk/pixelate.py, stored
 * at 4x with hard edges (lossless WebP, about 1 KB each) and shown at 48px so
 * every art pixel is 2 screen pixels. The rest of the site keeps the 3D icons.
 */
const SRC = { case: work, lab: labs, essay: writing } as const;
export type PaintIconId = keyof typeof SRC;

/** Decorative: hidden from screen readers, the card heading names the work. */
export function PaintIcon({ id, size }: { id: PaintIconId; size: number }) {
  return <img className="pi" src={SRC[id]} alt="" aria-hidden="true" width={size} height={size} loading="lazy" decoding="async" />;
}
