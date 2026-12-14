import { useEffect, useId, useRef, useState } from 'react';
import { Creature, type Mood } from '../components/Creature';
import { Page } from '../components/Page';
import { answer, type AgentLink } from '../sandbox/reply';
import '../styles/sandbox.css';

interface Line {
  role: 'you' | 'creature';
  text: string;
  links?: AgentLink[];
}

const STARTERS = ['What is he working on?', 'How does he use AI?', 'What has he written?', 'How do I reach him?'];

const OPENING: Line = {
  role: 'creature',
  text: 'Hello. Ask what John is working on, what he has written, or how he uses AI.',
};

function clamp(n: number) {
  return Math.max(-1, Math.min(1, n));
}

/** Long enough to finish the sentence, and short enough that he settles again. */
function talkFor(text: string) {
  return Math.min(5200, Math.max(1600, 700 + text.length * 28));
}

/** A sandbox: the creature moves, and answers from the public pages. */
export function Sandbox() {
  const askId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef<HTMLDivElement>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [draft, setDraft] = useState('');
  const [lines, setLines] = useState<Line[]>([OPENING]);
  const timers = useRef<number[]>([]);

  useEffect(() => () => {
    for (const t of timers.current) window.clearTimeout(t);
  }, []);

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

  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text || mood === 'think') return;
    setDraft('');
    setLines((prev) => [...prev, { role: 'you', text }]);
    setMood('think');
    face(0, -0.75);
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    const think = window.setTimeout(() => {
      const reply = answer(text);
      setLines((prev) => [...prev, { role: 'creature', text: reply.say, links: reply.links }]);
      setMood('talk');
      face(0.7, 0.15);
      const done = window.setTimeout(() => {
        setMood('idle');
        face(0, 0);
      }, talkFor(reply.say));
      timers.current.push(done);
    }, 480);
    timers.current.push(think);
  };

  return (
    <Page id="sandbox">
      <p className="lede">A creature you can talk to. It answers from the public pages on this site.</p>
      <div className="sandbox" onPointerMove={onPointerMove}>
        <div className="stage" ref={stageRef}>
          <div className={`creature-rig mood-${mood}`}>
            <span className="creature-shadow" aria-hidden="true" />
            <div ref={lookRef} className={`creature-bob mood-${mood}`} data-mood={mood}>
              <Creature mood={mood} />
            </div>
          </div>
          <p className="stage-note">He stays still until he answers. The eyes follow the pointer.</p>
        </div>

        <div className="thread">
          <ol className="thread-log" aria-live="polite">
            {lines.map((line, i) => (
              <li key={i} className={`bubble bubble-${line.role}`}>
                <p>{line.text}</p>
                {line.links && line.links.length > 0 ? (
                  <p className="bubble-links">
                    {line.links.map((l) => (
                      <a key={l.href} href={l.href} {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{l.text}</a>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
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
