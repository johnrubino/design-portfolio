import { useEffect, useState } from 'react';
import { CaseBlocks } from '../components/CaseBlocks';
import { DeepDive } from '../components/DeepDive';
import type { CaseStudy } from '../content/cases';
import { SITE } from '../content/site';
import { href, type RouteId } from '../routes';

/** The section in view, for the side nav, as on the hiring link's stepper. */
function useCurrent(ids: string[]) {
  const [current, setCurrent] = useState(ids[0]);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting);
      const first = ids.find((id) => seen.get(id));
      if (first) setCurrent(first);
    }, { rootMargin: '-30% 0px -60% 0px' });
    for (const id of ids) { const el = document.getElementById(id); if (el) io.observe(el); }
    return () => io.disconnect();
  }, [ids]);
  return current;
}

/**
 * A case study as on the hiring link: the same sections and side nav, showing a
 * preview of each, then the full study behind the case-study password.
 */
export function CaseStudyPage({ c, id }: { c: CaseStudy; id: RouteId }) {
  const ids = c.sections.map((s) => `cs-${s.id}`);
  const current = useCurrent(ids);
  return (
    <article className={`page case l-${c.line}`} aria-labelledby={`h-${id}`}>
      <div className="page-in">
        <a className="case-back tl" href={href('home')}>← All work</a>
        <p className="case-k work-k">{c.sub}<span className="work-status">{c.status}</span></p>
        <h1 className="page-t" id={`h-${id}`}>{c.name}</h1>
        <DeepDive slug={c.slug} name={c.name} title={c.deep.title} text={c.deep.text}>
          <div className="case-grid">
            <nav className="case-rail" aria-label="Sections">
              <ol>
                {c.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#cs-${s.id}`} aria-current={current === `cs-${s.id}` ? 'location' : undefined}>
                      <span aria-hidden="true">{s.icon}</span>{s.nav}
                    </a>
                  </li>
                ))}
                <li><a href="#full-study" className="case-rail-lock">Full case study</a></li>
              </ol>
            </nav>
            <div className="case-main">
              <p className="case-badge">Preview</p>
              {c.sections.map((s, i) => (
                <section key={s.id} id={`cs-${s.id}`} className="case-sec" aria-labelledby={`cs-${s.id}-h`}>
                  {s.part && <p className="deep-part"><span>{s.part.label}</span> {s.part.title}</p>}
                  <p className="case-icon" aria-hidden="true">{s.icon}</p>
                  <h2 className="case-h" id={`cs-${s.id}-h`}>{s.title}</h2>
                  {s.lead && <p className="lede">{s.lead}</p>}
                  {s.facts && (
                    <dl className="facts">
                      {c.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
                    </dl>
                  )}
                  <CaseBlocks blocks={s.blocks} eagerFirst={i < 2} />
                  {s.more && (
                    <p className="case-more"><a href="#full-study">In the full study</a>: {s.more}</p>
                  )}
                </section>
              ))}
            </div>
          </div>
        </DeepDive>
      </div>
      <div className="foot page-foot"><span>{SITE.footer}</span><span>{c.name}</span></div>
    </article>
  );
}
