/*
 * Sheen Pill Button, adapted from opensourceui
 * (https://github.com/bidyut10/opensourceui, components/buttons/sheen-pill-button.tsx).
 * Ported from Tailwind classes to plain CSS (src/styles/sheen-pill.css), and made to
 * render a link as well as a button, so it can be a segment in the site bar.
 *
 * MIT License
 *
 * Copyright (c) 2026 Bidyut Kundu
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';

type Common = {
  children: ReactNode;
  /** Fixed size in px. Leave out to size to the label (as in the site bar). */
  width?: number;
  height?: number;
  /** How far, in %, the corner light reaches in from each end. */
  highlight?: number;
};
export type SheenPillProps = Common &
  (({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>) | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>));

/** The four layers that make the glass: shade veil, light band, rim wire, then the label. */
function Layers({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="sheen-veil" />
      <span aria-hidden="true" className="sheen-band" />
      <span aria-hidden="true" className="sheen-rim" />
      <span className="sheen-label">{children}</span>
    </>
  );
}

/**
 * The glass alone, with no label: a sliding indicator that sits behind a label of
 * its own, as the current segment of the site bar does.
 */
export function SheenGlass({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span aria-hidden="true" className={className ? `sheen-pill ${className}` : 'sheen-pill'} style={style}>
      <span className="sheen-veil" />
      <span className="sheen-band" />
      <span className="sheen-rim" />
    </span>
  );
}

export function SheenPill({ children, width, height, highlight = 15, className, style, ...props }: SheenPillProps) {
  const cls = className ? `sheen-pill ${className}` : 'sheen-pill';
  const st = { width, height, '--sheen-hl': `${highlight}%`, ...style } as CSSProperties;
  if (props.href !== undefined) {
    return <a {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)} className={cls} style={st}><Layers>{children}</Layers></a>;
  }
  const { type = 'button', ...rest } = props as ButtonHTMLAttributes<HTMLButtonElement>;
  return <button {...rest} type={type} className={cls} style={st}><Layers>{children}</Layers></button>;
}
