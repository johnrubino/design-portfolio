import { Dock } from './components/Dock';
import { SiteBar } from './components/SiteBar';
import { About } from './pages/About';
import { MindBoard } from './pages/MindBoard';
import { Home } from './pages/Home';
import { Labs } from './pages/Labs';
import { Resume } from './pages/Resume';
import { Sandbox } from './pages/Sandbox';
import { Writing } from './pages/Writing';
import type { RouteId } from './routes';

const PAGES: Record<RouteId, () => React.JSX.Element> = {
  home: Home, labs: Labs, about: About, writing: Writing, board: MindBoard, resume: Resume, sandbox: Sandbox,
};

/** One page: the site bar, the page on one centred sheet, and the creature's dock (the sandbox has him full size). */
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
      {route !== 'sandbox' ? <Dock /> : null}
    </div>
  );
}
