import type { CSSProperties } from 'react';
import { Button, Page } from '../components/Page';
import { WRITING as C } from '../content/pages';
import { coverFor, POSTS } from '../content/posts';
import { SITE } from '../content/site';

/**
 * The collage: two staggered columns of prints, newest at the top left, then
 * alternating right and left down the page. Each print is tipped a little, some
 * are narrower than their column, and each tucks under the one above it, so
 * only the top edge of a picture is ever covered, never a caption.
 */
const TILTS = [-1.8, 1.4, 2.2, -1.2, 0.8, -2.4];
const WIDTHS = ['100%', '90%', '96%', '86%'];

/** Cover shapes are kept, within reason: very wide or very tall ones are cropped. */
const ratio = (w: number, h: number) => Math.min(1.9, Math.max(0.85, w / h));

function Print({ p, i }: { p: (typeof POSTS)[number]; i: number }) {
  const cover = coverFor(p.url);
  const style = {
    '--tilt': `${TILTS[i % TILTS.length]}deg`, '--i': i, order: i,
    width: WIDTHS[i % WIDTHS.length], zIndex: POSTS.length - i,
    '--side': i % 2 ? 'flex-end' : 'flex-start', // phones: alternate sides
  } as CSSProperties;
  return (
    <li style={style} className={i === 0 ? 'is-first' : undefined}>
      <a className={cover ? 'post' : 'post post-note'} href={p.url} target="_blank" rel="noopener">
        {cover && (
          <span className="post-pic" style={{ aspectRatio: ratio(cover.w, cover.h) }}>
            <img src={cover.src} alt="" width={cover.w} height={cover.h} loading={i < 4 ? 'eager' : 'lazy'} decoding="async" />
          </span>
        )}
        <span className="post-t">{p.title}</span>
        {!cover && p.subtitle && <span className="post-s">{p.subtitle}</span>}
        {p.date && <span className="post-d">{p.date}</span>}
      </a>
    </li>
  );
}

/** Writing: the page's heading and intro, then the latest Design Thinker posts as a stacked collage of their covers. */
export function Writing() {
  return (
    <Page id="writing">
      <p className="lede">{C.title}</p>
      <p className="page-body page-intro">{C.intro}</p>
      <div className="btns"><Button link={{ href: SITE.substack, text: 'Substack' }} /></div>

      <div className="collage">
        {[0, 1].map((col) => (
          <ul key={col}>
            {POSTS.map((p, i) => (i % 2 === col ? <Print key={p.url + p.title} p={p} i={i} /> : null))}
          </ul>
        ))}
      </div>
    </Page>
  );
}
