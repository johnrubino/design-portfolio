import headshot from '../assets/headshot.webp';
import { GREETINGS, HERO, INTRO } from '../content/home';
import { SITE } from '../content/site';
import { Currently } from './Currently';
import { ExpandText, Greeting } from './ExpandText';

/** Displacement map: neutral in the middle, pulling inward near the edges (a convex lens). */
const LENS_MAP =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAAgCAIAAABiouoDAAAAqElEQVR42u3awQrCQAxF0av0w/1aF4JQQZhOa6sLackq2YrcR5h1cpbJnObHpUGDCRp0mKBDh3mvBRZ4hVph2993qB9JbGkL3cYRvkMdM/Yw+6HRYOCKSTJwEyEHuouQA40i5EBPEXKgJkIONIuQA60iZDlLIJBAAgkkkEACCWQEEkgggQQS6L/iPqgEcqNYALmTLoC8ahRAowg5kJfVAsjbfAHk7440H7QtQvVCkcv6AAAAAElFTkSuQmCC';

/** Hero: greeting and intro with the name inline and expanding words, then "Currently shipping for". */
export function Hero() {
  return (
    <section className="screen" id="home" aria-labelledby="h-name">
      {/* Glass lens for the highlighted words: bends the text slightly toward the rim. Used only where html.lens is set. */}
      <svg className="lens-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="hl-lens" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
          <feImage href={LENS_MAP} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="0.018" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="content">
        <div className="hero">
          {/* Intro: spans the hero, up to a readable width. Expanding paragraphs grow below it. */}
          <div className="hero-top">
            {/* The name is in the first sentence; this heading names the page for screen readers and search. */}
            <h1 id="h-name" className="sr-only">{SITE.name}</h1>
            <Greeting greetings={GREETINGS} />
            <ExpandText paragraphs={INTRO} portrait={headshot} />
          </div>

          <Currently />

        </div>

        <div className="foot"><span>{SITE.footer}</span><span>{HERO.footRight}</span></div>
      </div>
    </section>
  );
}
