// pizzaWheelView.jsx
// -----------------------------------------------------------------------------
// The daily spin, drawn as a real pizza: a golden crust with toasted spots,
// tomato sauce, melted cheese, and pepperoni, olives, mushrooms and basil,
// placed like on a normal pizza but each a little off (the same every day).
// The pizza (with its toppings and labels) is the only thing that turns; its
// shadow and the pizza server on top stay put. When the wheel opens unspun,
// a small pizza cutter first slices the pizza, one cut after the other. After
// a spin, the server lifts the prize slice out (with stretchy cheese) and the
// rest of the pizza steps back.
// The PRESENTER runs the spin and passes a new angle every frame.
// Each slice carries a small tag with its prize:
//   red text = a slice that hurts, gold tag = the jackpot,
//   black tag = the slice under the server right now.
// Props:
//   slices       -> [{ label, mood: "help" | "hurt" | "blank", jackpot }] clockwise from the top
//   angle        -> how far the pizza is turned, in degrees
//   pointerTilt  -> how far the pizza server is bent by a peg, in degrees
//   activeIndex  -> the slice under the server right now
//   spinning     -> the pizza is turning
//   landed       -> the draw is over (the result is showing)
//   justLanded   -> it stopped a moment ago (the tag blinks)
//   canSpin      -> a spin is left
//   slicing      -> play the slicing animation (slicingMs() long)
//   lift         -> 0 to 1: the prize slice (activeIndex) is lifted out by the server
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
// Lifting the prize slice out: how far it moves (pizza units, of 202), and
// the same as a share of the wheel, and how much bigger it gets.
const LIFT_UNITS = 17;
const LIFT_PERCENT = (LIFT_UNITS / 202) * 100;
const LIFT_GROW = 0.12;
// Where the cheese strings start: radius along a cut, side 0 = the slice's
// first cut, 1 = its second.
const SPOTS = [
  { radius: 22, side: 0 },
  { radius: 48, side: 0 },
  { radius: 70, side: 0 },
  { radius: 30, side: 1 },
  { radius: 58, side: 1 },
];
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
const CRUST_EDGE = lumpyCircle(98, 1.1, 1);
const CRUST_INNER = lumpyCircle(91.5, 0.9, 2);
const SAUCE_EDGE = lumpyCircle(85, 1.1, 3);
const CHEESE_EDGE = lumpyCircle(80, 1.7, 4);
// How long the slicing animation takes, so the presenter can wait for it.
// The cuts, then a short pause on the sliced pizza, then the server drops in.
const SLICED_PAUSE_S = 0.6;
const SERVER_DROP_S = 0.45;
function serverDropDelay(sliceCount) {
  return (sliceCount / 2 - 1) * CUT_STAGGER_S + CUT_S + SLICED_PAUSE_S;
}
export function slicingMs(sliceCount) {
  return Math.round((serverDropDelay(sliceCount) + SERVER_DROP_S) * 1000);
}

