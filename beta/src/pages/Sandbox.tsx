import { useEffect, useId, useRef, useState } from 'react';
import { Creature, type Mood, type Visit } from '../components/Creature';
import { Page } from '../components/Page';
import { pieces, withoutOpenLink } from '../sandbox/links';
import { streamReply, type Turn } from '../sandbox/live';
import { answer, type AgentLink } from '../sandbox/reply';
import '../styles/sandbox.css';

interface Line {
  id: number;
  role: 'you' | 'creature';
  /** Everything received so far. */
  text: string;
  /** The part already written out. Missing means the whole line is visible. */
  shown?: string;
  /** False while the reply is still arriving or being written out. */
  done?: boolean;
  /** Links from the scripted replies. Live replies carry theirs inline. */
  links?: AgentLink[];
  /** The visitor stopped this reply partway. */
  stopped?: boolean;
}

const STARTERS = ['What is he working on?', 'How does he use AI?', 'What has he written?', 'How do I reach him?'];

const OPENING: Line = {
  id: 0,
  role: 'creature',
  text: 'Hello. Ask what John is working on, what he has written, or how he uses AI.',
};

const TROUBLE = 'I lost the signal for a moment. Ask again, or email John.';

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
  const nextId = useRef(1);
  const [mood, setMood] = useState<Mood>('idle');
  const [visit, setVisit] = useState<Visit>('arrive');
  const [draft, setDraft] = useState('');
  const [lines, setLines] = useState<Line[]>([OPENING]);
  /** The last finished reply, for screen readers. */
  const [heard, setHeard] = useState('');
  const stops = useRef<Array<() => void>>([]);

  useEffect(() => () => {
    for (const stop of stops.current) stop();
  }, []);

  useEffect(() => {
    if (reducedMotion()) setVisit('here');
  }, []);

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
    setLines((prev) => prev
      .map((line) => (line.done === false
        ? { ...line, text: `${(line.shown ?? line.text).trimEnd()}…`, shown: undefined, done: true, stopped: true }
        : line))
      .filter((line) => line.role !== 'creature' || line.text || line.id === OPENING.id));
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

    const history: Turn[] = [...lines.filter((l) => l.id !== OPENING.id && l.done !== false), { id: -1, role: 'you' as const, text }]
      .slice(-HISTORY)
      .map((l) => ({ role: l.role === 'you' ? 'user' : 'assistant', content: l.text }));

    const you: Line = { id: nextId.current++, role: 'you', text };
    const replyId = nextId.current++;
    setLines((prev) => [...finish(prev), you]);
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
      update(replyId, { text: full, shown: undefined, done: true, links });
      setHeard(pieces(full).map((p) => p.text).join(''));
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
        full = full ? `${full.trimEnd()} …` : TROUBLE;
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

  const busy = mood === 'think' || lines.some((l) => l.done === false);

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
                  <p><Rich text={line.shown ?? line.text} /></p>
                  {line.stopped ? <p className="bubble-note">Stopped</p> : null}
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
            <label className="sec" htmlFor={askId}>Ask</label>
            <div className="ask-row">
              <input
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
