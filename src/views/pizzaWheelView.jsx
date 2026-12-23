// pizzaWheelView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The daily spin: a pizza with a prize tag on every slice, and a pizza server on
// top as the pointer. The presenter (pizzaWheelPresenter.jsx) turns the pizza by
// passing a new angle. The other movements are CSS animations (index.css):
//   phase "slicing"  -> a small cutter cuts the pizza, and the tags pop in
//   phase "ready"    -> nothing moves, the player can spin
//   phase "spinning" -> a new angle comes in for every frame
//   phase "stopped"  -> the pizza swings back to the middle of the prize slice
//   phase "lifted"   -> the server lifts the prize slice out
//   phase "landed"   -> the same, and the result shows
// Colours of a tag: red text = bad luck, mustard = the jackpot, black = the slice
// at the pointer right now.
// Props:
//   slices      -> [{ label, mood: "help" | "hurt" | "blank", jackpot }] clockwise from the top
//   phase       -> see above
//   angle       -> how far the pizza is turned, in degrees
//   tilt        -> how far a peg pushes the server aside, in degrees
//   activeIndex -> the slice at the pointer
//   canSpin     -> the SPIN button works
//   onSpin()
// -----------------------------------------------------------------------------
import { PizzaDrawing, CHEESE_LIGHT, polar, numbersTo } from "./pizzaDrawingView.jsx";
import { PizzaServerView } from "./pizzaServerView.jsx";

const CUT_COLOR = "#8a5626";
// The slicing: one cut every CUT_GAP_S seconds, and each takes CUT_S. Then the
// server drops onto the pizza. (6 cuts make 12 slices.)
export const CUT_COUNT = 6;
export const CUT_GAP_S = 0.24;
const CUT_S = 0.42;
const SERVER_DROP_AT_S = 2.2;
export const SLICING_MS = 2700; // all of it
// Where the cheese strings hang between the lifted slice and the pizza.
const CHEESE_STRINGS = [
  { radius: 22, side: -1 },
  { radius: 48, side: -1 },
  { radius: 70, side: -1 },
  { radius: 30, side: 1 },
  { radius: 58, side: 1 },
];

