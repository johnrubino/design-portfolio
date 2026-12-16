import { useEffect, useId, useRef, useState } from 'react';
import { Creature, type Mood, type Visit } from '../components/Creature';
import { Page } from '../components/Page';
import { pieces, withoutOpenLink } from '../sandbox/links';
import { streamReply, type Turn } from '../sandbox/live';
import { loadConversation, loadVisit, saveConversation, saveVisit, type Line } from '../sandbox/memory';
import { answer, type AgentLink } from '../sandbox/reply';
import '../styles/sandbox.css';

const STARTERS = ['What is he working on?', 'How does he use AI?', 'What has he written?', 'How do I reach him?'];

const OPENING: Line = {
  id: 0,
  role: 'creature',
  text: 'Hello. Ask what John is working on, what he has written, or how he uses AI.',
};

// TODO(john): placeholder microcopy for a dropped reply.
const TROUBLE = 'I lost the signal before I could answer.';

/** He thinks at least this long, so the look up reads before he answers. */
const THINK_MS = 700;
/** One tick of the writing. Each tick writes a few characters, more when the reply is ahead. */
const CHAR_MS = 28;
/** History sent with each question. */
const HISTORY = 10;

function clamp(n: number) {
  return Math.max(-1, Math.min(1, n));
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** A reply's text with its safe links as anchors. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {pieces(text).map((p, i) => (p.href
        ? <a key={i} href={p.href} {...(p.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{p.text}</a>
        : <span key={i}>{p.text}</span>))}
    </>
  );
}

