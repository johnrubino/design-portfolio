import { useRef, useState } from 'react';
import { Icon3D } from '../components/Icon3D';
import { Page } from '../components/Page';
import { LABS as C, NAVORI, type StoryBlock } from '../content/pages';

/** Labs: copy from the live johnrubino.design/labs page, verbatim, including the Navori story. */
export function Labs() {
  const [story, setStory] = useState(false);
  const storyRef = useRef<HTMLDivElement>(null);
  const open = () => {
    setStory((v) => {
      if (!v) requestAnimationFrame(() => storyRef.current?.focus({ preventScroll: false }));
      return !v;
    });
  };

  return (
    <Page id="labs">
      <p className="lede">{C.intro}</p>

      <ul className="labs tray">
        {C.projects.map((p) => (
          <li key={p.name} className="lab">
            <span className="lab-head">
              <span className="tile"><Icon3D id="lab" size={22} /></span>
              <span className={`status${p.status === 'Building' ? ' live' : ''}`}>{p.status}</span>
            </span>
            <h2 className="h-22">{p.name}</h2>
            <p className="page-body">{p.text}</p>
            {p.story && (
              <button type="button" className="btn lab-story" aria-expanded={story} aria-controls="story" onClick={open}>
                {p.story}
              </button>
            )}
            <div className="lab-stack">
              <span className="sec">{p.stackLabel}</span>
              <ul className="chips">{p.stack.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </li>
        ))}
      </ul>

      <div className={`xw${story ? ' open' : ''}`} id="story" inert={!story}>
        <div className="xi">
          <article className="story" ref={storyRef} tabIndex={-1} aria-label="Navori: the story">
            {NAVORI.sections.map((s) => (
              <section key={s.id} className="story-sec">
                <div className="story-h">
                  <span className="tile story-icon" aria-hidden="true">{s.icon}</span>
                  <h2 className="h-22">{s.title}</h2>
                </div>
                {s.subtitle && <p className="lede-sm">{s.subtitle}</p>}
                {s.blocks.map(block)}
              </section>
            ))}
          </article>
        </div>
      </div>
    </Page>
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
