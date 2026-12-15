/**
 * Writing page posts. The build (scripts/fetch-posts.mjs) pulls the latest
 * posts from the Design Thinker RSS feed into posts.generated.json. If the
 * feed can't be reached, the page shows these recent essays (titles and dates
 * as they appeared in the original home page reference).
 */
import { ESSAY_URL } from './lines';
import { SITE } from './site';

export interface Post {
  title: string;
  date: string;
  url: string;
  /** The essay's Substack subtitle, verbatim from the feed. */
  subtitle?: string;
}

const S = 'https://johnrubino.substack.com/p/';

const FALLBACK: Post[] = [
  { title: 'Figma isn’t always the starting line', date: 'Sep 29, 2026', url: ESSAY_URL,
    subtitle: 'Two skills for working with AI — inside the system, and inventing outside it' },
  { title: 'Claude Design Just Dropped. Here’s What Designers Actually Need to Know.', date: 'Apr 20, 2026', url: `${S}claude-design-just-dropped-heres`,
    subtitle: 'It’s called Claude Design — and it’s not just Claude with a paint bucket tool bolted on.' },
  // TODO(john): add this essay's URL.
  { title: 'I Don’t Know What’s Coming. But I Know Where I’m Looking.', date: 'Apr 8, 2026', url: SITE.substack,
    subtitle: 'On Dario Amodei, honest thinking, and finding a signal worth trusting' },
];

const generated = import.meta.glob<{ default: Post[] }>('./posts.generated.json', { eager: true });
const fetched = Object.values(generated)[0]?.default ?? [];

export const POSTS: Post[] = fetched.length ? fetched.slice(0, 12) : FALLBACK;

export interface Cover { src: string; w: number; h: number }

// Covers saved by scripts/fetch-posts.mjs as src/assets/posts/<slug>.<w>x<h>.webp.
const coverFiles = import.meta.glob<string>('../assets/posts/*.webp', { eager: true, import: 'default', query: '?url' });
const COVERS: Record<string, Cover> = {};
for (const [path, src] of Object.entries(coverFiles)) {
  const m = path.match(/([^/]+)\.(\d+)x(\d+)\.webp$/);
  if (m) COVERS[m[1]] = { src, w: Number(m[2]), h: Number(m[3]) };
}

/** A post's cover image, if one was saved for it. */
export function coverFor(url: string): Cover | undefined {
  const slug = url.match(/\/p\/([^/?#]+)/)?.[1];
  return slug ? COVERS[slug] : undefined;
}
