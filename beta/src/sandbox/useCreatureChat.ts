/**
 * The creature's conversation: what he's saying, his mood and visit, and the
 * actions (ask, stop, retry, start over, send off). The sandbox page and the
 * dock both use it, and both remember into the same tab memory, so one
 * conversation follows the visitor around the site.
 */
import { useEffect, useRef, useState } from 'react';
import type { Mood, Visit } from '../components/Creature';
import { pageContext, splitReply, type PortfolioPage, type Destination } from './guide';
import { pieces, withoutOpenLink } from './links';
import { streamReply, type Turn } from './live';
import { loadConversation, loadVisit, saveConversation, saveVisit, type Line } from './memory';
import { activityReply, answer, type AgentLink } from './reply';
import { activityQuestion } from '../content/activity';
import { useSharing } from './sharing';

export const STARTERS = [activityQuestion, 'What is he working on?', 'How does he use AI?', 'What has he written?', 'How do I reach him?'];

export const OPENING: Line = {
  id: 0,
  role: 'creature',
  text: 'I’m Zee, John’s AI studio companion. I came for the design. I stayed to argue about it. What are you curious about?',
};

// TODO(john): placeholder microcopy for a dropped reply.
export const TROUBLE = 'I lost the signal before I could answer.';

/** He thinks at least this long, so the look up reads before he answers. */
const THINK_MS = 700;
/** One tick of the writing. Each tick writes a few characters, more when the reply is ahead. */
const CHAR_MS = 28;
/** History sent with each question. */
const HISTORY = 10;

export function clamp(n: number) {
  return Math.max(-1, Math.min(1, n));
}

