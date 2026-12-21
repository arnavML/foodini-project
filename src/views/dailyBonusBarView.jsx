// dailyBonusBarView.jsx
// -----------------------------------------------------------------------------
// A slim bar on the daily game board, between the money and the guess box.
//   draws left -> a tiny pizza, how many draws are left and a Play button
//   then       -> today's results, each with a coloured edge (green helped,
//                 red hurt, grey did nothing)
// Props:
//   canDraw    -> a draw is left (and the game is still going)
//   drawsText  -> "1 draw left" / "2 draws left · 3-day streak bonus"
//   results    -> [{ title, note, mood }] today's draws, oldest first
//   onOpen()   -> open the daily bonus
// -----------------------------------------------------------------------------
const EDGE = { help: "border-l-hit", hurt: "border-l-miss", blank: "border-l-ink/30" };

export function DailyBonusBarView(props) {
  function openClickedACB() {
    props.onOpen();
  }
  function renderResultCB(result, index) {
    return (
      <p key={index} className={"border-3 border-l-[10px] border-ink bg-white px-3 py-1.5 text-xs leading-tight " + EDGE[result.mood]}>
        <b className="uppercase">Bonus: {result.title}</b> <span className="text-ink/70">{result.note}</span>
      </p>
    );
  }
  return (
    <section className="flex flex-col gap-1">
      {props.canDraw && (
        <div className="flex items-center gap-3 border-3 border-ink bg-white px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]">
          {/* a tiny pizza: crust + cut slices */}
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-3 border-ink bg-mustard" aria-hidden="true">
            <span
              className="h-6 w-6 rounded-full border-2 border-ink"
              style={{ background: "repeating-conic-gradient(#f6e7b4 0 28deg, var(--color-ink) 28deg 30deg)" }}
            />
          </span>
          <div className="flex-1 leading-tight">
            <p className="caps">Daily bonus</p>
            <p className="text-xs text-ink/60">{props.drawsText}</p>
          </div>
          <button className="btn-main" onClick={openClickedACB}>
            Play
          </button>
        </div>
      )}
      {props.results.map(renderResultCB)}
    </section>
  );
}
