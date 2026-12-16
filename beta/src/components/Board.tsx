import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { BOARD, type BoardGroupId, type BoardItem, type BoardRegion } from '../content/board';
import { Icon } from './Icon';

/**
 * The mind board, in three levels of zoom.
 *
 *   0. Islands: each group is an island of dots, one dot per item. On load, a
 *      scatter of dots gathers into them.
 *   1. Select an island: the camera zooms in, and the island's regions get their
 *      own labels. The other islands fade back.
 *   2. Select a region: the dots dissolve and its items float as cards in
 *      depth, scattered wider than the stage. Drag or scroll to browse; far
 *      cards move less, like looking into a room. One sits in focus in the
 *      middle; select another to bring it forward.
 *
 * The map also moves like a map: drag or two-finger scroll to move around,
 * pinch (or ctrl + scroll) to zoom about the pointer. Pinching far enough into
 * an island or region enters it; pinching out steps back up a level. The camera
 * follows the fingers the whole way (the cards grow out of their region as you
 * pinch in) and only eases to the level's framing once the pinch ends.
 *
 * The breadcrumb at the top steps back out, and so does Escape. Stepping out
 * of a region pulls the cards back in to the dots as the camera pulls away.
 *
 * The dots live on a canvas. Each frame writes the canvas and label positions
 * directly, not through React state, and the loop stops once nothing moves.
 */

type Dot = { x: number; y: number; sx: number; sy: number; d: number; r: number };
type Shape = { region: BoardRegion; island: BoardGroupId; cx: number; cy: number; minX: number; maxX: number; minY: number; maxY: number; top: number; bottom: number; up: boolean };
type Cam = { x: number; y: number; k: number };
type Level = { island: BoardGroupId | null; region: string | null };

const DOT = 6;                // a dot's radius, in world units
const PITCH = 15;             // spacing of the dots in a region
const RING = 50;              // how far a region sits from its island's middle
const MIN_HALF = 58;          // a region is framed as at least this big, however few its items
const GATHER = 1700;          // ms for the scatter to gather into islands
const ZOOM = 950;             // ms for a camera move
const CHASE = 70;             // ms: how closely the camera trails a pinch or scroll (smooths out the wheel's steps)
const DIVE = 0.82;            // pinching in to this share of the next level's framing goes in a level
const RISE = 0.7;             // pinching out to this share of the current level's framing goes up one
const SETTLE = 200;           // ms after a pinch ends before the camera eases to the level's framing

/** A seeded random, so the islands are the same shape on every visit. */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
/** Soft at both ends, for a camera move: no jolt as it leaves or lands. */
const easeCam = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const reduce = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const initials = (t: string) => t.replace(/[[\]]/g, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/**
 * Lay the islands out in a row (a column on a portrait stage). Every dot is one
 * item on the board: each region is a small cluster with a dot per card in it,
 * and an island is its regions, set around its middle. Add an item and its
 * region gains a dot.
 */
function build(vertical: boolean) {
  const rand = rng(7);
  const dots: Dot[] = [];
  const shapes: Shape[] = [];
  const islands: { id: BoardGroupId; x: number; y: number; R: number; bottom: number }[] = [];
  const count = (r: BoardRegion) => BOARD.items.filter((it) => it.region === r.id).length;
  const clusterR = (n: number) => PITCH * Math.sqrt(Math.max(1, n));
  let x = 0;
  BOARD.groups.forEach((g, gi) => {
    const biggest = Math.max(1, ...BOARD.regions.filter((r) => r.group === g.id).map(count));
    const R = RING + clusterR(biggest) + DOT * 3;
    x += gi ? R + 70 : 0;
    const side = gi % 2 ? 30 : -14;
    islands.push(vertical ? { id: g.id, x: side * 1.6, y: x, R, bottom: 0 } : { id: g.id, x, y: side, R, bottom: 0 });
    x += R;
  });
  const key = vertical ? 'y' : 'x';
  const mid = (islands[0][key] + islands[islands.length - 1][key]) / 2;
  islands.forEach((is) => { is[key] -= mid; });
  const long = x / 2 + 200;
  const [spreadX, spreadY] = vertical ? [420, long] : [long, 420];

  for (const is of islands) {
    const regions = BOARD.regions.filter((r) => r.group === is.id);
    const off = rand() * Math.PI * 2;
    regions.forEach((region, i) => {
      const th = off + (i / regions.length) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const cx = is.x + Math.cos(th) * RING, cy = is.y + Math.sin(th) * RING;
      const n = count(region), spin = rand() * Math.PI * 2, idx = shapes.length;
      const half = Math.max(MIN_HALF, clusterR(n) + DOT);
      shapes.push({ region, island: is.id, cx, cy, minX: cx - half, maxX: cx + half, minY: cy - half, maxY: cy + half, top: cy - clusterR(n) - DOT, bottom: cy + clusterR(n) + DOT, up: cy < is.y });
      // One dot per item, on a small sunflower spiral, the first in the middle.
      for (let j = 0; j < n; j++) {
        const rr = j ? PITCH * Math.sqrt(j + 0.4) : 0, a = j * 2.39996 + spin;
        // Each dot starts somewhere in a wide scatter, and sets off a little after the others.
        const st = rand() * Math.PI * 2, sr = Math.sqrt(rand());
        dots.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, sx: Math.cos(st) * sr * spreadX, sy: Math.sin(st) * sr * spreadY, d: rand() * 0.4, r: idx });
      }
    });
    is.bottom = Math.max(is.y, ...shapes.filter((sh) => sh.island === is.id).map((sh) => sh.bottom));
  }
  return { dots, shapes, islands };
}

