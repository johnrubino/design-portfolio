import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import headshot from '../assets/headshot.webp';
import { LINE, type LineId } from '../content/lines';
import { SITE } from '../content/site';
import { href, ROUTES, type RouteId } from '../routes';
import { Icon3D, type Icon3DId } from './Icon3D';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The icon for each page in the navigation. */
const NAV_ICON: Record<RouteId, Icon3DId> = { home: 'home', labs: 'lab', about: 'about', writing: 'essay', resume: 'resume' };

/** Case studies listed under the navigation; they land on their "Every stop" rows on Home. */
const CASES: LineId[] = ['fowa', 'fpl', 'ppr'];

/**
 * The sidebar: the site's navigation (Home, Labs, About, Writing, Resume)
 * with the current page raised, then the case studies.
 *
 * Simple modern skeuomorphism: items sit flat in a sheet and lift on hover or
 * focus; the current page stays lifted. Each item leads with its icon in a tile.
 *
 * HARD RULE (brief §6): nothing here reads or changes the content column.
 * Hover state lives in this component only, and the preview card is a child
 * of the sidebar that overlays the content without touching it.
 */
export function Sidebar({ route }: { route: RouteId }) {
  const [active, setActive] = useState<LineId | null>(null);
  /** The card keeps its last content while it fades out. */
  const [shown, setShown] = useState<LineId>('fowa');
  const [pos, setPos] = useState({ top: 8, arrow: 20 });
  const navRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const enter = (id: LineId) => {
    setShown(id);
    setActive(id);
  };
  const leave = () => setActive(null);

  // Place the card beside the hovered item, kept inside the viewport.
  useIsoLayoutEffect(() => {
    const nav = navRef.current;
    const card = cardRef.current;
    const item = nav?.querySelector(`[data-stop="${active}"]`);
    if (!active || !nav || !card || !item) return;
    const n = nav.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    const y = r.top + r.height / 2 - n.top;
    const room = window.innerHeight - n.top;
    const top = Math.min(Math.max(8, y - 30), room - card.offsetHeight - 12);
    setPos({ top, arrow: y - top - 6 });
  }, [active]);

  const card = LINE[shown].card;
  /** Case-study rows live on Home, so other pages link there first. */
  const caseHref = (id: LineId) => (route === 'home' ? LINE[id].href : href('home', LINE[id].href));

  return (
    <nav className="side" aria-label="Site" ref={navRef}>
      <a className="side-me" href={href('home')} aria-label={`${SITE.name}, home`}>
        <span className="tile tile-photo"><img src={headshot} alt="" width="256" height="256" decoding="async" /></span>
        <span>
          <span className="side-name">{SITE.name}</span>
          <span className="side-role">{SITE.role}</span>
        </span>
      </a>

      <div className="side-tray">
        <ul className="side-nav">
          {ROUTES.map((r) => (
            <li key={r.id}>
              <a className="side-item" href={href(r.id)} aria-current={r.id === route ? 'page' : undefined}>
                <span className="tile"><Icon3D id={NAV_ICON[r.id]} size={22} /></span>
                <span className="side-text"><span className="side-t">{r.label}</span></span>
              </a>
            </li>
          ))}
        </ul>

        <div className="side-grp">
          <div className="side-lab">Case studies</div>
          <ul>
            {CASES.map((id) => (
              <li key={id}>
                <a
                  className="side-item"
                  data-stop={id}
                  href={caseHref(id)}
                  aria-label={LINE[id].name}
                  style={{ '--c': LINE[id].colour } as CSSProperties}
                  onMouseEnter={() => enter(id)}
                  onMouseLeave={leave}
                  onFocus={() => enter(id)}
                  onBlur={leave}
                >
                  <span className="tile"><Icon3D id={LINE[id].icon as Icon3DId} line={id} size={22} /></span>
                  <span className="side-text">
                    <span className="side-t">{LINE[id].name}</span>
                    <span className="side-s"><i className="dot" aria-hidden="true" />{LINE[id].code}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Supplementary preview: the link itself carries the name. */}
      <div
        className={`preview${active ? ' show' : ''}`}
        ref={cardRef}
        aria-hidden="true"
        style={{ top: pos.top, '--ay': `${pos.arrow}px`, '--c': LINE[shown].colour } as CSSProperties}
      >
        <div className="pv-k"><span className="tile tile-sm"><Icon3D id={LINE[shown].icon as Icon3DId} line={shown} size={18} /></span><span>{card.kind}</span></div>
        <div className="pv-t">{card.title}</div>
        <div className="pv-d">{card.text}</div>
        {card.status && (
          <div className="pv-s"><Icon3D id={statusIcon(card.status.icon)} line={shown} size={20} /><span>{card.status.text}</span></div>
        )}
      </div>

      {/* Phones: the navigation becomes a strip of chips. */}
      <div className="strip">
        {ROUTES.map((r) => (
          <a key={r.id} href={href(r.id)} className="st" aria-current={r.id === route ? 'page' : undefined}>
            {r.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** Status rows: NDA work shows a lock, in-progress a tool, dates a clock. */
const statusIcon = (icon: string): Icon3DId => (icon === 'case' ? 'lock' : icon === 'progress' ? 'progress' : 'time');
