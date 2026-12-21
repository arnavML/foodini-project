// fortuneCookieView.jsx
// -----------------------------------------------------------------------------
// Mystery tile show: the FORTUNE COOKIE. Tap it again and again: every tap
// knocks it (it squashes and crumbs fly off) and a jagged crack spreads a bit
// further over its face, with small cracks branching off. The last tap
// breaks it: the two pieces fall apart along the crack and the paper slip
// with your fortune comes out.
// Drawn as an SVG, the way a real one looks from three-quarters: a big,
// round front wing, the fold running diagonally down its right side, and
// the back wing behind it, with a gap between the two at the bottom right.
// Pale golden dough with little pores, a slightly darker baked rim.
// Everything here is display only.
// Props:
//   taps        -> how many times it has been tapped
//   tapsNeeded  -> taps that break it
//   cracked     -> the result is in (the slip shows)
//   fortune     -> { title, mood } once cracked, else null
//   canTap      -> a draw is left
//   onTap()
// -----------------------------------------------------------------------------
const SAYING = {
  help: "Luck is on your plate today.",
  hurt: "Not every cookie is sweet.",
  blank: "Silence is also an answer.",
};

// viewBox 0 0 240 240. The front wing: round on the left, the fold on the right.
const FRONT =
  "M 102 22 C 58 16, 18 50, 12 100 C 7 146, 30 186, 80 206 " +
  "C 114 220, 150 225, 178 223 C 172 190, 152 130, 122 62 C 115 46, 109 33, 102 22 Z";
// The fold: the front wing's right edge, from the top down to its tip.
const FOLD = "M 102 22 C 109 33, 115 46, 122 62 C 152 130, 172 190, 178 223";
// The back wing, behind: from the top of the fold out to the right tip and
// back in along its lower edge, which meets the fold (the gap is below it).
const BACK =
  "M 102 22 C 150 16, 200 58, 222 108 C 233 134, 236 152, 231 160 " +
  "C 210 168, 186 164, 166 156 C 150 122, 130 70, 102 22 Z";

// The main crack, across the front wing from its top edge down to its bottom.
const MAIN = [
  [50, 8],
  [57, 31],
  [50, 55],
  [64, 80],
  [56, 104],
  [73, 130],
  [66, 154],
  [86, 178],
  [92, 200],
  [108, 232],
];
function points(list) {
  return list
    .map(function pairCB(point) {
      return point[0] + " " + point[1];
    })
    .join(" L ");
}
// Which cracks show after how many taps (1 = after the first tap...).
const CRACKS = [
  { from: 1, main: true, d: "M " + points(MAIN.slice(0, 4)) },
  { from: 1, d: "M 57 31 L 70 36 L 78 33" },
  { from: 2, main: true, d: "M " + points(MAIN.slice(3, 6)) },
  { from: 2, d: "M 64 80 L 79 78 L 88 84 L 99 81" },
  { from: 2, d: "M 50 55 L 39 60" },
  { from: 3, main: true, d: "M " + points(MAIN.slice(5, 8)) },
  { from: 3, d: "M 73 130 L 88 135 L 97 130 L 110 136" },
  { from: 3, d: "M 56 104 L 43 110 L 35 106" },
  { from: 4, main: true, d: "M " + points(MAIN.slice(7)) },
  { from: 4, d: "M 86 178 L 101 176 L 110 182" },
  { from: 4, d: "M 99 81 L 106 90" },
  { from: 4, d: "M 66 154 L 52 160 L 46 156" },
];
// The two pieces: everything left / right of the main crack.
const LEFT_PIECE = "M -20 -20 L 50 -20 L " + points(MAIN) + " L 108 260 L -20 260 Z";
const RIGHT_PIECE = "M 260 -20 L 50 -20 L " + points(MAIN) + " L 108 260 L 260 260 Z";

// Pores in the dough, fixed (the same every time). Spread with the golden
// angle; the front wing's clip keeps only the ones on it.
function makePores(count, centerX, centerY, spreadX, spreadY, seed) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + seed;
    const radius = Math.sqrt((i + 0.5) / count);
    list.push({
      x: centerX + Math.cos(angle) * radius * spreadX + Math.sin(i * 12.7 + seed) * 5,
      y: centerY + Math.sin(angle) * radius * spreadY + Math.cos(i * 7.3 + seed) * 5,
      rx: 1.2 + ((i * 7 + seed * 10) % 10) / 6,
      ry: 0.8 + ((i * 3) % 5) / 6,
    });
  }
  return list;
}
const FRONT_PORES = makePores(46, 88, 122, 80, 100, 0.3);
const BACK_PORES = makePores(16, 186, 100, 40, 55, 1.7);

