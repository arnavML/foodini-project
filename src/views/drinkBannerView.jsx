// drinkBannerView.jsx
// -----------------------------------------------------------------------------
// The invitation on the daily board to play the drink game, which unlocks the
// pizza wheel. It is one big button. It shows until today's drink is over.
// Props:
//   started      -> the drink game has already begun today
//   maxBonusText -> "$25" (the most money one spin can give)
//   onPlay()
// -----------------------------------------------------------------------------
export function DrinkBannerView(props) {
  function playClickedACB() {
    props.onPlay();
  }
  return (
    <button
      className="flex w-full items-center gap-3 border-3 border-ink bg-white p-3 text-left shadow-[5px_5px_0_var(--color-ink)] hover:bg-paper active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
      onClick={playClickedACB}
    >
      <span className="text-4xl">🍸</span>
      <span className="min-w-0 flex-1">
        <span className="block font-black uppercase leading-tight">Guess the drink, spin the wheel</span>
        <span className="mt-1 block text-xs">Name today's drink to earn a spin. Win up to {props.maxBonusText} for your dish game.</span>
      </span>
      <span className="shrink-0 bg-ink px-3 py-2 text-sm font-bold uppercase text-paper">{props.started ? "Go on" : "Play"}</span>
    </button>
  );
}
