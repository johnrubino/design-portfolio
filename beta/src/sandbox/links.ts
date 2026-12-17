import guide from '../../api/_lib/guide.json';

/**
 * Replies may end with markdown links, [text](url). Only links to this site,
 * John's email, Substack and LinkedIn become anchors; anything else stays text,
 * so a model can't put an arbitrary link in front of a visitor.
 */
export type Piece = { text: string; href?: string };

const pages = new Set(Object.values(guide.pages));

export function safeHref(href: string): string | null {
  const h = href.trim();
  if (pages.has(h)) return h;
  if (/^mailto:johnrubinodesign@gmail\.com$/i.test(h)) return h;
  try {
    const url = new URL(h);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash) return null;
    if (url.hostname === 'johnrubino.substack.com' && /^\/(?:p\/[a-z0-9-]+\/?)?$/.test(url.pathname)) return url.href;
    if (/^(www\.)?linkedin\.com$/.test(url.hostname) && /^\/in\/john-rubino\/?$/.test(url.pathname)) return url.href;
    if (/^(www\.)?johnrubino\.design$/.test(url.hostname) && pages.has(url.pathname)) return url.pathname;
    return null;
  } catch {
    return null;
  }
}

const LINK = /\[([^\]\n]{1,80})\]\(([^)\s]{1,300})\)/g;

const EMAIL = 'johnrubinodesign@gmail.com';
/** A bare mention of John's email, with or without "mailto:". */
const BARE_EMAIL = /(?:mailto:)?johnrubinodesign@gmail\.com/gi;

/** Plain text, with any bare mention of John's email made into a link. */
function plain(text: string, out: Piece[]) {
  let at = 0;
  for (const m of text.matchAll(BARE_EMAIL)) {
    const i = m.index ?? 0;
    if (i > at) out.push({ text: text.slice(at, i) });
    out.push({ text: EMAIL, href: `mailto:${EMAIL}` });
    at = i + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
}

/** Text and links in order. Unsafe links keep their label as plain text. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    const i = m.index ?? 0;
    if (i > at) plain(text.slice(at, i), out);
    const href = safeHref(m[2]);
    const label = m[1].trim().replace(/^mailto:/i, '');
    out.push(href ? { text: label, href } : { text: label });
    at = i + m[0].length;
  }
  if (at < text.length) plain(text.slice(at), out);
  return out;
}

/** While a reply is still arriving, hide a link that has started but not closed. */
export function withoutOpenLink(text: string): string {
  const open = text.lastIndexOf('[');
  if (open < 0) return text;
  return /\[[^\]\n]*\]\([^)\s]*\)/.test(text.slice(open)) ? text : text.slice(0, open).trimEnd();
}
