import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The site's type scale, read from the --t-* tokens in src/styles/tokens.css,
 * so the tests follow the scale when it changes. Keyed by token name without
 * the prefix ('12', 'section', 'page'), each value like '32px'.
 */
const css = readFileSync(fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url)), 'utf8');
export const TYPE: Record<string, string> = Object.fromEntries(
  [...css.matchAll(/--t-([\w-]+):\s*(\d+px)\s*;/g)].map((m) => [m[1], m[2]]),
);
/** Every allowed font size. */
export const SIZES = [...new Set(Object.values(TYPE))];
/** For test titles: "12/16/22/32/48px". */
export const SIZES_LABEL = `${[...SIZES].sort((a, b) => parseInt(a) - parseInt(b)).map((s) => parseInt(s)).join('/')}px`;
