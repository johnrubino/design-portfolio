import about from '../assets/paint/icon-about.webp';
import home from '../assets/paint/icon-home.webp';
import labs from '../assets/paint/icon-labs.webp';
import resume from '../assets/paint/icon-resume.webp';
import writing from '../assets/paint/icon-writing.webp';
import type { RouteId } from '../routes';

/**
 * Painted nav icons (solarpunk test). Drawn in code by
 * design/solarpunk/paint.py, rasterised to 96px WebP (2-3 KB each).
 */
const SRC: Record<RouteId, string> = { home, labs, about, writing, resume };

/** Decorative: hidden from screen readers, the link text names the page. */
export function PaintIcon({ id, size }: { id: RouteId; size: number }) {
  return <img className="pi" src={SRC[id]} alt="" aria-hidden="true" width={size} height={size} decoding="async" />;
}
