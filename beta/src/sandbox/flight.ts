import { destinationPage, type Destination, type PortfolioPage } from './guide';
import { reducedMotion } from './useCreatureChat';

function tabPosition(page: PortfolioPage) {
  const link = Array.from(document.querySelectorAll<HTMLAnchorElement>('.bar-nav a'))
    .find(a => a.dataset.tab === page);
  // On phones the tabs sit in a menu, so he flies to the menu button instead.
  const box = link?.getBoundingClientRect();
  const r = box && box.width > 2 ? box : document.querySelector('.bar-menu')?.getBoundingClientRect() ?? box;
  const x = r ? r.left + r.width / 2 : innerWidth / 2;
  return { x: Math.min(innerWidth - 44, Math.max(44, x)), y: (r?.bottom ?? 50) + 26 };
}

type Flight = {
  page: PortfolioPage;
  id: Destination;
  avatar: HTMLElement;
  face: (x: number, y: number) => void;
  navigate: (page: PortfolioPage, signal: AbortSignal) => void;
  finish: () => void;
};

/** Move only the visual layer. The site and all its controls stay interactive. */
export function guideFlight({ page, id, avatar, face, navigate, finish }: Flight) {
  const next = destinationPage(id);
  const reduce = reducedMotion();
  const controller = new AbortController();
  const { signal } = controller;
  let timer = 0;
  let frame = 0;
  let target: HTMLElement | null = null;
  const later = (ms: number, run: () => void) => {
    timer = window.setTimeout(run, ms);
  };
  const cleanup = () => {
    controller.abort();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    target?.classList.remove('guide-highlight');
    document.documentElement.classList.remove('guide-reveal');
    for (const prop of ['--x', '--y', '--scale']) avatar.style.removeProperty(prop);
  };
  const end = () => { cleanup(); finish(); };
  for (const event of ['pointerdown', 'wheel', 'touchstart', 'pagehide', 'popstate']) {
    window.addEventListener(event, end, { passive: true, signal });
  }
  window.addEventListener('keydown', end, { signal });

  const place = (x: number, y: number) => {
    avatar.style.setProperty('--x', x + 'px');
    avatar.style.setProperty('--y', y + 'px');
    avatar.style.setProperty('--scale', '0.69');
  };
  if (next !== page) {
    const tab = tabPosition(next);
    if (!reduce) {
      face(-0.9, -1);
      place(tab.x, tab.y);
    }
    // The same avatar continues from the tab after React swaps the page.
    navigate(next, signal);
    return cleanup;
  }

  document.documentElement.classList.add('guide-reveal');
  if (id.startsWith('navori-')) {
    window.dispatchEvent(new CustomEvent('creature:open-story', { detail: id }));
  }

  const reveal = () => {
    target = document.getElementById(id);
    if (!target || target.closest('[inert]')) { end(); return; }
    const section = target;
    const reader = section.closest<HTMLElement>('.story-reader');
    const rect = section.getBoundingClientRect();
    const from = reader ? reader.scrollTop : scrollY;
    const beside = reader ? innerWidth > 900 : rect.left >= 82;
    const offset = reader ? (beside ? 14 : 92) : (beside ? 116 : 148);
    // The sheet itself is moving. Use coordinates inside the reader for the
    // scroll, then point to the heading once the sheet has filled the screen.
    const startY = reader ? section.offsetTop : from + rect.top;
    const limit = reader ? reader.scrollHeight - reader.clientHeight : document.documentElement.scrollHeight - innerHeight;
    const to = Math.max(0, Math.min(limit, startY - offset));
    const move = (y: number) => (reader ?? window).scrollTo(0, y);
    const point = () => {
      section.classList.add('guide-highlight');
      const heading = section.querySelector<HTMLElement>('h2, h3, a') ?? section;
      if (!heading.hasAttribute('tabindex') && !heading.matches('a')) heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      face(beside ? 1 : -0.4, beside ? 0.1 : 1);
      later(1700, end);
    };
    if (reduce) {
      move(to);
      point();
      return;
    }
    const top = startY - to;
    const left = reader ? rect.left - reader.getBoundingClientRect().left / 2 : rect.left;
    if (reader) place(beside ? left - 34 : innerWidth - 102, top + (beside ? 84 : 40));
    else place(beside ? left - 40 : innerWidth - 54, beside ? top + 44 : top - 38);
    face(-0.8, 0.4);
    const start = performance.now();
    const scroll = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / 510));
      move(from + (to - from) * (t * t * (3 - 2 * t)));
      if (t < 1) frame = requestAnimationFrame(scroll);
      else point();
    };
    frame = requestAnimationFrame(scroll);
  };
  // Let React open the reader and remove inert before measuring it.
  frame = requestAnimationFrame(() => { frame = requestAnimationFrame(reveal); });
  return cleanup;
}
