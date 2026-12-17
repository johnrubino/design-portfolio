import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';
import type { RouteId } from './routes';

export { ROUTES, titleFor } from './routes';

/** Used at build time only, to write each page's HTML. */
export const render = (route: RouteId) =>
  renderToString(
    <StrictMode>
      <App route={route} />
    </StrictMode>,
  );
