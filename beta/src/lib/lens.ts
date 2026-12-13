/**
 * Glass lens for the highlighted words.
 *
 * The maths is adapted from Bencho's "Glass bubble" (MIT, bencho.dev/licence),
 * which does it in a WebGL shader over a photograph. A shader can't see live
 * DOM text, so here the same idea is baked into an SVG displacement map, one
 * per pill size, and the text stays real text.
 *
 * Why per size: a single stretched map (what we had) is a rectangle pulled
 * over a capsule, so the rounded ends bend like square corners. Measuring each
 * pill and asking a capsule signed-distance function how far every pixel is
 * from the edge makes the bend follow the real outline, ends included.
 *
 * What the map does, per pixel:
 *  - the middle only magnifies (sample from closer to the centre, 1/MAG);
 *  - near the rim it reads OUTWARD along the edge's normal, so what sits just
 *    inside the edge is gathered in and the letters curve, as through glass;
 *  - the bending band is a share of the pill's height, not a fixed number of
 *    pixels: Bencho's floor of 22px would make a 30px pill all rim.
 *
 * Fringe: real glass parts the colours a hair at the edge. Black text on a
 * transparent layer has no colour to split, so the filter paints two faint
 * copies under the word: red takes a little more of the rim pull, blue a
 * little less. The middle's magnification is not split, so they only show at the rim.
 */

/** How much the middle magnifies. Bencho's 1.1, kept. */
const MAG = 1.1;
/** How hard the rim pulls outward, 0..1 (Bencho's bend knob at 60 ≈ .6; smaller here, small pills). */
const BEND = 0.45;
/** The bending band as a share of the pill's half-height. */
const BEVEL = 0.75;
/** How far the colours part, as a share of the displacement (Bencho's fringe knob at 30 → .3). */
const FRINGE = 0.3;

const SVG_NS = 'http://www.w3.org/2000/svg';
const made = new Map<string, string>();
let defs: SVGSVGElement | null = null;

/** Capsule signed distance: negative inside, 0 on the edge. */
function sdf(px: number, py: number, cx: number, cy: number, bx: number, by: number, r: number) {
  const qx = Math.abs(px - cx) - bx + r;
  const qy = Math.abs(py - cy) - by + r;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Bakes the map for a w×h pill (CSS px). Returns the data URL and the scale to pass to feDisplacementMap. */
function bake(w: number, h: number) {
  const k = 2; // map pixels per CSS px, so the curve stays smooth on retina
  const W = Math.round(w * k);
  const H = Math.round(h * k);
  const cx = w / 2;
  const cy = h / 2;
  const bx = w / 2;
  const by = h / 2;
  const r = Math.min(bx, by);
  const bevel = by * BEVEL;
  const dx = new Float32Array(W * H);
  const dy = new Float32Array(W * H);
  // the rim pull on its own: the colours part only there, never across the magnified middle
  const rx = new Float32Array(W * H);
  const ry = new Float32Array(W * H);
  let max = 0.001;
  const e = 0.5;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const px = (i + 0.5) / k;
      const py = (j + 0.5) / k;
      const d = sdf(px, py, cx, cy, bx, by, r);
      // magnify: sample from closer to the centre
      let qx = cx + (px - cx) / MAG;
      let qy = cy + (py - cy) / MAG;
      if (d < 0) {
        let nx = sdf(px + e, py, cx, cy, bx, by, r) - sdf(px - e, py, cx, cy, bx, by, r);
        let ny = sdf(px, py + e, cx, cy, bx, by, r) - sdf(px, py - e, cx, cy, bx, by, r);
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl;
        ny /= nl;
        // 0 at the rim, 1 once past the bevel; the pull falls off steeply inward
        const t = Math.min(1, Math.max(0, -d / bevel));
        const edge = Math.pow(1 - t, 2.4);
        const o = j * W + i;
        rx[o] = nx * edge * bevel * BEND;
        ry[o] = ny * edge * bevel * BEND;
        qx += rx[o];
        qy += ry[o];
      }
      const o = j * W + i;
      dx[o] = qx - px;
      dy[o] = qy - py;
      max = Math.max(max, Math.abs(dx[o] + rx[o] * FRINGE), Math.abs(dy[o] + ry[o] * FRINGE), Math.abs(dx[o] - rx[o] * FRINGE), Math.abs(dy[o] - ry[o] * FRINGE));
    }
  }
  // feDisplacementMap: P'(x,y) = P(x + scale·(R − .5), y + scale·(G − .5)).
  // One scale for all three maps; the fringe maps add (red) or take away (blue) a share of the rim pull.
  const scale = max * 2;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  const encode = (sign: number) => {
    const img = x.createImageData(W, H);
    for (let o = 0; o < W * H; o++) {
      img.data[o * 4] = Math.round(255 * (0.5 + (dx[o] + sign * FRINGE * rx[o]) / scale));
      img.data[o * 4 + 1] = Math.round(255 * (0.5 + (dy[o] + sign * FRINGE * ry[o]) / scale));
      img.data[o * 4 + 2] = 128;
      img.data[o * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  };
  return { mid: encode(0), red: encode(1), blue: encode(-1), scale };
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [a, v] of Object.entries(attrs)) n.setAttribute(a, String(v));
  return n;
}

