import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CaseBlocks, type CaseBlock } from './CaseBlocks';
import { EMAIL } from './SiteBar';

type Doc = { slug: string; title: string; subtitle: string; blocks: CaseBlock[] };

const API = '/api/case';

/**
 * A case study's preview, and the full study in its place once the visitor
 * enters the case-study password (portfolio plan 1.1). The full study's words
 * and images never ship with the page: /api/case checks the password, then
 * remembers this browser for 30 days.
 */
export function DeepDive({ slug, name, title, text, children }: {
  slug: string; name: string; title: string; text: string; children: ReactNode;
}) {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const field = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const opened = useRef(false);

  // A visitor who already entered the password sees the full study straight away.
  useEffect(() => {
    const ask = new AbortController();
    fetch(`${API}?slug=${slug}`, { signal: ask.signal, credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Doc | null) => { if (d) setDoc(d); })
      .catch(() => {});
    return () => ask.abort();
  }, [slug]);

  useEffect(() => {
    if (doc && opened.current) {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: 'start' });
    }
  }, [doc]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get('password') ?? '');
    if (!password.trim()) { setError('Enter the password first.'); return; }
    setSending(true);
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
      } else {
        setError(r.status === 401 ? 'That password didn’t work. Check it and try again.'
          : r.status === 429 ? 'Too many tries. Try again in a few minutes.'
          : 'The full case study can’t open right now. Email me and I’ll send it.');
      }
    } catch {
      setError('The full case study can’t open right now. Email me and I’ll send it.');
    }
    setSending(false);
  };

  if (doc) {
    const blocks = doc.blocks.map((b) => (b.type === 'figure' ? { ...b, src: `${API}?slug=${slug}&img=${encodeURIComponent(b.src)}` } : b));
    return (
      <section className="deep is-open" aria-labelledby={`deep-${slug}`}>
        <p className="case-badge">Full case study</p>
        <h2 className="case-h" id={`deep-${slug}`} ref={heading} tabIndex={-1}>{doc.title}</h2>
        <p className="lede">{doc.subtitle}</p>
        <div className="deep-body"><CaseBlocks blocks={blocks} /></div>
      </section>
    );
  }

  const request = `${EMAIL.href}?subject=${encodeURIComponent(`Case study password: ${name}`)}`;
  return (
    <>
      {children}
      <section className="deep" id="full-study" aria-labelledby={`deep-${slug}`}>
        <h2 className="case-h" id={`deep-${slug}`}>{title}</h2>
        <p className="page-body">{text}</p>
        <form className="deep-form" onSubmit={submit} noValidate>
          <label htmlFor={field}>Password</label>
          <div className="deep-row">
            <input id={field} name="password" type="password" autoComplete="current-password" required
              aria-invalid={error ? true : undefined} aria-describedby={error ? `${field}-err` : undefined} />
            <button className="btn btn-dark" type="submit" disabled={sending}>
              {sending ? 'Opening…' : 'Open the full study'}
            </button>
          </div>
          <p className="deep-err" id={`${field}-err`} role="alert">{error}</p>
          <p className="deep-ask">No password? <a className="tl" href={request}>Email me for it</a>.</p>
        </form>
      </section>
    </>
  );
}
