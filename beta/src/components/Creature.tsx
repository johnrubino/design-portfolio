import { useEffect, useState } from 'react';

export type Mood = 'idle' | 'listen' | 'think' | 'talk';

/**
 * The brand creature, drawn as vectors so the eyes, mouth and speck can move
 * on their own. Look direction comes from --lx and --ly on a parent.
 */
export function Creature({ mood }: { mood: Mood }) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let cancel = 0;
    let wait = 0;
    const wink = () => {
      setBlink(true);
      cancel = window.setTimeout(() => setBlink(false), 140);
      wait = window.setTimeout(wink, 2800 + Math.random() * 2200);
    };
    wait = window.setTimeout(wink, 1600);
    return () => {
      window.clearTimeout(cancel);
      window.clearTimeout(wait);
    };
  }, []);

  const talking = mood === 'talk';
  return (
    <svg
      className={`creature${blink ? ' is-blink' : ''}${talking ? ' is-talk' : ''}`}
      viewBox="0 0 512 512"
      aria-hidden="true"
    >
      <path className="face" fill="#C5E6F8" stroke="#141413" strokeWidth="8" strokeLinejoin="round" d="M96 250C96 150 150 108 256 108C362 108 416 150 416 250C416 352 360 404 256 404C152 404 96 352 96 250Z" />
      <g className="eye eye-l">
        <g className="lid">
          <ellipse cx="186" cy="246" rx="50" ry="58" fill="#141413" />
          <circle cx="204" cy="224" r="12" fill="#F6F0E4" />
          <circle cx="172" cy="264" r="4" fill="#F6F0E4" opacity=".7" />
        </g>
      </g>
      <g className="eye eye-r">
        <g className="lid">
          <ellipse cx="332" cy="240" rx="46" ry="54" fill="#141413" />
          <circle cx="348" cy="220" r="10" fill="#F6F0E4" />
          <circle cx="318" cy="258" r="3.5" fill="#F6F0E4" opacity=".7" />
        </g>
      </g>
      <circle className="speck" cx="136" cy="328" r="11" fill="#FF6B4A" />
      <path className="mouth" d="M200 348c22 18 80 16 104 0" fill="none" stroke="#141413" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