type Spot = { x: number; y: number; z: number };

/** Scatter a region's cards on a sunflower spiral, the first in the middle. x and y are px at full size; z is depth (0 near, 1 far). */
function scatter(n: number, seed: number, narrow = false): Spot[] {
  const rand = rng(seed);
  // Card sizes on screen at full scale: the open card, and a small one.
  const u = narrow ? 0.8 : 1, OW = narrow ? 304 : 380, OH = narrow ? 500 : 460, MW = 156 * u, MH = 150 * u, G = 28 * u;
  const spots: Spot[] = [{ x: 0, y: 0, z: 0 }];
  /**
   * Two cards may never overlap, whichever of the two is open. When one is open it sits in the middle
   * at full size, and the other is seen at its own depth's scale, so its distance shrinks by that scale.
   */
  const clear = (a: Spot, b: Spot) => [[a, b], [b, a]].every(([open, other]) => {
    const so = 1 - other.z * 0.42;
    const sx = (OW + MW * so) / 2 + G, sy = (OH + MH * so) / 2 + G;
    return Math.abs(open.x - other.x) * so > sx || Math.abs(open.y - other.y) * so > sy;
  });
  for (let i = 1; i < n; i++) {
    const z = 0.12 + rand() * 0.5;
    let spot: Spot | null = null;
    // Walk outward on a spiral from this card's own angle until it fits.
    for (let t = 0; !spot && t < 400; t++) {
      const r = 230 * u + t * 9 * u, th = i * 2.39996 + t * 0.61 + rand() * 0.2;
      const c = { x: Math.cos(th) * r * 1.35, y: Math.sin(th) * r * 0.9, z };
      if (spots.every((o) => clear(o, c))) spot = c;
    }
    spots.push(spot ?? { x: i * 400 * u, y: 0, z });
  }
  return spots;
}

const OUT = 820;              // ms the cards stay on the stage while they shrink away

/** A small floating card. */
function Mini({ it }: { it: BoardItem }) {
  return (
    <>
      {it.image
        ? <img className="mb-img" src={it.image} alt="" loading="lazy" decoding="async" draggable={false} />
        : <span className="mb-thumb">{it.placeholder ? '+' : initials(it.title)}</span>}
      <span className="mb-mt">{it.title}</span>
      {it.kind === 'link' && it.link && <span className="mb-md">{new URL(it.link.href).hostname.replace(/^www\./, '')}</span>}
    </>
  );
}

