import { Board } from '../components/Board';
import { Page } from '../components/Page';
import { BOARD } from '../content/board';

/** Mind board: John's log of inspiration and favourite tools, as a honeycomb of bubbles. */
export function MindBoard() {
  return (
    <Page id="board">
      <p className="lede"><span className="ph-inline">{BOARD.intro}</span></p>
      <Board />
    </Page>
  );
}
