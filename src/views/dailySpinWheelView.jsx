// dailySpinWheelView.jsx
// -----------------------------------------------------------------------------
// The wheel pop-up. Same visual language as the rest of Foodini: paper, ink,
// thick borders, hard shadows, one monospace font. Colour has ONE meaning:
//   ink / paper slices -> just alternate, so neighbours are easy to tell apart
//   tomato text        -> a slice that HURTS (green/red in the result, like guesses)
//   mustard            -> the jackpot, and the slice under the pointer
// Parts:
//   - a FIXED frame (it never turns, so neither does its shadow) with the
//     pointer on top; only the wheel inside it turns
//   - labels printed along the radius, like on a real wheel
//   - a SPIN button in the hub and a big one below
//   - the odds, a list of every slice, and the result
// The PRESENTER runs the animation and passes a new angle every frame.
// Props:
//   slices       -> [{ label, mood: "help" | "hurt" | "blank", jackpot }] clockwise from the top
//   rows         -> [{ id, title, text, mood }] the same slices, for the list
//   oddsText     -> "7 help · 4 hurt · 1 blank"
//   angle        -> how far the wheel is turned, in degrees
//   pointerTilt  -> how far the pointer is flicked, in degrees
//   activeIndex  -> the slice under the pointer right now
//   spinning     -> true while the wheel turns
//   canSpin      -> today's spin is still unused
//   reward       -> { title, text, mood } once the wheel has stopped, else null
//   justLanded   -> the wheel just stopped (the slice blinks, a bad one shakes)
//   onSpin(), onClose()
// -----------------------------------------------------------------------------
const PAPER = "var(--color-paper)";
const INK = "var(--color-ink)";
const MUSTARD = "var(--color-mustard)";
const STUDS = 24; // the little dots around the frame
const RESULT_LOOK = { help: "bg-hit text-white", hurt: "bg-miss text-white", blank: "bg-paper text-ink" };
const MARKER_LOOK = { help: "bg-hit", hurt: "bg-miss", blank: "bg-ink/30" };

export function DailySpinWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;
  const stopped = !props.spinning && Boolean(props.reward);

  function spinClickedACB() {
    props.onSpin();
  }
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }

  function sliceColor(slice, index) {
    if (slice.jackpot) return MUSTARD;
    return index % 2 ? PAPER : INK;
  }
  function gradientStopCB(slice, index) {
    return sliceColor(slice, index) + " " + index * sliceDegrees + "deg " + (index + 1) * sliceDegrees + "deg";
  }
  const wheelBackground = "conic-gradient(" + props.slices.map(gradientStopCB).join(", ") + ")";

  // The label of a slice, printed along its middle line, reading from the hub out.
  function renderLabelCB(slice, index) {
    const onInk = sliceColor(slice, index) === INK;
    let color = onInk ? "text-paper" : "text-ink";
    if (slice.mood === "hurt") color = "text-miss";
    if (slice.mood === "blank") color = onInk ? "text-paper/45" : "text-ink/45";
    const active = index === props.activeIndex && (props.spinning || stopped);
    return (
      <div
        key={index}
        className="absolute inset-0"
        style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}
      >
        <span
          className={
            "absolute left-1/2 top-[4%] -translate-x-1/2 px-[3px] py-1 text-[13px] font-black tracking-wider " +
            (active ? "bg-mustard text-ink " : color + " ") +
            (active && stopped && props.justLanded ? "animate-blink" : "")
          }
          style={{ writingMode: "vertical-rl", textOrientation: "sideways", transform: "rotate(180deg)" }}
        >
          {slice.label}
        </span>
      </div>
    );
  }
  // Studs around the frame. While the wheel turns, a light runs around them.
  function renderStudCB(unused, index) {
    return (
      <div key={index} className="absolute inset-0" style={{ transform: "rotate(" + (index * 360) / STUDS + "deg)" }}>
        <span
          className={"absolute left-1/2 top-[1.6%] h-[2.6%] w-[2.6%] -translate-x-1/2 rounded-full bg-paper " + (props.spinning ? "animate-chase" : "")}
          style={props.spinning ? { animationDelay: (index * 600) / STUDS + "ms" } : undefined}
        />
      </div>
    );
  }
  function renderRowCB(row) {
    return (
      <li key={row.id} className="flex items-start gap-2 py-1">
        <span className={"mt-1 h-2.5 w-2.5 shrink-0 border border-ink " + MARKER_LOOK[row.mood]} />
        <span>
          <b className="uppercase">{row.title}</b> <span className="text-ink/70">{row.text}</span>
        </span>
      </li>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={backdropClickedACB}>
      <div
        className={"panel relative flex max-h-[94vh] w-full max-w-sm flex-col gap-4 overflow-y-auto " + (props.justLanded && stopped && props.reward.mood === "hurt" ? "animate-shake" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wheel-title"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="caps text-ink/60">Daily · one spin</p>
            <h2 id="wheel-title" className="title">
              The wheel
            </h2>
          </div>
          <button className="-mr-1 -mt-1 px-2 text-2xl font-black" onClick={closeClickedACB} aria-label="Close the wheel">
            ×
          </button>
        </div>

        {/* The frame never turns (so its shadow stays put); only the wheel inside does. */}
        <div className="relative mx-auto mt-2 aspect-square w-full max-w-[18rem]">
          <div className="absolute inset-0 rounded-full border-3 border-ink bg-ink shadow-[6px_6px_0_var(--color-ink)]">
            {Array.from({ length: STUDS }).map(renderStudCB)}
          </div>
          <div
            className="absolute inset-[7%] overflow-hidden rounded-full border-3 border-paper"
            style={{ background: wheelBackground, transform: "rotate(" + props.angle + "deg)" }}
            aria-hidden="true"
          >
            {props.slices.map(renderLabelCB)}
          </div>

          {/* The pointer: an ink wedge with a paper edge, hanging over the top. */}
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
            disabled={!props.canSpin || props.spinning}
            aria-label="Spin the wheel"
          >
            Spin
          </button>
        </div>

        <p className="caps text-center text-ink/60">{props.oddsText}</p>

        <div className="min-h-[5.25rem]" aria-live="polite">
          {stopped ? (
            <div className={"border-3 border-ink p-3 animate-pop " + RESULT_LOOK[props.reward.mood]}>
              <p className="text-2xl font-black uppercase leading-tight">{props.reward.title}</p>
              <p className="text-sm">{props.reward.text}</p>
            </div>
          ) : (
            <p className="border-3 border-dashed border-ink/30 p-3 text-center text-sm text-ink/60">
              {props.spinning ? "…" : "Spin once. It might help. It might not."}
            </p>
          )}
        </div>

        {stopped ? (
          <button className="btn-main w-full" onClick={closeClickedACB}>
            Back to the game
          </button>
        ) : (
          <button className="btn-main w-full" onClick={spinClickedACB} disabled={!props.canSpin || props.spinning}>
            {props.spinning ? "Spinning" : "Spin"}
          </button>
        )}

        <details className="border-t-3 border-ink pt-2 text-xs">
          <summary className="caps cursor-pointer select-none">All {props.rows.length} slices</summary>
          <ul className="mt-1">{props.rows.map(renderRowCB)}</ul>
        </details>
      </div>
    </div>
  );
}
