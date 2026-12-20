// dailySpinWheelView.jsx
// -----------------------------------------------------------------------------
// "The wheel": the daily spin pop-up, drawn like a dark, slightly menacing
// casino wheel.
//   - a FIXED frame with flickering lights and a red glow (the frame and its
//     shadow never turn: only the wheel inside does)
//   - the wheel: one slice per reward; good slices are bright, bad ones black
//   - a pointer at the top that flicks as the slice edges pass it
//   - a SPIN button in the hub (and a big one below)
//   - when it lands: the slice glows, then confetti (good) or a shake (bad)
// The PRESENTER runs the animation and passes a new angle every frame; this
// view only draws what it gets.
// Props:
//   slices       -> [{ emoji, label, good }] clockwise from the top
//   angle        -> how far the wheel is turned, in degrees
//   pointerTilt  -> how far the pointer is flicked, in degrees
//   activeIndex  -> the slice under the pointer right now
//   spinning     -> true while the wheel turns
//   canSpin      -> the spin is still unused
//   reward       -> { emoji, label, description, good } after the spin, else null
//   justLanded   -> the spin just ended (confetti or shake)
//   onSpin(), onClose()
// -----------------------------------------------------------------------------
const GOOD_COLORS = ["var(--color-mustard)", "var(--color-sky)"]; // good slices take turns
const BAD_COLOR = "#141414";
const LIGHTS = 20; // bulbs around the frame
const CONFETTI_COLORS = ["bg-mustard", "bg-sky", "bg-hit", "bg-white"];
const BIG_BUTTON =
  "inline-flex w-full items-center justify-center border-3 border-paper bg-miss px-4 py-3 font-black uppercase " +
  "tracking-widest text-white shadow-[4px_4px_0_var(--color-mustard)] transition-transform " +
  "active:translate-x-[4px] active:translate-y-[4px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40";

