import { Fragment, useEffect, useRef, useState } from 'react';
import type { Expansion, IntroPara, Seg } from '../content/home';

/**
 * Inline word expansion, modelled on emilycampbell.co (at John's request).
 *
 * Some words carry a dotted underline (one quiet treatment, after the portfolio
 * plan's 2.2; they were coloured pills). Clicking one turns it into plain text for good and a
 * new paragraph fades in under its paragraph. That paragraph can hold more
 * pills, so the intro unfolds layer by layer. Nothing folds back up.
 *
 * Keyboard: the pills are real buttons. Because the button disappears once
 * used, focus moves to the paragraph it opened, so the reader keeps their place.
 */
export function ExpandText({ paragraphs, portrait }: { paragraphs: IntroPara[]; portrait?: string }) {
  /** Opened expansion ids, in the order they were opened. */
  const [open, setOpen] = useState<string[]>([]);
  const panels = useRef(new Map<string, HTMLParagraphElement>());
  const justOpened = useRef<string | null>(null);

  const expand = (id: string) => {
    justOpened.current = id;
    setOpen((cur) => (cur.includes(id) ? cur : [...cur, id]));
  };

  useEffect(() => {
    const id = justOpened.current;
    if (!id) return;
    justOpened.current = null;
    panels.current.get(id)?.focus({ preventScroll: true });
  }, [open]);

  const renderSegs = (segs: Seg[]) =>
    segs.map((seg, i) => {
      if (typeof seg === 'string') return <Fragment key={i}>{seg}</Fragment>;
      if ('name' in seg) {
        // The name sits in the sentence, with the photo right after it.
        return (
          <span key={i} className="nm">
            {seg.name}
            {portrait && (
              <span className="portrait">
                <img src={portrait} alt="" width="256" height="256" decoding="async" />
              </span>
            )}
          </span>
        );
      }
      if ('href' in seg) {
        return (
          <a key={i} className="tl" href={seg.href} target="_blank" rel="noopener">
            {seg.text}
          </a>
        );
      }
      // Once opened, the word is just part of the sentence again.
      if (open.includes(seg.word)) return <Fragment key={i}>{seg.text}</Fragment>;
      return (
        <button
          key={i}
          type="button"
          className="hl"
          aria-expanded="false"
          aria-controls={`xp-${seg.word}`}
          onClick={() => expand(seg.word)}
        >
          {seg.text}
        </button>
      );
    });

  const panel = (e: Expansion) => {
    const isOpen = open.includes(e.id);
    return (
      <div key={e.id} className={`xw${isOpen ? ' open' : ''}`} id={`xp-${e.id}`} inert={!isOpen}>
        <div className="xi">
          <p
            className="xpp"
            tabIndex={-1}
            ref={(el) => {
              if (el) panels.current.set(e.id, el);
              else panels.current.delete(e.id);
            }}
          >
            {renderSegs(e.body)}
          </p>
        </div>
      </div>
    );
  };

  return (
    <>
      {paragraphs.map((p) => (
        <Fragment key={p.kind}>
          <p className={p.kind}>{renderSegs(p.segs)}</p>
          {p.expansions.map(panel)}
        </Fragment>
      ))}
    </>
  );
}
