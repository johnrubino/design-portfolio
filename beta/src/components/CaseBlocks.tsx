/** The blocks of a case study, as written on the hiring link: shared by the public trailer and the full study. */
export type Seg = { t: string; b?: boolean };
export type CaseBlock =
  | { type: 'h2' | 'h3' | 'h4'; text: string }
  | { type: 'p'; segs: Seg[] }
  | { type: 'list'; ordered: boolean; items: Seg[][] }
  | { type: 'quote'; text: string; by: string }
  | { type: 'table'; rows: string[][] }
  | { type: 'part'; label: string; title: string }
  | { type: 'figure'; src: string; alt: string; caption?: string; w: number; h: number };

export const Text = ({ segs }: { segs: Seg[] }) => <>{segs.map((s, i) => (s.b ? <strong key={i}>{s.t}</strong> : <span key={i}>{s.t}</span>))}</>;

export function CaseBlocks({ blocks, eagerFirst = false }: { blocks: CaseBlock[]; eagerFirst?: boolean }) {
  let figures = 0;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2': return <h3 key={i} className="deep-h2">{b.text}</h3>;
          case 'h3': return <h3 key={i} className="deep-h3">{b.text}</h3>;
          case 'h4': return <h4 key={i} className="deep-h4">{b.text}</h4>;
          case 'p': return <p key={i} className="page-body"><Text segs={b.segs} /></p>;
          case 'list': {
            const List = b.ordered ? 'ol' : 'ul';
            return <List key={i} className="deep-list">{b.items.map((it, j) => <li key={j}><Text segs={it} /></li>)}</List>;
          }
          case 'quote': return (
            <figure key={i} className="deep-quote"><blockquote>{b.text}</blockquote>{b.by && <figcaption>{b.by}</figcaption>}</figure>
          );
          case 'table': return (
            <div key={i} className="deep-table"><table>
              <thead><tr>{b.rows[0].map((c, j) => <th key={j} scope="col">{c}</th>)}</tr></thead>
              <tbody>{b.rows.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
            </table></div>
          );
          case 'part': return <p key={i} className="deep-part"><span>{b.label}</span> {b.title}</p>;
          case 'figure': {
            const eager = eagerFirst && figures++ === 0;
            return (
              <figure key={i} className="case-fig">
                <img src={b.src} alt={b.alt} width={b.w} height={b.h} loading={eager ? 'eager' : 'lazy'} decoding="async" />
                {b.caption && <figcaption>{b.caption}</figcaption>}
              </figure>
            );
          }
        }
      })}
    </>
  );
}
