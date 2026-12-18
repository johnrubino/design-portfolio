import type { ComponentPropsWithRef } from 'react';
import { shine } from './primaryShine';

/** The shared primary button: a native button (type "button" unless told otherwise) with the
 *  chrome-rimmed finish and moving shine. Every other prop, handler and ref passes through. */
export function PrimaryButton({ type = 'button', className, onPointerEnter, onPointerMove, onPointerLeave, onPointerCancel, ...rest }:
  ComponentPropsWithRef<'button'>) {
  return (
    <button {...rest} type={type} className={className ? `btn btn-dark ${className}` : 'btn btn-dark'}
      {...shine({ onPointerEnter, onPointerMove, onPointerLeave, onPointerCancel })} />
  );
}