// Where to put a topping of size "size" on slice "index": on one side of the
// slice's middle line (where the prize tag is), "radius" from the centre.
function toppingSpot(index, sliceDegrees, seed, size, side, radiusAround) {
  const radius = radiusAround + (wobble(seed) - 0.5) * 8; // a few units off, not exact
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
    const p = polar(94 + wobble(k + 0.3) * 2, at);
    const length = 2.2 + wobble(k + 0.6) * 1.8;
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
    return (
      <ellipse
        key={"patch-" + k}
        cx={p.x}
        cy={p.y}
        rx={4 + wobble(k + 13) * 4}
        ry={2 + wobble(k + 14) * 2}
        fill={fill}
        opacity={0.6}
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
  // The toppings of one slice, like on a normal pizza: two pepperoni and an
  // olive on every slice, basil or a mushroom on some, each a little off from
  // where the slice before had it. They sit beside the slice's middle line,
  // so the prize tag stays readable.
  function renderToppingsCB(slice, index) {
    const seed = index * 17 + 3;
    const side = index % 2 ? 1 : -1; // alternate sides, like a hand spreading them
    const pieces = [];
    const big = 8 + (wobble(seed + 1) - 0.5) * 1.6;
    const small = 7 + (wobble(seed + 4) - 0.5) * 1.6;
    pieces.push(renderPepperoni(toppingSpot(index, sliceDegrees, seed + 2, big, side, 64), big, "pep-a"));
    pieces.push(renderPepperoni(toppingSpot(index, sliceDegrees, seed + 5, small, -side, 42), small, "pep-b"));
    const olive = toppingSpot(index, sliceDegrees, seed + 7, 3.5, side, 36);
    pieces.push(<ellipse key="olive" cx={olive.x} cy={olive.y} rx={3.3} ry={2.9} fill="none" stroke={OLIVE} strokeWidth={1.9} />);
    if (index % 3 === 1) pieces.push(renderMushroom(toppingSpot(index, sliceDegrees, seed + 10, 5, -side, 71), "mush"));
    if (index % 2 === 0) {
      const basil = toppingSpot(index, sliceDegrees, seed + 12, 5, -side, 72);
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
  // The peg on the crust at every cut, that bends the server as it passes.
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
    const lift = props.lift || 0;
    const lifted = lift > 0 && index === props.activeIndex;
    let place = "rotate(" + (index + 0.5) * sliceDegrees + "deg)";
    if (lifted) place += " translateY(" + -lift * LIFT_PERCENT + "%) scale(" + (1 + LIFT_GROW * lift) + ")";
    return (
      <div
        key={"tag-" + index}
        className="pointer-events-none absolute inset-0"
        style={{ transform: place, opacity: lift > 0 && !lifted ? 1 - 0.55 * lift : 1, zIndex: lifted ? 1 : undefined }}
      >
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
  // ----- The prize slice being lifted out (props.lift from 0 to 1) -----------
  const lift = props.lift || 0;
  const liftIndex = props.activeIndex;
  const liftMiddle = (liftIndex + 0.5) * sliceDegrees;
  const liftMove = polar(lift * LIFT_UNITS, liftMiddle);
  const liftCentre = polar(55, liftMiddle);
  const liftScale = 1 + LIFT_GROW * lift;
  const sliceStart = polar(101, liftIndex * sliceDegrees);
  const sliceEnd = polar(101, (liftIndex + 1) * sliceDegrees);
  const wedge = "M0 0 L" + sliceStart.x + " " + sliceStart.y + " A101 101 0 0 1 " + sliceEnd.x + " " + sliceEnd.y + " Z";
  const edgeStart = polar(97, liftIndex * sliceDegrees);
  const edgeEnd = polar(97, (liftIndex + 1) * sliceDegrees);
  const cutEdges = "M" + edgeStart.x + " " + edgeStart.y + " L0 0 L" + edgeEnd.x + " " + edgeEnd.y;
  // The slice's shadow falls down-right on the screen, whatever way the pizza is turned.
  const turn = (-props.angle * Math.PI) / 180;
  const shadow = { x: 3 * Math.cos(turn) - 4 * Math.sin(turn), y: 3 * Math.sin(turn) + 4 * Math.cos(turn) };
  const liftTransform =
    "translate(" + liftMove.x + " " + liftMove.y + ") translate(" + liftCentre.x + " " + liftCentre.y + ") scale(" + liftScale + ") translate(" + -liftCentre.x + " " + -liftCentre.y + ")";
  // Stretchy cheese between the slice and the pizza: from points along both
  // cuts to where those points are now on the lifted slice. They thin out
  // and snap near the end.
  function renderStringCB(spot, k) {
    const from = polar(spot.radius, liftIndex * sliceDegrees + spot.side * sliceDegrees);
    const to = { x: from.x + liftMove.x, y: from.y + liftMove.y };
    const snap = Math.max(0, Math.min(1, (lift - 0.75) / 0.2));
    return (
      <line
        key={"string-" + k}
        x1={from.x}
        y1={from.y}
        x2={to.x - (to.x - from.x) * snap * 0.5}
        y2={to.y - (to.y - from.y) * snap * 0.5}
        stroke={CHEESE_LIGHT}
        strokeWidth={Math.max(0.5, 2.4 * (1 - lift))}
        strokeLinecap="round"
        opacity={1 - snap}
      />
    );
  }
  function renderPizza(withCuts) {
    return (
      <>
        <polygon points={CRUST_EDGE} fill={CRUST} stroke="#111111" strokeWidth={2.5} strokeLinejoin="round" />
        <polygon points={CRUST_INNER} fill={CRUST_LIGHT} />
        {Array.from({ length: 33 }).map(renderToastCB)}
        <polygon points={SAUCE_EDGE} fill={SAUCE} />
        <polygon points={CHEESE_EDGE} fill={CHEESE} />
        {Array.from({ length: 22 }).map(renderPatchCB)}
        {props.slices.map(renderToppingsCB)}
        {withCuts && (props.slicing ? halfCuts.map(renderSliceCutCB) : props.slices.map(renderCutCB))}
        {withCuts && props.slices.map(renderPegCB)}
      </>
    );
  }

  return (
    // as big as fits: at most 19rem, smaller on short screens so the pop-up never scrolls
    <div className="relative mx-auto aspect-square w-full max-w-[min(19rem,max(12rem,calc(100dvh-25rem)))]">
      {/* the shadow: never turns, so it stays put */}
      <div className="absolute inset-[1%] translate-x-[6px] translate-y-[6px] rounded-full bg-ink" />
      {/* the pizza: the only part that turns */}
      <div className="absolute inset-0 z-10" style={{ transform: "rotate(" + props.angle + "deg)" }} aria-hidden="true">
        <svg viewBox="-101 -101 202 202" className="h-full w-full overflow-visible">
          <defs>
            <clipPath id="prize-slice">
              <path d={wedge} />
            </clipPath>
            <filter id="slice-shadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx={shadow.x} dy={shadow.y} stdDeviation={0} floodColor="#111111" floodOpacity={0.9} />
            </filter>
          </defs>
          {renderPizza(true)}
          {lift > 0 && (
            <>
              {/* the rest of the pizza steps back, and the slice leaves a hole */}
              <circle r={99} fill="#111111" opacity={0.32 * lift} />
              <path d={wedge} fill="#2b1a0e" opacity={Math.min(1, lift * 4) * 0.9} />
              {SPOTS.map(renderStringCB)}
              <g transform={liftTransform} filter="url(#slice-shadow)">
                <g clipPath="url(#prize-slice)">{renderPizza(false)}</g>
                {/* the two cut edges (the crust already has its own outline) */}
                <path d={cutEdges} fill="none" stroke="#111111" strokeWidth={1.6} strokeLinejoin="round" />
              </g>
            </>
          )}
        </svg>
        {props.slices.map(renderTagCB)}
      </div>
      {/* the pizza server: hangs over the top, its tip resting on the crust.
          The pegs bend it as they pass. After the spin it lifts the prize
          slice out, sliding under it (so it goes behind the pizza). After the
          slicing at the start, it drops into place. */}
      <div
        className={"pointer-events-none absolute inset-0 " + (lift > 0.05 ? "z-0" : "z-20")}
        style={{ transform: "translateY(" + -lift * LIFT_PERCENT + "%)" }}
      >
        <div
          className="absolute inset-0"
          style={{ animation: props.slicing ? "pizza-cutter-drop " + SERVER_DROP_S + "s ease-out " + serverDropDelay(props.slices.length) + "s both" : undefined }}
        >
          <svg
            viewBox="0 0 40 64"
            className="absolute -top-[14.5%] left-1/2 -ml-[6%] h-[21%] w-[12%] overflow-visible"
            style={{ transform: "rotate(" + props.pointerTilt + "deg)", transformOrigin: "50% 15%" }}
            aria-hidden="true"
          >
            {/* A steel pizza server, seen from above. Its neck is cranked: from
                the handle it drops down, then runs flat into the blade, so the
                handle is up in the air (long, soft shadow) and the blade lies
                low on the pizza (short shadow, its thickness shows). */}
            <defs>
              <linearGradient id="server-steel" x1="0" y1="0" x2="1" y2="0.35">
                <stop offset="0" stopColor="#fbfbf9"/>
                <stop offset="0.35" stopColor="#dcdcd8"/>
                <stop offset="0.7" stopColor="#b9b9b4"/>
                <stop offset="1" stopColor="#8d8d88"/>
              </linearGradient>
              <linearGradient id="server-edge" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#77776f"/>
                <stop offset="1" stopColor="#4a4a45"/>
              </linearGradient>
              <linearGradient id="server-wood" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#7a4520"/>
                <stop offset="0.28" stopColor="#c98a4c"/>
                <stop offset="0.45" stopColor="#e0a566"/>
                <stop offset="0.7" stopColor="#a8652f"/>
                <stop offset="1" stopColor="#5a3016"/>
              </linearGradient>
              <linearGradient id="server-chrome" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#9a9a95"/>
                <stop offset="0.3" stopColor="#ffffff"/>
                <stop offset="0.6" stopColor="#c4c4bf"/>
                <stop offset="1" stopColor="#6f6f6a"/>
              </linearGradient>
              <linearGradient id="server-riser" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e9e9e5"/>
                <stop offset="1" stopColor="#6c6c66"/>
              </linearGradient>
              <filter id="server-soft" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.4"/>
              </filter>
            </defs>
            {/* shadows on the pizza: the blade lies low (short shadow), the handle is high (long shadow) */}
            <path d="M6.5 26 Q20 23.6 33.5 26 Q37.6 26.7 36.6 30.2 C33.4 40 26.4 51.5 21.4 60.6 Q20 63.2 18.6 60.6 C13.6 51.5 6.6 40 3.4 30.2 Q2.4 26.7 6.5 26 Z" transform="translate(1.6 2.2)" fill="#000" opacity="0.35" filter="url(#server-soft)"/>
            <path d="M20 0.8 C24.2 0.8 25.2 2.5 25 6 L24.2 18 H15.8 L15 6 C14.8 2.5 15.8 0.8 20 0.8 Z" transform="translate(5 9)" fill="#000" opacity="0.3" filter="url(#server-soft)"/>
            {/* the blade, with its thickness showing along the lower edge */}
            <path d="M6.5 26 Q20 23.6 33.5 26 Q37.6 26.7 36.6 30.2 C33.4 40 26.4 51.5 21.4 60.6 Q20 63.2 18.6 60.6 C13.6 51.5 6.6 40 3.4 30.2 Q2.4 26.7 6.5 26 Z" transform="translate(0.7 1.1)" fill="url(#server-edge)" stroke="#111" strokeWidth="1.1" strokeLinejoin="round"/>
            <path d="M6.5 26 Q20 23.6 33.5 26 Q37.6 26.7 36.6 30.2 C33.4 40 26.4 51.5 21.4 60.6 Q20 63.2 18.6 60.6 C13.6 51.5 6.6 40 3.4 30.2 Q2.4 26.7 6.5 26 Z" fill="url(#server-steel)" stroke="#111" strokeWidth="1.1" strokeLinejoin="round"/>
            <path d="M8 28 Q20 26.2 32 28" stroke="#ffffff" strokeWidth="0.9" fill="none" opacity="0.9"/>
            <path d="M10.5 31 Q14.5 41 18.8 51" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7"/>
            <path d="M13.3 31.5 Q15.8 37.5 17.8 42" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" opacity="0.55"/>
            {/* the neck: a flat foot riveted to the blade, the bend that rises up, and the arm into the handle */}
            <path d="M16.4 25.4 H23.6 L23.1 30.4 Q20 31.4 16.9 30.4 Z" fill="url(#server-chrome)" stroke="#111" strokeWidth="0.9" strokeLinejoin="round"/>
            <circle cx="18.2" cy="28.4" r="0.85" fill="#5c5c57" stroke="#111" strokeWidth="0.4"/>
            <circle cx="21.8" cy="28.4" r="0.85" fill="#5c5c57" stroke="#111" strokeWidth="0.4"/>
            <path d="M17.4 19.6 H22.6 L23.4 25.8 Q20 26.8 16.6 25.8 Z" fill="url(#server-riser)" stroke="#111" strokeWidth="0.9" strokeLinejoin="round"/>
            <path d="M17 25.6 Q20 26.5 23 25.6" stroke="#ffffff" strokeWidth="0.6" fill="none" opacity="0.8"/>
            {/* the handle, up in the air: a round wooden grip with a metal ferrule */}
            <rect x="15.2" y="16.2" width="9.6" height="4" rx="1.2" fill="url(#server-chrome)" stroke="#111" strokeWidth="0.9"/>
            <path d="M20 0.6 C24.4 0.6 25.4 2.4 25.2 6 L24.4 16.6 H15.6 L14.8 6 C14.6 2.4 15.6 0.6 20 0.6 Z" fill="url(#server-wood)" stroke="#111" strokeWidth="1"/>
            <path d="M17.6 3 Q17.4 9 17.9 15" stroke="#f1c48f" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.85"/>
            <path d="M21.8 3.5 Q22.5 9 21.9 15.5 M23.2 5 Q23.6 9.5 23.1 14" stroke="#4d2810" strokeWidth="0.4" fill="none" opacity="0.6"/>
            <circle cx="20" cy="3.6" r="1.25" fill="#f3efe6" stroke="#111" strokeWidth="0.7"/>
          </svg>
        </div>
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
