import { SITE } from './content/site';

/**
 * The site's pages. Each is prerendered to its own HTML file
 * (scripts/prerender.mjs) and the sidebar links them in this order.
 */
export type RouteId = 'home' | 'labs' | 'about' | 'writing' | 'board' | 'resume' | 'sandbox' | 'fowa';

export interface Route {
  id: RouteId;
  label: string;
  /** URL path on the live site (Vercel serves about.html at /about). */
  path: string;
  /** File written to dist/. */
  file: string;
  /** False keeps a page out of the site bar. The sandbox is one of those. */
  nav?: boolean;
  /** A page that sits under another in the bar: a case study under Home. */
  under?: RouteId;
}

export const ROUTES: Route[] = [
  { id: 'home', label: 'Home', path: '/', file: 'index.html' },
  { id: 'labs', label: 'Labs', path: '/labs', file: 'labs.html' },
  { id: 'about', label: 'About', path: '/about', file: 'about.html' },
  { id: 'writing', label: 'Writing', path: '/writing', file: 'writing.html' },
  { id: 'board', label: 'Mind board', path: '/board', file: 'board.html' },
  { id: 'resume', label: 'Resume', path: '/resume', file: 'resume.html' },
  { id: 'sandbox', label: 'Sandbox', path: '/sandbox', file: 'sandbox.html', nav: false },
  // Case studies (src/content/cases.ts), reached from the Work cards on Home.
  { id: 'fowa', label: 'Future of Wealth Advisory', path: '/future-of-wealth-advisory', file: 'future-of-wealth-advisory.html', nav: false, under: 'home' },
];

export const ROUTE = Object.fromEntries(ROUTES.map((r) => [r.id, r])) as Record<RouteId, Route>;

export function titleFor(id: RouteId) {
  return id === 'home' ? SITE.title : ROUTE[id].label + ' · ' + SITE.title;
}

/**
 * Link to a page. The preview build is served from a sub-path, so it links
 * files relatively; the real site uses clean paths.
 */
export function href(id: RouteId, hash = ''): string {
  const r = ROUTE[id];
  const base = import.meta.env.MODE === 'artifact' ? `./${r.file}` : r.path;
  return `${base}${hash}`;
}

/** Which page a URL path is (used in dev, where pages aren't prerendered). */
export function routeForPath(pathname: string): RouteId {
  const clean = pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  return ROUTES.find((r) => r.path === clean || `/${r.id}` === clean.slice(clean.lastIndexOf('/')))?.id ?? 'home';
}
