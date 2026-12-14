import { SiteBar } from './components/SiteBar';
import { About } from './pages/About';
import { MindBoard } from './pages/MindBoard';
import { Home } from './pages/Home';
import { Labs } from './pages/Labs';
import { Resume } from './pages/Resume';
import { Writing } from './pages/Writing';
import type { RouteId } from './routes';

const PAGES: Record<RouteId, () => React.JSX.Element> = { home: Home, labs: Labs, about: About, writing: Writing, board: MindBoard, resume: Resume };

/** One page: the site bar, then the page on one centred sheet. */
export function App({ route }: { route: RouteId }) {
  const Page = PAGES[route];
  return (
    <div className="app">
      <SiteBar route={route} />
      <main className="main desk" data-route={route}>
        <div className="sheet">
          <Page />
        </div>
      </main>
    </div>
  );
}
