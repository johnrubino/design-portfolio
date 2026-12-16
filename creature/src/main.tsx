import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Creature, type Mood, type Visit } from './Creature';
import './stage.css';

const MOODS: Mood[] = ['idle', 'listen', 'think', 'talk'];

function clamp(n: number) {
  return Math.max(-1, Math.min(1, n));
}

/** A stage for the pebble: pointer look, the inner glow, and the saucer. */
function Stage() {
  const stageRef = useRef<HTMLElement>(null);
  const lookRef = useRef<HTMLDivElement>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [visit, setVisit] = useState<Visit>('arrive');

  const face = (x: number, y: number) => {
    lookRef.current?.style.setProperty('--lx', x.toFixed(3));
    lookRef.current?.style.setProperty('--ly', y.toFixed(3));
  };

  const fly = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (visit === 'gone') setVisit(reduce ? 'here' : 'arrive');
    else setVisit(reduce ? 'gone' : 'leave');
  };

  return (
    <main
      className="stage"
      ref={stageRef}
      onPointerMove={(e) => {
        const stage = stageRef.current;
        if (!stage || mood === 'think' || mood === 'talk') return;
        const r = stage.getBoundingClientRect();
        face(
          clamp(((e.clientX - r.left) / r.width - 0.5) * 2),
          clamp(((e.clientY - r.top) / r.height - 0.5) * 2),
        );
      }}
    >
      <div className={`creature-rig mood-${mood}`} data-visit={visit}>
        <span className="creature-shadow" aria-hidden="true" />
        <div ref={lookRef} className={`creature-bob mood-${mood}`} data-mood={mood}>
          <Creature mood={mood} visit={visit} onVisitDone={setVisit} />
        </div>
      </div>
      <div className="stage-actions">
        <button type="button" disabled={visit === 'arrive' || visit === 'leave'} onClick={fly}>
          {visit === 'gone' ? 'Bring him back' : 'Send him off'}
        </button>
        {MOODS.map((item) => (
          <button key={item} type="button" aria-pressed={mood === item} onClick={() => setMood(item)}>
            {item}
          </button>
        ))}
      </div>
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Stage />);
