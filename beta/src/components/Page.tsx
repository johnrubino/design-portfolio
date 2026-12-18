import type { ReactNode } from 'react';
import type { Link, Seg } from '../content/pages';
import { SITE } from '../content/site';
import { ROUTE, type RouteId } from '../routes';
import { shine } from './primaryShine';

/** Text with the live page's bold runs kept. */
export function Segs({ segs }: { segs: Seg[] }) {
  return <>{segs.map((s, i) => (s.b ? <strong key={i}>{s.t}</strong> : <span key={i}>{s.t}</span>))}</>;
}

const external = (h: string) => /^https?:/.test(h);

/** A link styled as a raised button; `dark` makes it the page's main action, with the primary button's finish. */
export function Button({ link, dark = false }: { link: Link; dark?: boolean }) {
  return (
    <a className={`btn${dark ? ' btn-dark' : ''}`} href={link.href} {...(external(link.href) ? { target: '_blank', rel: 'noopener' } : {})}
      {...(dark ? shine<HTMLAnchorElement>() : {})}>
      {link.text}
    </a>
  );
}

/** A content page: the page name as its title, then the page's own content and a footer. */
export function Page({ id, children }: { id: RouteId; children: ReactNode }) {
  return (
    <section className="page" aria-labelledby={`h-${id}`}>
      <div className="page-in">
        <h1 className="page-t" id={`h-${id}`}>{ROUTE[id].label}</h1>
        {children}
      </div>
      <div className="foot page-foot"><span>{SITE.footer}</span><span>{ROUTE[id].label}</span></div>
    </section>
  );
}
