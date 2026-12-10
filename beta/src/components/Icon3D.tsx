import boyBase from '../assets/3d/boy-base.webp';
import fileNav from '../assets/3d/file-nav.webp';
import fileFowa from '../assets/3d/file-text-fowa.webp';
import labLabs from '../assets/3d/lab-labs.webp';
import mapPinNav from '../assets/3d/map-pin-nav.webp';
import notebookWrite from '../assets/3d/notebook-write.webp';
import type { IconId, LineId } from '../content/lines';

/**
 * 3D icons from 3dicons by Vijay Verma (https://3dicons.co, CC0 1.0), "Color"
 * style (multi-colour), dynamic angle. Built by
 * design/v5/assets/3d-icons/icons3d.py. Arrows stay as line glyphs.
 */
const SRC = {
  case: fileFowa,
  lab: labLabs,
  essay: notebookWrite,
  about: boyBase,
  home: mapPinNav,
  resume: fileNav,
} as Record<string, string>;

export type Icon3DId = 'case' | 'lab' | 'essay' | 'about' | 'home' | 'resume';

export function icon3dSrc(id: Icon3DId): string {
  return SRC[id];
}

/** Decorative 3D icon: always hidden from screen readers. */
export function Icon3D({ id, size, className = '' }: { id: Icon3DId; line?: LineId; size: number; className?: string }) {
  return (
    <img
      className={`i3 ${className}`.trim()}
      src={icon3dSrc(id)}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
    />
  );
}

export type { IconId };
