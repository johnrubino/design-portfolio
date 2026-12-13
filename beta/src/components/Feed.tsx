import headshot from '../assets/headshot.webp';
import { POSTS } from '../content/posts';
import { Icon } from './Icon';

/** The latest Design Thinker essays as feed cards: title, then the Substack subtitle as written. */
export function Feed() {
  return (
    <section className="feed" aria-labelledby="h-feed">
      <h2 className="sec" id="h-feed">Writing</h2>
      <ul className="feed-list">
        {POSTS.slice(0, 4).map((p) => (
          <li key={p.url + p.title} className="fc">
            <p className="fc-meta">
              <img className="fc-av" src={headshot} alt="" width={24} height={24} loading="lazy" />
              <span>Design Thinker</span><span aria-hidden="true">·</span><span>{p.date}</span>
            </p>
            <h3 className="fc-t">
              <a href={p.url} target="_blank" rel="noopener">{p.title}</a>
            </h3>
            {p.subtitle && <p className="fc-s"><span>{p.subtitle}</span></p>}
            <span className="fc-go" aria-hidden="true">Read on Substack <Icon id="arrow" /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
