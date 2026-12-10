import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';
import { ROUTES, type RouteId } from './routes';
import { SITE } from './content/site';

export { ROUTES };

/** Page title for each route. */
export const titleFor = (id: RouteId) => {
  const r = ROUTES.find((x) => x.id === id)!;
  return id === 'home' ? SITE.title : `${r.label} · ${SITE.title}`;
};

/** Used at build time only, to write each page's HTML. */
export const render = (route: RouteId) =>
  renderToString(
    <StrictMode>
      <App route={route} />
    </StrictMode>,
  );
