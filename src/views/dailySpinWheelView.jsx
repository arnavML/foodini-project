// dailySpinWheelView.jsx
// -----------------------------------------------------------------------------
// The daily spin pop-up: a wheel with one slice per reward, a pointer at the
// top, and a Spin button. The PRESENTER decides the reward (through the model)
// and the angle the wheel must turn to; this view only draws it and animates
// the turn with a CSS transition.
// Props:
//   slices      -> [{ label, type }] in wheel order, clockwise from the top
//                  type "money" or "discount" (decides the colour)
//   rotation    -> how far the wheel is turned, in degrees
//   durationMs  -> how long the turn takes (0 = no animation)
//   spinning    -> true while the wheel turns
//   canSpin     -> the Spin button works
//   reward      -> { label, description } after the spin, else null
//   onSpin(), onSpinEnd() (the turn finished), onClose()
// -----------------------------------------------------------------------------
const SLICE_COLOR = { discount: "var(--color-sky)", money: ["var(--color-mustard)", "white"] };

export function DailySpinWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;

  function spinClickedACB() {
    props.onSpin();
  }
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }
  function turnEndedACB(event) {
    if (event.target === event.currentTarget) props.onSpinEnd();
  }

  // Money slices take turns between two colours; discount slices are sky blue.
  let moneySlices = 0;
  function sliceColorCB(slice) {
    if (slice.type === "discount") return SLICE_COLOR.discount;
    moneySlices = moneySlices + 1;
    return SLICE_COLOR.money[(moneySlices - 1) % 2];
  }
  function gradientStopCB(color, index) {
    return color + " " + index * sliceDegrees + "deg " + (index + 1) * sliceDegrees + "deg";
  }
  const wheelBackground = "conic-gradient(" + props.slices.map(sliceColorCB).map(gradientStopCB).join(", ") + ")";

  // A thick line at the start of every slice.
  function renderDividerCB(slice, index) {
    return (
      <div
        key={"line-" + index}
        className="absolute bottom-1/2 left-1/2 h-1/2 w-[3px] -translate-x-1/2 bg-ink"
        style={{ transform: "rotate(" + index * sliceDegrees + "deg)", transformOrigin: "bottom center" }}
      />
    );
  }
  // The label, turned to the middle of its slice and read from the rim inwards.
  function renderLabelCB(slice, index) {
    return (
      <div
        key={"label-" + index}
        className="absolute inset-0 flex justify-center"
        style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}
      >
        <span className="mt-[9%] w-16 text-center text-sm font-black uppercase leading-none">{slice.label}</span>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={backdropClickedACB}>
      <div
        className="panel relative flex max-h-[92vh] w-full max-w-sm flex-col items-center gap-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="spin-title"
      >
        <button
          className="absolute right-2 top-1 px-2 text-2xl font-black"
          onClick={closeClickedACB}
          aria-label="Close the daily spin"
        >
          ×
        </button>
        <div className="self-start">
          <p className="caps">Once a day</p>
          <h2 id="spin-title" className="title">
            Daily spin
          </h2>
        </div>

        <div className="relative aspect-square w-full max-w-[17rem]">
          {/* the pointer: a black triangle over the top of the wheel */}
          <div
            className="absolute -top-2 left-1/2 z-20 h-7 w-6 -translate-x-1/2 bg-ink"
            style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
            aria-hidden="true"
          />
          <div
            className="relative h-full w-full overflow-hidden rounded-full border-[5px] border-ink shadow-[5px_5px_0_var(--color-ink)]"
            style={{
              background: wheelBackground,
              transform: "rotate(" + props.rotation + "deg)",
              transition: props.durationMs
                ? "transform " + props.durationMs + "ms cubic-bezier(0.12, 0.75, 0.12, 1)"
                : "none",
            }}
            onTransitionEnd={turnEndedACB}
            aria-hidden="true"
          >
            {props.slices.map(renderDividerCB)}
            {props.slices.map(renderLabelCB)}
          </div>
          <div className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[5px] border-ink bg-white text-2xl">
            🍝
          </div>
        </div>

        <div className="min-h-[5.5rem] w-full" aria-live="polite">
          {props.reward ? (
            <div className="border-3 border-ink bg-hit p-3 text-center text-white motion-safe:animate-pop">
              <p className="caps">You won</p>
              <p className="text-3xl font-black uppercase leading-tight">{props.reward.label}</p>
              <p className="text-sm">{props.reward.description}</p>
            </div>
          ) : (
            <p className="pt-3 text-center text-sm text-ink/70">
              {props.spinning ? "Round and round it goes…" : "Spin once for extra money or a cheaper card."}
            </p>
          )}
        </div>

        {props.reward ? (
          <button className="btn-main w-full" onClick={closeClickedACB}>
            Back to the game
          </button>
        ) : (
          <button className="btn-main w-full" onClick={spinClickedACB} disabled={!props.canSpin || props.spinning}>
            {props.spinning ? "Spinning…" : "Spin"}
          </button>
        )}
      </div>
    </div>
  );
}
