import { Board } from '../components/Board';
import { Page } from '../components/Page';
import { BOARD } from '../content/board';

/** Mind board: John's log of inspiration and favourite tools, as islands of dots that zoom in to regions, then to floating cards. */
export function MindBoard() {
  return (
    <Page id="board">
      <p className="lede"><span className="ph-inline">{BOARD.intro}</span></p>
      <Board />
    </Page>
  );
}
