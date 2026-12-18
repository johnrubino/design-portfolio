import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { EMAIL } from './SiteBar';

type Seg = { t: string; b?: boolean };
type Block =
  | { type: 'h2' | 'h3' | 'h4'; text: string }
  | { type: 'p'; segs: Seg[] }
  | { type: 'list'; ordered: boolean; items: Seg[][] }
  | { type: 'quote'; text: string; by: string }
  | { type: 'table'; rows: string[][] }
  | { type: 'part'; label: string; title: string }
  | { type: 'figure'; src: string; alt: string; caption?: string; w: number; h: number };
type Doc = { slug: string; title: string; subtitle: string; blocks: Block[] };

const API = '/api/case';

const Text = ({ segs }: { segs: Seg[] }) => <>{segs.map((s, i) => (s.b ? <strong key={i}>{s.t}</strong> : <span key={i}>{s.t}</span>))}</>;

/**
 * The full case study, behind the case-study password (portfolio plan 1.1).
 * Its words and images never ship with the page: they come from /api/case,
 * which checks the password and then remembers this browser for 30 days.
 */
export function DeepDive({ slug, name, title, text }: { slug: string; name: string; title: string; text: string }) {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [state, setState] = useState<'locked' | 'sending' | 'open'>('locked');
  const [error, setError] = useState('');
  const field = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const opened = useRef(false);

  // A visitor who already entered the password sees the full study straight away.
  useEffect(() => {
    const ask = new AbortController();
    fetch(`${API}?slug=${slug}`, { signal: ask.signal, credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Doc | null) => { if (d) { setDoc(d); setState('open'); } })
      .catch(() => {});
    return () => ask.abort();
  }, [slug]);

  useEffect(() => {
    if (state === 'open' && opened.current) heading.current?.focus();
  }, [state]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get('password') ?? '');
    if (!password.trim()) { setError('Enter the password first.'); return; }
    setState('sending');
    setError('');
    try {
      const r = await fetch(API, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, password }),
      });
      if (r.ok) {
        opened.current = true;
        setDoc(await r.json());
        setState('open');
        return;
      }
      setError(r.status === 401 ? 'That password didn’t work. Check it and try again.'
        : r.status === 429 ? 'Too many tries. Try again in a few minutes.'
        : 'The full case study can’t open right now. Email me and I’ll send it.');
    } catch {
      setError('The full case study can’t open right now. Email me and I’ll send it.');
    }
    setState('locked');
  };

  const request = `${EMAIL.href}?subject=${encodeURIComponent(`Case study password: ${name}`)}`;

  if (state === 'open' && doc) {
    return (
      <section className="deep is-open" aria-labelledby={`deep-${slug}`}>
        <p className="case-k">{title}</p>
        <h2 className="case-h" id={`deep-${slug}`} ref={heading} tabIndex={-1}>{doc.title}</h2>
        <p className="lede">{doc.subtitle}</p>
        <div className="deep-body">
          {doc.blocks.map((b, i) => {
            switch (b.type) {
              case 'h2': return <h3 key={i} className="deep-h2">{b.text}</h3>;
              case 'h3': return <h4 key={i} className="deep-h3">{b.text}</h4>;
              case 'h4': return <h5 key={i} className="deep-h4">{b.text}</h5>;
              case 'p': return <p key={i} className="page-body"><Text segs={b.segs} /></p>;
              case 'list': {
                const List = b.ordered ? 'ol' : 'ul';
                return <List key={i} className="deep-list">{b.items.map((it, j) => <li key={j}><Text segs={it} /></li>)}</List>;
              }
              case 'quote': return (
                <figure key={i} className="deep-quote"><blockquote>{b.text}</blockquote>{b.by && <figcaption>{b.by}</figcaption>}</figure>
              );
              case 'table': return (
                <div key={i} className="deep-table"><table>
                  <thead><tr>{b.rows[0].map((c, j) => <th key={j} scope="col">{c}</th>)}</tr></thead>
                  <tbody>{b.rows.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
                </table></div>
              );
              case 'part': return <p key={i} className="deep-part"><span>{b.label}</span> {b.title}</p>;
              case 'figure': return (
                <figure key={i} className="case-fig">
                  <img src={`${API}?slug=${slug}&img=${encodeURIComponent(b.src)}`} alt={b.alt} width={b.w} height={b.h} loading="lazy" decoding="async" />
                  {b.caption && <figcaption>{b.caption}</figcaption>}
                </figure>
              );
            }
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="deep" aria-labelledby={`deep-${slug}`}>
      <h2 className="case-h" id={`deep-${slug}`}>{title}</h2>
      <p className="page-body">{text}</p>
      <form className="deep-form" onSubmit={submit} noValidate>
        <label htmlFor={field}>Password</label>
        <div className="deep-row">
          <input id={field} name="password" type="password" autoComplete="current-password" required
            aria-invalid={error ? true : undefined} aria-describedby={error ? `${field}-err` : undefined} />
          <button className="btn btn-dark" type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? 'Opening…' : 'Open the full study'}
          </button>
        </div>
        <p className="deep-err" id={`${field}-err`} role="alert">{error}</p>
        <p className="deep-ask">No password? <a className="tl" href={request}>Email me for it</a>.</p>
      </form>
    </section>
  );
}
