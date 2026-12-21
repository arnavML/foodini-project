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

// The cookie (viewBox 0 0 240 160): the classic folded crescent, seen
// from the open side. A round, domed back; two ends curling in like horns;
// and underneath, the dark hollow between the two folded lips, which meet
// in the pinch in the middle, where the paper slip sticks out.
const COOKIE =
  "M 44 134 C 10 104, 26 30, 120 22 C 214 30, 230 104, 196 134 " +
  "C 186 118, 168 106, 150 108 C 136 110, 126 120, 120 132 " +
  "C 114 120, 104 110, 90 108 C 72 106, 54 118, 44 134 Z";
// The hollow inside, seen between the lips.
const HOLLOW =
  "M 46 130 C 52 90, 100 74, 120 112 C 140 74, 188 90, 194 130 " +
  "C 184 118, 166 108, 150 108 C 136 110, 126 120, 120 132 C 114 120, 104 110, 90 108 C 74 108, 56 118, 46 130 Z";
// The rolled edges of the two lips.
const LIP_EDGE = "M 46 130 C 52 90, 100 74, 120 112 M 194 130 C 188 90, 140 74, 120 112";
// The main crack, from the top of the dome down to the pinch.
const MAIN = [
  [120, 22],
  [114, 38],
  [123, 53],
  [116, 68],
  [124, 83],
  [117, 96],
  [121, 104],
  [120, 132],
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
  { from: 1, d: "M 114 38 L 106 34 L 98 38" },
  { from: 2, main: true, d: "M " + points(MAIN.slice(2, 5)) },
  { from: 2, d: "M 123 53 L 133 49 L 142 54 L 151 51" },
  { from: 3, main: true, d: "M " + points(MAIN.slice(4, 7)) },
  { from: 3, d: "M 116 68 L 105 73 L 95 70 L 86 77" },
  { from: 3, d: "M 124 83 L 137 87 L 148 83" },
  { from: 4, main: true, d: "M " + points(MAIN.slice(6)) },
  { from: 4, d: "M 117 97 L 107 99" },
  { from: 4, d: "M 148 83 L 156 89 L 165 86" },
  { from: 4, d: "M 98 38 L 90 37" },
];
// The two halves: everything left / right of the main crack.
const LEFT_HALF = "M 0 0 L 120 0 L " + points(MAIN) + " L 120 160 L 0 160 Z";
const RIGHT_HALF = "M 240 0 L 120 0 L " + points(MAIN) + " L 120 160 L 240 160 Z";

// Toasted speckles, fixed (the same every time).
const SPECKLES = [];
for (let i = 0; i < 46; i++) {
  const angle = i * 2.39996; // golden angle: spreads them evenly
  const radius = 14 + ((i * 37) % 70);
  const x = 120 + Math.cos(angle) * radius * 1.2;
  const y = 64 + Math.sin(angle) * radius * 0.45;
  if (y < 88 - Math.abs(x - 120) * 0.15) SPECKLES.push({ x, y, r: 0.7 + ((i * 13) % 10) / 12 });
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
        {/* toasted, darker towards the ends */}
        <path d={COOKIE} fill="url(#cookie-ends)" />
        <g clipPath="url(#cookie-shape)">
          {SPECKLES.map(function speckleCB(speck, index) {
            return <circle key={index} cx={speck.x} cy={speck.y} r={speck.r} fill="#a8621f" opacity="0.3" />;
          })}
        </g>
        {/* the hollow between the lips, and the lips' light rolled edges */}
        <path d={HOLLOW} fill="url(#cookie-hollow)" />
        <path d={LIP_EDGE} fill="none" stroke="#ffe0a0" strokeWidth="3" strokeLinecap="round" />
        <path d={LIP_EDGE} fill="none" stroke="#9a5418" strokeWidth="1.2" opacity="0.7" transform="translate(0 -2.5)" />
        {/* a soft fold over the back, and shine on the dome */}
        <path d="M 120 26 C 116 52, 116 84, 120 112" fill="none" stroke="#c07a2c" strokeWidth="2.5" opacity="0.3" />
        <ellipse cx="82" cy="52" rx="30" ry="11" fill="#fff6dc" opacity="0.55" transform="rotate(-35 82 52)" filter="url(#cookie-soft)" />
        <ellipse cx="164" cy="46" rx="14" ry="6" fill="#fff6dc" opacity="0.3" transform="rotate(30 164 46)" filter="url(#cookie-soft)" />
        <path d={COOKIE} fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" />
      </>
    );
  }
  // The paper slip sticking out of the pinch (in front of the cookie).
  function peekingSlip() {
    if (broken) return null;
    return (
      <g transform="rotate(14 120 124)">
        <rect x="116" y="119" width="54" height="13" fill="#fffdf6" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M 124 125.5 H 162" stroke="#e8432e" strokeWidth="1.4" strokeDasharray="4 2.5" opacity="0.75" />
      </g>
    );
  }
  function halfStyle(side) {
    const shift = side === "left" ? "translate(-46px, 16px) rotate(-22deg)" : "translate(46px, 16px) rotate(22deg)";
    return {
      transform: broken ? shift : "none",
      transformOrigin: "120px 132px",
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
              <radialGradient id="cookie-bake" cx="45%" cy="30%" r="75%">
                <stop offset="0" stopColor="#ffdc93" />
                <stop offset="0.4" stopColor="#f3b860" />
                <stop offset="0.75" stopColor="#e09a43" />
                <stop offset="1" stopColor="#c27426" />
              </radialGradient>
              <linearGradient id="cookie-ends" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#9c5618" stopOpacity="0.55" />
                <stop offset="0.22" stopColor="#9c5618" stopOpacity="0" />
                <stop offset="0.78" stopColor="#9c5618" stopOpacity="0" />
                <stop offset="1" stopColor="#9c5618" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="cookie-hollow" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#6b3410" />
                <stop offset="1" stopColor="#a65c1e" />
              </linearGradient>
              <filter id="cookie-soft" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
              <clipPath id="cookie-shape">
                <path d={COOKIE} />
              </clipPath>
              <clipPath id="cookie-left">
                <path d={LEFT_HALF} />
              </clipPath>
              <clipPath id="cookie-right">
                <path d={RIGHT_HALF} />
              </clipPath>
            </defs>
            {/* tipped a little, like one lying on a plate */}
            <g transform="rotate(-7 120 90)">
              {renderHalf("left")}
              {renderHalf("right")}
              {peekingSlip()}
            </g>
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
