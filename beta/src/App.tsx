import { Dock } from './components/Dock';
import { LabsSky } from './components/LabsSky';
import { SiteBar } from './components/SiteBar';
import { About } from './pages/About';
import { MindBoard } from './pages/MindBoard';
import { Home } from './pages/Home';
import { Labs } from './pages/Labs';
import { Resume } from './pages/Resume';
import { Sandbox } from './pages/Sandbox';
import { Writing } from './pages/Writing';
import { useNavigation } from './useNavigation';
import { ROUTE, type RouteId } from './routes';

const PAGES: Record<RouteId, () => React.JSX.Element> = {
  home: Home, labs: Labs, about: About, writing: Writing, board: MindBoard, resume: Resume, sandbox: Sandbox,
};

/** One page: the site bar, the page on one centred sheet, and the creature's dock (the sandbox has him full size). */
export function App({ route: initial }: { route: RouteId }) {
  const { route, pending, navigate, follow } = useNavigation(initial);
  const Page = PAGES[route];
  return (
    <div className="app" onClick={follow}>
      {route === 'labs' ? <LabsSky /> : null}
      <SiteBar route={route} pending={pending} />
      <span className="sr-only" aria-live="polite">{ROUTE[route].label}</span>
      <main className="main desk" data-route={route}>
        <div className="sheet">
          <Page />
        </div>
      </main>
      {route !== 'sandbox' ? <Dock route={route} navigate={navigate} /> : null}
    </div>
  );
}
