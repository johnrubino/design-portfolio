import GradientASCII from './GradientASCII';

/** The Labs backdrop: React Bits' GradientASCII behind the site bar and the sheet, in the
 *  site's warm line colours. It plays its reveal each time Labs opens, then keeps drifting.
 *  The bar's frosted glass blurs it; the sheet sits on top of it. */
export function LabsSky() {
  return (
    <div className="labs-sky" aria-hidden="true">
      <GradientASCII lightMode shape="pinch" scale={2} clickEffect="none"
        colors={['#F2EFE8', '#D4C09A', '#E8A317', '#FF6B4A']}
        fontFamily="'Google Sans', ui-monospace, monospace" cellSize={18} glow={0.15} grain={0.05} />
    </div>
  );
}
