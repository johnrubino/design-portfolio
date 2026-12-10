import { Icon } from '../components/Icon';
import { Icon3D } from '../components/Icon3D';
import { Button, Page } from '../components/Page';
import { WRITING as C } from '../content/pages';
import { POSTS } from '../content/posts';
import { SITE } from '../content/site';

/** Writing: the live page's heading and intro, then the latest Design Thinker posts. */
export function Writing() {
  return (
    <Page id="writing">
      <p className="lede">{C.title}</p>
      <p className="page-body page-intro">{C.intro}</p>
      <div className="btns"><Button link={{ href: SITE.substack, text: 'Substack' }} /></div>

      <ul className="posts tray">
        {POSTS.map((p) => (
          <li key={p.url + p.title}>
            <a className="post" href={p.url} target="_blank" rel="noopener">
              <span className="tile"><Icon3D id="essay" size={22} /></span>
              <span className="post-text">
                <span className="post-t">{p.title}</span>
                {p.date && <span className="post-d">{p.date}</span>}
              </span>
              <span className="post-go"><Icon id="arrow" /></span>
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}
