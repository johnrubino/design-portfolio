import { useEffect, useRef, useState } from 'react';
import { activity } from '../content/activity';
import { CURRENTLY as C } from '../content/home';
import { Icon } from './Icon';
import { PaintIcon } from './PaintIcon';

/** What John is doing now: a row of cards that peeks past the sheet's edge and scrolls sideways. */
export function Currently() {
  const list = useRef<HTMLUListElement>(null);
  // Keep time-sensitive copy out of the static knowledge snapshot.
  const [feed, setFeed] = useState<ReturnType<typeof activity>>();
  useEffect(() => {
    const refresh = () => setFeed(activity());
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);
  const step = (dir: 1 | -1) => {
    const el = list.current;
    const card = el?.querySelector('li');
    if (!el || !card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 12), behavior: reduce ? 'auto' : 'smooth' });
  };
  return (
    <section id="current-work" className="now" aria-labelledby="h-now">
      <div className="now-bar">
        <h2 className="sec" id="h-now">{C.heading}</h2>
        <span className="now-nav">
          <button type="button" className="round round-sm" aria-label="Previous" onClick={() => step(-1)}><Icon id="prev" /></button>
          <button type="button" className="round round-sm" aria-label="Next" onClick={() => step(1)}><Icon id="next" /></button>
        </span>
      </div>
      <ul className="now-list" ref={list} tabIndex={0} aria-labelledby="h-now">
        {C.items.map((item) => (
          <li key={item.name} className={`now-item l-${item.line}`}>
            <h3 className="now-t">{item.name}</h3>
            <p className="now-d">{item.text}</p>
            <ul className="now-tags" aria-label={`${item.name} focus areas`}>
              {item.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
            {/* Footer: the icon in a white tile, with the role beside it. */}
            <span className="now-foot">
              <span className="tile tile-paint"><PaintIcon id={item.icon} size={48} /></span>
              <span className="now-k">{item.eyebrow}</span>
            </span>
          </li>
        ))}
      </ul>
      {feed && feed.items.length > 0 && (
        <details className="studio-updates">
          <summary>
            <span className="now-k">{feed.label}</span>
            <span>{feed.items[0].title}</span>
            <time className="now-k" dateTime={feed.items[0].date}>{feed.items[0].displayDate}</time>
          </summary>
          {feed.items.map(item => (
            <article key={item.id}>
              <h3>{item.title}</h3>
              <time className="now-k" dateTime={item.date}>{item.displayDate}</time>
              <p className="now-d">{item.summary}</p>
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
