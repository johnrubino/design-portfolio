import { useEffect, useRef, useState } from 'react';
import headshot from '../assets/headshot.webp';
import { GREETINGS, HERO, INTRO } from '../content/home';
import { SITE } from '../content/site';
import { Currently } from './Currently';
import { ExpandText, Greeting } from './ExpandText';
import { Feed } from './Feed';
import { HowIAI } from './HowIAI';
import { Icon } from './Icon';

const EMAIL = SITE.contact.find((c) => c.href.startsWith('mailto:'))!;

/**
 * Home, laid out as one centred sheet (after delphi.co): a profile header, the
 * intro with its expanding words, "Currently shipping for" as a carousel, the
 * latest essays and How I AI. A top bar with an email button slides in once the profile scrolls away.
 */
export function Hero() {
  // The top bar slides in once the profile header has scrolled out of view.
  const prof = useRef<HTMLElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const el = prof.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([en]) => setBar(!en.isIntersecting && en.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="screen" id="home" aria-labelledby="h-name">
      <div className="content">
        <div className="sheet">
          {/* Top bar (after delphi.co): photo and name, with an email button on the right. Hidden, and out of the tab order, until it shows. */}
          <div className={`topbar${bar ? ' on' : ''}`} inert={!bar}>
            <div className="topbar-in">
              <a className="tb-me" href="#home">
                <span className="tb-pic"><img src={headshot} alt="" width={36} height={36} /></span>
                <span className="tb-name">{SITE.name}</span>
              </a>
              <a className="round tb-mail" href={EMAIL.href} aria-label={EMAIL.text}><Icon id="mail" /></a>
            </div>
          </div>

          <header className="prof" ref={prof}>
            <span className="prof-pic"><img src={headshot} alt="" width={110} height={110} /></span>
            <div className="prof-txt">
              <h1 id="h-name" className="prof-name">{SITE.name}</h1>
              <p className="prof-role">{SITE.role}</p>
            </div>
            <a className="round" href={EMAIL.href} aria-label={EMAIL.text}><Icon id="mail" /></a>
          </header>

          <div className="hero">
            <div className="hero-top">
              <Greeting greetings={GREETINGS} />
              <ExpandText paragraphs={INTRO} />
            </div>
            <Currently />
            <Feed />
            <HowIAI />
          </div>

        </div>

        <div className="foot"><span>{SITE.footer}</span><span>{HERO.footRight}</span></div>
      </div>
    </section>
  );
}
