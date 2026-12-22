// dailyPizzaView.jsx
// -----------------------------------------------------------------------------
// The daily bonus button: a small pizza in the corner of the daily board, next
// to the money. It has one slice per day of the streak needed for an extra
// spin (STREAK_FOR_EXTRA_SPIN, 3): each won day in a row bakes one slice, and
// a full pizza = 2 spins a day. TODAY's slice is also a clock: it fills up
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
//   locked         -> there is a spin, but the drink challenge isn't solved yet
//   slices         -> how many slices the pizza has (3)
//   baked          -> slices baked before today (the streak up to yesterday)
//   dayDone        -> how much of today has passed, 0 to 1 (the clock)
//   wonToday       -> today's dish is solved (today's slice is baked too)
//   nextText       -> "5h 12m" until the next pizza (used when spinsLeft is 0)
//   helpText       -> the button's tooltip / screen-reader text
//   mysteryWaiting -> the mystery tile's prize is waiting
//   onOpenWheel(), onOpenMystery()
// -----------------------------------------------------------------------------
const RADIUS = 26;

// The SVG path of slice `index` of `count` (starting at the top, clockwise),
// or only its first `part` (0 to 1) for today's clock.
function slicePath(index, count, radius, part) {
  const share = part === undefined ? 1 : part;
  const start = (index / count) * 2 * Math.PI - Math.PI / 2;
  const end = ((index + share) / count) * 2 * Math.PI - Math.PI / 2;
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
  const ready = props.spinsLeft > 0 || props.locked;

  // Today's slice: which one, and how far round its clock is. With the whole
  // pizza already baked, the clock runs on the slice of the day in the cycle.
  const full = props.baked >= props.slices;
  const todayIndex = full ? props.baked % props.slices : props.baked;
  const handAngle = ((todayIndex + props.dayDone) / props.slices) * 2 * Math.PI - Math.PI / 2;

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
        <line x1="0" y1="0" x2={Math.cos(handAngle) * (RADIUS + 2)} y2={Math.sin(handAngle) * (RADIUS + 2)} stroke="#111111" strokeWidth="2.2" strokeLinecap="round" />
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
        <span className={"caps whitespace-nowrap text-[9px] " + (ready ? "" : "text-ink/70")}>{props.locked ? "Unlock" : ready ? "Spin" : "New in " + props.nextText}</span>
      </button>
    </div>
  );
}
