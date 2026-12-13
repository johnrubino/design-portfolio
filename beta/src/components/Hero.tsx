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
 * latest essays, How I AI, and a contact pill that stays in reach while you scroll.
 */
export function Hero() {
  return (
    <section className="screen" id="home" aria-labelledby="h-name">
      <div className="content">
        <div className="sheet">
          <header className="prof">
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

          <nav className="dock" aria-label="Contact">
            {SITE.contact.map((c) => (
              <a key={c.href} className="dock-a" href={c.href} {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{c.text}</a>
            ))}
          </nav>
        </div>

        <div className="foot"><span>{SITE.footer}</span><span>{HERO.footRight}</span></div>
      </div>
    </section>
  );
}
