import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { href, ROUTES, type RouteId } from '../routes';

/**
 * The site's navigation as a stack of paper (John's idea). The current page is
 * the front sheet; the other pages lie behind it. Hover (or tap) the front
 * sheet's top-right corner and it folds back, showing the corners of the pages
 * underneath, each one a link.
 *
 * Geometry: the fold opens in an F × F box at the top-right corner. Its line
 * runs from the box's top-left to bottom-right (x − y = 0). Each page beneath
 * shows as a strip parallel to the fold, from the page just under the front
 * sheet (nearest the fold) to the deepest one (the corner tip).
 */
const EDGES = [0, 0.17, 0.34, 0.51, 1]; // where each strip starts and ends, as a share of F along x − y

export function PaperStack({ route, children }: { route: RouteId; children: ReactNode }) {
  const pages = ROUTES.filter((r) => r.id !== route);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Tapped open (touch, or the keyboard): close on Escape or a tap elsewhere.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => { if (!root.current?.querySelector('.leaves')?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);

  return (
    <div className={`paper${open ? ' open' : ''}`} ref={root}>
      <button
        type="button" className="corner" aria-expanded={open} aria-controls="leaves" aria-label="Show the other pages"
        onClick={() => setOpen((o) => !o)}
      />

      <nav className="leaves" id="leaves" aria-label="Site">
        {pages.map((p, i) => {
          const a = EDGES[i], b = EDGES[i + 1];
          // Label position: the middle of the strip. The deepest page fills the corner tip,
          // so its label sits on the fold side of the tip, clear of the corner button.
          const tip = i === pages.length - 1;
          const m = (a + (tip ? a + 0.29 : b)) / 2;
          const [x, y] = [(m + 1) / 2, (1 - m) / 2];
          const style = {
            '--a': `${a * 100}%`, '--b': `${b * 100}%`,
            '--lx': `${x * 100}%`, '--ly': `${y * 100}%`,
            // Gradient stop at this strip's inner edge (where the page above casts its shadow).
            '--sh': `${((a + 1) / 2) * 100}%`,
            '--d': i,
          } as CSSProperties;
          return (
            <a key={p.id} className="leaf" href={href(p.id)} style={style}>
              <span className="leaf-t">{p.label}</span>
            </a>
          );
        })}
      </nav>

      <div className="sheet-shell">
        <div className="sheet">{children}</div>
        <div className="flap-shell" aria-hidden="true"><div className="flap" /></div>
      </div>
    </div>
  );
}