/** A sandbox: the creature thinks, then the light inside him answers. */
export function Sandbox() {
  const askId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const [mood, setMood] = useState<Mood>('idle');
  const [visit, setVisit] = useState<Visit>('arrive');
  const [draft, setDraft] = useState('');
  const [lines, setLines] = useState<Line[]>([OPENING]);
  /** The last finished reply, for screen readers. */
  const [heard, setHeard] = useState('');
  /** True once the conversation has been restored from this tab's memory. */
  const [ready, setReady] = useState(false);
  const stops = useRef<Array<() => void>>([]);
  const busy = mood === 'think' || lines.some((l) => l.done === false);
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => () => {
    for (const stop of stops.current) stop();
  }, []);

  // Pick up where the visitor left off in this tab: the conversation, and
  // whether he has already arrived (the saucer plays once per session).
  // The page is prerendered without either, so this runs after hydration.
  useEffect(() => {
    const saved = loadConversation();
    if (saved.length) {
      setLines([OPENING, ...saved]);
      nextId.current = saved.length + 1;
    }
    const seen = loadVisit();
    if (seen) setVisit(seen);
    else if (reducedMotion()) setVisit('here');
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

  useEffect(() => {
    if (ready && (visit === 'here' || visit === 'gone')) saveVisit(visit);
  }, [ready, visit]);

  const finish = (prev: Line[]) => prev.map((line) => (line.done === false ? { ...line, shown: undefined, done: true } : line));

  const stopAll = () => {
    for (const stop of stops.current) stop();
    stops.current = [];
    setLines(finish);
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

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    stops.current.push(() => window.clearTimeout(id));
  };

  const face = (x: number, y: number) => {
    const el = lookRef.current;
    if (!el) return;
    el.style.setProperty('--lx', x.toFixed(3));
    el.style.setProperty('--ly', y.toFixed(3));
  };

  const look = (x: number, y: number) => {
    if (mood === 'think' || mood === 'talk') return;
    face(x, y);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    look(clamp(((e.clientX - r.left) / r.width - 0.5) * 2), clamp(((e.clientY - r.top) / r.height - 0.5) * 2));
  };

  const update = (id: number, change: Partial<Line>) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...change } : line)));
  };

  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text || mood === 'think' || visit !== 'here') return;
    setDraft('');
    stopAll();
    const you: Line = { id: nextId.current++, role: 'you', text };
    setLines((prev) => [...finish(prev), you]);
    respond(text, [...lines, you]);
  };

  /** Ask the same question again in place of a dropped or stopped reply. */
  const retry = (id: number) => {
    const at = lines.findIndex((l) => l.id === id);
    const question = lines.slice(0, at).reverse().find((l) => l.role === 'you');
    if (at < 0 || !question || busy || visit !== 'here') return;
    // The Retry button goes away with the reply, so keep focus in the conversation.
    // Focus first: the input's own focus handler would otherwise undo "think".
    inputRef.current?.focus();
    stopAll();
    setLines((prev) => prev.filter((l) => l.id !== id));
    respond(question.text, lines.slice(0, at));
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

  const note = visit === 'arrive'
    ? 'The ship is bringing him in.'
    : visit === 'leave'
      ? 'The ship is taking him home.'
      : visit === 'gone'
        ? 'He left with the ship.'
        : mood === 'think' ? 'Thinking.' : mood === 'talk' ? 'Answering.' : 'The eyes follow the pointer.';

  const fly = () => {
    stopAll();
    setMood('idle');
    face(0, 0);
    const reduce = reducedMotion();
    if (visit === 'gone') setVisit(reduce ? 'here' : 'arrive');
    else setVisit(reduce ? 'gone' : 'leave');
  };

  const last = lines[lines.length - 1];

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

  return (
    <Page id="sandbox">
      <p className="lede">A creature you can talk to. It answers from the public pages on this site.</p>
      <div className="sandbox" onPointerMove={onPointerMove}>
        <div className="stage" ref={stageRef}>
          <div className={`creature-rig mood-${mood}`} data-visit={visit}>
            <span className="creature-shadow" aria-hidden="true" />
            <div ref={lookRef} className={`creature-bob mood-${mood}`} data-mood={mood}>
              <Creature mood={mood} visit={visit} onVisitDone={setVisit} />
            </div>
          </div>
          <p className="stage-note">{note}</p>
          <div className="stage-actions">
            <button type="button" className="btn" disabled={visit === 'arrive' || visit === 'leave'} onClick={fly}>
              {visit === 'gone' ? 'Bring him back' : 'Send him off'}
            </button>
          </div>
        </div>

        <div className="thread">
          <p className="sr-only" aria-live="polite">{busy ? '' : heard}</p>
          <ol className="thread-log">
            {lines.map((line) => {
              const typing = line.done === false;
              return (
                <li key={line.id} className={`bubble bubble-${line.role}`}>
                  {/* Screen readers hear a reply once, when it's complete, from the live line above. */}
                  {line.text || line.shown ? <p><Rich text={line.shown ?? line.text} /></p> : null}
                  {line.stopped || line.failed || line.interrupted ? (
                    <div className="bubble-foot">
                      {/* A dropped reply with no words already says so; the label is for partial ones. */}
                      {line.stopped || line.interrupted || line.text !== TROUBLE ? (
                        <p className="bubble-note">{line.stopped ? 'Stopped' : line.interrupted ? 'Interrupted' : 'Reply dropped'}</p>
                      ) : null}
                      {line.id === last?.id && !busy && visit === 'here' ? (
                        <button type="button" className="btn btn-retry" onClick={() => retry(line.id)}>
                          <span className="retry-glyph" aria-hidden="true">↻</span>Retry
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {!typing && line.links && line.links.length > 0 ? (
                    <p className="bubble-links">
                      {line.links.map((l) => (
                        <a key={l.href} href={l.href} {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{l.text}</a>
                      ))}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
          <form
            className="ask"
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
            }}
          >
            <div className="ask-head">
              <label className="sec" htmlFor={askId}>Ask</label>
              {lines.length > 1 && !busy ? (
                <button type="button" className="text-btn" onClick={startOver}>Start over</button>
              ) : null}
            </div>
            <div className="ask-row">
              <input
                ref={inputRef}
                id={askId}
                value={draft}
                maxLength={800}
                autoComplete="off"
                onChange={(e) => setDraft(e.target.value)}
                onFocus={() => { if (mood === 'idle') setMood('listen'); }}
                onBlur={() => { if (mood === 'listen') setMood('idle'); }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && busy) {
                    e.preventDefault();
                    stop();
                  }
                }}
              />
              {/* One button that swaps, so focus stays on it. preventDefault keeps a
                  Stop click from submitting once it has turned back into Send. */}
              {busy ? (
                <button
                  key="send"
                  className="btn btn-dark"
                  type="button"
                  aria-label="Stop answering"
                  onClick={(e) => {
                    e.preventDefault();
                    stop();
                  }}
                >
                  <span className="stop-glyph" aria-hidden="true" />Stop
                </button>
              ) : (
                <button key="send" className="btn btn-dark" type="submit">Send</button>
              )}
            </div>
          </form>
          <ul className="starters">
            {STARTERS.map((s) => (
              <li key={s}><button type="button" className="btn" onClick={() => ask(s)}>{s}</button></li>
            ))}
          </ul>
        </div>
      </div>
    </Page>
  );
}
