import headshot from '../assets/headshot.webp';
import { SITE } from '../content/site';
import { href, ROUTES, type RouteId } from '../routes';
import { Icon } from './Icon';
import { SheenPill } from './SheenPill';

const EMAIL = SITE.contact.find((c) => c.href.startsWith('mailto:'))!;

/**
 * The site bar, on every page: John's photo and name, the pages, and an email
 * button. No container, just a layer blur, so content softens as it scrolls under.
 */
export function SiteBar({ route }: { route: RouteId }) {
  return (
    <header className="bar">
      <div className="bar-in">
        <a className="bar-me" href={href('home')} aria-label={`${SITE.name}, home`}>
          <span className="bar-pic"><img src={headshot} alt="" width={36} height={36} /></span>
          <span className="bar-name" aria-hidden="true">{SITE.name}</span>
        </a>
        <nav className="bar-nav" aria-label="Site">
          {ROUTES.map((r) => r.id === route
            ? <SheenPill key={r.id} href={href(r.id)} aria-current="page">{r.label}</SheenPill>
            : <a key={r.id} href={href(r.id)}>{r.label}</a>)}
        </nav>
        <a className="round bar-mail" href={EMAIL.href} aria-label={EMAIL.text}><Icon id="mail" /></a>
      </div>
    </header>
  );
}
