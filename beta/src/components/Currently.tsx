import { useRef } from 'react';
import { CURRENTLY as C } from '../content/home';
import { Icon } from './Icon';
import { PaintIcon } from './PaintIcon';

/** What John is doing now: a row of cards that peeks past the sheet's edge and scrolls sideways. */
export function Currently() {
  const list = useRef<HTMLUListElement>(null);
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
    </section>
  );
}
