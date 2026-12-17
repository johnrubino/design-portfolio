import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { href, ROUTES, routeForPath, titleFor, type RouteId } from './routes';

/** Internal links keep real URLs for prerendering, sharing and opening in new tabs.
 * Only the page in the sheet changes after hydration. */
export function useNavigation(initial: RouteId) {
  const [route, setRoute] = useState(initial);
  const [pending, setPending] = useState<RouteId | null>(null);
  const timer = useRef(0);
  const entry = useRef(0);
  const scroll = useRef(new Map<number, number>());
  const restore = useRef<number | null>(null);
  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    setPending(null);
    document.documentElement.classList.remove('is-leaving');
  }, []);

  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    entry.current = history.state?.portfolioEntry ?? 0;
    const back = () => {
      cancel();
      scroll.current.set(entry.current, scrollY);
      entry.current = history.state?.portfolioEntry ?? 0;
      restore.current = scroll.current.get(entry.current) ?? 0;
      setRoute(routeForPath(location.pathname));
    };
    window.addEventListener('popstate', back);
    return () => {
      clearTimeout(timer.current);
      history.scrollRestoration = previous;
      window.removeEventListener('popstate', back);
    };
  }, [cancel]);

  useLayoutEffect(() => {
    document.title = titleFor(route);
    document.getElementById('root')!.dataset.route = route;
    if (restore.current === null) return;
    window.scrollTo(0, restore.current);
    restore.current = null;
  }, [route]);

  const navigate = useCallback((next: RouteId, signal?: AbortSignal) => {
    cancel();
    const commit = () => {
      signal?.removeEventListener('abort', cancel);
      cancel();
      scroll.current.set(entry.current, scrollY);
      entry.current += 1;
      history.pushState({ portfolioEntry: entry.current }, '', href(next));
      restore.current = 0;
      setRoute(next);
    };
    if (next === route) {
      window.scrollTo(0, 0);
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commit();
      return;
    }
    setPending(next);
    document.documentElement.classList.add('is-leaving');
    signal?.addEventListener('abort', cancel, { once: true });
    timer.current = window.setTimeout(commit, signal ? 500 : 380);
  }, [route, cancel]);

  const follow = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.hash || url.search) return;
    const next = ROUTES.find(r => url.pathname === r.path || url.pathname === new URL(href(r.id), location.href).pathname);
    if (!next) return;
    e.preventDefault();
    navigate(next.id);
  };
  return { route, pending, navigate, follow };
}
