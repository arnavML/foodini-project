// fortuneCookieView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// Mystery tile show: the FORTUNE COOKIE. Tap it again and again: every tap
// knocks it (it squashes and crumbs fly off) and a jagged crack spreads a bit
// further down from the top of the dome. The last tap breaks it: the two
// halves fall apart along the crack and the paper slip with your fortune
// comes out.
// Drawn as an SVG, seen from the front, in the app's own style (like the
// pizza wheel): flat golden colours, a black outline and a hard black shadow,
// no blur. The outline was traced from a photo of a real fortune cookie: a
// round dome with the fold pushed up into the middle, so the two bottom
// ends are pointed. The right wing's inside shows below the crease.
// Everything here is display only.
// Props:
//   taps        -> how many times it has been tapped
//   tapsNeeded  -> taps that break it
//   fortune     -> { title, mood } on the paper slip once the result is in, else null
//   onTap()
// -----------------------------------------------------------------------------
// The line on the paper slip, by mood.
const SAYING = {
  help: "Luck is on your plate today.",
  hurt: "Not every cookie is sweet.",
  blank: "Silence is also an answer.",
};

// viewBox 0 0 240 240. The cookie's outline (traced from a photo).
const OUTLINE =
  "M108.1 25.6C114.1 24.5 111.2 25.3 114.8 25.7C118.4 26.1 125.6 27.0 129.9 27.8C134.2 28.6 137.0 29.4 140.7 30.6C144.4 31.7 148.5 33.2 152.1 34.7C155.7 36.2 158.9 37.7 162.2 39.5C165.5 41.3 168.8 43.3 171.9 45.4C175.0 47.5 178.0 49.6 181.0 52.1C184.0 54.6 186.1 56.0 190.0 60.2C193.8 64.4 200.7 72.8 204.1 77.3C207.4 81.8 208.2 83.7 210.1 87.0C211.9 90.4 213.1 92.4 215.1 97.5C217.1 102.5 220.5 112.0 222.0 117.3C223.5 122.6 223.5 125.4 223.9 129.4C224.3 133.4 224.6 135.1 224.4 141.1C224.1 147.2 224.0 157.7 222.4 165.7C220.9 173.6 217.4 183.3 215.2 188.8C213.1 194.4 211.3 196.3 209.5 199.0C207.8 201.7 206.2 203.5 204.8 205.0C203.3 206.4 202.3 207.0 201.0 207.6C199.6 208.1 196.8 208.1 196.8 208.1C196.8 208.1 192.5 207.0 189.0 205.3C185.4 203.6 180.8 201.4 175.7 198.0C170.5 194.6 163.0 189.0 158.0 185.0C153.1 180.9 149.3 176.8 145.9 173.6C142.6 170.3 140.2 167.9 138.0 165.3C135.7 162.8 135.1 161.9 132.7 158.3C130.3 154.6 126.2 148.2 123.7 143.5C121.1 138.8 119.1 133.1 117.4 130.1C115.8 127.0 114.8 126.4 113.6 125.3C112.4 124.2 111.3 123.6 110.2 123.4C109.2 123.2 107.6 123.9 107.6 123.9C107.6 123.9 106.5 125.3 106.3 126.6C106.1 127.8 106.4 128.6 106.5 131.4C106.6 134.2 106.9 139.1 106.9 143.2C106.8 147.2 106.6 151.1 106.2 155.6C105.7 160.1 105.0 166.1 104.2 170.4C103.3 174.7 102.9 177.0 101.2 181.4C99.5 185.8 96.8 191.6 93.9 196.7C91.0 201.8 86.6 208.1 83.8 211.9C81.0 215.7 79.0 218.0 77.3 219.6C75.6 221.3 74.9 221.3 73.8 221.8C72.8 222.3 71.1 222.5 71.1 222.5C71.1 222.5 69.1 222.5 67.8 222.1C66.4 221.7 66.1 222.2 62.7 220.0C59.3 217.7 51.5 211.8 47.5 208.8C43.5 205.7 41.8 204.7 38.7 201.5C35.6 198.3 31.7 193.4 29.0 189.5C26.3 185.7 24.4 182.2 22.6 178.4C20.8 174.6 19.3 170.8 18.2 166.7C17.0 162.5 16.1 157.8 15.6 153.4C15.0 149.0 14.9 145.6 15.0 140.5C15.1 135.3 15.2 132.0 16.3 122.7C17.3 113.4 19.8 93.1 21.4 84.7C23.1 76.2 24.1 76.2 26.3 71.9C28.5 67.6 32.0 62.3 34.6 58.9C37.2 55.5 39.5 53.5 41.9 51.3C44.3 49.1 44.8 48.1 48.9 45.6C53.0 43.2 61.5 38.9 66.4 36.6C71.3 34.4 71.6 34.1 78.5 32.3C85.4 30.5 102.0 26.7 108.1 25.6Z";
