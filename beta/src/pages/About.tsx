import headshot from '../assets/headshot.webp';
import { Button, Page, Segs } from '../components/Page';
import { ABOUT as C, type AboutBlock } from '../content/pages';
import { href } from '../routes';

/** About: copy from the live johnrubino.design/about page, verbatim. */
export function About() {
  // The live page's "View Work" button pointed at the old home page; send it to Home here.
  const cta = C.cta.links.map((l) => (l.href === 'index.html' ? { ...l, href: href('home') } : l));
  return (
    <Page id="about">
      <div className="about-hero">
        <span className="tile about-photo"><img src={headshot} alt="John Rubino" width="256" height="256" decoding="async" /></span>
        <div>
          <p className="lede">{C.title}</p>
          <p className="page-body"><Segs segs={C.bio} /></p>
          <div className="btns">
            {C.links.map((l) => <Button key={l.text} link={l} dark={l.href.startsWith('mailto:')} />)}
          </div>
        </div>
      </div>

      <ul className="stats tray">
        {C.stats.map((s) => (
          <li key={s.label} className="stat"><span className="stat-v">{s.value}</span><span className="stat-l">{s.label}</span></li>
        ))}
      </ul>

      {C.sections.map((s) => (
        <section key={s.heading} className="about-sec" aria-labelledby={`about-${slug(s.label)}`}>
          <div className="about-sec-h">
            <div className="sec" id={`about-${slug(s.label)}`}>{s.label}</div>
            <h2 className="h-22">{s.heading}</h2>
          </div>
          <div className="about-sec-b">{s.blocks.map(block)}</div>
        </section>
      ))}

      <section className="cta tray" aria-labelledby="about-cta">
        <div className="cta-in">
          <h2 className="h-22" id="about-cta">{C.cta.heading}</h2>
          <p className="page-body">{C.cta.sub}</p>
          <div className="btns">{cta.map((l, i) => <Button key={l.text} link={l} dark={i === 0} />)}</div>
        </div>
      </section>
    </Page>
  );
}

function block(b: AboutBlock, i: number) {
  if ('p' in b) return <p key={i} className="page-body"><Segs segs={b.p} /></p>;
  if ('box' in b) return <div key={i} className="box"><div className="box-t">{b.box.title}</div><p>{b.box.text}</p></div>;
  if ('link' in b) return <p key={i}><a className="tl" href={b.link.href} target="_blank" rel="noopener">{b.link.text}</a></p>;
  return <ul key={i} className="chips">{b.tags.map((t) => <li key={t}>{t}</li>)}</ul>;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