// Crumbs that fly off a tap: the same pattern per tap number, more on the break.
function crumbsFor(tap, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const seed = Math.sin(tap * 91.7 + i * 12.9) * 43758.5;
    const random = seed - Math.floor(seed);
    const angle = -Math.PI * (0.1 + 0.8 * ((i + random) / count)); // mostly upwards
    const distance = 30 + random * 55;
    list.push({
      key: tap + "-" + i,
      dx: Math.cos(angle) * distance,
      up: Math.sin(angle) * distance * 0.8,
      fall: 40 + random * 50,
      size: 3 + random * 4,
      turn: (random - 0.5) * 540,
      delay: random * 40,
    });
  }
  return list;
}

export function FortuneCookieView(props) {
  function tappedACB() {
    props.onTap();
  }
  const broken = props.taps >= props.tapsNeeded;
  const crackStage = Math.min(props.taps, props.tapsNeeded - 1);

  function renderCrackCB(crack, index) {
    if (crack.from > crackStage) return null;
    const fresh = crack.from === crackStage && !broken; // draw it in now
    const draw = fresh ? { animation: "cookie-crack 0.22s ease-out both" } : undefined;
    return (
      <g key={index}>
        {/* the lit lower edge of the crack, then the dark gap */}
        <path d={crack.d} pathLength="1" fill="none" stroke="#fff4c8" strokeWidth="2.2" strokeLinejoin="round" transform="translate(0.8 1)" style={draw} />
        <path
          d={crack.d}
          pathLength="1"
          fill="none"
          stroke="#8a5310"
          strokeWidth={crack.main ? 2.4 : 1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={draw}
        />
      </g>
    );
  }
  function renderPoreCB(pore, index) {
    return (
      <g key={index}>
        <ellipse cx={pore.x} cy={pore.y + 0.7} rx={pore.rx} ry={pore.ry} fill="#fff2b0" opacity="0.6" />
        <ellipse cx={pore.x} cy={pore.y} rx={pore.rx} ry={pore.ry} fill="#d9a032" opacity="0.55" />
      </g>
    );
  }
  // The whole cookie (drawn once per piece, so it can break in two).
  function cookieBody() {
    return (
      <>
        {/* the back wing: in the shade of the fold, lighter at its far edge */}
        <path d={BACK} fill="url(#cookie-back)" />
        <g clipPath="url(#cookie-back-shape)">
          {BACK_PORES.map(renderPoreCB)}
          <path d={BACK} fill="none" stroke="#d99a2c" strokeWidth="7" opacity="0.45" />
        </g>
        <path d={BACK} fill="none" stroke="#a56a14" strokeWidth="1.6" strokeLinejoin="round" />
        {/* the paper slip, peeking out of the gap between the wings */}
        {!broken && (
          <g transform="rotate(24 178 170)">
            <rect x="168" y="163" width="52" height="12" fill="#fffdf6" stroke="#8a7a60" strokeWidth="1.2" />
            <path d="M 176 169 H 212" stroke="#e8432e" strokeWidth="1.3" strokeDasharray="4 2.5" opacity="0.7" />
          </g>
        )}
        {/* the front wing: pale golden, lit from the top left */}
        <path d={FRONT} fill="url(#cookie-front)" />
        <g clipPath="url(#cookie-front-shape)">
          {FRONT_PORES.map(renderPoreCB)}
          {/* the baked rim, a little darker, inside the edge */}
          <path d={FRONT} fill="none" stroke="#dca136" strokeWidth="9" opacity="0.45" />
          {/* the fold bends away from the light */}
          <path d={FOLD} fill="none" stroke="#e3a93a" strokeWidth="16" opacity="0.35" filter="url(#cookie-soft)" />
          <ellipse cx="62" cy="78" rx="34" ry="46" fill="#fffbe0" opacity="0.4" filter="url(#cookie-soft)" />
        </g>
        <path d={FOLD} fill="none" stroke="#fff3c4" strokeWidth="1.6" transform="translate(-1.5 0)" />
        <path d={FRONT} fill="none" stroke="#a56a14" strokeWidth="1.8" strokeLinejoin="round" />
      </>
    );
  }
  // The cracks stay on the front wing.
  function cracks() {
    return <g clipPath="url(#cookie-front-shape)">{CRACKS.map(renderCrackCB)}</g>;
  }
  function pieceStyle(side) {
    const shift = side === "left" ? "translate(-34px, 14px) rotate(-16deg)" : "translate(30px, 8px) rotate(12deg)";
    return {
      transform: broken ? shift : "none",
      transformOrigin: "100px 220px",
      transition: "transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1)",
    };
  }
  function renderPiece(side) {
    return (
      <g style={pieceStyle(side)}>
        <g clipPath={"url(#cookie-" + side + ")"}>
          {cookieBody()}
          {cracks()}
        </g>
        {/* the broken edge, inside the front wing */}
        {broken && (
          <g clipPath="url(#cookie-front-shape)">
            <path d={"M " + points(MAIN)} fill="none" stroke="#a56a14" strokeWidth="2.2" strokeLinejoin="round" />
          </g>
        )}
      </g>
    );
  }
  function renderCrumbCB(crumb) {
    return (
      <span
        key={crumb.key}
        className="pointer-events-none absolute left-[40%] top-[45%] rounded-[2px] bg-[#f0c45a] shadow-[0.5px_0.5px_0_#b07a1c]"
        style={{
          width: crumb.size,
          height: crumb.size * 0.8,
          "--dx": crumb.dx + "px",
          "--up": crumb.up + "px",
          "--fall": crumb.fall + "px",
          "--turn": crumb.turn + "deg",
          animation: "cookie-crumb 0.75s " + crumb.delay + "ms cubic-bezier(0.2, 0.6, 0.4, 1) both",
        }}
      />
    );
  }

  const tilt = props.taps % 2 === 0 ? -1 : 1; // knocks alternate left and right
  return (
    <div className="flex h-60 flex-col items-center justify-center gap-2">
      <button
        className={"relative h-48 w-52 select-none " + (props.canTap && !broken ? "cursor-pointer" : "")}
        onClick={tappedACB}
        disabled={!props.canTap || broken}
        aria-label="Tap the fortune cookie"
      >
        {/* its shadow on the table: it doesn't squash */}
        <span className="absolute bottom-0 left-1/2 h-5 w-44 -translate-x-1/2 rounded-[50%] bg-ink/20 blur-[4px]" />
        <span
          key={props.taps}
          className="absolute inset-0 block"
          style={
            props.taps > 0 && !broken
              ? { "--tilt": tilt * (2 + props.taps) + "deg", animation: "cookie-knock 0.28s cubic-bezier(0.3, 0.7, 0.4, 1.4) both" }
              : undefined
          }
        >
          <svg viewBox="0 0 240 240" className="h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id="cookie-front" cx="35%" cy="32%" r="80%">
                <stop offset="0" stopColor="#ffe48a" />
                <stop offset="0.5" stopColor="#fbd162" />
                <stop offset="0.85" stopColor="#f2bb45" />
                <stop offset="1" stopColor="#e3a634" />
              </radialGradient>
              <linearGradient id="cookie-back" x1="0" x2="1" y1="0.2" y2="0">
                <stop offset="0" stopColor="#e9a83a" />
                <stop offset="0.5" stopColor="#f7c552" />
                <stop offset="1" stopColor="#fcd56c" />
              </linearGradient>
              <filter id="cookie-soft" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
              <clipPath id="cookie-front-shape">
                <path d={FRONT} />
              </clipPath>
              <clipPath id="cookie-back-shape">
                <path d={BACK} />
              </clipPath>
              <clipPath id="cookie-left">
                <path d={LEFT_PIECE} />
              </clipPath>
              <clipPath id="cookie-right">
                <path d={RIGHT_PIECE} />
              </clipPath>
            </defs>
            {broken ? (
              <>
                {renderPiece("right")}
                {renderPiece("left")}
              </>
            ) : (
              <>
                {/* whole: drawn once, so no seam shows along the crack */}
                {cookieBody()}
                {cracks()}
              </>
            )}
          </svg>
        </span>
        {/* crumbs from the latest knock (a new key replays them) */}
        {props.taps > 0 && (
          <span key={"crumbs" + props.taps} className="pointer-events-none absolute inset-0">
            {crumbsFor(props.taps, broken ? 22 : 7).map(renderCrumbCB)}
          </span>
        )}
        {/* the slip comes out from between the pieces */}
        {props.cracked && props.fortune && (
          <span className="absolute left-1/2 top-[48%] z-10 w-56 -translate-x-1/2 -translate-y-1/2 border-3 border-ink bg-white px-2 py-2 text-center shadow-[3px_3px_0_var(--color-ink)] animate-unroll">
            <span className={"block text-base font-black uppercase " + (props.fortune.mood === "hurt" ? "text-miss" : "text-ink")}>
              {props.fortune.title}
            </span>
            <span className="block text-[11px] italic text-ink/60">“{SAYING[props.fortune.mood]}”</span>
          </span>
        )}
      </button>
      <p className={"caps text-ink/60 transition-opacity duration-300 " + (props.taps > 0 ? "opacity-0" : "")}>
        {props.canTap ? "Tap it until it cracks" : "No draws left today"}
      </p>
    </div>
  );
}
