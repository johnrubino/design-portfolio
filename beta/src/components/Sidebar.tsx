import headshot from '../assets/headshot.webp';
import { SITE } from '../content/site';
import { href, ROUTES, type RouteId } from '../routes';
import { Icon3D, type Icon3DId } from './Icon3D';

/** The icon for each page in the navigation. */
const NAV_ICON: Record<Exclude<RouteId, 'sandbox'>, Icon3DId> = {
  home: 'home', labs: 'lab', about: 'about', writing: 'essay', resume: 'resume',
};

const NAV = ROUTES.filter((r): r is typeof r & { id: Exclude<RouteId, 'sandbox'> } => r.nav !== false);

/**
 * The sidebar: the site's navigation (Home, Labs, About, Writing, Resume)
 * with the current page raised.
 *
 * Simple modern skeuomorphism: items sit flat in a sheet and lift on hover or
 * focus; the current page stays lifted. Each item leads with its icon in a tile.
 */
export function Sidebar({ route }: { route: RouteId }) {
  return (
    <nav className="side" aria-label="Site">
      <a className="side-me" href={href('home')} aria-label={`${SITE.name}, home`}>
        <span className="tile tile-photo"><img src={headshot} alt="" width="256" height="256" decoding="async" /></span>
        <span>
          <span className="side-name">{SITE.name}</span>
          <span className="side-role">{SITE.role}</span>
        </span>
      </a>

      <div className="side-tray">
        <ul className="side-nav">
          {NAV.map((r) => (
            <li key={r.id}>
              <a className="side-item" href={href(r.id)} aria-current={r.id === route ? 'page' : undefined}>
                <span className="tile"><Icon3D id={NAV_ICON[r.id]} size={22} /></span>
                <span className="side-text"><span className="side-t">{r.label}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* Phones: the navigation becomes a strip of chips. */}
      <div className="strip">
        {NAV.map((r) => (
          <a key={r.id} href={href(r.id)} className="st" aria-current={r.id === route ? 'page' : undefined}>
            {r.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
