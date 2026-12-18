import type { PointerEvent, PointerEventHandler } from 'react';

/** The primary button's moving reflection (see styles/primary-button.css), from its handoff. */
export function track(event: PointerEvent<HTMLElement>) {
  const button = event.currentTarget;
  if (event.pointerType === 'touch' || (button as HTMLButtonElement).disabled) return;
  const rect = button.getBoundingClientRect();
  // The chrome extends 1px beyond the button on every side.
  button.style.setProperty('--primary-reflection',
    (event.clientX - rect.left + 1) + 'px ' + (event.clientY - rect.top + 1) + 'px');
  button.setAttribute('data-shining', '');
}

export function clear(event: PointerEvent<HTMLElement>) {
  // Keep the last coordinates while the light fades.
  event.currentTarget.removeAttribute('data-shining');
}

type Handlers<T extends HTMLElement> = {
  onPointerEnter?: PointerEventHandler<T>;
  onPointerMove?: PointerEventHandler<T>;
  onPointerLeave?: PointerEventHandler<T>;
  onPointerCancel?: PointerEventHandler<T>;
};

/** The shine's pointer handlers, each run after the element's own handler, if it has one. */
export function shine<T extends HTMLElement>(own: Handlers<T> = {}): Required<Handlers<T>> {
  const both = (mine: (e: PointerEvent<T>) => void, theirs?: PointerEventHandler<T>) =>
    (e: PointerEvent<T>) => { theirs?.(e); mine(e); };
  return {
    onPointerEnter: both(track, own.onPointerEnter),
    onPointerMove: both(track, own.onPointerMove),
    onPointerLeave: both(clear, own.onPointerLeave),
    onPointerCancel: both(clear, own.onPointerCancel),
  };
}
