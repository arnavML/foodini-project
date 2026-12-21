// pizzaWheelView.jsx
// -----------------------------------------------------------------------------
// The daily spin, drawn as a real pizza: a golden crust with toasted spots,
// tomato sauce, melted cheese, and pepperoni, olives, mushrooms and basil
// scattered a little differently on every slice (random, but the same every
// day, so the pizza doesn't change between visits). The pizza (with its
// toppings and labels) is the only thing that turns; its shadow and the pizza
// cutter on top stay put. When the wheel opens unspun, a small cutter first
// slices the pizza, one cut after the other.
// The PRESENTER runs the spin and passes a new angle every frame.
// Each slice carries a small tag with its prize:
//   red text = a slice that hurts, gold tag = the jackpot,
//   black tag = the slice under the cutter right now.
// Props:
//   slices       -> [{ label, mood: "help" | "hurt" | "blank", jackpot }] clockwise from the top
//   angle        -> how far the pizza is turned, in degrees
//   pointerTilt  -> how far the pizza cutter is bent by a peg, in degrees
//   activeIndex  -> the slice under the cutter right now
//   spinning     -> the pizza is turning
//   landed       -> the draw is over (the result is showing)
//   justLanded   -> it stopped a moment ago (the tag blinks)
//   canSpin      -> a spin is left
//   slicing      -> play the slicing animation (SLICING_MS long)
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
const MUSHROOM = "#efe1c6";
const MUSHROOM_DARK = "#b89b72";
const CUT = "#8a5626";
// The cutter's blade rolls on the crust: it turns this many times faster than
// the pizza (crust radius / blade radius, kept low so it doesn't flicker).
const BLADE_ROLL = -3;
// The slicing animation: one cut (a whole diameter) every CUT_STAGGER_S.
const CUT_S = 0.42;
const CUT_STAGGER_S = 0.24;
const LABEL_HALF_WIDTH = 5; // half the width of a prize tag, in pizza units (the pizza is 200 wide)

