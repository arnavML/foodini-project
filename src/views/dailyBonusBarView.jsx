// dailyBonusBarView.jsx
// -----------------------------------------------------------------------------
// A slim bar on the daily game board, between the money and the guess box.
//   spins left      -> a tiny pizza, how many spins are left and a Spin button
//   mystery waiting -> the mystery tile was flipped but its prize isn't
//                      opened yet (the pop-up was closed): an Open button
//   then            -> today's results, each with a coloured edge (green
//                      helped, red hurt, grey did nothing)
// Props:
//   canSpin        -> a spin is left (and the game is still going)
//   spinsText      -> "1 spin left" / "2 spins left · 3-day streak bonus"
//   mysteryWaiting -> the mystery tile's prize is waiting
//   mysteryText    -> "It hid a scratch card."
//   results        -> [{ source, title, note, mood }] today's prizes, oldest first
//   onOpenWheel(), onOpenMystery()
// -----------------------------------------------------------------------------
const EDGE = { help: "border-l-hit", hurt: "border-l-miss", blank: "border-l-ink/30" };
const ROW = "flex items-center gap-3 border-3 border-ink bg-white px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]";

export function DailyBonusBarView(props) {
  function wheelClickedACB() {
    props.onOpenWheel();
  }
  function mysteryClickedACB() {
    props.onOpenMystery();
  }
  function renderResultCB(result, index) {
    return (
      <p key={index} className={"border-3 border-l-[10px] border-ink bg-white px-3 py-1.5 text-xs leading-tight " + EDGE[result.mood]}>
        <b className="uppercase">
          {result.source}: {result.title}
        </b>{" "}
        <span className="text-ink/70">{result.note}</span>
      </p>
    );
  }
  return (
    <section className="flex flex-col gap-1">
      {props.mysteryWaiting && (
        <div className={ROW + " bg-mustard"}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center border-3 border-ink bg-white text-lg font-black" aria-hidden="true">
            ?
          </span>
          <div className="flex-1 leading-tight">
            <p className="caps">Mystery tile found</p>
            <p className="text-xs text-ink/70">{props.mysteryText}</p>
          </div>
          <button className="btn-main" onClick={mysteryClickedACB}>
            Open
          </button>
        </div>
      )}
      {props.canSpin && (
        <div className={ROW}>
          {/* a tiny pizza: crust, sauce, cheese and two pepperoni */}
          <span
            className="relative h-9 w-9 shrink-0 rounded-full border-3 border-ink"
            style={{ background: "radial-gradient(circle, #f4c64e 0 52%, #c23b22 52% 60%, #d38f45 60%)" }}
            aria-hidden="true"
          >
            <span className="absolute left-[7px] top-[8px] h-2 w-2 rounded-full bg-[#b3362a]" />
            <span className="absolute bottom-[7px] right-[7px] h-2 w-2 rounded-full bg-[#b3362a]" />
          </span>
          <div className="flex-1 leading-tight">
            <p className="caps">Pizza wheel</p>
            <p className="text-xs text-ink/60">{props.spinsText}</p>
          </div>
          <button className="btn-main" onClick={wheelClickedACB}>
            Spin
          </button>
        </div>
      )}
      {props.results.map(renderResultCB)}
    </section>
  );
}
