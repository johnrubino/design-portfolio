import { PaperStack } from './components/PaperStack';
import { About } from './pages/About';
import { Home } from './pages/Home';
import { Labs } from './pages/Labs';
import { Resume } from './pages/Resume';
import { Writing } from './pages/Writing';
import { href, type RouteId } from './routes';
import { SITE } from './content/site';

const PAGES: Record<RouteId, () => React.JSX.Element> = { home: Home, labs: Labs, about: About, writing: Writing, resume: Resume };

/** One page: the current page as the front sheet of a paper stack, the other pages behind it. */
export function App({ route }: { route: RouteId }) {
  const Page = PAGES[route];
  return (
    <div className="app">
      <main className="main desk" data-route={route}>
        <div className="desk-top">
          <a className="logo" href={href('home')} aria-label={`${SITE.name}, home`}>
            {/* TODO(john): logo goes here. A visual placeholder until then (John's request). */}
            <span className="logo-slot" aria-hidden="true">Logo</span>
          </a>
        </div>
        <PaperStack route={route}>
          <Page />
        </PaperStack>
      </main>
    </div>
  );
}
