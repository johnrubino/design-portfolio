import fowa from '../assets/work/fowa.webp';
import fowaSm from '../assets/work/fowa-sm.webp';
import fpl from '../assets/work/fpl.webp';
import pprIcon from '../assets/work/ppr-icon.webp';
import { WORK as W } from '../content/home';
import { Icon } from './Icon';

/**
 * Each screen, cropped to the idea its card names, with its pixel size so the
 * browser reserves the space. FoWA has a tighter phone crop on its stepper.
 */
const SCREEN = {
  fowa: { src: fowa, w: 785, h: 392, phone: { src: fowaSm, w: 427, h: 267 } },
  fpl: { src: fpl, w: 500, h: 332, phone: null },
} as const;

/**
 * Work: the three case studies, straight after the intro. The first is the
 * feature and spans the sheet; the other two sit side by side. Each screen
 * rises from a tray washed in its line's colour.
 */
export function Work() {
  return (
    <section id="work" className="work" aria-labelledby="h-work">
      <h2 className="work-h" id="h-work">{W.heading}</h2>
      <ul className="work-list">
        {W.items.map((item, i) => {
          const shot = item.media === 'ppr' ? null : SCREEN[item.media];
          return (
            <li key={item.name} className={`work-item l-${item.line}${i === 0 ? ' is-feature' : ''}`}>
              <div className={`work-media${shot ? '' : ' is-icon'}`}>
                {shot ? (
                  <picture className="work-frame">
                    {shot.phone && <source media="(max-width: 760px)" srcSet={shot.phone.src} width={shot.phone.w} height={shot.phone.h} />}
                    <img className="work-shot" src={shot.src} width={shot.w} height={shot.h} alt={item.alt}
                      loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async" />
                  </picture>
                ) : (
                  <img className="work-icon" src={pprIcon} alt="" aria-hidden="true" width={96} height={96} loading="lazy" decoding="async" />
                )}
              </div>
              <div className="work-txt">
                <p className="work-k">{item.sub}<span className="work-status">{item.status}</span></p>
                <h3 className="work-t">{item.name}</h3>
                <p className="work-d">{item.text}</p>
                <a className="btn work-go" href={item.href}>
                  {'cta' in item ? item.cta : W.cta}<span className="sr-only">: {item.name}</span> <Icon id="arrow" />
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
