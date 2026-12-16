// Prebuild: pull the latest Design Thinker posts from the Substack RSS feed
// into src/content/posts.generated.json (git-ignored). If the feed can't be
// reached, the build carries on and the Writing page falls back to the essays
// listed in src/content/posts.ts. Each post keeps its Substack subtitle.
//
// Each post's cover image (the feed's <enclosure>) is downloaded once, shrunk to
// a small WebP and kept in src/assets/posts/<slug>.<w>x<h>.webp, committed, so the
// Writing collage has its pictures even when the feed can't be reached. A cover
// that's already there isn't fetched again. Covers under MIN_W wide are skipped;
// the page shows those posts as type-only cards.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FEED = 'https://johnrubino.substack.com/feed';
const OUT = fileURLToPath(new URL('../src/content/posts.generated.json', import.meta.url));
const COVERS = fileURLToPath(new URL('../src/assets/posts/', import.meta.url));
const COVER_W = 800;
const MIN_W = 400;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim() : '';
};
const decode = (s) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '’').replace(/&amp;/g, '&');

try {
  const res = await fetch(FEED, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 12).map(([, item]) => {
    const d = new Date(tag(item, 'pubDate'));
    return {
      title: decode(tag(item, 'title')),
      date: Number.isNaN(d.getTime()) ? '' : `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`,
      url: tag(item, 'link'),
      // The essay's subtitle, verbatim (Substack puts it in <description>).
      subtitle: decode(tag(item, 'description')),
      cover: item.match(/<enclosure url="([^"]+)"[^>]*type="image\//)?.[1] ?? '',
    };
  }).filter((p) => p.title && p.url);
  writeFileSync(OUT, JSON.stringify(posts.map(({ cover, ...p }) => p), null, 2) + '\n');
  console.log(`[fetch-posts] wrote ${posts.length} posts`);
  await saveCovers(posts);
} catch (err) {
  if (!existsSync(OUT)) writeFileSync(OUT, '[]\n');
  console.warn(`[fetch-posts] feed unavailable (${err.message}); using fallback posts`);
}

/** The post's slug: the last part of its Substack URL (…/p/<slug>). */
function slugOf(url) {
  return new URL(url).pathname.split('/').filter(Boolean).pop() ?? '';
}

async function saveCovers(posts) {
  let sharp;
  try { sharp = (await import('sharp')).default; } catch {
    console.warn('[fetch-posts] sharp unavailable; new covers skipped'); return;
  }
  mkdirSync(COVERS, { recursive: true });
  const have = new Set(readdirSync(COVERS).map((f) => f.split('.')[0]));
  let saved = 0;
  for (const p of posts) {
    const slug = slugOf(p.url);
    if (!slug || !p.cover || have.has(slug)) continue;
    // Substack's CDN links wrap the original upload; fetch the original.
    const inner = decodeURIComponent(p.cover.split('/').pop() ?? '');
    const src = inner.startsWith('https://') ? inner : p.cover;
    try {
      const res = await fetch(src, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const img = sharp(Buffer.from(await res.arrayBuffer()));
      const { width = 0 } = await img.metadata();
      if (width < MIN_W) continue;
      const { data, info } = await img.resize({ width: COVER_W, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer({ resolveWithObject: true });
      writeFileSync(`${COVERS}${slug}.${info.width}x${info.height}.webp`, data);
      saved++;
    } catch (err) {
      console.warn(`[fetch-posts] cover for ${slug} skipped (${err.message})`);
    }
  }
  if (saved) console.log(`[fetch-posts] saved ${saved} new covers`);
}
