// dailyPizzaView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The daily bonus button: a small pizza in the corner of the daily board, next
// to the money. It has one slice per day of the streak needed for an extra
// spin (STREAK_FOR_EXTRA_SPIN, 3): each won day in a row bakes one slice, and
// a full pizza = a free spin every day, without the drink. TODAY's slice is also a clock: it fills up
// from its start edge as the day goes by, and is full at midnight, when the
// next board (and the next pizza) comes. Won today? Then it fills baked.
//   spins left  -> a mustard badge with the number; tap the pizza to spin
//   locked      -> a cocktail badge and "Unlock"; tap to play the drink challenge
//   none left   -> the pizza is greyed and says when the next one comes
//                  (at midnight, when the next daily board starts)
//   mystery     -> a second button, the mystery tile, while its prize is
//                  waiting to be opened
// Props:
//   spinsLeft      -> 0, 1 or 2 (0 also when the game is over)
//   locked         -> no spin is ready, but the drink challenge can still unlock one
//   slices         -> how many slices the pizza has (3)
//   baked          -> slices baked before today (the streak up to yesterday)
//   dayDone        -> how much of today has passed, 0 to 1 (the clock)
//   wonToday       -> today's dish is solved (today's slice is baked too)
//   nextText       -> "5h 12m" until the next pizza (used when spinsLeft is 0)
//   helpText       -> the button's tooltip / screen-reader text
//   mysteryWaiting -> the mystery tile's prize is waiting
//   onOpenWheel(), onOpenMystery()
// -----------------------------------------------------------------------------
import { polar } from "./pizzaDrawingView.jsx";

const RADIUS = 26; // of the small pizza, in the SVG's own units

// The SVG path of slice number index out of count (from the top, clockwise), or
// only its first part (0 to 1) for today's clock. polar(radius, degrees) gives a
// point on a circle: M = start in the middle, L = a line to the crust, A = follow
// the crust, Z = back to the middle.
function slicePath(index, count, radius, part = 1) {
  const from = polar(radius, (index / count) * 360);
  const to = polar(radius, ((index + part) / count) * 360);
  return "M 0 0 L " + from.x + " " + from.y + " A " + radius + " " + radius + " 0 0 1 " + to.x + " " + to.y + " Z";
}
// Where to put a slice's pepperoni: on the middle line of the slice.
function sliceSpot(index, count, distance) {
  return polar(distance, ((index + 0.5) / count) * 360);
}

export function DailyPizzaView(props) {
  function pizzaClickedACB() {
    props.onOpenWheel();
  }
  function mysteryClickedACB() {
    props.onOpenMystery();
  }
  const ready = props.spinsLeft > 0 || props.locked;

  // Today's slice: which one, and how far round its clock is. With the whole
  // pizza already baked, the clock runs on the slice of the day in the cycle.
  const full = props.baked >= props.slices;
  const todayIndex = full ? props.baked % props.slices : props.baked;
  const hand = polar(RADIUS + 2, ((todayIndex + props.dayDone) / props.slices) * 360); // the end of the clock hand
  let label = "New in " + props.nextText;
  if (ready) label = props.locked ? "Unlock" : "Spin";

  // Today's slice, filled as far as the day has come, and the clock hand.
  function renderTodayClock() {
    const part = Math.max(0.02, props.dayDone);
    return (
      <g>
        {!full && <path d={slicePath(todayIndex, props.slices, RADIUS - 1)} fill="#f3efe6" stroke="#111111" strokeWidth="1.4" strokeDasharray="3 2.5" />}
        {!full && (
          <>
            <path d={slicePath(todayIndex, props.slices, RADIUS, part)} fill={props.wonToday ? "#d38f45" : "#e6ad62"} />
            <path d={slicePath(todayIndex, props.slices, RADIUS - 4, part)} fill={props.wonToday ? "#f4c64e" : "#fadf86"} />
          </>
        )}
        {/* the clock hand: where the day is now */}
        <line x1="0" y1="0" x2={hand.x} y2={hand.y} stroke="#111111" strokeWidth="2.2" strokeLinecap="round" />
        <circle r="2.6" fill="#111111" />
      </g>
    );
  }
  function renderSliceCB(unused, index) {
    if (index === todayIndex && !full) return null; // drawn by renderTodayClock
    const baked = index < props.baked || full;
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
          <svg viewBox="-30 -30 60 60" className={"h-full w-full overflow-visible " + (ready ? "" : "opacity-75")} aria-hidden="true">
            <circle cx="3" cy="3.5" r={RADIUS + 1} fill="#111111" />
            <circle r={RADIUS + 1} fill="#ffffff" stroke="#111111" strokeWidth="2.4" />
            {sliceList.map(renderSliceCB)}
            {renderTodayClock()}
          </svg>
          {ready && (
            <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-3 border-ink bg-mustard text-xs font-black">
              {props.locked ? "🍸" : props.spinsLeft}
            </span>
          )}
        </span>
        <span className={"caps whitespace-nowrap text-[9px] " + (ready ? "" : "text-ink/70")}>{label}</span>
      </button>
    </div>
  );
}
