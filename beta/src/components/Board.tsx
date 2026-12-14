import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { BOARD, type BoardGroupId, type BoardItem } from '../content/board';
import { Icon } from './Icon';

/**
 * The mind board: a honeycomb of floating bubbles, after the Apple Watch app
 * grid. Drag to pan; bubbles shrink and fade toward the edges (a fisheye).
 * Selecting a bubble dives into it: the board blurs back and the bubble grows
 * into a card with the details.
 *
 * The per-frame work (pan, fisheye) writes styles directly, not React state.
 */

const GAP = 136;                       // distance between bubble centres (at full size)
const SQ3 = Math.sqrt(3);

/** Hex spiral: the centre, then ring after ring around it. */
function hexSpiral(n: number): { x: number; y: number }[] {
  const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const out = [{ q: 0, r: 0 }];
  for (let ring = 1; out.length < n; ring++) {
    let q = -ring, r = ring;               // start at the ring's bottom-left corner
    for (const [dq, dr] of dirs) for (let k = 0; k < ring && out.length < n; k++) { out.push({ q, r }); q += dq; r += dr; }
  }
  const size = GAP / SQ3;
  return out.slice(0, n).map(({ q, r }) => ({ x: size * SQ3 * (q + r / 2), y: size * 1.5 * r }));
}