export function Board() {
  const [vertical, setVertical] = useState(false);
  const world = useMemo(() => build(vertical), [vertical]);
  const [level, setLevel] = useState<Level>({ island: null, region: null });
  const [focus, setFocus] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  // At an island, the region you're zooming toward: its cards are on the stage, invisible until you get close.
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const aim = useRef<{ x: number; y: number } | null>(null);
  const fade = useRef(0);
  const outTimer = useRef(0);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pills = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const cam = useRef<{ from: Cam; to: Cam; t0: number; now: Cam; chase?: Cam | null; tau?: number }>({ from: { x: 0, y: 0, k: 1 }, to: { x: 0, y: 0, k: 1 }, t0: 0, now: { x: 0, y: 0, k: 1 } });
  const lastT = useRef(0);
  const alpha = useRef(BOARD.regions.map(() => ({ now: 1, to: 1 })));
  const gather = useRef(0);
  const frame = useRef(0);
  const back = useRef<string | null>(null);
  const moved = useRef(false);
  const quiet = useRef(false);           // the next level change came from a pinch: don't move the camera
  const fieldRef = useRef<string | null>(null);
  const flip = useRef<Map<string, DOMRect>>(new Map());
  const pan = useRef({ x: 0, y: 0, vx: 0, vy: 0, lim: { x: 0, y: 0 } });
  const panFrame = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; t: number; moved: boolean; vx?: number; vy?: number } | null>(null);
  const levelRef = useRef(level);
  levelRef.current = level;

  const groupOf = (id: BoardGroupId) => BOARD.groups.find((g) => g.id === id)!;

  /** The camera that frames a level. */
  const target = useCallback((lv: Level): Cam => {
    const { w, h } = size.current;
    let minX: number, maxX: number, minY: number, maxY: number, pad: number;
    if (lv.region) {
      const s = world.shapes.find((sh) => sh.region.id === lv.region)!;
      // Framed close: the region fills the stage, so there's room to pinch between levels.
      ({ minX, maxX, minY, maxY } = s); pad = 1.15;
    } else if (lv.island) {
      const is = world.islands.find((i) => i.id === lv.island)!;
      const r = is.R * 1.15;
      minX = is.x - r; maxX = is.x + r; minY = is.y - r; maxY = is.y + r; pad = 0.86;
    } else {
      minX = Math.min(...world.islands.map((i) => i.x - i.R * 1.12)); maxX = Math.max(...world.islands.map((i) => i.x + i.R * 1.12));
      minY = Math.min(...world.islands.map((i) => i.y - i.R * 1.12)); maxY = Math.max(...world.islands.map((i) => i.y + i.R * 1.12)); pad = 0.88;
    }
    // Leave room for the breadcrumb: frame within the stage below it.
    const k = Math.min((w * pad) / (maxX - minX), ((h - 56) * pad) / (maxY - minY)) || 1;
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 - 24 / k, k };
  }, [world]);

  /** Draw one frame. Returns true while something is still moving. */
  const draw = useCallback((t: number) => {
    const cv = canvas.current, ctx = cv?.getContext('2d');
    const { w, h, dpr } = size.current;
    if (!cv || !ctx || !w) return false;
    let moving = false;

    const c = cam.current;
    const dt = Math.min(64, Math.max(0, t - (lastT.current || t)));
    lastT.current = t;
    if (c.chase) {
      // Trail the pinch or scroll: close the gap a share each frame, scale in log space so zoom feels even.
      const q = 1 - Math.exp(-dt / (c.tau ?? CHASE)), to = c.chase, n = c.now;
      const k = n.k * Math.pow(to.k / n.k, q);
      c.now = { x: n.x + (to.x - n.x) * q, y: n.y + (to.y - n.y) * q, k };
      if (Math.abs(to.k / k - 1) < 0.001 && Math.abs(to.x - c.now.x) * k < 0.3 && Math.abs(to.y - c.now.y) * k < 0.3) { c.now = to; c.chase = null; }
      else moving = true;
    } else {
      const ct = c.t0 ? Math.min(1, (t - c.t0) / ZOOM) : 1;
      const e = easeCam(ct);
      const k = c.from.k * Math.pow(c.to.k / c.from.k, e);
      // Move in step with the zoom, not the clock: zooming in, most of the travel happens while still far out,
      // so the place you're heading to glides steadily to the middle instead of swinging past.
      const a = 1 / c.from.k, b = 1 / c.to.k;
      const u = Math.abs(a - b) > 1e-6 * a ? (a - 1 / k) / (a - b) : e;
      c.now = { x: c.from.x + (c.to.x - c.from.x) * u, y: c.from.y + (c.to.y - c.from.y) * u, k };
      if (ct < 1) moving = true;
    }

    for (const a of alpha.current) {
      a.now += (a.to - a.now) * 0.14;
      if (Math.abs(a.to - a.now) > 0.003) moving = true; else a.now = a.to;
    }

    const g = gather.current ? Math.min(1, (t - gather.current) / GATHER) : 1;
    if (g < 1) moving = true;

    const { x: cx, y: cy, k } = c.now;
    // The cards ride on the camera. At their region's framing they sit centred at full size;
    // zoomed out they shrink into the region. In between, the region's dots and its cards
    // cross-fade with the zoom: no cut, however you arrive.
    const lv = levelRef.current, st = stage.current;
    if (lv.island && !lv.region) {
      // At an island: get the cards of the region you're zooming toward ready.
      const ax = aim.current?.x ?? cx, ay = aim.current?.y ?? cy;
      let best: Shape | null = null, bd = Infinity;
      for (const sh of world.shapes) {
        if (sh.island !== lv.island) continue;
        const d = Math.hypot(ax - sh.cx, ay - sh.cy);
        if (d < bd) { bd = d; best = sh; }
      }
      if (best && best.region.id !== previewRef.current && fade.current < 0.05) {
        previewRef.current = best.region.id;
        setPreview(best.region.id);
      }
    }
    let fo = 0, fidIdx = -1;
    const fid = fieldRef.current;
    if (st && fid) {
      fidIdx = world.shapes.findIndex((x) => x.region.id === fid);
      const sh = world.shapes[fidIdx];
      if (sh) {
        const f2 = target({ island: sh.island, region: fid });
        const f = k / f2.k;
        const q = Math.min(1, Math.max(0, (f - 0.42) / 0.5));
        fo = q * q * (3 - 2 * q);
        st.style.setProperty('--fox', ((f2.x - cx) * k).toFixed(1));
        st.style.setProperty('--foy', ((f2.y - cy) * k).toFixed(1));
        st.style.setProperty('--fs', f.toFixed(4));
        st.style.setProperty('--fo', fo.toFixed(3));
      }
    }
    fade.current = fo;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#141413';
    // Dots grow with the zoom, but stay findable far out and don't balloon close in.
    const r = Math.min(10, Math.max(2.5, DOT * k));
    let last = -1;
    for (const d of world.dots) {
      const a = alpha.current[d.r].now * (d.r === fidIdx ? 1 - fo : 1);
      if (a < 0.01) continue;
      let px = d.x, py = d.y;
      if (g < 1) {
        const q = ease(Math.min(1, Math.max(0, (g - d.d) / 0.6)));
        px = d.sx + (d.x - d.sx) * q; py = d.sy + (d.y - d.sy) * q;
      }
      const sx = (px - cx) * k + w / 2, sy = (py - cy) * k + h / 2;
      if (sx < -r || sy < -r || sx > w + r || sy > h + r) continue;
      if (d.r !== last) { ctx.globalAlpha = Math.max(0, a) * 0.6; last = d.r; }
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Labels ride on the camera.
    const place = (id: string, wx: number, wy: number) => {
      const el = pills.current.get(id);
      if (el) el.style.translate = `${((wx - cx) * k + w / 2).toFixed(1)}px ${((wy - cy) * k + h / 2).toFixed(1)}px`;
    };
    // Labels sit just under their dots, so they don't cover them.
    world.islands.forEach((is) => place(`i:${is.id}`, is.x, is.bottom + 24 / k));
    // A region's label goes on its outer side, above or below, clear of the other regions.
    world.shapes.forEach((s) => place(`r:${s.region.id}`, s.cx, s.up ? s.top - 20 / k : s.bottom + 20 / k));

    return moving;
  }, [world, target]);

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    lastT.current = 0;                 // a fresh start: no catching up on time spent idle
    const step = (t: number) => { if (draw(t)) frame.current = requestAnimationFrame(step); };
    frame.current = requestAnimationFrame(step);
  }, [draw]);

  /** Size the canvas to the stage, and snap the camera to the current level. */
  const resize = useCallback(() => {
    const st = stage.current, cv = canvas.current;
    if (!st || !cv) return;
    const { width, height } = st.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    size.current = { w: width, h: height, dpr };
    setVertical(height > width * 1.15);
    cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
    const tg = target(levelRef.current);
    cam.current = { from: tg, to: tg, t0: 0, now: tg };
    run();
  }, [target, run]);

  useEffect(() => {
    if (!reduce()) gather.current = performance.now();
    resize();
    const ro = new ResizeObserver(resize);
    if (stage.current) ro.observe(stage.current);
    return () => { ro.disconnect(); cancelAnimationFrame(frame.current); };
  }, [resize]);

  // A new level: move the camera and fade the dots to suit it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const tg = target(level);
    const now = cam.current.now;
    if (quiet.current) quiet.current = false;
    else cam.current = reduce() ? { from: tg, to: tg, t0: 0, now: tg } : { from: now, to: tg, t0: performance.now(), now };
    world.shapes.forEach((s, i) => {
      alpha.current[i].to = level.region ? (s.region.id === level.region ? 1 : 0) : level.island && s.island !== level.island ? 0.2 : 1;
      if (reduce()) alpha.current[i].now = alpha.current[i].to;
    });
    run();
    if (!level.island) { previewRef.current = null; setPreview(null); }
  }, [level, target, world, run]);

  // Keep keyboard focus with the level: forward onto the first new thing, back onto where you came from.
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const st = stage.current;
    if (!st) return;
    const el = back.current
      ? pills.current.get(back.current)
      : level.region
        ? st.querySelector<HTMLElement>('.mb-card.on .mb-t')
        : st.querySelector<HTMLElement>(level.island ? '.mb-pill.reg:not(.gone)' : '.mb-pill.isl');
    back.current = null;
    el?.focus({ preventScroll: true });
  }, [level, focus]);

  const go = (lv: Level, from?: string) => {
    moved.current = true;
    back.current = from ?? null;
    if (lv.region && lv.region !== fieldRef.current) {
      // A different field from the one on the stage: start it from the top.
      setFocus(null);
      cancelAnimationFrame(panFrame.current);
      Object.assign(pan.current, { x: 0, y: 0, vx: 0, vy: 0 });
      applyPan();
    }
    if (level.region && lv.region !== level.region) {
      if (lv.island) {
        // Back to its island: the region stays the one in view, fading back to dots as you zoom out.
        previewRef.current = level.region;
        setPreview(level.region);
      } else {
        // Out to all islands: keep the cards a moment while they shrink away.
        clearTimeout(outTimer.current);
        setLeaving(level.region);
        outTimer.current = window.setTimeout(() => setLeaving(null), reduce() ? 0 : OUT);
      }
    }
    setLevel(lv);
  };
  useEffect(() => () => clearTimeout(outTimer.current), []);
  const up = () => {
    if (level.region) go({ island: level.island, region: null }, `r:${level.region}`);
    else if (level.island) go({ island: null, region: null }, `i:${level.island}`);
  };
  /**
   * Move around freely: inside an island, panning well into another one makes
   * that the island you're in. The camera stays where you put it, and keyboard
   * focus stays where it was.
   */
  const wander = () => {
    const lv = levelRef.current;
    if (!lv.island || lv.region) return;
    const c = cam.current.chase ?? cam.current.now;
    let near = world.islands[0], nd = Infinity;
    for (const i of world.islands) { const d = Math.hypot(c.x - i.x, c.y - i.y) / i.R; if (d < nd) { nd = d; near = i; } }
    if (near.id === lv.island || nd > 0.8) return;
    const next = { island: near.id, region: null };
    levelRef.current = next;            // ahead of the render, so the next move doesn't ask again
    quiet.current = true;
    go(next);
    moved.current = false;
  };

  // Browsing a region: the field of cards pans by drag, scroll and keyboard focus.
  function applyPan() {
    const st = stage.current, p = pan.current;
    if (!st) return;
    st.style.setProperty('--panx', p.x.toFixed(1));
    st.style.setProperty('--pany', p.y.toFixed(1));
    follow.current();
  }
  // As you browse, the card nearest the middle opens on its own; when you stop, it eases to the middle.
  const follow = useRef(() => {});
  const snapTimer = useRef(0);
  const clampPan = () => {
    const p = pan.current;
    p.x = Math.max(-p.lim.x, Math.min(p.lim.x, p.x));
    p.y = Math.max(-p.lim.y, Math.min(p.lim.y, p.y));
  };
  /** Glide: inertia after a drag, or an eased move to a target. */
  const steering = useRef(false);        // gliding to a card you chose: don't open the ones it passes
  const glide = (to?: { x: number; y: number }) => {
    cancelAnimationFrame(panFrame.current);
    const p = pan.current;
    steering.current = !!to;
    if (reduce()) { if (to) { p.x = to.x; p.y = to.y; clampPan(); } applyPan(); return; }
    const step = () => {
      if (to) {
        p.x += (to.x - p.x) * 0.14; p.y += (to.y - p.y) * 0.14;
        if (Math.hypot(to.x - p.x, to.y - p.y) < 0.5) { p.x = to.x; p.y = to.y; clampPan(); applyPan(); steering.current = false; return; }
      } else {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.93; p.vy *= 0.93; clampPan();
        if (Math.hypot(p.vx, p.vy) < 0.2) { applyPan(); return; }
      }
      applyPan();
      panFrame.current = requestAnimationFrame(step);
    };
    panFrame.current = requestAnimationFrame(step);
  };

  // Drag to browse. A press that moves less than 6px is still a click.
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest('.mb-crumbs, a')) return;
    cancelAnimationFrame(panFrame.current);
    steering.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const st = stage.current;
    if (!st) return;
    if (!level.region) {
      // On the map, a drag moves the camera.
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 6) return;
      if (!d.moved) { d.moved = true; st.setPointerCapture(e.pointerId); st.classList.add('dragging'); }
      const c = cam.current.now, now = performance.now(), dt = Math.max(1, now - d.t);
      aim.current = null;
      moveCam({ x: c.x - dx / c.k, y: c.y - dy / c.k, k: c.k });
      // Keep a smoothed speed, so letting go mid-drag throws the map on a little.
      d.vx = (d.vx ?? 0) * 0.6 + (dx / dt) * 0.4; d.vy = (d.vy ?? 0) * 0.6 + (dy / dt) * 0.4;
      d.x = e.clientX; d.y = e.clientY; d.t = now;
      wander();
      return;
    }
    // Depth: the cards drift a little against the pointer, far ones least.
    if (!reduce()) {
      const b = st.getBoundingClientRect();
      st.style.setProperty('--px', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
      st.style.setProperty('--py', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) { d.moved = true; st.setPointerCapture(e.pointerId); st.classList.add('dragging'); }
    const now = performance.now(), dt = Math.max(1, now - d.t), p = pan.current;
    p.x += dx; p.y += dy; clampPan();
    const cap = (v: number) => Math.max(-30, Math.min(30, v));
    p.vx = cap((dx / dt) * 16); p.vy = cap((dy / dt) * 16);
    d.x = e.clientX; d.y = e.clientY; d.t = now;
    applyPan();
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    stage.current?.classList.remove('dragging');
    if (d.moved) {
      const stop = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
      if (level.region) glide();
      else if (performance.now() - d.t < 80 && (d.vx || d.vy)) {
        // A flick: the map coasts on in the same direction and eases to a stop.
        const c = cam.current.now, cap = (v: number) => Math.max(-3, Math.min(3, v));
        moveCam({ x: c.x - (cap(d.vx ?? 0) * 200) / c.k, y: c.y - (cap(d.vy ?? 0) * 200) / c.k, k: c.k }, true, 220);
        wander();
      }
    }
  };

  /** Put the camera somewhere, kept near the islands: directly (a drag), or trailing behind (a pinch or scroll). */
  const moveCam = (c: Cam, smooth = false, tau = CHASE) => {
    const is = world.islands;
    const minX = Math.min(...is.map((i) => i.x - i.R)), maxX = Math.max(...is.map((i) => i.x + i.R));
    const minY = Math.min(...is.map((i) => i.y - i.R)), maxY = Math.max(...is.map((i) => i.y + i.R));
    c.x = Math.max(minX, Math.min(maxX, c.x)); c.y = Math.max(minY, Math.min(maxY, c.y));
    if (smooth && !reduce()) cam.current = { from: c, to: c, t0: 0, now: cam.current.now, chase: c, tau };
    else cam.current = { from: c, to: c, t0: 0, now: c };
    run();
  };

  // The wheel handler is attached once; it reads the latest of these.
  const live = useRef({ world, target, go, up, moveCam, run, wander });
  live.current = { world, target, go, up, moveCam, run, wander };
  const settleTimer = useRef(0);
  const unsettled = useRef(false);
  // Trackpad and wheel. Scroll moves around; pinch (which arrives as ctrl + wheel) zooms.
  useEffect(() => {
    const st = stage.current;
    if (!st) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { world: wd, target: tg, go: goTo, moveCam: move } = live.current;
      const lv = levelRef.current;
      const m = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * m, dy = e.deltaY * m;

      // Inside a region, scroll browses the cards.
      if (lv.region && !e.ctrlKey) {
        cancelAnimationFrame(panFrame.current);
        steering.current = false;
        const p = pan.current;
        p.x -= dx; p.y -= dy; clampPan(); applyPan();
        return;
      }

      // The camera follows the input from where it's headed, even mid-move, and trails a little behind it.
      const c = cam.current.chase ?? cam.current.now;
      const { k, x, y } = c;
      if (!e.ctrlKey) { aim.current = null; move({ x: x + dx / k, y: y + dy / k, k }, true); live.current.wander(); return; }

      const { w, h } = size.current, b = st.getBoundingClientRect();
      const mx = e.clientX - b.left - w / 2, my = e.clientY - b.top - h / 2;
      const wx = x + mx / k, wy = y + my / k;             // the world point under the pointer
      aim.current = { x: wx, y: wy };
      const top = tg({ island: null, region: null }).k;
      const deepest = Math.max(...wd.shapes.map((sh) => tg({ island: sh.island, region: sh.region.id }).k));
      const k2 = Math.max(top * 0.6, Math.min(deepest * 1.35, k * Math.exp(-dy * 0.01)));
      move({ x: wx - mx / k2, y: wy - my / k2, k: k2 }, true);  // zoom about that point

      // Crossing a level's line changes the level, but the camera stays with the fingers.
      const shift = (next: Level) => {
        quiet.current = true;
        unsettled.current = true;
        // Stepping up puts focus back on what you came out of.
        const from = lv.region && !next.region ? `r:${lv.region}` : lv.island && !next.island ? `i:${lv.island}` : undefined;
        goTo(next, from);
        moved.current = false;             // a pinch isn't keyboard navigation: leave focus where it is
      };
      if (lv.region) {
        if (k2 <= tg(lv).k * RISE) shift({ island: lv.island, region: null });
      } else if (lv.island) {
        const is = wd.islands.find((i) => i.id === lv.island)!;
        let best: Shape | null = null, bd = Infinity;
        for (const sh of wd.shapes) {
          if (sh.island !== lv.island) continue;
          const d = Math.hypot(wx - sh.cx, wy - sh.cy);
          if (d < bd) { bd = d; best = sh; }
        }
        const into = previewRef.current ?? best?.region.id;
        if (dy < 0 && into && Math.hypot(wx - is.x, wy - is.y) < is.R * 1.2 && k2 >= tg({ island: lv.island, region: into }).k * DIVE) {
          shift({ island: lv.island, region: into });
        } else if (k2 <= tg(lv).k * RISE) shift({ island: null, region: null });
      } else if (dy < 0) {
        let near = wd.islands[0], nd = Infinity;
        for (const i of wd.islands) { const d = Math.hypot(wx - i.x, wy - i.y) / i.R; if (d < nd) { nd = d; near = i; } }
        if (nd < 1.3 && k2 >= tg({ island: near.id, region: null }).k * DIVE) shift({ island: near.id, region: null });
      }

      // Once the pinch ends, ease into the framing of the level it landed on.
      clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(() => {
        if (!unsettled.current) return;
        unsettled.current = false;
        const to = live.current.target(levelRef.current), from = cam.current.now;
        cam.current = reduce() ? { from: to, to, t0: 0, now: to } : { from, to, t0: performance.now(), now: from };
        live.current.run();
      }, SETTLE);
    };
    st.addEventListener('wheel', onWheel, { passive: false });
    return () => st.removeEventListener('wheel', onWheel);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const region = level.region ? BOARD.regions.find((r) => r.id === level.region)! : null;
  // The region whose cards are on the stage: the current one, the one shrinking away, or the one you're zooming toward.
  const shownId = level.region ?? leaving ?? (level.island ? preview : null);
  fieldRef.current = shownId;
  const shown = shownId ? BOARD.regions.find((r) => r.id === shownId)! : null;
  const floating: BoardItem[] = useMemo(() => (shownId ? BOARD.items.filter((it) => it.region === shownId) : []), [shownId]);
  const spots = useMemo(() => scatter(floating.length, floating.length * 31 + (shownId?.length ?? 0) * 7 + BOARD.regions.findIndex((r) => r.id === shownId), vertical), [floating, shownId, vertical]);
  pan.current.lim = { x: Math.max(0, ...spots.map((s) => Math.abs(s.x))), y: Math.max(0, ...spots.map((s) => Math.abs(s.y))) };
  const bringForward = (i: number) => glide({ x: -spots[i].x, y: -spots[i].y });
  // The open card: the one you chose, or the region's first.
  const onId = focus && floating.some((it) => it.id === focus) ? focus : floating[0]?.id ?? null;
  const browsing = !!level.region && level.region === shownId;

  follow.current = () => {
    if (!browsing || !floating.length || steering.current) return;
    const p = pan.current;
    const dist = (i: number) => {
      const sp = spots[i], sc = floating[i].id === onId ? 1 : 1 - sp.z * 0.42;
      return Math.hypot((sp.x + p.x) * sc, (sp.y + p.y) * sc * 1.3);
    };
    let best = 0, bd = Infinity, cur = Infinity;
    floating.forEach((it, i) => {
      const d = dist(i);
      if (d < bd) { bd = d; best = i; }
      if (it.id === onId) cur = d;
    });
    // A little stickiness, so the open card doesn't flicker between two neighbours.
    if (floating[best].id !== onId && bd < cur - 40) open(floating[best].id, best, true);
    clearTimeout(snapTimer.current);
    snapTimer.current = window.setTimeout(() => {
      if (drag.current || !levelRef.current.region) return;
      const i = floating.findIndex((it) => it.id === (focusRef.current ?? onId));
      if (i >= 0 && Math.hypot(spots[i].x + pan.current.x, spots[i].y + pan.current.y) > 2) bringForward(i);
    }, 320);
  };
  const focusRef = useRef(focus);
  focusRef.current = onId;

  // Place a newly shown field on the camera before it paints.
  useLayoutEffect(() => { draw(performance.now()); }, [shownId, draw]);

  /**
   * Bring a card into focus. The card you pick grows from its small size into
   * the open card, and the one that was open shrinks back to a small card: each
   * starts where it was and moves to where it now sits (FLIP), with its content
   * fading in once it has nearly arrived.
   */
  function open(id: string, i: number, auto = false) {
    const st = stage.current;
    const prev = focusRef.current;
    flip.current.clear();
    for (const fid of [prev, id]) {
      const el = fid && st?.querySelector<HTMLElement>(`.mb-card[data-id="${fid}"] > .mb-in`);
      if (el) flip.current.set(fid!, el.getBoundingClientRect());
    }
    // Move keyboard focus only for a choice, or when the focused card is the one turning into the open card.
    const holder = document.activeElement?.closest('.mb-card') as HTMLElement | null;
    moved.current = !auto || holder?.dataset.id === id;
    focusRef.current = id;
    setFocus(id);
    if (!auto) bringForward(i);
  }
  useLayoutEffect(() => {
    const st = stage.current, rects = flip.current;
    if (!st || !rects.size) return;
    if (!reduce()) {
      rects.forEach((from, fid) => {
        const card = st.querySelector<HTMLElement>(`.mb-card[data-id="${fid}"]`);
        const el = card?.querySelector<HTMLElement>(':scope > .mb-in');
        if (!card || !el) return;
        const to = el.getBoundingClientRect();
        const sc = parseFloat(getComputedStyle(card).scale) || 1;   // the card's own depth scale
        const opening = fid === focusRef.current;
        // Grow evenly from the small card's corner (no squashing the image or text), and reveal the
        // extra height with a clip, so the open card unfolds downward out of the small one.
        const k = from.width / to.width;
        const cut = Math.max(0, to.height - from.height / k);
        const dur = opening ? 820 : 560;
        el.animate(
          [
            { transformOrigin: '0 0', transform: `translate(${(from.left - to.left) / sc}px, ${(from.top - to.top) / sc}px) scale(${k})`, clipPath: `inset(0 0 ${cut}px 0 round ${18 / k}px)` },
            { transformOrigin: '0 0', transform: 'none', clipPath: 'inset(0 0 0 0 round 18px)' },
          ],
          // Opening eases in gently, then settles; closing just settles.
          { duration: dur, easing: opening ? 'cubic-bezier(.4, 0, .12, 1)' : 'cubic-bezier(.22, .9, .24, 1)' },
        );
        // The content settles in after the card, top to bottom.
        [...el.children].forEach((child, n) => {
          (child as HTMLElement).animate(
            // Hold hidden, then ease in: the easing sits on the fade-in step, so the hold isn't squeezed.
            [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 0, transform: 'translateY(6px)', offset: opening ? 0.4 : 0.25, easing: 'cubic-bezier(.22, .9, .24, 1)' }, { opacity: 1, transform: 'none' }],
            { duration: (opening ? 760 : 420) + n * 50 },
          );
        });
      });
    }
    rects.clear();
  }, [focus]);
  const crumbs: { label: string; lv?: Level; from?: string }[] = [
    { label: 'All', lv: { island: null, region: null }, from: `i:${level.island}` },
    ...(level.island ? [{ label: groupOf(level.island).title, lv: { island: level.island, region: null }, from: `r:${level.region}` }] : []),
    ...(region ? [{ label: region.title }] : []),
  ];

  return (
    <div className="bd">
      <p className="bd-hint">{BOARD.hint}</p>
      <div
        className={`mb-stage${level.island ? ' lv1' : ''}${level.region ? ' lv2' : ''}`}
        ref={stage}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onKeyDown={(e) => { if (e.key === 'Escape' && level.island) { e.preventDefault(); up(); } }}
      >
        <canvas className="mb-dots" ref={canvas} aria-hidden="true" />

        <nav className="mb-crumbs" aria-label="Where you are on the board">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <span key={c.label} className="mb-crumb">
                {i > 0 && <span className="mb-sep" aria-hidden="true">›</span>}
                {last
                  ? <span aria-current="location">{c.label}</span>
                  : <button type="button" onClick={() => go(c.lv!, c.from)}>{c.label}</button>}
              </span>
            );
          })}
        </nav>

        {world.islands.map((is) => {
          const g = groupOf(is.id);
          const cls = level.region || level.island === is.id ? ' gone' : level.island ? ' far' : '';
          return (
            <button
              key={is.id}
              ref={(el) => { pills.current.set(`i:${is.id}`, el); }}
              type="button"
              className={`mb-pill isl l-${g.line}${cls}`}
              tabIndex={cls === ' gone' ? -1 : 0}
              aria-hidden={cls === ' gone' || undefined}
              onClick={() => go({ island: is.id, region: null })}
            >
              <span className="mb-dot" aria-hidden="true" />{g.title}
            </button>
          );
        })}
        {world.shapes.map((s) => {
          const on = level.island === s.island && !level.region;
          return (
            <button
              key={s.region.id}
              ref={(el) => { pills.current.set(`r:${s.region.id}`, el); }}
              type="button"
              className={`mb-pill reg${s.region.placeholder ? ' ph' : ''}${on ? '' : ' gone'}`}
              tabIndex={on ? 0 : -1}
              aria-hidden={!on || undefined}
              onClick={() => go({ island: s.island, region: s.region.id })}
            >
              {s.region.title}
            </button>
          );
        })}

        {shown && (
          <div className={`mb-float${browsing ? '' : ' idle'}`} role="group" aria-label={shown.title} inert={!browsing}>
            {floating.map((it, i) => {
              const on = it.id === onId;
              const sp = spots[i];
              const g = groupOf(it.group);
              return (
                <div
                  key={it.id}
                  data-id={it.id}
                  className={`mb-card l-${g.line} k-${it.kind}${on ? ' on' : ''}${it.placeholder ? ' ph' : ''}`}
                  style={{ '--fx': sp.x.toFixed(1), '--fy': sp.y.toFixed(1), '--z': sp.z.toFixed(3), '--d': i, zIndex: on ? 40 : Math.round((1 - sp.z) * 20) } as CSSProperties}
                >
                  {on ? (
                    <article className="mb-in" aria-labelledby={`mb-t-${it.id}`}>
                      {it.image && <img className="bd-img" src={it.image} alt="" decoding="async" draggable={false} />}
                      <p className="bd-k">{g.title}</p>
                      <h2 className="mb-t bd-t" id={`mb-t-${it.id}`} tabIndex={-1}>{it.title}</h2>
                      {it.about && <p className="bd-a">{it.about}</p>}
                      <p className="bd-n">{it.note}</p>
                      {it.link && <a className="bd-l" href={it.link.href} target="_blank" rel="noopener">{it.link.text} <Icon id="arrow" /></a>}
                      {it.source && <p className="bd-s">{it.source}</p>}
                    </article>
                  ) : (
                    <button
                      type="button"
                      className="mb-in mb-mini"
                      onClick={() => open(it.id, i)}
                      onFocus={(e) => { if (e.target.matches(':focus-visible')) bringForward(i); }}
                    >
                      <Mini it={it} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
