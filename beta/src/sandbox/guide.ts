import guide from '../../api/_lib/guide.json';
import type { RouteId } from '../routes';

export const destinations = guide.destinations;
export type Destination = keyof typeof destinations;
export type PortfolioPage = Exclude<RouteId, 'sandbox'>;
export type PageContext = { page: PortfolioPage; section?: Destination };

export const suggestions: Record<PortfolioPage, string> = {
  home: 'What has John built with agents?',
  labs: 'Why did John move beyond chat?',
  writing: 'What has John written lately?',
  resume: 'What impact did John have at BNY?',
  about: 'What is John working on now?',
  board: 'How does John use AI in design?',
  fowa: 'What did John change in account opening?',
};

export function isDestination(value: unknown): value is Destination {
  return typeof value === 'string' && Object.hasOwn(destinations, value);
}

export function destinationPage(id: Destination): PortfolioPage {
  return destinations[id].page as PortfolioPage;
}

// Read only registered, visible sections at send time. Never send page text,
// arbitrary URLs or fragments from the visitor's browser.
export function pageContext(page: PortfolioPage): PageContext {
  const reader = document.querySelector<HTMLElement>('#story:not([inert]) .story-reader');
  if (reader && page === 'labs') {
    const id = reader.dataset.currentSection;
    return isDestination(id) && destinationPage(id) === page ? { page, section: id } : { page };
  }
  const readingLine = window.innerHeight * 0.36;
  // The site bar covers the top of the window; what sits under it isn't read.
  const barBottom = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0;
  let reading: Destination | undefined;
  for (const id of Object.keys(destinations)) {
    if (!isDestination(id) || destinationPage(id) !== page) continue;
    const el = document.getElementById(id);
    if (!el || el.closest('[inert]')) continue;
    const rect = el.getBoundingClientRect();
    // A short section (one line, like Currently) can sit whole above the
    // reading line. Seen in full there, below the bar, it is the one being read.
    if (rect.top >= barBottom && rect.bottom <= readingLine) return { page, section: id };
    if (!reading && rect.top <= readingLine && rect.bottom > readingLine) reading = id;
  }
  return reading ? { page, section: reading } : { page };
}

// Only one terminal instruction is accepted. Never display a partial marker,
// or promote a marker from a stopped, malformed or interrupted reply.
export function splitReply(raw: string) {
  const offset = raw.indexOf('[[');
  if (offset < 0) return { text: raw };
  const text = raw.slice(0, offset).trimEnd();
  const tail = raw.slice(offset).trim();
  const key = /^\[\[show:([a-z-]+)\]\]$/.exec(tail)?.[1];
  return {
    text,
    destination: text && isDestination(key) ? key : undefined,
    uncertain: tail === '[[unsure]]',
  };
}