const initials = (t: string) => t.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const reduce = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Board() {
  const [filter, setFilter] = useState<'all' | BoardGroupId>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const bubbles = useRef<(HTMLButtonElement | null)[]>([]);
  const pan = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const drag = useRef<{ id: number; x: number; y: number; t: number; moved: boolean } | null>(null);
  const frame = useRef(0);
  const zoom = useRef(1);
  const returnTo = useRef<HTMLButtonElement | null>(null);

  const items = BOARD.items;
  const pos = useMemo(() => hexSpiral(items.length), [items.length]);
  const bound = useMemo(() => Math.max(...pos.map((p) => Math.hypot(p.x, p.y))), [pos]);
  const groupOf = (id: BoardGroupId) => BOARD.groups.find((g) => g.id === id)!;

  /** Apply the pan, and size each bubble by its distance from the stage centre. */
  const paint = useCallback(() => {
    const st = stage.current, w = world.current;
    if (!st || !w) return;
    const { width, height } = st.getBoundingClientRect();
    const p = pan.current;
    // Narrow stages show the honeycomb smaller.
    const k = Math.min(1, Math.max(0.78, width / 900));
    zoom.current = k;
    w.style.transform = `translate(${p.x}px, ${p.y}px) scale(${k})`;
    pos.forEach((q, i) => {
      const el = bubbles.current[i];
      if (!el) return;
      // Distance from the centre, as a share of the stage's half-width and half-height (an elliptical lens).
      const d = Math.hypot((q.x * k + p.x) / (width / 2), (q.y * k + p.y) / (height / 2));
      const t = Math.min(1, Math.max(0, (d - 0.42) / 0.68));
      const s = 1 - 0.58 * t * t * (3 - 2 * t);   // smoothstep from 1 down to .42
      el.style.setProperty('--s', s.toFixed(3));
    });
  }, [pos]);

  const clamp = () => {
    const p = pan.current, lim = (bound + GAP * 0.2) * zoom.current;
    p.x = Math.max(-lim, Math.min(lim, p.x));
    p.y = Math.max(-lim, Math.min(lim, p.y));
  };

  /** Glide: inertia after a drag, or an eased move to a target. */
  const glide = useCallback((target?: { x: number; y: number }) => {
    cancelAnimationFrame(frame.current);
    const p = pan.current;
    if (reduce()) { if (target) { p.x = target.x; p.y = target.y; } paint(); return; }
    const step = () => {
      if (target) {
        p.x += (target.x - p.x) * 0.16; p.y += (target.y - p.y) * 0.16;
        if (Math.hypot(target.x - p.x, target.y - p.y) < 0.4) { p.x = target.x; p.y = target.y; paint(); return; }
      } else {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.93; p.vy *= 0.93; clamp();
        if (Math.hypot(p.vx, p.vy) < 0.15) { paint(); return; }
      }
      paint();
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [paint]);

  useEffect(() => {
    paint();
    const ro = new ResizeObserver(paint);
    if (stage.current) ro.observe(stage.current);
    return () => { ro.disconnect(); cancelAnimationFrame(frame.current); };
  }, [paint]);

  // Dragging. A press that moves less than 6px is a click.
  const onDown = (e: RPointerEvent) => {
    if (openId || e.button !== 0) return;
    cancelAnimationFrame(frame.current);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) { d.moved = true; stage.current?.setPointerCapture(e.pointerId); stage.current?.classList.add('dragging'); }
    const now = performance.now(), dt = Math.max(1, now - d.t);
    const p = pan.current;
    p.x += dx; p.y += dy; clamp();
    p.vx = (dx / dt) * 16; p.vy = (dy / dt) * 16;
    d.x = e.clientX; d.y = e.clientY; d.t = now;
    paint();
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    stage.current?.classList.remove('dragging');
    if (d.moved) {
      // Swallow the click that ends a drag.
      const stop = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
      glide();
    }
  };

  // Keyboard: arrows pan the board; focusing a bubble brings it to the middle.
  const onKey = (e: React.KeyboardEvent) => {
    if (openId) return;
    const k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!k || e.target !== stage.current) return;
    e.preventDefault();
    const p = pan.current;
    glide({ x: Math.max(-bound, Math.min(bound, p.x + k[0] * GAP)), y: Math.max(-bound, Math.min(bound, p.y + k[1] * GAP)) });
  };
  const centreOn = (i: number) => glide({ x: -pos[i].x * zoom.current, y: -pos[i].y * zoom.current });

  const openIndex = openId ? items.findIndex((it) => it.id === openId) : -1;
  const open: BoardItem | null = openIndex >= 0 ? items[openIndex] : null;

  // Dive in: the card grows out of the bubble (FLIP), then its content fades in.
  useLayoutEffect(() => {
    if (!open || closing) return;
    const c = card.current, b = bubbles.current[openIndex];
    if (!c || !b) return;
    c.querySelector<HTMLElement>('.bd-close')?.focus({ preventScroll: true });
    if (reduce()) return;
    const from = b.getBoundingClientRect(), to = c.getBoundingClientRect();
    c.animate(
      [
        { transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${from.width / to.width}, ${from.height / to.height})`, borderRadius: `${to.width}px` },
        { transform: 'none', borderRadius: '28px' },
      ],
      { duration: 480, easing: 'cubic-bezier(.2, .9, .25, 1.06)' },
    );
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => {
    if (!open || closing) return;
    const c = card.current, b = bubbles.current[openIndex];
    const done = () => { returnTo.current = b; setOpenId(null); setClosing(false); };
    if (!c || !b || reduce()) return done();
    setClosing(true);
    const from = b.getBoundingClientRect(), to = c.getBoundingClientRect();
    c.animate(
      [
        { transform: 'none', borderRadius: '28px', opacity: 1 },
        { transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${from.width / to.width}, ${from.height / to.height})`, borderRadius: `${to.width}px`, opacity: 0.4 },
      ],
      { duration: 320, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' },
    ).onfinish = done;
  }, [open, openIndex, closing]);

  // Return focus to the bubble once it's visible again (after the re-render).
  useEffect(() => {
    if (openId || !returnTo.current) return;
    returnTo.current.focus({ preventScroll: true });
    returnTo.current = null;
  }, [openId]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, close]);

  return (
    <div className="bd">
      <div className="bd-bar">
        <div className="seg" role="group" aria-label="Show">
          {([{ id: 'all', title: 'All' }, ...BOARD.groups] as { id: 'all' | BoardGroupId; title: string }[]).map((g) => (
            <button key={g.id} type="button" aria-pressed={filter === g.id} onClick={() => setFilter(g.id)}>{g.title}</button>
          ))}
        </div>
        <p className="bd-hint">{BOARD.hint}</p>
      </div>

      <div
        className={`bd-stage${open ? ' deep' : ''}`}
        ref={stage}
        tabIndex={0}
        aria-label="Mind board. Use the arrow keys to move around."
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onKeyDown={onKey}
        onClick={(e) => { if (open && !card.current?.contains(e.target as Node)) close(); }}
      >
        <div className="bd-lens">
          <div className="bd-world" ref={world}>
            {items.map((it, i) => {
              const g = groupOf(it.group);
              const hidden = filter !== 'all' && filter !== it.group;
              return (
                <button
                  key={it.id}
                  ref={(el) => { bubbles.current[i] = el; }}
                  type="button"
                  className={`bb l-${g.line}${it.placeholder ? ' ph' : ''}${hidden ? ' off' : ''}${it.id === openId ? ' src' : ''}`}
                  style={{ left: `${pos[i].x}px`, top: `${pos[i].y}px` } as CSSProperties}
                  aria-haspopup="dialog"
                  tabIndex={hidden || open ? -1 : 0}
                  onFocus={(e) => { if (e.target.matches(':focus-visible')) centreOn(i); }}
                  onClick={() => setOpenId(it.id)}
                >
                  <span className="bb-m" aria-hidden="true">{it.placeholder ? '+' : initials(it.title)}</span>
                  <span className="bb-t">{it.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {open && (
          <div className={`bd-card l-${groupOf(open.group).line}${open.placeholder ? ' ph' : ''}`} ref={card} role="dialog" aria-modal="false" aria-labelledby="bd-card-t">
            <button type="button" className="round bd-close" aria-label="Close" onClick={close}><Icon id="close" /></button>
            <p className="bd-k">{groupOf(open.group).title}</p>
            <h2 className="bd-t" id="bd-card-t">{open.title}</h2>
            <p className="bd-n">{open.note}</p>
            {open.link && (
              <a className="bd-l" href={open.link.href} target="_blank" rel="noopener">{open.link.text} <Icon id="arrow" /></a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