export function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useCreatureChat(page?: PortfolioPage) {
  const motion = useRef({ x: 0, y: 0, pulse: 0, typing: 0 });
  const lookRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const restored = useRef(false);
  const nextId = useRef(1);
  const [mood, setMood] = useState<Mood>('idle');
  const [visit, setVisitState] = useState<Visit>('arrive');
  const [draft, setDraft] = useState('');
  const [lines, setLines] = useState<Line[]>([OPENING]);
  /** The last finished reply, for screen readers. */
  const [heard, setHeard] = useState('');
  const sharing = useSharing();
  /** True once the conversation has been restored from this tab's memory. */
  const [ready, setReady] = useState(false);
  const stops = useRef<Array<() => void>>([]);
  const busy = mood === 'think' || lines.some((l) => l.done === false);
  /** He can take a question while he's here or still landing, not once he's leaving. */
  const canTalk = visit === 'here' || visit === 'arrive';
  const last = lines[lines.length - 1];
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => () => {
    for (const stop of stops.current) stop();
  }, []);

  // Pick up where the visitor left off in this tab: the conversation, and
  // whether he has already arrived (the saucer plays once per session).
  // Pages are prerendered without either, so this runs after hydration.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const saved = loadConversation();
    if (saved.length) {
      setLines([OPENING, ...saved]);
      nextId.current = saved.length + 1;
    }
    const seen = loadVisit();
    if (seen) setVisitState(seen);
    else {
      // Claim the arrival immediately so navigating mid-flight never repeats it.
      saveVisit('here');
      if (reducedMotion()) setVisitState('here');
    }
    setReady(true);
  }, []);

  // Remember the conversation whenever he's between replies…
  useEffect(() => {
    if (ready && !busy) saveConversation(lines);
  }, [ready, busy, lines]);

  // …and when the visitor leaves mid-reply, as far as it got.
  useEffect(() => {
    if (!ready) return undefined;
    const leave = () => saveConversation(linesRef.current);
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, [ready]);

  /** Change where he is, remembering it the moment he lands or leaves. */
  const setVisit = (next: Visit) => {
    setVisitState(next);
    if (next === 'here' || next === 'gone') saveVisit(next);
  };

  const finish = (prev: Line[]) => prev.map((line) => (line.done === false ? { ...line, shown: undefined, done: true } : line));

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    stops.current.push(() => window.clearTimeout(id));
  };

  const cancelPending = () => {
    for (const stop of stops.current) stop();
    stops.current = [];
  };

  const stopAll = () => {
    cancelPending();
    setLines(finish);
  };

  /** Where he looks, from -1 to 1 on each axis. */
  const face = (x: number, y: number) => {
    motion.current.x = x;
    motion.current.y = y;
    const el = lookRef.current;
    if (!el) return;
    el.style.setProperty('--lx', x.toFixed(3));
    el.style.setProperty('--ly', y.toFixed(3));
  };

  /** Follow the pointer, unless he's busy thinking or talking. */
  const look = (x: number, y: number) => {
    if (mood !== 'idle' || reducedMotion()) return;
    face(x, y);
  };

  /** Look at the pointer, relative to an element he lives in. */
  const lookFrom = (el: HTMLElement | null, clientX: number, clientY: number) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    look(clamp(((clientX - r.left) / r.width - 0.5) * 2), clamp(((clientY - r.top) / r.height - 0.5) * 2));
  };

  /** The visitor cut him off: keep what's on screen, cancel the rest, and let him settle. */
  const stop = () => {
    cancelPending();
    setLines((prev) => {
      const next = prev.map((line) => {
        if (line.done !== false) return line;
        const kept = (line.shown ?? line.text).trimEnd();
        return { ...line, text: kept ? `${kept}…` : '', shown: undefined, done: true, stopped: true };
      });
      // Stopped while he was still thinking: an empty reply, so it can be retried.
      if (next[next.length - 1]?.role === 'you') next.push({ id: nextId.current++, role: 'creature', text: '', stopped: true });
      return next;
    });
    setHeard('Stopped.');
    setMood('idle');
    // A small glance down and back: he heard you.
    motion.current.pulse = 0;
    face(0, 0.35);
    later(() => face(0, 0), 260);
  };

  const update = (id: number, change: Partial<Line>) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...change } : line)));
  };

  /** Think, then write out the reply to `text`. `before` is the conversation up to and including the question. */
  const respond = (text: string, before: Line[], capture?: ReturnType<typeof sharing.capture>) => {
    const history: Turn[] = before
      .filter((l) => l.id !== OPENING.id && l.done !== false && !l.stopped && !l.interrupted && !l.failed && l.text)
      .slice(-HISTORY)
      .map((l) => ({ role: l.role === 'you' ? 'user' : 'assistant', content: l.text }));

    const replyId = nextId.current++;
    setMood('think');
    face(0, -0.9);

    const reduce = reducedMotion();
    const ctrl = new AbortController();
    stops.current.push(() => ctrl.abort());
    const asked = performance.now();
    const context = page ? pageContext(page) : undefined;
    let raw = '';
    let full = '';
    let fallback: Line['fallback'];
    let retryAt: number | undefined;
    let destination: Destination | undefined;
    let uncertain = false;
    let links: AgentLink[] | undefined;
    let written = 0;
    let started = false;
    let ended = false;
    let failed = false;
    let timer = 0;

    const tick = () => {
      const behind = full.length - written;
      if (behind > 0) {
        const count = reduce ? behind : Math.min(behind, Math.max(2, Math.ceil(behind / 14)));
        written += count;
        motion.current.pulse = Math.min(1, count / 8 + (full[written - 1] === ' ' ? 0.35 : 0));
        const shown = full.slice(0, written);
        update(replyId, { text: full, shown: written < full.length || !ended ? withoutOpenLink(shown) : shown });
        return;
      }
      if (!ended) return;
      window.clearInterval(timer);
      capture?.(full, failed ? 'Interrupted' : uncertain ? 'Unanswered' : fallback ? 'Saved reply' : 'Answered');
      update(replyId, { text: full, shown: undefined, done: true, links, fallback, retryAt, destination, failed: failed || undefined });
      motion.current.pulse = 0;
      if (uncertain || failed) setMood('unsure');
      const status = fallback === 'offline' ? 'Offline. Saved answer. ' : fallback === 'limited' ? 'Live chat busy. Saved answer. ' : '';
      setHeard(status + pieces(full).map((p) => p.text).join('') + (failed ? ' You can retry.' : ''));
      later(() => {
        setMood('idle');
        face(0, 0);
      }, uncertain || failed ? 1450 : 240);
    };

    const begin = () => {
      if (started || ctrl.signal.aborted) return;
      started = true;
      setLines((prev) => [...prev, { id: replyId, role: 'creature', text: '', shown: '', done: false }]);
      setMood('talk');
      face(0.55, 0.1);
      timer = window.setInterval(tick, CHAR_MS);
      stops.current.push(() => window.clearInterval(timer));
    };

    // Start talking on the first words, but not before he has visibly thought.
    const beginSoon = () => {
      const wait = THINK_MS - (performance.now() - asked);
      if (wait <= 0) begin();
      else later(begin, wait);
    };

    const onText = (chunk: string) => {
      if (ctrl.signal.aborted) return;
      raw += chunk;
      const visible = splitReply(raw).text;
      if (!full && visible) beginSoon();
      full = visible;
    };

    // The reviewed public update is already available, even without Groq.
    const activity = activityReply(text);
    if (activity) {
      full = activity.say;
      destination = activity.destination;
      ended = true;
      beginSoon();
      return;
    }
    streamReply(history, onText, ctrl.signal, context)
      .then((result) => {
        if (ctrl.signal.aborted) return;
        if (result !== 'live') {
          const scripted = answer(text, context);
          fallback = result === 'offline' ? 'offline' : 'limited';
          if (typeof result === 'object') retryAt = result.retryAt;
          full = scripted.say;
          links = scripted.links;
          destination = scripted.destination;
          uncertain = !!scripted.uncertain;
          beginSoon();
        } else {
          const parsed = splitReply(raw);
          if (!parsed.text.trim()) throw new Error('empty reply');
          destination = parsed.destination;
          uncertain = !!parsed.uncertain;
        }
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        failed = true;
        full = full ? `${full.trimEnd()}…` : TROUBLE;
        beginSoon();
      })
      .finally(() => {
        ended = true;
      });
  };

  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text || busy || !canTalk) return;
    setDraft('');
    stopAll();
    const you: Line = { id: nextId.current++, role: 'you', text };
    setLines((prev) => [...finish(prev), you]);
    respond(text, [...lines, you], sharing.capture(text));
  };

  /** Ask the same question again in place of a dropped, stopped or interrupted reply. */
  const retry = (id: number) => {
    const at = lines.findIndex((l) => l.id === id);
    const question = lines.slice(0, at).reverse().find((l) => l.role === 'you');
    if (at < 0 || !question || busy || !canTalk) return;
    // The Retry button goes away with the reply, so keep focus in the conversation.
    // Focus first: the input's own focus handler would otherwise undo "think".
    inputRef.current?.focus();
    stopAll();
    setLines((prev) => prev.filter((l) => l.id !== id));
    respond(question.text, lines.slice(0, at));
  };

  /** Forget this conversation and start a new one. */
  const startOver = () => {
    if (sharing.active) sharing.stop();
    stopAll();
    setDraft('');
    setLines([OPENING]);
    nextId.current = 1;
    setMood('idle');
    face(0, 0);
    setHeard('Started over.');
    // The button goes away, so keep focus in the conversation.
    inputRef.current?.focus();
  };

  /** Send him home on the saucer, or bring him back. */
  const fly = () => {
    stopAll();
    setMood('idle');
    face(0, 0);
    const reduce = reducedMotion();
    if (visit === 'gone') setVisit(reduce ? 'here' : 'arrive');
    else setVisit(reduce ? 'gone' : 'leave');
  };

  /** A keystroke in the chat field: he hears it while he listens. */
  const typed = () => {
    motion.current.typing = Math.min(1, motion.current.typing + 0.3);
  };

  const note = visit === 'arrive'
    ? 'The ship is bringing him in.'
    : visit === 'leave'
      ? 'The ship is taking him home.'
      : visit === 'gone'
        ? 'He left with the ship.'
        : mood === 'think' ? 'Thinking.' : mood === 'talk' ? 'Answering.' : 'The eyes follow the pointer.';

  return {
    sharing,
    motion, lookRef, inputRef, mood, setMood, visit, setVisit, draft, setDraft, lines, heard, ready, busy, canTalk, last, note,
    ask, retry, stop, startOver, fly, face, look, lookFrom, cancelPending, typed,
  };
}

export type CreatureChat = ReturnType<typeof useCreatureChat>;
