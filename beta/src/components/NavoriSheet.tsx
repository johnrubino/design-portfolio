import { useLayoutEffect, useRef, useState } from 'react';
import { NAVORI, type StoryBlock } from '../content/pages';
import { Icon3D } from './Icon3D';
import '../styles/navori.css';

const labels: Record<string, string> = {
  overview: 'Overview', problem: 'The Problem', system: 'The System',
  chat: 'Why a Native App', design: 'The Design', reflection: 'Reflection',
};
const sections = NAVORI.sections;
const chapterId = (i: number) => 'navori-' + sections[i].id;

function Steps({ active, jump }: { active: number; jump: (index: number) => void }) {
  return (
    <ol className="story-steps">
      {sections.map((s, i) => (
        <li key={s.id} className={i < active ? 'past' : undefined}>
          <button type="button" aria-current={i === active ? 'step' : undefined}
            aria-controls={chapterId(i)} onClick={() => jump(i)}>
            <span className="step-number" aria-hidden="true">{i < active ? '✓' : i + 1}</span>
            {labels[s.id]}
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Keep all six sections in the prerendered Labs page for the guide's public knowledge. */
export function NavoriSheet({ target, close }: { target: string | null; close: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const sync = () => {
    const el = panel.current!;
    const y = el.scrollTop;
    let current = 0;
    el.querySelectorAll<HTMLElement>('.story-sec').forEach((section, i) => {
      if (section.offsetTop <= y + 120) current = i;
    });
    if (y > 0 && y + el.clientHeight >= el.scrollHeight - 2) current = sections.length - 1;
    setActive(current);
    setExpanded(y > 10);
  };

  const jump = (index: number, instant = false) => {
    const section = document.getElementById(chapterId(index))!;
    setMenuOpen(false);
    const smooth = !instant && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.current!.scrollTo({ top: index ? section.offsetTop - 20 : 0, behavior: smooth ? 'smooth' : 'instant' });
    section.querySelector('h2')?.focus({ preventScroll: true });
    if (!smooth) sync();
  };

  useLayoutEffect(() => {
    if (!target) return;
    const el = panel.current!;
    setMenuOpen(false);
    const index = sections.findIndex((_, i) => chapterId(i) === target);
    if (index >= 0 && !document.documentElement.classList.contains('guide-reveal')) jump(index, true);
    else {
      el.scrollTop = 0;
      sync();
      exit.current?.focus({ preventScroll: true });
    }
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  useLayoutEffect(() => {
    if (!target) return;
    const bar = document.querySelector<HTMLElement>('.bar')!;
    bar.inert = true;
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (menuOpen) {
          setMenuOpen(false);
          toggle.current?.focus();
        } else close();
      }
      // The persistent creature stays usable alongside the reader.
      if (e.key !== 'Tab') return;
      const controls = Array.from(document.querySelectorAll<HTMLElement>(
        ':is(#story, .cdock) :is(button:not(:disabled), a[href], input, [tabindex="0"])'
      )).filter(node => !node.closest('[inert]') && node.getClientRects().length);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const outside = (e: PointerEvent) => {
      if (menuOpen && !menu.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', outside);
    return () => {
      bar.inert = false;
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', outside);
    };
  }, [target, close, menuOpen]);

  return (
    <div id="story" className="story-overlay" role="dialog" aria-modal="true" aria-label="Navori case study"
      aria-owns={target ? 'portfolio-guide' : undefined} inert={!target}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="story-pane" data-expanded={expanded}>
        <button type="button" ref={exit} className="story-close" aria-label="Close case study" onClick={close}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" aria-hidden="true">
            <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
        <div className="story-reader" ref={panel} onScroll={sync} data-current-section={chapterId(active)}
          tabIndex={0} role="region" aria-label="Navori story">
          <div className="story-layout">
            <nav className="story-rail" aria-label="Case study sections">
              <div className="story-name">
                <span className="tile"><Icon3D id="lab" size={28} /></span>
                <div><span>Case study</span><strong>Navori</strong></div>
              </div>
              <Steps active={active} jump={jump} />
            </nav>
            <article className="story">
              {sections.map((s, i) => (
                <section key={s.id} id={chapterId(i)} className="story-sec">
                  <div className="story-kicker">
                    <span aria-hidden="true">{s.icon}</span>
                    <span className="story-label">{labels[s.id]}</span>
                    <span className="story-chapter">Navori · {i + 1} of {sections.length}</span>
                  </div>
                  <h2 tabIndex={-1}>{s.title}</h2>
                  {s.subtitle && <p className="story-intro">{s.subtitle}</p>}
                  {s.blocks.map(block)}
                </section>
              ))}
            </article>
          </div>
        </div>
        <nav className="story-mobile" ref={menu} aria-label="Case study sections">
          <button ref={toggle} className="story-picker" type="button" aria-expanded={menuOpen}
            aria-controls="story-menu" onClick={() => setMenuOpen(!menuOpen)}>
            <span className="story-counter">
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="16" pathLength="100" />
                <circle cx="18" cy="18" r="16" pathLength="100" strokeDasharray={100 * (active + 1) / sections.length + ' 100'} />
              </svg>
              {active + 1}<span className="sr-only"> of {sections.length}</span>
            </span>
            {labels[sections[active].id]}
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 10 4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div id="story-menu" hidden={!menuOpen}><Steps active={active} jump={jump} /></div>
        </nav>
      </div>
    </div>
  );
}

function block(b: StoryBlock, i: number) {
  if ('p' in b) return <p key={i} className="page-body">{b.p}</p>;
  if ('lead' in b) return <p key={i} className="page-body story-lead">{b.lead}</p>;
  if ('box' in b) return <div key={i} className="box"><div className="box-t">{b.box.title}</div><p>{b.box.text}</p></div>;
  if ('quote' in b) return <blockquote key={i} className="quote">{b.quote}</blockquote>;
  return (
    <dl key={i} className="facts tray">
      {b.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}
