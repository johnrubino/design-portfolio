import { useEffect, useId, useRef, useState } from 'react';
import { href } from '../routes';
import { loadDockOpen, saveDockOpen } from '../sandbox/memory';
import { clamp, reducedMotion, useCreatureChat } from '../sandbox/useCreatureChat';
import { ChatThread, CreatureRig } from './ChatThread';
import { CreatureStill, preloadGlass } from './Creature';
import '../styles/dock.css';

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M9.5 2.5h4v4M13.5 2.5L8.5 7.5M6.5 13.5h-4v-4M2.5 13.5l5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/**
 * The creature on every page: a small launcher in the corner whose eyes follow
 * the pointer, and a chat panel that opens from it. The launcher is the drawn
 * pebble; the 3D creature downloads only on hover or focus and shows only
 * once the panel is open. The panel shares the sandbox's tab memory, so the
 * conversation follows the visitor, and it reopens on the next page if it was open.
 */
export function Dock() {
  const chat = useCreatureChat();
  const titleId = useId();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const launchRef = useRef<HTMLButtonElement>(null);
  const eyesRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef(false);

  // Reopen if it was open on the last page (without taking focus from the page).
  useEffect(() => {
    if (loadDockOpen()) setOpen(true);
  }, []);

  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    chat.inputRef.current?.focus();
  }, [open, chat.inputRef]);

  // The launcher's eyes follow the pointer around the page.
  useEffect(() => {
    if (open || reducedMotion()) return undefined;
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      const el = eyesRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', clamp((x - (r.left + r.width / 2)) / (window.innerWidth / 2)).toFixed(3));
      el.style.setProperty('--ly', clamp((y - (r.top + r.height / 2)) / (window.innerHeight / 2)).toFixed(3));
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  const show = (next: boolean) => {
    setOpen(next);
    saveDockOpen(next);
    if (next) focusOnOpen.current = true;
    else launchRef.current?.focus();
  };

  return (
    <aside className={`cdock${open ? ' is-open' : ''}`} aria-label="Ask about John">
      {open ? (
        <section
          id={panelId}
          className="cdock-panel"
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(e) => {
            // Escape in the Ask box stops a reply first (it marks the event handled).
            if (e.key === 'Escape' && !e.defaultPrevented) {
              e.preventDefault();
              show(false);
            }
          }}
          onPointerMove={(e) => chat.lookFrom(stageRef.current, e.clientX, e.clientY)}
        >
          <header className="cdock-head">
            <div className="cdock-creature" ref={stageRef}>
              <CreatureRig chat={chat} />
            </div>
            <div className="cdock-title">
              <h2 className="cdock-t" id={titleId}>Ask about John</h2>
              <p className="cdock-note">{chat.note}</p>
              {chat.visit === 'gone' ? (
                <button type="button" className="btn cdock-back" onClick={chat.fly}>Bring him back</button>
              ) : null}
            </div>
            <div className="cdock-actions">
              <a className="cdock-icon" href={href('sandbox')} aria-label="Open the full chat" title="Open the full chat">
                <ExpandIcon />
              </a>
              <button type="button" className="cdock-icon" aria-label="Close the chat" title="Close" onClick={() => show(false)}>
                <CloseIcon />
              </button>
            </div>
          </header>
          <ChatThread chat={chat} scroll />
        </section>
      ) : null}
      <button
        ref={launchRef}
        type="button"
        className="cdock-launch"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? 'Close the chat' : 'Ask the creature about John'}
        onClick={() => show(!open)}
        onPointerEnter={preloadGlass}
        onFocus={preloadGlass}
      >
        {open ? <CloseIcon /> : <span className="cdock-eyes" ref={eyesRef}><CreatureStill mood="idle" /></span>}
      </button>
    </aside>
  );
}
