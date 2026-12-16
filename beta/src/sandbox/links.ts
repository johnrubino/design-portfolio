/**
 * Replies may end with markdown links, [text](url). Only links to this site,
 * John's email, Substack and LinkedIn become anchors; anything else stays text,
 * so a model can't put an arbitrary link in front of a visitor.
 */
export type Piece = { text: string; href?: string };

const HOSTS = new Set(['johnrubino.design', 'www.johnrubino.design', 'johnrubino.substack.com', 'www.linkedin.com', 'linkedin.com']);

export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)[\w\-./#?=&%]*$/.test(h)) return h;
  if (/^mailto:johnrubinodesign@gmail\.com$/i.test(h)) return h;
  try {
    const url = new URL(h);
    return url.protocol === 'https:' && HOSTS.has(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

const LINK = /\[([^\]\n]{1,80})\]\(([^)\s]{1,300})\)/g;

/** Text and links in order. Unsafe links keep their label as plain text. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    const i = m.index ?? 0;
    if (i > at) out.push({ text: text.slice(at, i) });
    const href = safeHref(m[2]);
    out.push(href ? { text: m[1], href } : { text: m[1] });
    at = i + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** While a reply is still arriving, hide a link that has started but not closed. */
export function withoutOpenLink(text: string): string {
  const open = text.lastIndexOf('[');
  if (open < 0) return text;
  return /\[[^\]\n]*\]\([^)\s]*\)/.test(text.slice(open)) ? text : text.slice(0, open).trimEnd();
}
