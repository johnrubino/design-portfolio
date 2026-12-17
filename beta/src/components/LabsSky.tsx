import GradientASCII from './GradientASCII';

/** The Labs sheet background: React Bits' GradientASCII behind the title, intro and cards, in the
 *  site's warm line colours. It plays its reveal each time Labs opens, then keeps drifting.
 *  It is clipped to the sheet's rounded corners. */
export function LabsSky() {
  return (
    <div className="labs-sky" aria-hidden="true">
      <GradientASCII lightMode shape="pinch" scale={2} clickEffect="none"
        colors={['#F2EFE8', '#D4C09A', '#E8A317', '#FF6B4A']}
        fontFamily="'Google Sans', ui-monospace, monospace" cellSize={18} glow={0.15} grain={0.05} />
    </div>
  );
}
