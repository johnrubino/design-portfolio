/**
 * The creature's conversation: what he's saying, his mood and visit, and the
 * actions (ask, stop, retry, start over, send off). The sandbox page and the
 * dock both use it, and both remember into the same tab memory, so one
 * conversation follows the visitor around the site.
 */
import { useEffect, useRef, useState } from 'react';
import type { Mood, Visit } from '../components/Creature';
import { pieces, withoutOpenLink } from './links';
import { streamReply, type Turn } from './live';
import { loadConversation, loadVisit, saveConversation, saveVisit, type Line } from './memory';
import { answer, type AgentLink } from './reply';

export const STARTERS = ['What is he working on?', 'How does he use AI?', 'What has he written?', 'How do I reach him?'];

export const OPENING: Line = {
  id: 0,
  role: 'creature',
  text: 'Hello. Ask what John is working on, what he has written, or how he uses AI.',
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

export function useCreatureChat() {
  const lookRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const [mood, setMood] = useState<Mood>('idle');
  const [visit, setVisitState] = useState<Visit>('arrive');
  const [draft, setDraft] = useState('');
  const [lines, setLines] = useState<Line[]>([OPENING]);
  /** The last finished reply, for screen readers. */
  const [heard, setHeard] = useState('');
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
    const saved = loadConversation();
    if (saved.length) {
      setLines([OPENING, ...saved]);
      nextId.current = saved.length + 1;
    }
    const seen = loadVisit();
    if (seen) setVisitState(seen);
    else if (reducedMotion()) setVisitState('here');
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

  const stopAll = () => {
    for (const stop of stops.current) stop();
    stops.current = [];
    setLines(finish);
  };

  /** Where he looks, from -1 to 1 on each axis. */
  const face = (x: number, y: number) => {
    const el = lookRef.current;
    if (!el) return;
    el.style.setProperty('--lx', x.toFixed(3));
    el.style.setProperty('--ly', y.toFixed(3));
  };

  /** Follow the pointer, unless he's busy thinking or talking. */
  const look = (x: number, y: number) => {
    if (mood === 'think' || mood === 'talk') return;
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
    for (const s of stops.current) s();
    stops.current = [];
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
    face(0, 0.35);
    later(() => face(0, 0), 260);
  };

  const update = (id: number, change: Partial<Line>) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...change } : line)));
  };

  /** Think, then write out the reply to `text`. `before` is the conversation up to and including the question. */
  const respond = (text: string, before: Line[]) => {
    const history: Turn[] = before
      .filter((l) => l.id !== OPENING.id && l.done !== false && l.text)
      .slice(-HISTORY)
      .map((l) => ({ role: l.role === 'you' ? 'user' : 'assistant', content: l.text }));

    const replyId = nextId.current++;
    setMood('think');
    face(0, -0.9);

    const reduce = reducedMotion();
    const ctrl = new AbortController();
    stops.current.push(() => ctrl.abort());
    const asked = performance.now();
    let full = '';
    let links: AgentLink[] | undefined;
    let written = 0;
    let started = false;
    let ended = false;
    let failed = false;
    let timer = 0;

    const tick = () => {
      const behind = full.length - written;
      if (behind > 0) {
        written += reduce ? behind : Math.max(1, Math.ceil(behind / 24));
        const shown = full.slice(0, written);
        update(replyId, { text: full, shown: written < full.length || !ended ? withoutOpenLink(shown) : shown });
        return;
      }
      if (!ended) return;
      window.clearInterval(timer);
      update(replyId, { text: full, shown: undefined, done: true, links, failed: failed || undefined });
      setHeard(pieces(full).map((p) => p.text).join('') + (failed ? ' You can retry.' : ''));
      later(() => {
        setMood('idle');
        face(0, 0);
      }, 240);
    };

    const begin = () => {
      if (started) return;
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
      if (!full) beginSoon();
      full += chunk;
    };

    streamReply(history, onText, ctrl.signal)
      .then((result) => {
        if (result === 'offline') {
          const scripted = answer(text);
          full = scripted.say;
          links = scripted.links;
          beginSoon();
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
    if (!text || mood === 'think' || !canTalk) return;
    setDraft('');
    stopAll();
    const you: Line = { id: nextId.current++, role: 'you', text };
    setLines((prev) => [...finish(prev), you]);
    respond(text, [...lines, you]);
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
    stopAll();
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

  const note = visit === 'arrive'
    ? 'The ship is bringing him in.'
    : visit === 'leave'
      ? 'The ship is taking him home.'
      : visit === 'gone'
        ? 'He left with the ship.'
        : mood === 'think' ? 'Thinking.' : mood === 'talk' ? 'Answering.' : 'The eyes follow the pointer.';

  return {
    lookRef, inputRef, mood, setMood, visit, setVisit, draft, setDraft, lines, heard, ready, busy, canTalk, last, note,
    ask, retry, stop, startOver, fly, face, look, lookFrom,
  };
}

export type CreatureChat = ReturnType<typeof useCreatureChat>;
