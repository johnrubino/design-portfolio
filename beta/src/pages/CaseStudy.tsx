import { DeepDive } from '../components/DeepDive';
import type { CaseImage, CaseStudy } from '../content/cases';
import { SITE } from '../content/site';
import { href, type RouteId } from '../routes';

function Figure({ img, eager = false }: { img: CaseImage; eager?: boolean }) {
  return (
    <figure className="case-fig">
      <img src={img.src} alt={img.alt} width={img.w} height={img.h} loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
      <figcaption>{img.caption}</figcaption>
    </figure>
  );
}

/**
 * A case study's public trailer, in the eight parts of the portfolio plan's
 * Phase 3 template, then the full study behind the password.
 */
export function CaseStudyPage({ c, id }: { c: CaseStudy; id: RouteId }) {
  return (
    <article className={`page case l-${c.line}`} aria-labelledby={`h-${id}`}>
      <div className="page-in">
        <a className="case-back tl" href={href('home')}>← All work</a>
        <p className="case-k work-k">{c.sub}<span className="work-status">{c.status}</span></p>
        <h1 className="page-t" id={`h-${id}`}>{c.name}</h1>
        <p className="lede">{c.summary}</p>
        <dl className="facts">
          {c.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        </dl>

        <section className="case-sec" aria-labelledby="case-problem">
          <h2 className="case-h" id="case-problem">The problem</h2>
          {c.problem.text.map((p) => <p key={p} className="page-body">{p}</p>)}
          <Figure img={c.problem.image} />
        </section>

        <section className="case-sec" aria-labelledby="case-design">
          <h2 className="case-h" id="case-design">The design</h2>
          {c.final.map((img, i) => <Figure key={img.src} img={img} eager={i === 0} />)}
        </section>

        <section className="case-sec" aria-labelledby="case-role">
          <h2 className="case-h" id="case-role">My role</h2>
          <p className="page-body">{c.role}</p>
        </section>

        <section className="case-sec" aria-labelledby="case-insights">
          <h2 className="case-h" id="case-insights">What we learned, and what I did about it</h2>
          <ol className="case-pairs">
            {c.insights.map((x) => (
              <li key={x.insight}>
                <p><span className="case-l">Insight</span>{x.insight}</p>
                <p><span className="case-l">Decision</span>{x.decision}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="case-sec" aria-labelledby="case-tradeoffs">
          <h2 className="case-h" id="case-tradeoffs">Trade-offs</h2>
          {c.tradeoffs.map((t) => (
            <div key={t.title} className="case-t">
              <h3 className="h-22">{t.title}</h3>
              <p className="page-body">{t.text}</p>
            </div>
          ))}
        </section>

        <section className="case-sec" aria-labelledby="case-outcome">
          <h2 className="case-h" id="case-outcome">Outcome</h2>
          <p className="lede">{c.outcome.lead}</p>
          <ul className="case-proof">{c.outcome.proof.map((p) => <li key={p} className="page-body">{p}</li>)}</ul>
          {c.outcome.quote && (
            <figure className="deep-quote"><blockquote>{c.outcome.quote.text}</blockquote><figcaption>{c.outcome.quote.by}</figcaption></figure>
          )}
          <div className="deep-table"><table>
            <thead><tr><th scope="col">What changed</th><th scope="col">What it enabled</th></tr></thead>
            <tbody>{c.outcome.changes.map((r) => <tr key={r.what}><td>{r.what}</td><td>{r.enabled}</td></tr>)}</tbody>
          </table></div>
        </section>

        <section className="case-sec" aria-labelledby="case-motion">
          <h2 className="case-h" id="case-motion">{c.motion.title}</h2>
          <p className="page-body">{c.motion.text}</p>
          <Figure img={c.motion.image} />
        </section>

        <section className="case-sec" aria-labelledby="case-next">
          <h2 className="case-h" id="case-next">What I’d do next</h2>
          <p className="page-body">{c.next}</p>
        </section>

        <DeepDive slug={c.slug} name={c.name} title={c.deep.title} text={c.deep.text} />
      </div>
      <div className="foot page-foot"><span>{SITE.footer}</span><span>{c.name}</span></div>
    </article>
  );
}
