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
        <radialGradient id="creature-gel" cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#F7FCFF" />
          <stop offset="28%" stopColor="#D2F0FB" />
          <stop offset="62%" stopColor="#8FCBE6" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#2F6F90" stopOpacity="0.72" />
        </radialGradient>
        <radialGradient id="creature-shade" cx="68%" cy="78%" r="62%">
          <stop offset="0%" stopColor="#1A5270" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#1A5270" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1A5270" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="creature-core" cx="38%" cy="32%" r="48%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="creature-eye" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#243846" />
          <stop offset="55%" stopColor="#0C141C" />
          <stop offset="100%" stopColor="#05080C" />
        </radialGradient>
        <clipPath id="creature-clip"><path d={face} /></clipPath>
        <filter id="creature-gas" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id="creature-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="creature-socket" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <g className="gas" filter="url(#creature-gas)">
        <path d={face} fill="#C9EEFB" />
      </g>
      <g className="gel">
        <path className="face" d={face} fill="url(#creature-gel)" />
        <g clipPath="url(#creature-clip)">
          <path d={face} fill="url(#creature-shade)" />
          <ellipse className="core" cx="210" cy="200" rx="96" ry="78" fill="url(#creature-core)" />
          <ellipse className="shine" cx="188" cy="164" rx="54" ry="22" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="214" cy="188" rx="28" ry="10" fill="#FFFFFF" opacity="0.45" filter="url(#creature-soft)" />
        </g>
        <g className="eye eye-l">
          <g className="lid">
            <ellipse cx="186" cy="250" rx="56" ry="64" fill="#062433" opacity="0.45" filter="url(#creature-socket)" />
            <ellipse cx="186" cy="246" rx="50" ry="58" fill="url(#creature-eye)" />
            <ellipse cx="186" cy="268" rx="36" ry="22" fill="#000000" opacity="0.35" />
            <ellipse cx="172" cy="226" rx="16" ry="10" fill="#FFFFFF" opacity="0.9" />
            <circle cx="200" cy="258" r="4" fill="#FFFFFF" opacity="0.45" />
          </g>
        </g>
        <g className="eye eye-r">
          <g className="lid">
            <ellipse cx="332" cy="244" rx="52" ry="60" fill="#062433" opacity="0.45" filter="url(#creature-socket)" />
            <ellipse cx="332" cy="240" rx="46" ry="54" fill="url(#creature-eye)" />
            <ellipse cx="332" cy="260" rx="32" ry="20" fill="#000000" opacity="0.35" />
            <ellipse cx="320" cy="222" rx="14" ry="9" fill="#FFFFFF" opacity="0.9" />
            <circle cx="344" cy="252" r="3.5" fill="#FFFFFF" opacity="0.45" />
          </g>
        </g>
        <g className="speck">
          <circle cx="136" cy="328" r="11" fill="#FF6B4A" />
          <circle cx="132" cy="324" r="3.5" fill="#FFFFFF" opacity="0.85" />
        </g>
        <path className="mouth" d="M200 348c22 18 80 16 104 0" fill="none" stroke="#1A4A64" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
