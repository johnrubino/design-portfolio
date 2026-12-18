import fowa from '../assets/work/fowa.webp';
import fpl from '../assets/work/fpl.webp';
import pprIcon from '../assets/work/ppr-icon.webp';
import { WORK as W } from '../content/home';
import { Icon } from './Icon';

/** Each screen with its pixel size, so the browser reserves the space before it loads. */
const SCREEN = { fowa: { src: fowa, w: 1440, h: 980 }, fpl: { src: fpl, w: 1200, h: 725 } } as const;

/**
 * Selected work: the three case studies, straight after the intro. The first is
 * the feature and spans the sheet; the other two sit side by side. Each screen
 * rests on a tray washed in its line's colour.
 */
export function Work() {
  return (
    <section id="work" className="work" aria-labelledby="h-work">
      <h2 className="sec" id="h-work">{W.heading}</h2>
      <ul className="work-list">
        {W.items.map((item, i) => (
          <li key={item.name} className={`work-item l-${item.line}${i === 0 ? ' is-feature' : ''}`}>
            <div className={`work-media${item.media === 'ppr' ? ' is-icon' : ''}`}>
              {item.media === 'ppr'
                ? <img className="work-icon" src={pprIcon} alt="" aria-hidden="true" width={96} height={96} loading="lazy" decoding="async" />
                : <img className="work-shot" src={SCREEN[item.media].src} width={SCREEN[item.media].w} height={SCREEN[item.media].h} alt={item.alt} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" />}
            </div>
            <div className="work-txt">
              <p className="work-k">{item.sub}<span className="work-status">{item.status}</span></p>
              <h3 className="work-t">{item.name}</h3>
              <p className="work-d">{item.text}</p>
              <a className="work-go" href={item.href}>
                {W.cta}<span className="sr-only"> for {item.name}</span> <Icon id="arrow" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
