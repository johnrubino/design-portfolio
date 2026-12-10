import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { routeForPath, type RouteId } from './routes';
import './styles/index.css';

const root = document.getElementById('root')!;
// Prerendered pages say which page they are; in dev, read it from the URL.
const route = (root.dataset.route as RouteId | undefined) ?? routeForPath(location.pathname);
const app = (
  <StrictMode>
    <App route={route} />
  </StrictMode>
);

// Production pages are prerendered (scripts/prerender.mjs), so React attaches
// to the HTML that is already on screen. In dev there is nothing to attach to.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
