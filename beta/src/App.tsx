import { Dock } from './components/Dock';
import { Sidebar } from './components/Sidebar';
import { About } from './pages/About';
import { Home } from './pages/Home';
import { Labs } from './pages/Labs';
import { Resume } from './pages/Resume';
import { Sandbox } from './pages/Sandbox';
import { Writing } from './pages/Writing';
import type { RouteId } from './routes';

const PAGES: Record<RouteId, () => React.JSX.Element> = {
  home: Home, labs: Labs, about: About, writing: Writing, resume: Resume, sandbox: Sandbox,
};

/** One page: the sidebar, a content column, and the creature's dock (the sandbox has him full size). */
export function App({ route }: { route: RouteId }) {
  const Page = PAGES[route];
  return (
    <div className="app">
      <Sidebar route={route} />
      <main className="main" data-route={route}>
        <Page />
      </main>
      {route !== 'sandbox' ? <Dock /> : null}
    </div>
  );
}
