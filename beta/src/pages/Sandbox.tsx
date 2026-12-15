import { useEffect, useId, useRef, useState } from 'react';
import { Creature, type Mood, type Visit } from '../components/Creature';
import { Page } from '../components/Page';
import { answer, type AgentLink } from '../sandbox/reply';
import '../styles/sandbox.css';

interface Line {
  role: 'you' | 'creature';
  text: string;
  /** The part already written out. Missing means the whole line is visible. */
  shown?: string;
  links?: AgentLink[];
}

const STARTERS = ['What is he working on?', 'How does he use AI?', 'What has he written?', 'How do I reach him?'];

const OPENING: Line = {
  role: 'creature',
  text: 'Hello. Ask what John is working on, what he has written, or how he uses AI.',
};

/** He thinks, then the reply and the glow run together, one character at a time. */
const THINK_MS = 900;
const CHAR_MS = 28;

function clamp(n: number) {
  return Math.max(-1, Math.min(1, n));
}

/** A sandbox: the creature thinks, then the light inside him answers. */
export function Sandbox() {
  const askId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef<HTMLDivElement>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [visit, setVisit] = useState<Visit>('arrive');
  const [draft, setDraft] = useState('');
  const [lines, setLines] = useState<Line[]>([OPENING]);
  const stops = useRef<Array<() => void>>([]);

  useEffect(() => () => {
    for (const stop of stops.current) stop();
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setVisit('here');
  }, []);

  const stopAll = () => {
    for (const stop of stops.current) stop();
    stops.current = [];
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

  const finish = (prev: Line[]) => prev.map((line) => (
    line.shown == null || line.shown.length >= line.text.length ? line : { ...line, shown: line.text }
  ));

  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text || mood === 'think' || visit !== 'here') return;
    setDraft('');
    stopAll();
    const reply = answer(text);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setLines((prev) => [...finish(prev), { role: 'you', text }, { role: 'creature', text: reply.say, links: reply.links }]);
      setMood('idle');
      face(0, 0);
      return;
    }
    setLines((prev) => [...finish(prev), { role: 'you', text }]);
    setMood('think');
    face(0, -0.9);
    later(() => {
      const full = reply.say;
      setLines((prev) => [...prev, { role: 'creature', text: full, links: reply.links, shown: full.slice(0, 1) }]);
      setMood('talk');
      face(0.55, 0.1);
      let written = 1;
      const id = window.setInterval(() => {
        written += 1;
        setLines((prev) => {
          const copy = prev.slice();
          const last = copy[copy.length - 1];
          if (!last || last.role !== 'creature') return prev;
          copy[copy.length - 1] = { ...last, shown: full.slice(0, written) };
          return copy;
        });
        if (written >= full.length) {
          window.clearInterval(id);
          later(() => {
            setMood('idle');
            face(0, 0);
          }, 240);
        }
      }, CHAR_MS);
      stops.current.push(() => window.clearInterval(id));
    }, THINK_MS);
  };

  const note = visit === 'arrive'
    ? 'The ship is bringing him in.'
    : visit === 'leave'
      ? 'The ship is taking him home.'
      : visit === 'gone'
        ? 'He left with the ship.'
        : mood === 'think' ? 'Thinking.' : mood === 'talk' ? 'Answering.' : 'The eyes follow the pointer.';

  const fly = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (visit === 'gone') setVisit(reduce ? 'here' : 'arrive');
    else setVisit(reduce ? 'gone' : 'leave');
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
          <ol className="thread-log" aria-live="polite">
            {lines.map((line, i) => {
              const typing = line.shown != null && line.shown.length < line.text.length;
              const visible = line.shown ?? line.text;
              return (
              <li key={i} className={`bubble bubble-${line.role}`}>
                <p>
                  <span aria-hidden={line.shown != null ? true : undefined}>{visible}</span>
                  {line.shown != null ? <span className="sr-only">{line.text}</span> : null}
                </p>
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
                onChange={(e) => setDraft(e.target.value)}
                onFocus={() => { if (mood === 'idle') setMood('listen'); }}
                onBlur={() => { if (mood === 'listen') setMood('idle'); }}
              />
              <button className="btn btn-dark" type="submit">Send</button>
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
