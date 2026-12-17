import { useLayoutEffect, useRef, useState } from 'react';
import GradientASCII from '../components/GradientASCII';
import { Icon3D } from '../components/Icon3D';
import { NavoriSheet } from '../components/NavoriSheet';
import { Page } from '../components/Page';
import { LABS as C, NAVORI } from '../content/pages';

function storyHash() {
  const id = location.hash.slice(1);
  return id === 'navori' || NAVORI.sections.some(s => id === 'navori-' + s.id) ? id : null;
}

export function Labs() {
  const [story, setStory] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const open = (id: string) => {
    if (!storyHash()) history.pushState({ ...history.state, navori: true }, '', '#' + id);
    else history.replaceState(history.state, '', '#' + id);
    setStory(id);
  };
  const close = () => {
    if (history.state?.navori) history.back();
    else {
      history.replaceState(history.state, '', location.pathname + location.search);
      setStory(null);
    }
  };

  useLayoutEffect(() => {
    const sync = () => setStory(storyHash());
    const guide = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (NAVORI.sections.some(s => id === 'navori-' + s.id)) open(id);
    };
    sync();
    window.addEventListener('creature:open-story', guide);
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('creature:open-story', guide);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  useLayoutEffect(() => {
    if (!story && wasOpen.current) trigger.current?.focus({ preventScroll: true });
    wasOpen.current = !!story;
  }, [story]);

  return (
    <>
      <div inert={!!story}>
        <Page id="labs">
          {/* Plays its intro once on arrival; the warm ramp swaps React Bits' blues for the site's line colours. */}
          <GradientASCII className="labs-ascii" lightMode shape="pinch" clickEffect="burst"
            colors={['#F2EFE8', '#D4C09A', '#E8A317', '#FF6B4A']}
            fontFamily="'Google Sans', ui-monospace, monospace" cellSize={16} glow={0.15} grain={0.05} />
          <p className="lede">{C.intro}</p>
          <ul className="labs tray">
            {C.projects.map(p => (
              <li key={p.name} className={p.story ? 'lab lab-readable' : 'lab'}>
                <span className="lab-head">
                  <span className="tile"><Icon3D id="lab" size={22} /></span>
                  <span className={p.status === 'Building' ? 'status live' : 'status'}>{p.status}</span>
                </span>
                <h2 className="h-22">{p.name}</h2>
                <p className="page-body">{p.text}</p>
                {p.story && (
                  <button ref={trigger} type="button" className="btn lab-story" aria-haspopup="dialog"
                    aria-expanded={!!story} aria-controls="story" onClick={() => open('navori')}>
                    {p.story} <span aria-hidden="true">↗</span>
                  </button>
                )}
                <div className="lab-stack">
                  <span className="sec">{p.stackLabel}</span>
                  <ul className="chips">{p.stack.map(t => <li key={t}>{t}</li>)}</ul>
                </div>
              </li>
            ))}
          </ul>
        </Page>
      </div>
      <NavoriSheet target={story} close={close} />
    </>
  );
}
