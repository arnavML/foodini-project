// fortuneCookieView.jsx
// -----------------------------------------------------------------------------
// Mystery tile show: the FORTUNE COOKIE. Tap it again and again: every tap
// knocks it (it squashes and crumbs fly off) and a jagged crack spreads a bit
// further, with small cracks branching off. The last tap breaks it: the two
// halves fall apart along the crack and the paper slip with your fortune
// slides out from between them.
// Drawn as an SVG. Everything here is display only.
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

// The cookie seen from the front (viewBox 0 0 240 160): a smooth dome on
// top, two wings, and the fold pinched together at the bottom.
const COOKIE =
  "M 22 100 C 16 55, 70 22, 120 26 C 170 22, 224 55, 218 100 " +
  "C 212 122, 180 130, 150 120 C 138 116, 128 122, 120 136 " +
  "C 112 122, 102 116, 90 120 C 60 130, 28 122, 22 100 Z";
// The main crack, from the top of the dome down to the fold.
const MAIN = [
  [120, 26],
  [114, 40],
  [123, 55],
  [116, 70],
  [124, 86],
  [117, 102],
  [122, 118],
  [120, 136],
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
  { from: 1, main: true, d: "M " + points(MAIN.slice(0, 3)) },
  { from: 1, d: "M 114 40 L 106 36 L 99 40" },
  { from: 2, main: true, d: "M " + points(MAIN.slice(2, 5)) },
  { from: 2, d: "M 123 55 L 133 51 L 141 56 L 149 53" },
  { from: 3, main: true, d: "M " + points(MAIN.slice(4, 7)) },
  { from: 3, d: "M 116 70 L 105 75 L 96 72 L 88 79" },
  { from: 3, d: "M 124 86 L 136 90 L 146 87" },
  { from: 4, main: true, d: "M " + points(MAIN.slice(6)) },
  { from: 4, d: "M 117 102 L 107 106 L 99 103" },
  { from: 4, d: "M 146 87 L 153 93 L 161 91" },
  { from: 4, d: "M 99 40 L 92 37" },
];
// The two halves: everything left / right of the main crack.
const LEFT_HALF = "M 0 0 L 120 0 L " + points(MAIN) + " L 120 160 L 0 160 Z";
const RIGHT_HALF = "M 240 0 L 120 0 L " + points(MAIN) + " L 120 160 L 240 160 Z";

