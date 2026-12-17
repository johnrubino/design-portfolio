import { Button, Page, Segs } from '../components/Page';
import { RESUME as C } from '../content/pages';

/** Resume: copy from the live johnrubino.design/resume page, verbatim. */
export function Resume() {
  return (
    <Page id="resume">
      <div className="resume-head">
        <div>
          <p className="lede">{C.name}</p>
          <p className="page-body">{C.lede}</p>
        </div>
        <div className="btns"><Button link={{ href: C.pdf, text: C.pdfLabel }} dark /></div>
      </div>

      <ul className="contact">
        {C.contact.map((l) => (
          <li key={l.href}><a className="tl" href={l.href} {...(/^https?:/.test(l.href) ? { target: '_blank', rel: 'noopener' } : {})}>{l.text}</a></li>
        ))}
      </ul>

      <section className="resume-sec" aria-labelledby="resume-summary">
        <h2 className="sec" id="resume-summary">{C.summaryLabel}</h2>
        <p className="page-body resume-summary"><Segs segs={C.summary} /></p>
      </section>

      <section id="experience" className="resume-sec" aria-labelledby="resume-exp">
        <h2 className="sec" id="resume-exp">{C.experienceLabel}</h2>
        <ol className="roles tray">
          {C.roles.map((r) => (
            <li key={r.company} className="role">
              <div className="role-h">
                <h3 className="h-22">{r.company}</h3>
                <span className="role-m">{r.title} · {r.dates}</span>
              </div>
              {r.bullets && <ul className="role-b">{r.bullets.map((b, i) => <li key={i}><Segs segs={b} /></li>)}</ul>}
              {r.text && <p className="page-body"><Segs segs={r.text} /></p>}
            </li>
          ))}
        </ol>
      </section>
    </Page>
  );
}
