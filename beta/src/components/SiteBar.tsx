import { useEffect, useRef } from 'react';
import headshot from '../assets/headshot.webp';
import { SITE } from '../content/site';
import { href, ROUTES, type RouteId } from '../routes';
import { Icon } from './Icon';
import { SheenGlass } from './SheenPill';

const EMAIL = SITE.contact.find((c) => c.href.startsWith('mailto:'))!;
/** When the pill has landed on the page you picked, to the pixel. Its 450ms slide
 * (layout.css) eases out, so the rest is invisible; the next page opens then. */
const LAND_MS = 380;

/**
 * The site bar, on every page: John's photo and name, the pages, and an email
 * button. No container, just a layer blur, so content softens as it scrolls under.
 *
 * The pages are a segmented control. The current one holds the Sheen Pill glass;
 * picking another slides the glass across to it while the page under the bar
 * fades out (motion.css, `html.is-leaving`), and the next page opens as it lands.
 * The pages are prefetched on hover, so it's ready by then.
 * Each page is its own HTML file, so the next page opens with the glass already there.
 */
export function SiteBar({ route }: { route: RouteId }) {
  const nav = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);

  // Once the page scrolls, the bar keeps the sheet's top corners in place (layout.css, .bar-rim).
  useEffect(() => {
    const el = bar.current!;
    const onScroll = () => el.classList.toggle('is-stuck', window.scrollY > 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const el = nav.current!;
    const thumb = el.querySelector<HTMLElement>('.bar-thumb')!;
    const reset = () => { document.documentElement.classList.remove('is-leaving'); el.classList.remove('is-moving'); thumb.style.left = ''; thumb.style.width = ''; el.querySelector('.is-to')?.classList.remove('is-to'); };

    const onClick = (e: MouseEvent) => {
      const to = (e.target as Element).closest<HTMLAnchorElement>('a');
      if (!to || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const from = el.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
      if (!from || to === from || el.classList.contains('is-moving')) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault();
      prefetch(to);
      document.documentElement.classList.add('is-leaving');
      el.classList.add('is-moving');
      to.classList.add('is-to');
      thumb.style.left = `${to.offsetLeft - from.offsetLeft}px`;
      thumb.style.width = `${to.offsetWidth}px`;
      window.setTimeout(() => { location.href = to.href; }, LAND_MS);
    };
    // Fetch a page as soon as the pointer or focus reaches its tab.
    const fetched = new Set<string>();
    const prefetch = (a: HTMLAnchorElement) => {
      if (fetched.has(a.href) || a.getAttribute('aria-current')) return;
      fetched.add(a.href);
      const link = Object.assign(document.createElement('link'), { rel: 'prefetch', href: a.href });
      document.head.append(link);
    };
    const onNear = (e: Event) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a'); if (a) prefetch(a); };
    // Coming back with the Back button can restore this page as it was left: mid-slide.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) reset(); };

    el.addEventListener('click', onClick);
    el.addEventListener('pointerover', onNear);
    el.addEventListener('focusin', onNear);
    window.addEventListener('pageshow', onShow);
    return () => { el.removeEventListener('click', onClick); el.removeEventListener('pointerover', onNear); el.removeEventListener('focusin', onNear); window.removeEventListener('pageshow', onShow); };
  }, []);

  return (
    <header className="bar" ref={bar}>
      <div className="bar-in">
        <a className="bar-me" href={href('home')} aria-label={`${SITE.name}, home`}>
          <span className="bar-pic"><img src={headshot} alt="" width={36} height={36} /></span>
          <span className="bar-name" aria-hidden="true">{SITE.name}</span>
        </a>
        <nav className="bar-nav" aria-label="Site" ref={nav}>
          {ROUTES.map((r) => (
            <a key={r.id} href={href(r.id)} aria-current={r.id === route ? 'page' : undefined} className={r.id === route ? 'sheen-host' : undefined}>
              {r.id === route && <SheenGlass className="bar-thumb" />}
              <span className="bar-l" data-label={r.label}>{r.label}</span>
            </a>
          ))}
        </nav>
        <a className="round bar-mail" href={EMAIL.href} aria-label={EMAIL.text}><Icon id="mail" /></a>
        <span className="bar-rim" aria-hidden="true"><span /><span /></span>
      </div>
    </header>
  );
}
