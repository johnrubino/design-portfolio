import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import headshot from '../assets/headshot.webp';
import { SITE } from '../content/site';
import { href, ROUTE, ROUTES, type RouteId } from '../routes';
import { Icon } from './Icon';
import { SheenGlass } from './SheenPill';

export const EMAIL = SITE.contact.find((c) => c.href.startsWith('mailto:'))!;
const NAV = ROUTES.filter((r) => r.nav !== false);

/** Opens the creature's chat. On phones he waits out of sight until asked (Dock listens for this). */
export const OPEN_GUIDE = 'creature:open';

/** Two eyes: the creature, as a small glyph for the phone bar's Ask button. */
function ZeeGlyph() {
  return (
    <svg className="ic" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="5.9" cy="7.6" r="1.25" fill="currentColor" />
      <circle cx="10.1" cy="7.6" r="1.25" fill="currentColor" />
    </svg>
  );
}

/** One glass indicator follows the selected link, including back/forward and guide flights. */
export function SiteBar({ route, pending }: { route: RouteId; pending: RouteId | null }) {
  const nav = useRef<HTMLElement>(null);
  // A case study keeps its parent's tab (Home) in the bar.
  const selected = ROUTE[pending ?? route].under ?? pending ?? route;
  // Phones: the pages live in a menu (portfolio plan 2.10); Resume, Ask and email stay in the bar.
  const [menu, setMenu] = useState(false);
  const menuId = useId();
  const menuRoot = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => setMenu(false), [route]);
  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => { if (!menuRoot.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); menuButton.current?.focus(); } };
    window.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', esc); };
  }, [menu]);
  useLayoutEffect(() => {
    const el = nav.current!;
    const link = el.querySelector<HTMLElement>('[data-tab="' + selected + '"]');
    if (!link) return;
    const measure = () => {
      el.style.setProperty('--tab-x', link.offsetLeft + 'px');
      el.style.setProperty('--tab-w', link.offsetWidth + 'px');
      const start = link.offsetLeft - 4;
      const end = start + link.offsetWidth + 8 - el.clientWidth;
      if (start < el.scrollLeft || end > el.scrollLeft) el.scrollLeft = Math.min(start, Math.max(el.scrollLeft, end));
    };
    measure();
    if (!el.hasAttribute('data-ready')) {
      // Paint the initial position before enabling the slide between tabs.
      el.getBoundingClientRect();
      el.setAttribute('data-ready', '');
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const item of el.querySelectorAll('a')) observer.observe(item);
    return () => observer.disconnect();
  }, [selected]);

  return (
    <header className="bar">
      <div className="bar-in">
        <a className="bar-me" href={href('home')} aria-label={SITE.name + ', home'}>
          <span className="bar-pic"><img src={headshot} alt="" width={36} height={36} /></span>
          <span className="bar-name">{SITE.name}</span>
        </a>
        <div className="bar-mid" ref={menuRoot}>
          <nav className={pending ? 'bar-nav is-moving' : 'bar-nav'} aria-label="Site" ref={nav}>
            <SheenGlass className="bar-thumb" />
            {NAV.map(r => (
              <a key={r.id} href={href(r.id)} data-tab={r.id} aria-current={r.id === route ? 'page' : undefined}
                className={r.id === pending ? 'is-to' : undefined}>
                <span className="bar-l" data-label={r.label}>{r.label}</span>
              </a>
            ))}
          </nav>
          <button ref={menuButton} type="button" className="bar-menu" aria-expanded={menu} aria-controls={menuId}
            onClick={() => setMenu((m) => !m)}>
            <span className="sr-only">Pages, current: </span>{ROUTE[selected].label}<Icon id="next" />
          </button>
          <nav id={menuId} className="bar-sheet" aria-label="Pages" hidden={!menu}>
            <ul>
              {NAV.map((r) => (
                <li key={r.id}><a href={href(r.id)} aria-current={r.id === route ? 'page' : undefined}
                  onClick={() => setMenu(false)}>{r.label}</a></li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="bar-end">
          <a className="btn bar-resume" href={href('resume')} aria-current={route === 'resume' ? 'page' : undefined}>Resume</a>
          <button type="button" className="round bar-ask" aria-controls="portfolio-guide" aria-label="Talk to Zee about John"
            onClick={() => window.dispatchEvent(new Event(OPEN_GUIDE))}><ZeeGlyph /></button>
          <a className="round bar-mail" href={EMAIL.href} aria-label={EMAIL.text}><Icon id="mail" /></a>
        </div>
      </div>
    </header>
  );
}
