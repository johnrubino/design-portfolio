import { INTRO } from '../content/home';
import { SITE } from '../content/site';
import { Currently } from './Currently';
import { ExpandText } from './ExpandText';
import { Feed } from './Feed';
import { HowIAI } from './HowIAI';
import { Work } from './Work';

/**
 * Home, as one centred sheet: the intro with its expanding words, then Work
 * (the second focal point), "Currently shipping for" as one line, How I AI,
 * then the latest essays. The site bar already shows John's photo and name,
 * so the page opens straight on the intro and the work reaches the first screen.
 */
export function Hero() {
  return (
    <section className="screen" id="home" aria-labelledby="h-name">
      <h1 id="h-name" className="sr-only">{SITE.name}, {SITE.role.toLowerCase()}</h1>
      <div className="hero">
        <div className="hero-top">
          <ExpandText paragraphs={INTRO} />
        </div>
        <Work />
        <Currently />
        <HowIAI />
        <Feed />
      </div>

      <div className="foot"><span>{SITE.footer}</span><span>Home</span></div>
    </section>
  );
}
