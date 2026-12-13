import headshot from '../assets/headshot.webp';
import scene1200 from '../assets/paint/hero-1200.webp';
import scene2400 from '../assets/paint/hero-2400.webp';
import { GREETINGS, HERO, INTRO } from '../content/home';
import { SITE } from '../content/site';
import { Currently } from './Currently';
import { ExpandText, Greeting } from './ExpandText';

/** Hero: greeting and intro with the name inline and expanding words, then "Currently shipping for". */
export function Hero() {
  return (
    <section className="screen" id="home" aria-labelledby="h-name">
      <div className="content">
        {/* Painted scene (solarpunk test): a rooftop studio over a green city. The intro sits in its sky;
            "Currently shipping for" stands on the deck, overlapping the painting's lower edge. Decorative, so no alt text. */}
        <div className="scene">
          <img
            className="scene-art"
            src={scene1200}
            srcSet={`${scene1200} 1200w, ${scene2400} 2400w`}
            sizes="(max-width: 760px) 100vw, 75vw"
            width="2400"
            height="1080"
            alt=""
            decoding="async"
          />
          {/* Intro: spans the sky, up to a readable width. Expanding paragraphs grow below it. */}
          <div className="hero-top">
            {/* The name is in the first sentence; this heading names the page for screen readers and search. */}
            <h1 id="h-name" className="sr-only">{SITE.name}</h1>
            <Greeting greetings={GREETINGS} />
            <ExpandText paragraphs={INTRO} portrait={headshot} />
          </div>
        </div>

        <div className="on-deck">
          <Currently />
        </div>

        <div className="foot"><span>{SITE.footer}</span><span>{HERO.footRight}</span></div>
      </div>
    </section>
  );
}
