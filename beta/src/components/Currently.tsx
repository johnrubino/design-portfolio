import { CURRENTLY as C } from '../content/home';
import { PaintIcon } from './PaintIcon';

/** What John is doing now: three raised cards set in a tray. */
export function Currently() {
  return (
    <section className="now" aria-labelledby="h-now">
      <h2 className="sec" id="h-now">{C.heading}</h2>
      <ul className="now-list tray">
        {C.items.map((item) => (
          <li key={item.name} className="now-item">
            <span className="now-head">
              <span className="tile tile-paint"><PaintIcon id={item.icon} size={48} /></span>
              <span className="now-k">{item.eyebrow}</span>
            </span>
            <h3 className="now-t">{item.name}</h3>
            <p className="now-d">{item.text}</p>
            <ul className="now-tags" aria-label={`${item.name} focus areas`}>
              {item.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
