import { useLayoutEffect, useRef } from 'react';
import headshot from '../assets/headshot.webp';
import { SITE } from '../content/site';
import { href, ROUTES, type RouteId } from '../routes';
import { Icon } from './Icon';
import { SheenGlass } from './SheenPill';

const EMAIL = SITE.contact.find((c) => c.href.startsWith('mailto:'))!;

/** One glass indicator follows the selected link, including back/forward and guide flights. */
export function SiteBar({ route, pending }: { route: RouteId; pending: RouteId | null }) {
  const nav = useRef<HTMLElement>(null);
  const selected = pending ?? route;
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
        <nav className={pending ? 'bar-nav is-moving' : 'bar-nav'} aria-label="Site" ref={nav}>
          <SheenGlass className="bar-thumb" />
          {ROUTES.filter(r => r.nav !== false).map(r => (
            <a key={r.id} href={href(r.id)} data-tab={r.id} aria-current={r.id === route ? 'page' : undefined}
              className={r.id === pending ? 'is-to' : undefined}>
              <span className="bar-l" data-label={r.label}>{r.label}</span>
            </a>
          ))}
        </nav>
        <a className="round bar-mail" href={EMAIL.href} aria-label={EMAIL.text}><Icon id="mail" /></a>
      </div>
    </header>
  );
}
