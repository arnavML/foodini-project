// fortuneCookieView.jsx
// -----------------------------------------------------------------------------
// Daily bonus game 3: the FORTUNE COOKIE. Tap it a few times to crack it;
// the two halves fall apart and the paper slip with your fortune slides out.
// Props:
//   taps        -> how many times it has been tapped
//   tapsNeeded  -> taps that crack it
//   cracked     -> it is open
//   fortune     -> { title, mood } once cracked, else null
//   canTap      -> a draw is left
//   onTap()
// -----------------------------------------------------------------------------
const SAYING = {
  help: "Luck is on your plate today.",
  hurt: "Not every cookie is sweet.",
  blank: "Silence is also an answer.",
};

export function FortuneCookieView(props) {
  function tappedACB() {
    props.onTap();
  }
  // Each tap shakes it once (a new key restarts the animation) and adds a crack.
  const half = "absolute top-0 h-full w-1/2 border-3 border-ink bg-mustard transition-transform duration-500 ease-out";
  return (
    <div className="flex h-60 flex-col items-center justify-center gap-4">
      <button
        key={props.taps}
        className={"relative h-28 w-44 " + (props.taps > 0 && !props.cracked ? "animate-shake" : "")}
        onClick={tappedACB}
        disabled={!props.canTap || props.cracked}
        aria-label="Tap the fortune cookie"
      >
        <span
          className={half + " left-0 rounded-l-full border-r-0"}
          style={{ transform: props.cracked ? "translate(-34px, 10px) rotate(-24deg)" : "none" }}
        >
          <span className="absolute bottom-3 right-0 h-1/2 w-2/3 rounded-tl-full border-l-3 border-t-3 border-ink/40" />
        </span>
        <span
          className={half + " right-0 rounded-r-full border-l-0"}
          style={{ transform: props.cracked ? "translate(34px, 10px) rotate(24deg)" : "none" }}
        >
          <span className="absolute bottom-3 left-0 h-1/2 w-2/3 rounded-tr-full border-r-3 border-t-3 border-ink/40" />
        </span>
        {/* cracks: one more per tap */}
        {!props.cracked && props.taps > 0 && (
          <span
            className="absolute left-1/2 top-0 h-full w-[3px] -translate-x-1/2 bg-ink"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% " + (props.taps / props.tapsNeeded) * 100 + "%, 0 " + (props.taps / props.tapsNeeded) * 100 + "%)" }}
          />
        )}
        {/* the slip */}
        {props.cracked && props.fortune && (
          <span className="absolute left-1/2 top-1/2 z-10 w-56 -translate-x-1/2 -translate-y-1/2 border-3 border-ink bg-white px-2 py-2 text-center shadow-[3px_3px_0_var(--color-ink)] animate-unroll">
            <span className={"block text-base font-black uppercase " + (props.fortune.mood === "hurt" ? "text-miss" : "text-ink")}>
              {props.fortune.title}
            </span>
            <span className="block text-[11px] italic text-ink/60">“{SAYING[props.fortune.mood]}”</span>
          </span>
        )}
      </button>
      {!props.cracked && (
        <p className="caps text-ink/60">
          {props.canTap ? "Tap to crack · " + props.taps + "/" + props.tapsNeeded : "No draws left today"}
        </p>
      )}
    </div>
  );
}
