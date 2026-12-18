import { POSTS } from '../content/posts';
import { href } from '../routes';
import { Icon } from './Icon';

/** The latest three Design Thinker essays as a compact list (title, date, arrow), then a link to Writing. */
export function Feed() {
  return (
    <section className="feed" aria-labelledby="h-feed">
      <h2 className="sec" id="h-feed">Writing</h2>
      <ul className="feed-list">
        {POSTS.slice(0, 3).map((p) => (
          <li key={p.url + p.title} className="fc">
            <a href={p.url} target="_blank" rel="noopener">
              <span className="fc-t">{p.title}</span>
              <span className="fc-d">{p.date}</span>
              <Icon id="arrow" />
              <span className="sr-only"> (Substack, opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
      <a className="fc-more" href={href('writing')}>More writing <Icon id="arrow" /></a>
    </section>
  );
}