/** Returns the id of a lens filter sized for w×h, making it on first use. */
function filterFor(w: number, h: number) {
  const key = `${w}x${h}`;
  const have = made.get(key);
  if (have) return have;
  if (!defs) {
    defs = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', class: 'lens-defs' });
    document.body.appendChild(defs);
  }
  const id = `hl-lens-${w}-${h}`;
  const { mid, red, blue, scale } = bake(w, h);
  const f = el('filter', {
    id,
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    filterUnits: 'objectBoundingBox',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  });
  f.append(
    el('feImage', { href: mid, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }),
    el('feImage', { href: red, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'mapR' }),
    el('feImage', { href: blue, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'mapB' }),
    // the word through the glass
    el('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G', result: 'mid' }),
    // red bends a little more at the rim, blue a little less; each keeps only its tinted coverage
    el('feDisplacementMap', { in: 'SourceAlpha', in2: 'mapR', scale, xChannelSelector: 'R', yChannelSelector: 'G', result: 'ra' }),
    el('feFlood', { 'flood-color': '#E5484D', 'flood-opacity': 0.55, result: 'rc' }),
    el('feComposite', { in: 'rc', in2: 'ra', operator: 'in', result: 'red' }),
    el('feDisplacementMap', { in: 'SourceAlpha', in2: 'mapB', scale, xChannelSelector: 'R', yChannelSelector: 'G', result: 'ba' }),
    el('feFlood', { 'flood-color': '#3E63DD', 'flood-opacity': 0.55, result: 'bc' }),
    el('feComposite', { in: 'bc', in2: 'ba', operator: 'in', result: 'blue' }),
    el('feMerge', {}),
  );
  const merge = f.lastChild as SVGFEMergeElement;
  for (const n of ['red', 'blue', 'mid']) merge.append(el('feMergeNode', { in: n }));
  defs.append(f);
  made.set(key, id);
  return id;
}

/**
 * Puts the lens on every `.hl-t` under `root`, and again whenever one changes
 * size (web font arriving, viewport resize). Only where `html.lens` is set:
 * Safari renders SVG filters on HTML badly, so it keeps the CSS magnification.
 */
export function attachLens(root: HTMLElement) {
  if (!document.documentElement.classList.contains('lens')) return () => {};
  const apply = (t: HTMLElement) => {
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    if (!w || !h) return;
    t.style.filter = `url(#${filterFor(w, h)})`;
  };
  const ro = new ResizeObserver((entries) => entries.forEach((en) => apply(en.target as HTMLElement)));
  const watch = () => root.querySelectorAll<HTMLElement>('.hl-t').forEach((t) => ro.observe(t));
  watch();
  // new pills appear when a paragraph opens
  const mo = new MutationObserver(watch);
  mo.observe(root, { childList: true, subtree: true });
  return () => {
    ro.disconnect();
    mo.disconnect();
  };
}