export function PizzaWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;
  const slicing = props.phase === "slicing";
  const spinning = props.phase === "spinning";
  const lifted = props.phase === "lifted" || props.phase === "landed";

  function spinClickedACB() {
    props.onSpin();
  }

  // A cut between two slices, with a peg on the crust.
  function renderCutCB(slice, index) {
    return (
      <g key={index} transform={"rotate(" + index * sliceDegrees + ")"}>
        {!slicing && <line y2="-87" stroke={CUT_COLOR} strokeWidth="1.8" />}
        <circle cy="-90" r="2.6" fill="#111111" />
        <circle cx="-0.7" cy="-90.7" r="0.8" fill="#ffffff" opacity="0.6" />
      </g>
    );
  }
  // The slicing: a cut through the whole pizza, with a small cutter rolling along it.
  function renderSlicingCB(index) {
    const time = CUT_S + "s ease-in-out " + index * CUT_GAP_S + "s both";
    return (
      <g key={index} transform={"rotate(" + index * sliceDegrees + ")"}>
        <line y1="-89" y2="89" stroke={CUT_COLOR} strokeWidth="1.8" strokeDasharray="180" style={{ animation: "pizza-cut-line " + time }} />
        <g style={{ animation: "pizza-cut-roll " + time }}>
          <rect x="-2" y="-24" width="4" height="16" fill="#bdbdbd" stroke="#111111" strokeWidth="1.2" />
          <rect x="-3.5" y="-34" width="7" height="12" rx="2.5" fill="#c98d55" stroke="#111111" strokeWidth="1.2" />
          <circle r="8" fill="#e6e6e6" stroke="#111111" strokeWidth="1.6" />
          <circle r="1.8" fill="#111111" />
        </g>
      </g>
    );
  }
  // The colours of a prize tag (explained at the top of this file).
  function tagLook(slice, isActive) {
    if (isActive) return "border-ink bg-ink text-mustard";
    if (slice.jackpot) return "border-ink bg-mustard text-ink";
    if (slice.mood === "hurt") return "border-ink bg-paper text-miss";
    if (slice.mood === "blank") return "border-ink/40 bg-paper/90 text-ink/65";
    return "border-ink bg-paper text-ink";
  }
  // The prize tag of a slice, reading from the centre out.
  function renderTagCB(slice, index) {
    const atPointer = index === props.activeIndex;
    const isActive = atPointer && (spinning || props.phase === "stopped" || lifted);
    const isPrize = atPointer && lifted;
    const popDelay = ((index % CUT_COUNT) + 1) * CUT_GAP_S + "s"; // once its slice is cut
    return (
      <div key={index} className="pointer-events-none absolute inset-0" style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}>
        <div
          className={"absolute inset-0 transition-opacity duration-700 " + (isPrize ? "slice-lift" : "") + (lifted && !isPrize ? "opacity-45" : "")}
          style={{ "--lift": "-5.2%" }}
        >
          <span
            className={
              "absolute left-1/2 top-[13%] -translate-x-1/2 rotate-180 border-2 px-[2px] py-1 text-[11px] font-black tracking-wider [writing-mode:vertical-rl] " +
              tagLook(slice, isActive) +
              (props.phase === "landed" && isPrize ? " animate-blink" : "")
            }
            style={slicing ? { animation: "pop 0.3s ease-out " + popDelay + " both" } : undefined}
          >
            {slice.label}
          </span>
        </div>
      </div>
    );
  }

  // The lifted slice is the same pizza again, cut to one slice (clipPath). The
  // group is turned so that the slice points up, moved up, and turned back.
  function renderLiftedSlice() {
    const middle = (props.activeIndex + 0.5) * sliceDegrees;
    const start = polar(101, -sliceDegrees / 2);
    const end = polar(101, sliceDegrees / 2);
    const wedge = "M0 0 L" + start.x + " " + start.y + " A101 101 0 0 1 " + end.x + " " + end.y + " Z";
    const shadow = polar(5, 143 - props.angle - middle); // always down-right on the screen
    function renderStringCB(string) {
      const from = polar(string.radius, (string.side * sliceDegrees) / 2);
      return <line key={string.radius} className="cheese-string" x1={from.x} x2={from.x} y1={from.y} y2={from.y - 17} stroke={CHEESE_LIGHT} strokeWidth="1.6" />;
    }
    return (
      <>
        <circle r="99" fill="#111111" opacity="0.32" className="animate-[fade-in_0.6s_both]" />
        <g transform={"rotate(" + middle + ")"}>
          <clipPath id="prize-slice">
            <path d={wedge} />
          </clipPath>
          <path d={wedge} fill="#2b1a0e" />
          {CHEESE_STRINGS.map(renderStringCB)}
          <g className="slice-lift" style={{ "--lift": "-10.4px" }}>
            <path d={wedge} fill="#111111" transform={"translate(" + shadow.x + " " + shadow.y + ")"} />
            <g clipPath="url(#prize-slice)">
              <g transform={"rotate(" + -middle + ")"}>
                <PizzaDrawing sliceCount={props.slices.length} />
              </g>
            </g>
            <path d={wedge} fill="none" stroke="#111111" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </g>
      </>
    );
  }

  return (
    // as big as fits: at most 19rem, smaller on short screens so the pop-up never scrolls
    <div className="relative mx-auto aspect-square w-full max-w-[min(19rem,max(12rem,calc(100dvh-25rem)))]">
      {/* the shadow never turns, so it stays put */}
      <div className="absolute inset-[1%] translate-x-[6px] translate-y-[6px] rounded-full bg-ink" />

      {/* the pizza: the only part that turns. When it stops, a CSS transition swings it back. */}
      <div
        className="absolute inset-0 z-10"
        style={{
          transform: "rotate(" + props.angle + "deg)",
          transition: props.phase === "stopped" ? "transform 0.9s cubic-bezier(0.3, 1.6, 0.6, 1) 0.3s" : "none",
        }}
        aria-hidden="true"
      >
        <svg viewBox="-101 -101 202 202" className="h-full w-full overflow-visible">
          <PizzaDrawing sliceCount={props.slices.length} />
          {slicing && numbersTo(CUT_COUNT).map(renderSlicingCB)}
          {props.slices.map(renderCutCB)}
          {lifted && renderLiftedSlice()}
        </svg>
        {props.slices.map(renderTagCB)}
      </div>

      {/* the server: it drops in after the slicing, and lifts the slice from behind */}
      <div
        className={"pointer-events-none absolute inset-0 transition-transform duration-1000 " + (lifted ? "z-0 -translate-y-[8.4%]" : "z-20")}
      >
        <div className="absolute inset-0" style={slicing ? { animation: "pizza-server-drop 0.45s ease-out " + SERVER_DROP_AT_S + "s both" } : undefined}>
          <PizzaServerView tilt={props.tilt} smooth={!spinning} />
        </div>
      </div>

      <button
        className="absolute left-1/2 top-1/2 z-10 flex h-[20%] w-[20%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-3 border-ink bg-white text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_var(--color-ink)] enabled:hover:bg-mustard disabled:cursor-default disabled:text-ink/65"
        onClick={spinClickedACB}
        disabled={!props.canSpin}
        aria-label="Spin the pizza wheel"
      >
        Spin
      </button>
    </div>
  );
}