// A point "radius" away from the centre at "degrees" (0 = up, clockwise).
function polar(radius, degrees) {
  const radians = (degrees * Math.PI) / 180;
  return { x: radius * Math.sin(radians), y: -radius * Math.cos(radians) };
}
// A "random" number from 0 up to 1 that is always the same for the same n,
// so the pizza looks hand-made but never changes.
function wobble(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
// A lumpy circle: "radius" give or take "bumps", as SVG polygon points.
function lumpyCircle(radius, bumps, seed) {
  const points = [];
  for (let k = 0; k < 90; k++) {
    const r = radius + bumps * (Math.sin(k * 0.7 + seed) * 0.5 + Math.sin(k * 0.23 + seed * 2) * 0.35 + (wobble(seed * 100 + k) - 0.5) * 0.3);
    const p = polar(r, k * 4);
    points.push(p.x.toFixed(1) + "," + p.y.toFixed(1));
  }
  return points.join(" ");
}
const CRUST_EDGE = lumpyCircle(98, 2.4, 1);
const CRUST_INNER = lumpyCircle(91.5, 2, 2);
const SAUCE_EDGE = lumpyCircle(85, 2.2, 3);
const CHEESE_EDGE = lumpyCircle(79.5, 3.4, 4);
// How long the slicing animation takes, so the presenter can wait for it.
export function slicingMs(sliceCount) {
  return Math.round(((sliceCount / 2 - 1) * CUT_STAGGER_S + CUT_S) * 1000);
}

// Where to put a topping of size "size" on slice "index": on one side of the
// slice's middle line (where the prize tag is), "radius" from the centre.
function toppingSpot(index, sliceDegrees, seed, size, side) {
  const radius = 34 + wobble(seed) * 42;
  const middle = (index + 0.5) * sliceDegrees;
  const clearOfTag = ((LABEL_HALF_WIDTH + size + 1) / radius) * (180 / Math.PI);
  const clearOfCut = ((size + 1.5) / radius) * (180 / Math.PI);
  const room = Math.max(0, sliceDegrees / 2 - clearOfCut - clearOfTag);
  const offset = clearOfTag + wobble(seed + 0.5) * room;
  return { ...polar(radius, middle + side * Math.min(offset, sliceDegrees / 2 - clearOfCut)), angle: wobble(seed + 0.7) * 360 };
}

export function PizzaWheelView(props) {
  const sliceDegrees = 360 / props.slices.length;

  function spinClickedACB() {
    props.onSpin();
  }

  // Toasted spots around the crust.
  function renderToastCB(unused, k) {
    const at = k * 11 + wobble(k) * 9;
    const p = polar(93 + wobble(k + 0.3) * 4, at);
    const length = 1.8 + wobble(k + 0.6) * 3.2;
    return (
      <ellipse
        key={"toast-" + k}
        cx={p.x}
        cy={p.y}
        rx={length}
        ry={0.9 + wobble(k + 0.9) * 0.9}
        fill={TOAST}
        opacity={0.35 + wobble(k + 0.2) * 0.4}
        transform={"rotate(" + (at + (wobble(k + 0.4) - 0.5) * 40) + " " + p.x + " " + p.y + ")"}
      />
    );
  }
  // Light, browned and sauce-showing patches on the cheese.
  function renderPatchCB(unused, k) {
    const at = wobble(k + 10) * 360;
    const p = polar(8 + wobble(k + 11) * 66, at);
    const look = wobble(k + 12);
    let fill = CHEESE_LIGHT;
    if (look > 0.7) fill = CHEESE_BROWN;
    if (look > 0.92) fill = SAUCE;
    return (
      <ellipse
        key={"patch-" + k}
        cx={p.x}
        cy={p.y}
        rx={2.5 + wobble(k + 13) * 7}
        ry={1.5 + wobble(k + 14) * 3.5}
        fill={fill}
        opacity={fill === SAUCE ? 0.55 : 0.65}
        transform={"rotate(" + wobble(k + 15) * 180 + " " + p.x + " " + p.y + ")"}
      />
    );
  }
  function renderPepperoni(spot, size, key) {
    return (
      <g key={key} transform={"rotate(" + spot.angle + " " + spot.x + " " + spot.y + ")"}>
        <ellipse cx={spot.x} cy={spot.y} rx={size} ry={size * 0.93} fill={PEPPERONI} stroke={PEPPERONI_DARK} strokeWidth={1.1} />
        <circle cx={spot.x - size * 0.3} cy={spot.y - size * 0.2} r={size * 0.15} fill={PEPPERONI_DARK} />
        <circle cx={spot.x + size * 0.28} cy={spot.y + size * 0.25} r={size * 0.12} fill={PEPPERONI_DARK} />
        <circle cx={spot.x + size * 0.2} cy={spot.y - size * 0.38} r={size * 0.1} fill={PEPPERONI_DARK} />
        <ellipse cx={spot.x - size * 0.25} cy={spot.y - size * 0.45} rx={size * 0.35} ry={size * 0.12} fill="#ffffff" opacity={0.18} />
      </g>
    );
  }
  function renderMushroom(spot, key) {
    return (
      <g key={key} transform={"rotate(" + spot.angle + " " + spot.x + " " + spot.y + ")"}>
        <path
          d={"M" + (spot.x - 5) + " " + spot.y + " a5 4.2 0 0 1 10 0 h-3 v3.5 h-4 v-3.5 Z"}
          fill={MUSHROOM}
          stroke={MUSHROOM_DARK}
          strokeWidth={0.8}
        />
      </g>
    );
  }
  // The toppings of one slice: 1-2 pepperoni, maybe an olive, a mushroom or
  // basil, each beside the slice's middle line so the tag stays readable.
  function renderToppingsCB(slice, index) {
    const seed = index * 17 + 3;
    const firstSide = wobble(seed) > 0.5 ? 1 : -1;
    const pieces = [];
    const bigSize = 7 + wobble(seed + 1) * 3;
    pieces.push(renderPepperoni(toppingSpot(index, sliceDegrees, seed + 2, bigSize, firstSide), bigSize, "pep-a"));
    if (wobble(seed + 3) > 0.35) {
      const size = 5.5 + wobble(seed + 4) * 3;
      pieces.push(renderPepperoni(toppingSpot(index, sliceDegrees, seed + 5, size, -firstSide), size, "pep-b"));
    }
    if (wobble(seed + 6) > 0.3) {
      const olive = toppingSpot(index, sliceDegrees, seed + 7, 3.5, wobble(seed + 8) > 0.5 ? 1 : -1);
      pieces.push(<ellipse key="olive" cx={olive.x} cy={olive.y} rx={3.3} ry={2.8} fill="none" stroke={OLIVE} strokeWidth={1.9} transform={"rotate(" + olive.angle + " " + olive.x + " " + olive.y + ")"} />);
    }
    if (wobble(seed + 9) > 0.55) pieces.push(renderMushroom(toppingSpot(index, sliceDegrees, seed + 10, 5, -firstSide), "mush"));
    if (wobble(seed + 11) > 0.4) {
      const basil = toppingSpot(index, sliceDegrees, seed + 12, 5, firstSide);
      pieces.push(
        <g key="basil" transform={"rotate(" + basil.angle + " " + basil.x + " " + basil.y + ")"}>
          <ellipse cx={basil.x} cy={basil.y} rx={5.5} ry={2.5} fill={BASIL} />
          <path d={"M" + (basil.x - 5) + " " + basil.y + " H" + (basil.x + 4.5)} stroke="#2c5c29" strokeWidth={0.6} />
        </g>,
      );
    }
    return <g key={"top-" + index}>{pieces}</g>;
  }
  // A cut between two slices: a dark groove with a light edge.
  function renderCutCB(slice, index) {
    const end = polar(87, index * sliceDegrees);
    return (
      <g key={"cut-" + index}>
        <line x1={0} y1={0} x2={end.x} y2={end.y} stroke={CUT} strokeWidth={1.8} opacity={0.85} />
        <line x1={0.8} y1={0} x2={end.x + 0.8} y2={end.y} stroke={CHEESE_LIGHT} strokeWidth={0.6} opacity={0.9} />
      </g>
    );
  }
  // The slicing animation: cut "index" is a whole diameter, drawn from one
  // edge to the other while a small cutter rolls along it.
  function renderSliceCutCB(unused, index) {
    const delay = index * CUT_STAGGER_S + "s";
    const lineAnimation = "pizza-cut-line " + CUT_S + "s ease-in-out " + delay + " both";
    return (
      <g key={"slicing-" + index} transform={"rotate(" + index * sliceDegrees + ")"}>
        <line x1={0} y1={-89} x2={0} y2={89} stroke={CUT} strokeWidth={1.8} opacity={0.85} strokeDasharray={180} style={{ animation: lineAnimation }} />
        <line x1={0.8} y1={-89} x2={0.8} y2={89} stroke={CHEESE_LIGHT} strokeWidth={0.6} strokeDasharray={180} style={{ animation: lineAnimation }} />
        <g style={{ animation: "pizza-cut-roll " + CUT_S + "s ease-in-out " + delay + " both" }}>
          <rect x={-2} y={-24} width={4} height={16} fill="#bdbdbd" stroke="#111111" strokeWidth={1.2} />
          <rect x={-3.5} y={-34} width={7} height={12} rx={2.5} fill="#c98d55" stroke="#111111" strokeWidth={1.2} />
          <g style={{ animation: "pizza-cutter-spin " + CUT_S + "s linear " + delay + " both" }}>
            <circle r={8} fill="#e6e6e6" stroke="#111111" strokeWidth={1.6} />
            <path d="M0 -6 V6 M-6 0 H6" stroke="#b5b5b5" strokeWidth={1.1} />
          </g>
          <circle r={1.8} fill="#111111" />
        </g>
      </g>
    );
  }
  // The peg on the crust at every cut, that bends the big cutter as it passes.
  function renderPegCB(slice, index) {
    const peg = polar(90, index * sliceDegrees); // (dailyBonusPresenter's PEG_TO_CUTTER uses this radius)
    return (
      <g key={"peg-" + index}>
        <circle cx={peg.x} cy={peg.y} r={2.6} fill="#111111" />
        <circle cx={peg.x - 0.7} cy={peg.y - 0.7} r={0.8} fill="#ffffff" opacity={0.6} />
      </g>
    );
  }
  // The prize tag of a slice, along its middle, reading from the centre out.
  // While slicing, the tags pop in once their slice is cut.
  function renderTagCB(slice, index) {
    let look = "border-ink bg-paper text-ink";
    if (slice.jackpot) look = "border-ink bg-mustard text-ink";
    if (slice.mood === "hurt") look = "border-ink bg-paper text-miss";
    if (slice.mood === "blank") look = "border-ink/40 bg-paper/90 text-ink/50";
    const active = index === props.activeIndex && (props.spinning || props.landed);
    if (active) look = "border-ink bg-ink text-mustard";
    const cutDone = ((index % (props.slices.length / 2)) + 1) * CUT_STAGGER_S + CUT_S * 0.5;
    return (
      <div key={"tag-" + index} className="pointer-events-none absolute inset-0" style={{ transform: "rotate(" + (index + 0.5) * sliceDegrees + "deg)" }}>
        <span
          className={
            "absolute left-1/2 top-[13%] -translate-x-1/2 border-2 px-[2px] py-1 text-[11px] font-black tracking-wider shadow-[1px_1px_0_rgba(0,0,0,0.35)] " +
            look +
            (active && props.justLanded ? " animate-blink" : "")
          }
          style={{
            writingMode: "vertical-rl",
            textOrientation: "sideways",
            transform: "rotate(180deg)",
            animation: props.slicing ? "pop 0.3s ease-out " + cutDone + "s both" : undefined,
          }}
        >
          {slice.label}
        </span>
      </div>
    );
  }

  const halfCuts = Array.from({ length: props.slices.length / 2 });
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[19rem]">
      {/* the shadow: never turns, so it stays put */}
      <div className="absolute inset-[1%] translate-x-[6px] translate-y-[6px] rounded-full bg-ink" />
      {/* the pizza: the only part that turns */}
      <div className="absolute inset-0" style={{ transform: "rotate(" + props.angle + "deg)" }} aria-hidden="true">
        <svg viewBox="-101 -101 202 202" className="h-full w-full">
          <polygon points={CRUST_EDGE} fill={CRUST} stroke="#111111" strokeWidth={2.5} strokeLinejoin="round" />
          <polygon points={CRUST_INNER} fill={CRUST_LIGHT} />
          {Array.from({ length: 33 }).map(renderToastCB)}
          <polygon points={SAUCE_EDGE} fill={SAUCE} />
          <polygon points={CHEESE_EDGE} fill={CHEESE} />
          {Array.from({ length: 22 }).map(renderPatchCB)}
          {props.slices.map(renderToppingsCB)}
          {props.slicing ? halfCuts.map(renderSliceCutCB) : props.slices.map(renderCutCB)}
          {props.slices.map(renderPegCB)}
        </svg>
        {props.slices.map(renderTagCB)}
      </div>
      {/* the pizza cutter: hangs over the top, its blade resting on the crust.
          The pegs bend it as they pass, and the blade rolls as the pizza turns.
          After slicing, it drops into place. */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{ animation: props.slicing ? "pizza-cutter-drop 0.45s ease-out " + (slicingMs(props.slices.length) - 150) / 1000 + "s both" : undefined }}
      >
        <svg
          viewBox="0 0 40 64"
          className="absolute -top-[14.5%] left-1/2 -ml-[6%] h-[21%] w-[12%] drop-shadow-[2px_2px_0_var(--color-ink)]"
          style={{ transform: "rotate(" + props.pointerTilt + "deg)", transformOrigin: "50% 15%" }}
          aria-hidden="true"
        >
          {/* wooden handle with two rivets */}
          <rect x={14} y={0} width={12} height={24} rx={4} fill="#c98d55" stroke="#111111" strokeWidth={2} />
          <path d="M17 3 V21" stroke="#e2ad74" strokeWidth={1.5} />
          <circle cx={20} cy={7} r={1.3} fill="#111111" />
          <circle cx={20} cy={18} r={1.3} fill="#111111" />
          {/* the metal arm down to the blade */}
          <path d="M17.5 23 H22.5 V46 H17.5 Z" fill="#bdbdbd" stroke="#111111" strokeWidth={2} />
          {/* the round blade: it rolls along the crust */}
          <circle cx={20} cy={46} r={15} fill="#e6e6e6" stroke="#111111" strokeWidth={2.5} />
          <circle cx={20} cy={46} r={11} fill="#f7f7f7" stroke="#b5b5b5" strokeWidth={1} />
          <g transform={"rotate(" + props.angle * BLADE_ROLL + " 20 46)"}>
            <path d="M20 37 V55 M11 46 H29" stroke="#b5b5b5" strokeWidth={1.6} />
            <path d="M14 40 A9 9 0 0 1 26 40" fill="none" stroke="#ffffff" strokeWidth={2} />
          </g>
          <circle cx={20} cy={46} r={3.2} fill="#111111" />
          <circle cx={19} cy={45} r={1} fill="#ffffff" opacity={0.7} />
        </svg>
      </div>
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