// The right wing's inside, below the crease, and the left wing's inner side
// along the notch (both in the shade).
const INSIDE =
  "M106 122 C140 115 190 123 226 146 L224 150 222 169 215 190 206 205 198 209 L176 199 161 188 149 176 137 164 126 148 117 128 Z";
const LEFT_SIDE = "M106 122 C99 145 95 172 86 197 L77 220 93 199 101 182 104 175 106 157 Z";
// The crease where the right wing folds in, and the deepest shade of the hollow.
const CREASE = "M110 124 C134 117 162 117 192 124";
// Colours: the same crust colours as the pizza wheel.
const DOUGH = "#f4c64e";
const SHADE = "#df9f36";
const DEEP = "#c98a4c";
const INK = "#111111";

// The main crack, from the top of the dome down to the notch.
const MAIN = [
  [116, 18],
  [110, 38],
  [119, 55],
  [111, 73],
  [120, 92],
  [110, 108],
  [108, 125],
];
// A list of points as the text of an SVG path: "116 18 L 110 38 L ..."
function points(list) {
  function pairCB(point) {
    return point[0] + " " + point[1];
  }
  return list.map(pairCB).join(" L ");
}
// Which cracks show after how many taps (1 = after the first tap...).
const CRACKS = [
  { from: 1, main: true, d: "M " + points(MAIN.slice(0, 3)) },
  { from: 1, d: "M 110 38 L 96 41 L 88 37" },
  { from: 2, main: true, d: "M " + points(MAIN.slice(2, 4)) },
  { from: 2, d: "M 119 55 L 135 59 L 147 53" },
  { from: 3, main: true, d: "M " + points(MAIN.slice(3, 6)) },
  { from: 3, d: "M 111 73 L 94 78 L 82 73" },
  { from: 3, d: "M 120 92 L 137 98 L 150 94 L 160 102" },
  { from: 4, main: true, d: "M " + points(MAIN.slice(5)) },
  { from: 4, d: "M 110 108 L 95 112 L 86 108" },
  { from: 4, d: "M 147 53 L 156 60" },
];
// The two halves: left / right of the main crack, then down through the
// middle of the notch (which is empty).
const SPLIT = points(MAIN) + " L 112 140 L 118 165 L 125 200 L 130 260";
const LEFT_PIECE = "M -20 -20 L 116 -20 L " + SPLIT + " L -20 260 Z";
const RIGHT_PIECE = "M 260 -20 L 116 -20 L " + SPLIT + " L 260 260 Z";

