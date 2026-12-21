// pizzaWheelView.jsx
// -----------------------------------------------------------------------------
// The daily spin, drawn as a real pizza on a wooden board: golden crust with
// toasted spots, tomato sauce, melted cheese, and pepperoni, olives and basil
// on every slice. The pizza (with its toppings and labels) is the only thing
// that turns; the board, its shadow and the pizza server on top stay put.
// The PRESENTER runs the spin and passes a new angle every frame.
// Each slice carries a small tag with its prize:
//   red text = a slice that hurts, gold tag = the jackpot,
//   black tag = the slice under the server right now.
// Props:
//   slices       -> [{ label, mood: "help" | "hurt" | "blank", jackpot }] clockwise from the top
//   angle        -> how far the pizza is turned, in degrees
//   pointerTilt  -> how far the server is bent by a peg, in degrees
//   activeIndex  -> the slice under the server right now
//   spinning     -> the pizza is turning
//   landed       -> the draw is over (the result is showing)
//   justLanded   -> it stopped a moment ago (the tag blinks)
//   canSpin      -> a spin is left
//   onSpin()
// -----------------------------------------------------------------------------
const CRUST = "#d38f45";
const CRUST_LIGHT = "#e6ad62";
const TOAST = "#a8642a";
const SAUCE = "#c23b22";
const CHEESE = "#f4c64e";
const CHEESE_LIGHT = "#fadf86";
const CHEESE_BROWN = "#df9f36";
const PEPPERONI = "#b3362a";
const PEPPERONI_DARK = "#86251c";
const BASIL = "#3d7a38";
const OLIVE = "#2a2a2a";
const CUT = "#8a5626";

// A point "radius" away from the centre at "degrees" (0 = up, clockwise).
function polar(radius, degrees) {
  const radians = (degrees * Math.PI) / 180;
  return { x: radius * Math.sin(radians), y: -radius * Math.cos(radians) };
}
// The edge of the melted cheese: a slightly wobbly circle.
function cheeseEdge() {
  const points = [];
  for (let k = 0; k < 72; k++) {
    const p = polar(81 + Math.sin(k * 1.7) * 1.6 + Math.cos(k * 0.9) * 1.1, k * 5);
    points.push(p.x.toFixed(1) + "," + p.y.toFixed(1));
  }
  return points.join(" ");
}
const CHEESE_EDGE = cheeseEdge();

