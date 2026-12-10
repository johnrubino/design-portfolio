import type { CSSProperties } from 'react';
import { STOP_LIST as C, type StopRow } from '../content/home';
import { LINE } from '../content/lines';
import { SITE } from '../content/site';
import { Icon } from './Icon';
import { Icon3D } from './Icon3D';

const GREY = '#8a867f';

/** "Every stop": everything, grouped. The sidebar's in-page links land on these rows. */
export function StopList() {
  return (
    <section id="list" aria-labelledby="h-list">
      <div className="lh">
        <div>
          <h2 id="h-list">{C.title}</h2>
          <p>{C.intro}</p>
        </div>
      </div>

      <div className="cols">
        {C.groups.map((g) => (
          <div key={g.title} className="grp">
            <h3>
              <span className="lines">
                {g.lines.map((l) => <i key={l} className="dot" style={{ '--c': LINE[l].colour } as CSSProperties} />)}
              </span>
              {g.title}
            </h3>
            <ul className="tray">{g.rows.map(row)}</ul>
          </div>
        ))}
      </div>

      <div className="lfoot"><span>{SITE.footer}</span><span>{C.footRight}</span></div>
    </section>
  );
}

function row(r: StopRow, n: number) {
  const style = { '--c': r.line ? LINE[r.line].colour : GREY } as CSSProperties;
  const body = (
    <>
      <span className="li-i tile">{r.icon !== 'arrow' && <Icon3D id={r.icon} line={r.line} size={22} />}</span>
      <span>
        <span className="li-t">{r.title}</span>
        <span className="li-s">
          {r.subIcon && r.subIcon !== 'arrow' && <Icon3D id={r.subIcon} line={r.line} size={16} className="st" />}
          {r.sub}
        </span>
      </span>
      {r.href && <span className="li-go"><Icon id="arrow" /></span>}
    </>
  );
  return (
    <li key={n} id={r.id}>
      {r.href ? (
        <a className="li" style={style} href={r.href} {...(/^https?:/.test(r.href) ? { target: '_blank', rel: 'noopener' } : {})}>{body}</a>
      ) : (
        <div className="li" style={style}>{body}</div>
      )}
    </li>
  );
}
