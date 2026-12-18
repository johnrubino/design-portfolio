import { CURRENTLY as C } from '../content/home';

/**
 * What John is doing now, shrunk to one line under the work (portfolio plan
 * 1.8 and 2.4: it was a carousel of colourful cards that repeated the intro).
 * Each place keeps its name and the first part of its role.
 */
export function Currently() {
  return (
    <section id="current-work" className="now" aria-labelledby="h-now">
      <h2 className="sec" id="h-now">{C.heading}</h2>
      <ul className="now-line">
        {C.items.map((item) => (
          <li key={item.name}>
            <span className="now-t">{item.name}</span> <span className="now-k">{item.eyebrow.split(' · ')[0]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
