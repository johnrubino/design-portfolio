import { Component, useEffect, useRef, useState, type ComponentType, type ReactNode, type RefObject } from 'react';
import '../styles/creature.css';

export type Mood = 'idle' | 'listen' | 'think' | 'talk' | 'unsure' | 'navigate';
export type Visit = 'arrive' | 'here' | 'leave' | 'gone';
export interface RigProps {
  mood: Mood;
  visit: Visit;
  /** Where he looks (x, y), a piece of his reply arriving (pulse), and your recent keystrokes (typing). */
  motion: RefObject<{ x: number; y: number; pulse: number; typing: number }>;
  onVisitDone: (next: 'here' | 'gone') => void;
}

class GlassBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** The launcher stays usable during import and if the GPU can't draw the scene. */
export function Creature(props: RigProps) {
  const [Glass, setGlass] = useState<ComponentType<RigProps> | null>(null);
  const [fallback, setFallback] = useState(false);
  const done = useRef(props.onVisitDone);
  done.current = props.onVisitDone;
  const { visit, mood } = props;
  useEffect(() => {
    let gone = false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const load = () => {
      if (reduce.matches || !supportsGlass()) {
        setFallback(true);
        return;
      }
      import('./CreatureGlass').then(mod => {
        if (!gone && !reduce.matches) {
          setGlass(() => mod.CreatureGlass);
          setFallback(false);
        }
      }).catch(() => { if (!gone) setFallback(true); });
    };
    load();
    reduce.addEventListener('change', load);
    return () => { gone = true; reduce.removeEventListener('change', load); };
  }, []);

  useEffect(() => {
    if (visit === 'here' || visit === 'gone' || (Glass && !fallback)) return;
    const timer = window.setTimeout(() => done.current(visit === 'arrive' ? 'here' : 'gone'), fallback ? 0 : 1100);
    return () => window.clearTimeout(timer);
  }, [Glass, fallback, visit]);

  if (visit === 'gone') return <div className="creature-live" aria-hidden="true" />;
  if (Glass && !fallback) return (
    <GlassBoundary onFailure={() => setFallback(true)}><Glass {...props} /></GlassBoundary>
  );
  return visit === 'here' || fallback ? <CreatureStill mood={mood} /> : <div className="creature-live" aria-hidden="true" />;
}

let supported: boolean | undefined;
function supportsGlass() {
  if (supported === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    supported = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return supported;
}

/** The drawn pebble: the first paint, the reduced-motion creature, and the dock's launcher. */
export function CreatureStill({ mood }: { mood: Mood }) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let cancel = 0;
    let wait = 0;
    const wink = () => {
      setBlink(true);
      cancel = window.setTimeout(() => setBlink(false), 140);
      wait = window.setTimeout(wink, 2600 + Math.random() * 1800);
    };
    wait = window.setTimeout(wink, 1400);
    return () => {
      window.clearTimeout(cancel);
      window.clearTimeout(wait);
    };
  }, []);

  const talking = mood === 'talk';
  const thinking = mood === 'think';
  const stone = 'M118 262C118 168 168 112 256 112C344 112 394 168 394 262C394 356 348 408 256 408C164 408 118 356 118 262Z';
  return (
    <svg
      className={`creature${blink ? ' is-blink' : ''}${thinking ? ' is-think' : ''}${talking ? ' is-talk' : ''}`}
      viewBox="0 0 512 512"
      overflow="visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="creature-opal" cx="46%" cy="42%" r="64%">
          <stop offset="0%" stopColor="#F7FDFE" stopOpacity="0.12" />
          <stop offset="46%" stopColor="#D8F3F6" stopOpacity="0.34" />
          <stop offset="76%" stopColor="#C5E4EA" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#E7F2F3" stopOpacity="0.92" />
        </radialGradient>
        <radialGradient id="creature-rim" cx="50%" cy="48%" r="72%">
          <stop offset="58%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="84%" stopColor="#E7F1F2" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#D5E0E2" stopOpacity="0.95" />
        </radialGradient>
        <radialGradient id="creature-core" cx="42%" cy="36%" r="46%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="creature-eye" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#243846" />
          <stop offset="55%" stopColor="#0C141C" />
          <stop offset="100%" stopColor="#05080C" />
        </radialGradient>
        <clipPath id="creature-clip"><path d={stone} /></clipPath>
        <filter id="creature-bloom" x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="creature-mist" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="creature-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id="creature-blend" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id="creature-socket" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <g className="volume">
        <g className="gas" filter="url(#creature-bloom)">
          <path d={stone} fill="#D7E8EA" />
          <path className="ember" d={stone} fill="#E7D5C8" />
        </g>
        <g filter="url(#creature-mist)" opacity="0.85">
          <path d={stone} fill="#C9E8EE" />
        </g>
        <g clipPath="url(#creature-clip)">
          <g className="fire" filter="url(#creature-blend)">
            <ellipse cx="252" cy="268" rx="108" ry="96" fill="#F3CDB8" opacity="0.9" />
            <ellipse cx="214" cy="250" rx="78" ry="68" fill="#E4EBD8" opacity="0.55" />
            <ellipse cx="296" cy="274" rx="72" ry="64" fill="#F0D8DC" opacity="0.5" />
            <ellipse cx="250" cy="258" rx="46" ry="40" fill="#FFF4E8" opacity="0.9" />
          </g>
        </g>
        <path className="face" d={stone} fill="url(#creature-opal)" />
        <g clipPath="url(#creature-clip)">
          <path d={stone} fill="url(#creature-rim)" />
        </g>
      </g>
      <g clipPath="url(#creature-clip)">
        <ellipse className="core" cx="214" cy="188" rx="70" ry="48" fill="url(#creature-core)" opacity="0.55" />
        <ellipse className="shine" cx="190" cy="168" rx="40" ry="14" fill="#FFFFFF" opacity="0.45" />
      </g>
      <g className="surface">
        <g className="eye eye-l">
          <g className="lid">
            <ellipse cx="190" cy="252" rx="46" ry="52" fill="#062433" opacity="0.28" filter="url(#creature-socket)" />
            <ellipse cx="190" cy="248" rx="40" ry="46" fill="url(#creature-eye)" />
            <ellipse cx="190" cy="266" rx="28" ry="16" fill="#000000" opacity="0.28" />
            <ellipse cx="178" cy="232" rx="12" ry="7" fill="#FFFFFF" opacity="0.75" />
            <circle cx="202" cy="258" r="3" fill="#FFFFFF" opacity="0.4" />
          </g>
        </g>
        <g className="eye eye-r">
          <g className="lid">
            <ellipse cx="326" cy="246" rx="42" ry="48" fill="#062433" opacity="0.28" filter="url(#creature-socket)" />
            <ellipse cx="326" cy="242" rx="36" ry="42" fill="url(#creature-eye)" />
            <ellipse cx="326" cy="258" rx="24" ry="14" fill="#000000" opacity="0.28" />
            <ellipse cx="316" cy="228" rx="11" ry="6.5" fill="#FFFFFF" opacity="0.75" />
            <circle cx="336" cy="252" r="2.5" fill="#FFFFFF" opacity="0.4" />
          </g>
        </g>
        <g className="speck" filter="url(#creature-soft)">
          <circle cx="156" cy="328" r="16" fill="#F0C2B0" opacity="0.7" />
          <circle cx="152" cy="324" r="5" fill="#FFF8F4" opacity="0.8" />
        </g>
      </g>
    </svg>
  );
}
