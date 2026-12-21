// pizzaWheelView.jsx
// -----------------------------------------------------------------------------
// Daily bonus game 1: the PIZZA WHEEL. A pizza cut into one slice per reward,
// with a pointer on top. Only the pizza turns: the crust ring underneath (and
// its shadow) stays put. The PRESENTER runs the spin and passes a new angle
// every frame.
// Colours (same meaning everywhere in the bonus games):
//   cheese slices alternate two shades so neighbours are easy to tell apart,
//   tomato text = a slice that hurts, mustard = the jackpot slice and the
//   slice under the pointer.
// Props:
//   slices       -> [{ label, mood: "help" | "hurt" | "blank", jackpot }] clockwise from the top
//   angle        -> how far the pizza is turned, in degrees
//   pointerTilt  -> how far the pointer is flicked, in degrees
//   activeIndex  -> the slice under the pointer right now
//   spinning     -> the pizza is turning
//   landed       -> the draw is over (the result is showing)
//   justLanded   -> it stopped a moment ago (the slice blinks)
//   canSpin      -> a draw is left
//   onSpin()
// -----------------------------------------------------------------------------
const CHEESE = ["#f6e7b4", "#fbf3dc"];
const JACKPOT = "var(--color-mustard)";
const SPOTS = 24; // toasted spots on the crust; a light runs over them while spinning

export function PizzaWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;

  function spinClickedACB() {
    props.onSpin();
  }

  function sliceColor(slice, index) {
    return slice.jackpot ? JACKPOT : CHEESE[index % 2];
  }
  function gradientStopCB(slice, index) {
    return sliceColor(slice, index) + " " + index * sliceDegrees + "deg " + (index + 1) * sliceDegrees + "deg";
  }
  const pizzaBackground = "conic-gradient(" + props.slices.map(gradientStopCB).join(", ") + ")";

  // The cut between two slices.
  function renderCutCB(slice, index) {
    return (
      <div
        key={"cut-" + index}
        className="absolute bottom-1/2 left-1/2 h-1/2 w-[2px] -translate-x-1/2 bg-ink"
        style={{ transform: "rotate(" + index * sliceDegrees + "deg)", transformOrigin: "bottom center" }}
      />
    );
  }
  // The label, printed along the middle of its slice, reading from the centre out.
  function renderLabelCB(slice, index) {
    let color = "text-ink";
    if (slice.mood === "hurt") color = "text-miss";
    if (slice.mood === "blank") color = "text-ink/40";
    const active = index === props.activeIndex && (props.spinning || props.landed);
    return (
      <div key={"label-" + index} className="pointer-events-none absolute inset-0" style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}>
        <span
          className={
            "absolute left-1/2 top-[5%] -translate-x-1/2 px-[3px] py-1 text-[13px] font-black tracking-wider " +
            (active ? "bg-ink text-mustard " : color + " ") +
            (active && props.justLanded ? "animate-blink" : "")
          }
          style={{ writingMode: "vertical-rl", textOrientation: "sideways", transform: "rotate(180deg)" }}
        >
          {slice.label}
        </span>
      </div>
    );
  }
  function renderSpotCB(unused, index) {
    return (
      <div key={index} className="pointer-events-none absolute inset-0" style={{ transform: "rotate(" + (index * 360) / SPOTS + "deg)" }}>
        <span
          className={"absolute left-1/2 top-[2.2%] h-[2.4%] w-[2.4%] -translate-x-1/2 rounded-full bg-ink/25 " + (props.spinning ? "animate-chase" : "")}
          style={props.spinning ? { animationDelay: (index * 600) / SPOTS + "ms" } : undefined}
        />
      </div>
    );
  }

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[18rem]">
      {/* the crust: never turns, so its shadow stays put */}
      <div className="absolute inset-0 overflow-hidden rounded-full border-3 border-ink bg-mustard shadow-[6px_6px_0_var(--color-ink)]">
        {Array.from({ length: SPOTS }).map(renderSpotCB)}
      </div>
      {/* the pizza: the only part that turns */}
      <div
        className="absolute inset-[8%] overflow-hidden rounded-full border-3 border-ink"
        style={{ background: pizzaBackground, transform: "rotate(" + props.angle + "deg)" }}
        aria-hidden="true"
      >
        {props.slices.map(renderCutCB)}
        {props.slices.map(renderLabelCB)}
      </div>
      {/* the pointer: a pizza server hanging over the top */}
      <div
        className="absolute -top-3 left-1/2 z-20 -ml-[14px] h-10 w-7"
        style={{ transform: "rotate(" + props.pointerTilt + "deg)", transformOrigin: "50% 15%" }}
        aria-hidden="true"
      >
        <div className="h-full w-full bg-paper" style={{ clipPath: "polygon(0 0, 100% 0, 100% 30%, 50% 100%, 0 30%)" }} />
        <div className="absolute inset-[3px] bg-ink" style={{ clipPath: "polygon(0 0, 100% 0, 100% 28%, 50% 96%, 0 28%)" }} />
      </div>
      <button
        className="absolute left-1/2 top-1/2 z-10 flex h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-3 border-ink bg-paper text-sm font-black uppercase tracking-wider enabled:hover:bg-mustard disabled:cursor-default disabled:text-ink/40"
        onClick={spinClickedACB}
        disabled={!props.canSpin || props.spinning || props.landed}
        aria-label="Spin the pizza wheel"
      >
        Spin
      </button>
    </div>
  );
}