export function PizzaWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;

  function spinClickedACB() {
    props.onSpin();
  }

  // Toasted spots around the crust (always the same, so the pizza looks the same every day).
  function renderToastCB(unused, k) {
    const at = k * 13 + (k % 3) * 4;
    const p = polar(94 + (k % 2), at);
    return <ellipse key={"toast-" + k} cx={p.x} cy={p.y} rx={2.6 + (k % 3)} ry={1.3} fill={TOAST} opacity={0.55} transform={"rotate(" + at + " " + p.x + " " + p.y + ")"} />;
  }
  // Light and browned patches on the cheese.
  function renderPatchCB(unused, k) {
    const at = k * 47 + 11;
    const p = polar(18 + ((k * 23) % 55), at);
    return <ellipse key={"patch-" + k} cx={p.x} cy={p.y} rx={6 + (k % 4) * 2} ry={3 + (k % 3)} fill={k % 3 ? CHEESE_LIGHT : CHEESE_BROWN} opacity={0.7} transform={"rotate(" + at + " " + p.x + " " + p.y + ")"} />;
  }
  // The toppings of one slice, kept beside its middle line so the tag stays readable.
  function renderToppingsCB(slice, index) {
    const middle = (index + 0.5) * sliceDegrees;
    const pepperoni = polar(57, middle - 9);
    const olive = polar(33, middle + 8);
    const basil = polar(70, middle + 9);
    return (
      <g key={"top-" + index}>
        <circle cx={pepperoni.x} cy={pepperoni.y} r={8.5} fill={PEPPERONI} stroke={PEPPERONI_DARK} strokeWidth={1.2} />
        <circle cx={pepperoni.x - 2.5} cy={pepperoni.y - 1.5} r={1.3} fill={PEPPERONI_DARK} />
        <circle cx={pepperoni.x + 2.2} cy={pepperoni.y + 2} r={1.1} fill={PEPPERONI_DARK} />
        <circle cx={pepperoni.x + 1.5} cy={pepperoni.y - 3} r={0.9} fill={PEPPERONI_DARK} />
        <circle cx={olive.x} cy={olive.y} r={3.2} fill="none" stroke={OLIVE} strokeWidth={2} />
        <ellipse cx={basil.x} cy={basil.y} rx={5.5} ry={2.6} fill={BASIL} transform={"rotate(" + (middle + 50) + " " + basil.x + " " + basil.y + ")"} />
      </g>
    );
  }
  // A cut between two slices: a dark groove with a light edge, and a peg on
  // the crust that bends the server as it passes.
  function renderCutCB(slice, index) {
    const end = polar(87, index * sliceDegrees);
    const peg = polar(90, index * sliceDegrees); // (dailyBonusPresenter's PEG_TO_SERVER uses this radius)
    return (
      <g key={"cut-" + index}>
        <line x1={0} y1={0} x2={end.x} y2={end.y} stroke={CUT} strokeWidth={1.8} opacity={0.85} />
        <line x1={0.8} y1={0} x2={end.x + 0.8} y2={end.y} stroke={CHEESE_LIGHT} strokeWidth={0.6} opacity={0.9} />
        {/* the peg the pizza server catches on */}
        <circle cx={peg.x} cy={peg.y} r={2.6} fill="#111111" />
        <circle cx={peg.x - 0.7} cy={peg.y - 0.7} r={0.8} fill="#ffffff" opacity={0.6} />
      </g>
    );
  }
  // The prize tag of a slice, along its middle, reading from the centre out.
  function renderTagCB(slice, index) {
    let look = "border-ink bg-paper text-ink";
    if (slice.jackpot) look = "border-ink bg-mustard text-ink";
    if (slice.mood === "hurt") look = "border-ink bg-paper text-miss";
    if (slice.mood === "blank") look = "border-ink/40 bg-paper/90 text-ink/50";
    const active = index === props.activeIndex && (props.spinning || props.landed);
    if (active) look = "border-ink bg-ink text-mustard";
    return (
      <div key={"tag-" + index} className="pointer-events-none absolute inset-0" style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}>
        <span
          className={
            "absolute left-1/2 top-[14%] -translate-x-1/2 border-2 px-[2px] py-1 text-[11px] font-black tracking-wider shadow-[1px_1px_0_rgba(0,0,0,0.35)] " +
            look +
            (active && props.justLanded ? " animate-blink" : "")
          }
          style={{ writingMode: "vertical-rl", textOrientation: "sideways", transform: "rotate(180deg)" }}
        >
          {slice.label}
        </span>
      </div>
    );
  }

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[19rem]">
      {/* the wooden board: never turns, so its shadow stays put */}
      <div
        className="absolute inset-0 rounded-full border-3 border-ink shadow-[6px_6px_0_var(--color-ink)]"
        style={{ background: "repeating-linear-gradient(100deg, #c58a52 0 9px, #bd8049 9px 11px, #c98f58 11px 23px)" }}
      />
      {/* the pizza: the only part that turns */}
      <div className="absolute inset-[5%]" style={{ transform: "rotate(" + props.angle + "deg)" }} aria-hidden="true">
        <svg viewBox="-100 -100 200 200" className="h-full w-full drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
          <circle r={99} fill={CRUST} stroke="#6b3f17" strokeWidth={2} />
          <circle r={93} fill={CRUST_LIGHT} />
          {Array.from({ length: 28 }).map(renderToastCB)}
          <circle r={86} fill={SAUCE} />
          <polygon points={CHEESE_EDGE} fill={CHEESE} />
          {Array.from({ length: 14 }).map(renderPatchCB)}
          {props.slices.map(renderToppingsCB)}
          {props.slices.map(renderCutCB)}
        </svg>
        {props.slices.map(renderTagCB)}
      </div>
      {/* the pizza server: hangs over the top; the pegs bend it as they pass */}
      <svg
        viewBox="0 0 40 64"
        className="absolute -top-[8%] left-1/2 z-20 -ml-[6%] h-[21%] w-[12%] drop-shadow-[2px_2px_0_var(--color-ink)]"
        style={{ transform: "rotate(" + props.pointerTilt + "deg)", transformOrigin: "50% 15%" }}
        aria-hidden="true"
      >
        <rect x={15} y={0} width={10} height={20} rx={3} fill="#111111" />
        <path d="M6 20 H34 L22 62 Q20 64 18 62 Z" fill="#dcdcdc" stroke="#111111" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M12 24 L20 54" stroke="#ffffff" strokeWidth={2} opacity={0.8} />
      </svg>
      {/* the centre: a SPIN button like the little "pizza saver" in a delivery box */}
      <button
        className="absolute left-1/2 top-1/2 z-10 flex h-[20%] w-[20%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-3 border-ink bg-white text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_var(--color-ink)] enabled:hover:bg-mustard disabled:cursor-default disabled:text-ink/40"
        onClick={spinClickedACB}
        disabled={!props.canSpin || props.spinning || props.landed}
        aria-label="Spin the pizza wheel"
      >
        Spin
      </button>
    </div>
  );
}
