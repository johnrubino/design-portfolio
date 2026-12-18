import headshot from '../assets/headshot.webp';
import { GREETINGS, HERO, INTRO } from '../content/home';
import { SITE } from '../content/site';
import { Currently } from './Currently';
import { ExpandText, Greeting } from './ExpandText';
import { Feed } from './Feed';
import { HowIAI } from './HowIAI';
import { Work } from './Work';

/**
 * Home, laid out as one centred sheet (after delphi.co): a profile header, the
 * intro with its expanding words, then Selected work (the second focal point),
 * "Currently shipping for" as a carousel, How I AI, then the latest essays.
 */
export function Hero() {
  return (
    <section className="screen" id="home" aria-labelledby="h-name">
      <header className="prof">
        <span className="prof-pic"><img src={headshot} alt="" width={110} height={110} /></span>
        <div className="prof-txt">
          <h1 id="h-name" className="prof-name">{SITE.name}</h1>
          <p className="prof-role">{SITE.role}</p>
        </div>
      </header>

      <div className="hero">
        <div className="hero-top">
          <Greeting greetings={GREETINGS} />
          <ExpandText paragraphs={INTRO} />
        </div>
        <Work />
        <Currently />
        <HowIAI />
        <Feed />
      </div>

        <div className="foot"><span>{SITE.footer}</span><span>{HERO.footRight}</span></div>
    </section>
  );
}
