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
