import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import headshot from '../assets/headshot.webp';
import { LINE, LINE_IDS, type LineId } from '../content/lines';
import { SITE } from '../content/site';
import { Icon3D, type Icon3DId } from './Icon3D';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Sidebar groups, in reading order. Group titles match the "Every stop" groups. */
const GROUPS: { title: string; items: LineId[] }[] = [
  { title: 'Case studies', items: ['fowa', 'fpl', 'ppr'] },
  { title: 'Labs', items: ['labs'] },
  { title: 'Design Thinker', items: ['write'] },
];

/**
 * The sidebar: a light tray on desktop, a strip of chips on phones.
 *
 * Simple modern skeuomorphism: items sit flat in the tray and lift into a
 * raised sheet on hover or focus; each leads with its icon in a small tile.
 *
 * HARD RULE (brief §6): nothing here reads or changes the content column.
 * Hover state lives in this component only, and the preview card is a child
 * of the sidebar that overlays the content without touching it.
 */
export function Sidebar() {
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
  const external = (id: LineId) => (LINE[id].external ? { target: '_blank', rel: 'noopener' } : {});
  const label = (id: LineId) => `${LINE[id].name}${LINE[id].external ? ' (opens in a new tab)' : ''}`;

  return (
    <nav className="side" aria-label="Site" ref={navRef}>
      <a className="side-me" href="#home" aria-label={`${SITE.name}, home`}>
        <span className="tile tile-photo"><img src={headshot} alt="" width="256" height="256" decoding="async" /></span>
        <span>
          <span className="side-name">{SITE.name}</span>
          <span className="side-role">{SITE.role}</span>
        </span>
      </a>

      <div className="side-tray">
        {GROUPS.map((g) => (
          <div key={g.title} className="side-grp">
            <div className="side-lab">{g.title}</div>
            <ul>
              {g.items.map((id) => (
                <li key={id}>
                  <a
                    className="side-item"
                    data-stop={id}
                    href={LINE[id].href}
                    aria-label={label(id)}
                    style={{ '--c': LINE[id].colour } as CSSProperties}
                    onMouseEnter={() => enter(id)}
                    onMouseLeave={leave}
                    onFocus={() => enter(id)}
                    onBlur={leave}
                    {...external(id)}
                  >
                    <span className="tile"><Icon3D id={LINE[id].icon as Icon3DId} line={id} size={22} /></span>
                    <span className="side-text">
                      <span className="side-t">{id === 'write' ? 'Latest essay' : LINE[id].name}</span>
                      <span className="side-s"><i className="dot" aria-hidden="true" />{LINE[id].code}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="side-grp">
          <ul>
            <li>
              <a className="side-item" href="#stop-timetable" aria-label="Timetable">
                <span className="tile"><Icon3D id="time" size={22} /></span>
                <span className="side-text"><span className="side-t">Timetable</span></span>
              </a>
            </li>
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

      {/* Phones: the sidebar becomes a strip of chips. */}
      <div className="strip">
        <a href="#home" className="st">Home</a>
        {LINE_IDS.map((id) => (
          <a
            key={id}
            href={LINE[id].href}
            className="st"
            style={{ '--c': LINE[id].colour } as CSSProperties}
            aria-label={`${LINE[id].code}: ${label(id)}`}
            {...external(id)}
          >
            <i className="dot" aria-hidden="true" />{LINE[id].code}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** Status rows: NDA work shows a lock, in-progress a tool, dates a clock. */
const statusIcon = (icon: string): Icon3DId => (icon === 'case' ? 'lock' : icon === 'progress' ? 'progress' : 'time');