// Toasted speckles, fixed (the same every time).
const SPECKLES = [];
for (let i = 0; i < 46; i++) {
  const angle = i * 2.39996; // golden angle: spreads them evenly
  const radius = 14 + ((i * 37) % 70);
  SPECKLES.push({ x: 120 + Math.cos(angle) * radius * 1.25, y: 80 + Math.sin(angle) * radius * 0.5, r: 0.8 + ((i * 13) % 10) / 9 });
}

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
        {/* the light edge of the crack, then the dark gap */}
        <path d={crack.d} pathLength="1" fill="none" stroke="#ffe3a6" strokeWidth="2.4" strokeLinejoin="round" transform="translate(0.9 0.9)" style={draw} />
        <path
          d={crack.d}
          pathLength="1"
          fill="none"
          stroke="#4a2208"
          strokeWidth={crack.main ? 2.6 : 1.7}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={draw}
        />
      </g>
    );
  }
  // The cookie itself (drawn once per half, so it can break in two).
  function cookieBody() {
    return (
      <>
        <path d={COOKIE} fill="url(#cookie-bake)" />
        {SPECKLES.map(function speckleCB(speck, index) {
          return <circle key={index} cx={speck.x} cy={speck.y} r={speck.r} fill="#a8621f" opacity="0.35" />;
        })}
        {/* the fold: two creases from the pinch out to the wings, and the dark pocket */}
        <path d="M 120 132 C 104 110, 84 100, 56 99" fill="none" stroke="#b06a22" strokeWidth="2.5" opacity="0.5" />
        <path d="M 120 132 C 136 110, 156 100, 184 99" fill="none" stroke="#b06a22" strokeWidth="2.5" opacity="0.5" />
        <path d="M 92 118 C 106 108, 134 108, 148 118 C 136 126, 104 126, 92 118 Z" fill="#7a3f10" opacity="0.75" />
        <path d="M 96 117 C 108 111, 132 111, 144 117" fill="none" stroke="#f5c77a" strokeWidth="1.5" opacity="0.8" />
        {/* shine on the wings */}
        <ellipse cx="72" cy="56" rx="26" ry="9" fill="#fff6dc" opacity="0.45" transform="rotate(-24 72 56)" filter="url(#cookie-soft)" />
        <ellipse cx="170" cy="54" rx="20" ry="7" fill="#fff6dc" opacity="0.3" transform="rotate(22 170 54)" filter="url(#cookie-soft)" />
        <path d={COOKIE} fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" />
      </>
    );
  }
  function halfStyle(side) {
    const shift = side === "left" ? "translate(-46px, 16px) rotate(-22deg)" : "translate(46px, 16px) rotate(22deg)";
    return {
      transform: broken ? shift : "none",
      transformOrigin: "120px 136px",
      transition: "transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1)",
    };
  }
  function renderHalf(side) {
    return (
      <g style={halfStyle(side)}>
        <g clipPath={"url(#cookie-" + side + ")"}>
          {cookieBody()}
          {CRACKS.map(renderCrackCB)}
        </g>
        {/* the broken edge */}
        {broken && <path d={"M " + points(MAIN)} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinejoin="round" />}
      </g>
    );
  }
  function renderCrumbCB(crumb) {
    return (
      <span
        key={crumb.key}
        className="pointer-events-none absolute left-1/2 top-[45%] rounded-[2px] border border-[#7a3f10]/50 bg-[#d48c3c]"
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
    <div className="flex h-60 flex-col items-center justify-center gap-3">
      <button
        className={"relative h-40 w-60 select-none " + (props.canTap && !broken ? "cursor-pointer" : "")}
        onClick={tappedACB}
        disabled={!props.canTap || broken}
        aria-label="Tap the fortune cookie"
      >
        {/* its shadow on the table: it doesn't squash */}
        <span className="absolute bottom-1 left-1/2 h-4 w-40 -translate-x-1/2 rounded-[50%] bg-ink/20 blur-[3px]" />
        <span
          key={props.taps}
          className="absolute inset-0 block"
          style={
            props.taps > 0 && !broken
              ? { "--tilt": tilt * (2 + props.taps) + "deg", animation: "cookie-knock 0.28s cubic-bezier(0.3, 0.7, 0.4, 1.4) both" }
              : undefined
          }
        >
          <svg viewBox="0 0 240 160" className="h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id="cookie-bake" cx="42%" cy="34%" r="70%">
                <stop offset="0" stopColor="#ffd98a" />
                <stop offset="0.45" stopColor="#f0b257" />
                <stop offset="0.8" stopColor="#d98b34" />
                <stop offset="1" stopColor="#b2621c" />
              </radialGradient>
              <filter id="cookie-soft" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
              <clipPath id="cookie-left">
                <path d={LEFT_HALF} />
              </clipPath>
              <clipPath id="cookie-right">
                <path d={RIGHT_HALF} />
              </clipPath>
            </defs>
            {renderHalf("left")}
            {renderHalf("right")}
          </svg>
        </span>
        {/* crumbs from the latest knock (a new key replays them) */}
        {props.taps > 0 && (
          <span key={"crumbs" + props.taps} className="pointer-events-none absolute inset-0">
            {crumbsFor(props.taps, broken ? 22 : 7).map(renderCrumbCB)}
          </span>
        )}
        {/* the slip comes out from between the halves */}
        {props.cracked && props.fortune && (
          <span className="absolute left-1/2 top-[46%] z-10 w-56 -translate-x-1/2 -translate-y-1/2 border-3 border-ink bg-white px-2 py-2 text-center shadow-[3px_3px_0_var(--color-ink)] animate-unroll">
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
