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
  const face = 'M96 250C96 150 150 108 256 108C362 108 416 150 416 250C416 352 360 404 256 404C152 404 96 352 96 250Z';
  return (
    <svg
      className={`creature${blink ? ' is-blink' : ''}${talking ? ' is-talk' : ''}`}
      viewBox="0 0 512 512"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="creature-gel" cx="40%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#F8FDFF" />
          <stop offset="38%" stopColor="#D4F3FC" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#7EBFDF" stopOpacity="0.42" />
        </radialGradient>
        <radialGradient id="creature-core" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id="creature-gas" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id="creature-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <g className="gas" filter="url(#creature-gas)">
        <path d={face} fill="#C9EEFB" />
      </g>
      <g className="gel">
        <path className="face" d={face} fill="url(#creature-gel)" stroke="#FFFFFF" strokeWidth="3" strokeOpacity="0.8" />
        <ellipse className="core" cx="230" cy="230" rx="78" ry="64" fill="url(#creature-core)" />
        <ellipse className="shine" cx="196" cy="176" rx="62" ry="28" fill="#FFFFFF" opacity="0.72" filter="url(#creature-soft)" />
        <g className="eye eye-l">
          <g className="lid">
            <ellipse cx="186" cy="246" rx="50" ry="58" fill="#1C4A66" fillOpacity="0.72" />
            <ellipse cx="176" cy="232" rx="22" ry="16" fill="#FFFFFF" opacity="0.28" />
            <circle cx="204" cy="224" r="12" fill="#FFFFFF" />
            <circle cx="172" cy="264" r="4" fill="#FFFFFF" opacity="0.7" />
          </g>
        </g>
        <g className="eye eye-r">
          <g className="lid">
            <ellipse cx="332" cy="240" rx="46" ry="54" fill="#1C4A66" fillOpacity="0.72" />
            <ellipse cx="322" cy="228" rx="18" ry="14" fill="#FFFFFF" opacity="0.28" />
            <circle cx="348" cy="220" r="10" fill="#FFFFFF" />
            <circle cx="318" cy="258" r="3.5" fill="#FFFFFF" opacity="0.7" />
          </g>
        </g>
        <circle className="speck" cx="136" cy="328" r="11" fill="#FF6B4A" fillOpacity="0.8" />
        <circle cx="132" cy="324" r="3" fill="#FFFFFF" opacity="0.7" />
        <path className="mouth" d="M200 348c22 18 80 16 104 0" fill="none" stroke="#3E7A98" strokeWidth="5" strokeOpacity="0.55" strokeLinecap="round" />
      </g>
    </svg>
  );
}