export function DailySpinWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;
  const landed = !props.spinning && Boolean(props.reward);

  function spinClickedACB() {
    props.onSpin();
  }
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }

  let goodSlices = 0;
  function sliceColorCB(slice) {
    if (!slice.good) return BAD_COLOR;
    goodSlices = goodSlices + 1;
    return GOOD_COLORS[(goodSlices - 1) % GOOD_COLORS.length];
  }
  function gradientStopCB(color, index) {
    return color + " " + index * sliceDegrees + "deg " + (index + 1) * sliceDegrees + "deg";
  }
  const wheelBackground = "conic-gradient(" + props.slices.map(sliceColorCB).map(gradientStopCB).join(", ") + ")";

  // A line at the start of every slice (red, so it shows on the black slices too).
  function renderDividerCB(slice, index) {
    return (
      <div
        key={"line-" + index}
        className="absolute bottom-1/2 left-1/2 h-1/2 w-[3px] -translate-x-1/2 bg-miss"
        style={{ transform: "rotate(" + index * sliceDegrees + "deg)", transformOrigin: "bottom center" }}
      />
    );
  }
  // Emoji + label, turned to the middle of the slice, read from the rim inwards.
  // The slice under the pointer lights up (and pulses once the wheel has landed).
  function renderLabelCB(slice, index) {
    const active = index === props.activeIndex && (props.spinning || landed);
    let look = slice.good ? "text-ink" : "text-miss";
    if (active) look = "bg-paper text-ink outline-3 outline-miss";
    return (
      <div
        key={"label-" + index}
        className="absolute inset-0 flex justify-center"
        style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}
      >
        <span
          className={
            "mt-[6%] flex h-fit w-[4.2rem] flex-col items-center gap-0.5 px-1 py-1 text-center font-black uppercase leading-none " +
            look +
            (active && landed ? " animate-glow" : "")
          }
        >
          <span className="text-xl leading-none">{slice.emoji}</span>
          <span className="text-[12px]">{slice.label}</span>
        </span>
      </div>
    );
  }
  // Bulbs around the frame: they take turns, and race while the wheel spins.
  function renderLightCB(unused, index) {
    const fast = props.spinning;
    return (
      <div
        key={"light-" + index}
        className="absolute inset-0 flex justify-center"
        style={{ transform: "rotate(" + (index * 360) / LIGHTS + "deg)" }}
      >
        <span
          className="mt-[1.4%] h-[3.4%] w-[3.4%] rounded-full bg-miss animate-bulb"
          style={{
            animationDuration: fast ? "0.24s" : "1.6s",
            animationDelay: index % 2 ? (fast ? "0.12s" : "0.8s") : "0s",
          }}
        />
      </div>
    );
  }
  // Confetti (good spins only): pieces burst out from the middle.
  function renderConfettiCB(unused, index) {
    const direction = (index * 360) / 30 + (index % 3) * 9;
    const distance = 130 + (index % 4) * 30;
    const radians = (direction * Math.PI) / 180;
    return (
      <span
        key={"confetti-" + index}
        className={
          "absolute left-1/2 top-1/2 animate-confetti " +
          CONFETTI_COLORS[index % CONFETTI_COLORS.length] +
          (index % 2 ? " h-2.5 w-2.5" : " h-3.5 w-2")
        }
        style={{
          "--tx": Math.round(Math.sin(radians) * distance) + "px",
          "--ty": Math.round(-Math.cos(radians) * distance) + "px",
          "--r": (index % 2 ? 1 : -1) * (200 + index * 23) + "deg",
          animationDelay: (index % 5) * 30 + "ms",
        }}
      />
    );
  }

  let message = "Most slices help. Some don't.";
  if (props.spinning) message = "No turning back now…";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[radial-gradient(circle,rgba(60,0,0,0.8),rgba(0,0,0,0.94))] p-4"
      onClick={backdropClickedACB}
    >
      <div
        className={
          "relative flex max-h-[94vh] w-full max-w-sm flex-col items-center gap-4 overflow-y-auto overflow-x-hidden border-3 border-miss bg-[#0b0b0b] p-5 text-paper animate-throb " +
          (props.justLanded && props.reward && !props.reward.good ? "animate-shake" : "")
        }
        role="dialog"
        aria-modal="true"
        aria-labelledby="spin-title"
      >
        <button
          className="absolute right-2 top-1 px-2 text-2xl font-black text-paper/70 hover:text-paper"
          onClick={closeClickedACB}
          aria-label="Close the wheel"
        >
          ×
        </button>
        <div className="self-start">
          <p className="caps text-miss">Once a day · if you dare</p>
          <h2 id="spin-title" className="text-3xl font-black uppercase tracking-tight text-mustard">
            The wheel
          </h2>
        </div>

        {/* The frame does NOT turn: it holds the glow, the lights and the pointer. */}
        <div className="relative mt-3 aspect-square w-full max-w-[19rem]">
          <div className="absolute inset-0 rounded-full border-[3px] border-miss bg-ink shadow-[0_0_34px_rgba(232,67,46,0.55)]">
            {Array.from({ length: LIGHTS }).map(renderLightCB)}
          </div>

          {/* The wheel: the only part that turns. */}
          <div
            className="absolute inset-[7.5%] overflow-hidden rounded-full border-[3px] border-miss will-change-transform"
            style={{ background: wheelBackground, transform: "rotate(" + props.angle + "deg)" }}
            aria-hidden="true"
          >
            {props.slices.map(renderDividerCB)}
            {props.slices.map(renderLabelCB)}
            {/* a dark rim inside the wheel, for depth */}
            <div className="absolute inset-0 rounded-full shadow-[inset_0_0_26px_rgba(0,0,0,0.55)]" />
          </div>

          {/* The pointer, hanging from the top of the frame. */}
          <div
            className="absolute -top-4 left-1/2 z-20 -ml-4 h-12 w-8 drop-shadow-[0_0_6px_rgba(232,67,46,0.9)]"
            style={{ transform: "rotate(" + props.pointerTilt + "deg)", transformOrigin: "50% 20%" }}
            aria-hidden="true"
          >
            <div className="h-full w-full bg-paper" style={{ clipPath: "polygon(0 0, 100% 0, 100% 35%, 50% 100%, 0 35%)" }} />
            <div
              className="absolute inset-[3px] bg-miss"
              style={{ clipPath: "polygon(0 0, 100% 0, 100% 33%, 50% 94%, 0 33%)" }}
            />
          </div>

          {/* The hub: a SPIN button while the spin is unused. */}
          <button
            className={
              "absolute left-1/2 top-1/2 z-10 flex h-[25%] w-[25%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[4px] border-miss bg-ink text-base font-black uppercase text-mustard shadow-[0_0_18px_rgba(232,67,46,0.7)] enabled:hover:bg-miss enabled:hover:text-white disabled:cursor-default " +
              (props.canSpin && !props.spinning ? "animate-glow" : "")
            }
            onClick={spinClickedACB}
            disabled={!props.canSpin || props.spinning}
            aria-label="Spin the wheel"
          >
            {props.canSpin && !props.spinning ? "Spin" : props.reward && !props.spinning ? props.reward.emoji : "🎰"}
          </button>

          {props.justLanded && props.reward && props.reward.good && (
            <div className="pointer-events-none absolute inset-0 z-30" aria-hidden="true">
              {Array.from({ length: 30 }).map(renderConfettiCB)}
            </div>
          )}
        </div>

        <div className="min-h-[6.5rem] w-full" aria-live="polite">
          {landed ? (
            <div
              className={
                "border-3 border-paper p-3 text-center shadow-[4px_4px_0_var(--color-mustard)] animate-pop " +
                (props.reward.good ? "bg-hit text-white" : "bg-miss text-white")
              }
            >
              <p className="caps">{props.reward.good ? "You won" : "Ouch"}</p>
              <p className="text-3xl font-black uppercase leading-tight">
                {props.reward.emoji} {props.reward.label}
              </p>
              <p className="text-sm">{props.reward.description}</p>
            </div>
          ) : (
            <p className="pt-5 text-center text-sm font-bold uppercase tracking-widest text-paper/60">{message}</p>
          )}
        </div>

        {landed ? (
          <button className={BIG_BUTTON} onClick={closeClickedACB}>
            Back to the game
          </button>
        ) : (
          <button className={BIG_BUTTON} onClick={spinClickedACB} disabled={!props.canSpin || props.spinning}>
            {props.spinning ? "Spinning…" : "Spin the wheel"}
          </button>
        )}
      </div>
    </div>
  );
}