// Crumbs that fly off with every tap: how far to the side, up and down again,
// and how far they turn. All of them fly when the cookie breaks, else the first 6.
const CRUMBS = [
  { side: "-62px", up: "-18px", fall: "60px", turn: "-200deg", size: 5 },
  { side: "-38px", up: "-46px", fall: "72px", turn: "160deg", size: 4 },
  { side: "-14px", up: "-58px", fall: "48px", turn: "-120deg", size: 6 },
  { side: "16px", up: "-52px", fall: "80px", turn: "220deg", size: 4 },
  { side: "44px", up: "-40px", fall: "56px", turn: "-180deg", size: 5 },
  { side: "68px", up: "-14px", fall: "66px", turn: "140deg", size: 3 },
  { side: "-80px", up: "-34px", fall: "84px", turn: "240deg", size: 6 },
  { side: "-52px", up: "-64px", fall: "44px", turn: "-160deg", size: 5 },
  { side: "-26px", up: "-30px", fall: "90px", turn: "180deg", size: 7 },
  { side: "28px", up: "-68px", fall: "50px", turn: "-240deg", size: 6 },
  { side: "56px", up: "-56px", fall: "88px", turn: "200deg", size: 5 },
  { side: "84px", up: "-30px", fall: "62px", turn: "-140deg", size: 6 },
];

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
        {/* the lit lower edge of the crack, then the black gap */}
        <path d={crack.d} pathLength="1" fill="none" stroke="#fff3c4" strokeWidth="1.6" strokeLinejoin="round" transform="translate(0.9 1.1)" style={draw} />
        <path
          d={crack.d}
          pathLength="1"
          fill="none"
          stroke={INK}
          strokeWidth={crack.main ? 2.2 : 1.4}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={draw}
        />
      </g>
    );
  }
  // The whole cookie (drawn once per half, so it can break in two).
  function cookieBody() {
    return (
      <>
        {/* hard black shadow, like the panels and buttons */}
        <path d={OUTLINE} fill={INK} transform="translate(4 5)" />
        <g clipPath="url(#cookie-shape)">
          <path d={OUTLINE} fill={DOUGH} />
          <path d={INSIDE} fill={SHADE} />
          <path d={LEFT_SIDE} fill={SHADE} />
          <ellipse cx="174" cy="166" rx="24" ry="9" transform="rotate(36 174 166)" fill={DEEP} />
          {/* the baked rim, a little darker, inside the edge */}
          <path d={OUTLINE} fill="none" stroke={SHADE} strokeWidth="9" opacity="0.7" />
          {CRACKS.map(renderCrackCB)}
        </g>
        {/* shine on the dome */}
        <path d="M50 70 Q70 46 104 40" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85" />
        <path d="M42 92 Q44 84 47 79" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85" />
        <path d={CREASE} fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        <path d={OUTLINE} fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      </>
    );
  }
  // How a half moves away when the cookie breaks.
  function pieceStyle(side) {
    const shift = side === "left" ? "translate(-20px, 10px) rotate(-12deg)" : "translate(20px, 8px) rotate(10deg)";
    return {
      transform: broken ? shift : "none",
      transformOrigin: "115px 215px",
      transition: "transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1)",
    };
  }
  // One half: the whole cookie, cut along the crack by a clipPath.
  function renderPiece(side) {
    return (
      <g style={pieceStyle(side)}>
        <g clipPath={"url(#cookie-" + side + ")"}>{cookieBody()}</g>
        {/* the broken edge, inside the cookie */}
        {broken && (
          <g clipPath="url(#cookie-shape)">
            <path d={"M " + points(MAIN)} fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          </g>
        )}
      </g>
    );
  }
  function renderCrumbCB(crumb) {
    return (
      <span
        key={crumb.side}
        className="cookie-crumb pointer-events-none absolute left-[40%] top-[45%] rounded-[2px] border border-ink bg-[#f4c64e]"
        style={{ width: crumb.size, height: crumb.size, "--side": crumb.side, "--up": crumb.up, "--fall": crumb.fall, "--turn": crumb.turn }}
      />
    );
  }

  const tilt = props.taps % 2 === 0 ? -1 : 1; // knocks alternate left and right
  return (
    <div className="mystery-zoom flex h-60 flex-col items-center justify-center gap-2">
      <button
        className={"relative h-48 w-52 select-none " + (broken ? "" : "cursor-pointer")}
        onClick={tappedACB}
        disabled={broken}
        aria-label="Tap the fortune cookie"
      >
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
              <clipPath id="cookie-shape">
                <path d={OUTLINE} />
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
              cookieBody() /* whole: drawn once, so no seam shows along the crack */
            )}
          </svg>
        </span>
        {/* crumbs from the latest knock (a new key replays them) */}
        {props.taps > 0 && (
          <span key={"crumbs" + props.taps} className="pointer-events-none absolute inset-0">
            {CRUMBS.slice(0, broken ? 12 : 6).map(renderCrumbCB)}
          </span>
        )}
        {/* the slip comes out from between the pieces */}
        {props.fortune && (
          <span className="absolute left-1/2 top-[48%] z-10 w-56 -translate-x-1/2 -translate-y-1/2 border-3 border-ink bg-white px-2 py-2 text-center shadow-[3px_3px_0_var(--color-ink)] animate-unroll">
            <span className={"block text-base font-black uppercase " + (props.fortune.mood === "hurt" ? "text-miss" : "text-ink")}>
              {props.fortune.title}
            </span>
            <span className="block text-[11px] italic text-ink/70">“{SAYING[props.fortune.mood]}”</span>
          </span>
        )}
      </button>
      <p className={"caps text-ink/70 transition-opacity duration-300 " + (props.taps > 0 ? "opacity-0" : "")}>
        Tap it until it cracks
      </p>
    </div>
  );
}
