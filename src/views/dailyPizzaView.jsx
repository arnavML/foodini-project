// dailyPizzaView.jsx
// -----------------------------------------------------------------------------
// The daily bonus button: a small pizza in the corner of the daily board, next
// to the money. It doubles as the STREAK PIZZA: it has one slice per day of
// the streak needed for an extra spin (STREAK_FOR_EXTRA_SPIN), and each won
// day in a row bakes one more slice. A full pizza = 2 spins a day.
//   spins left  -> a mustard badge with the number; tap the pizza to spin
//   none left   -> the pizza is greyed and says when the next one comes
//                  (at midnight, when the next daily board starts)
//   mystery     -> a second button, the mystery tile, while its prize is
//                  waiting to be opened
// Props:
//   spinsLeft      -> 0, 1 or 2 (0 also when the game is over)
//   slices         -> how many slices the pizza has (3)
//   baked          -> how many of them are baked (the streak, at most slices)
//   nextText       -> "5h 12m" until the next pizza (used when spinsLeft is 0)
//   helpText       -> the button's tooltip / screen-reader text
//   mysteryWaiting -> the mystery tile's prize is waiting
//   onOpenWheel(), onOpenMystery()
// -----------------------------------------------------------------------------
const RADIUS = 26;

// The SVG path of slice `index` of `count` (starting at the top, clockwise).
function slicePath(index, count, radius) {
  const start = (index / count) * 2 * Math.PI - Math.PI / 2;
  const end = ((index + 1) / count) * 2 * Math.PI - Math.PI / 2;
  const x1 = Math.cos(start) * radius;
  const y1 = Math.sin(start) * radius;
  const x2 = Math.cos(end) * radius;
  const y2 = Math.sin(end) * radius;
  const large = end - start > Math.PI ? 1 : 0;
  return "M 0 0 L " + x1 + " " + y1 + " A " + radius + " " + radius + " 0 " + large + " 1 " + x2 + " " + y2 + " Z";
}
// Where to put a slice's pepperoni: on the middle line of the slice.
function sliceSpot(index, count, distance) {
  const middle = ((index + 0.5) / count) * 2 * Math.PI - Math.PI / 2;
  return { x: Math.cos(middle) * distance, y: Math.sin(middle) * distance };
}

export function DailyPizzaView(props) {
  function pizzaClickedACB() {
    props.onOpenWheel();
  }
  function mysteryClickedACB() {
    props.onOpenMystery();
  }
  const ready = props.spinsLeft > 0;

  function renderSliceCB(unused, index) {
    const baked = index < props.baked;
    const near = sliceSpot(index, props.slices, 9);
    const far = sliceSpot(index, props.slices, 18);
    if (!baked) {
      // raw dough: pale, dashed, no toppings yet
      return (
        <path key={index} d={slicePath(index, props.slices, RADIUS - 1)} fill="#f3efe6" stroke="#111111" strokeWidth="1.4" strokeDasharray="3 2.5" />
      );
    }
    return (
      <g key={index}>
        <path d={slicePath(index, props.slices, RADIUS)} fill="#d38f45" />
        <path d={slicePath(index, props.slices, RADIUS - 4)} fill="#f4c64e" />
        <circle cx={near.x} cy={near.y} r="3.4" fill="#b3362a" stroke="#111111" strokeWidth="0.8" />
        <circle cx={far.x} cy={far.y} r="2.8" fill="#b3362a" stroke="#111111" strokeWidth="0.8" />
        <path d={slicePath(index, props.slices, RADIUS)} fill="none" stroke="#111111" strokeWidth="1.6" strokeLinejoin="round" />
      </g>
    );
  }
  const sliceList = Array.from({ length: props.slices });

  return (
    <div className="flex items-start gap-2">
      {props.mysteryWaiting && (
        <button className="group flex flex-col items-center gap-1" onClick={mysteryClickedACB} aria-label="Open the mystery tile's prize">
          <span className="flex h-14 w-14 items-center justify-center border-3 border-ink bg-mustard text-3xl font-black shadow-[3px_3px_0_var(--color-ink)] animate-[pizza-nudge_2.4s_ease-in-out_infinite] group-active:translate-x-[3px] group-active:translate-y-[3px] group-active:shadow-none">
            ?
          </span>
          <span className="caps text-[9px]">Open</span>
        </button>
      )}
      <button className="group flex flex-col items-center gap-1" onClick={pizzaClickedACB} title={props.helpText} aria-label={props.helpText}>
        <span
          className={
            "relative block h-14 w-14 transition-transform group-active:translate-x-[2px] group-active:translate-y-[2px] " +
            (ready ? "animate-[pizza-nudge_2.4s_ease-in-out_infinite]" : "")
          }
        >
          <svg viewBox="-30 -30 60 60" className={"h-full w-full overflow-visible " + (ready ? "" : "opacity-45 grayscale")} aria-hidden="true">
            <circle cx="3" cy="3.5" r={RADIUS + 1} fill="#111111" />
            <circle r={RADIUS + 1} fill="#ffffff" stroke="#111111" strokeWidth="2.4" />
            {sliceList.map(renderSliceCB)}
          </svg>
          {ready && (
            <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-3 border-ink bg-mustard text-xs font-black">
              {props.spinsLeft}
            </span>
          )}
        </span>
        <span className={"caps whitespace-nowrap text-[9px] " + (ready ? "" : "text-ink/60")}>{ready ? "Spin" : "New in " + props.nextText}</span>
      </button>
    </div>
  );
}
