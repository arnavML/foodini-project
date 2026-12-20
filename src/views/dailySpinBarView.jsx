// dailySpinBarView.jsx
// -----------------------------------------------------------------------------
// A slim bar on the daily game board, between the money and the guess box.
//   not spun yet -> a small wheel, the odds and a Spin button
//   spun         -> what today's wheel did (a coloured edge: green helped,
//                   red hurt, grey did nothing)
// Props:
//   canSpin      -> today's spin is still unused
//   oddsText     -> "7 help · 4 hurt · 1 blank"
//   rewardTitle  -> "Shield" / "−$5" ... ("" before the spin)
//   rewardMood   -> "help" | "hurt" | "blank"
//   rewardNote   -> what it does, or "Used on a card." once used
//   onOpen()     -> open the wheel
// -----------------------------------------------------------------------------
const EDGE = { help: "border-l-hit", hurt: "border-l-miss", blank: "border-l-ink/30" };

export function DailySpinBarView(props) {
  function openClickedACB() {
    props.onOpen();
  }

  if (props.canSpin) {
    return (
      <section className="flex items-center gap-3 border-3 border-ink bg-white px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]">
        {/* a tiny wheel: 12 ink/paper slices */}
        <span
          className="h-8 w-8 shrink-0 rounded-full border-3 border-ink"
          style={{ background: "repeating-conic-gradient(var(--color-ink) 0 30deg, var(--color-paper) 30deg 60deg)" }}
          aria-hidden="true"
        />
        <div className="flex-1 leading-tight">
          <p className="caps">The wheel</p>
          <p className="text-xs text-ink/60">One spin today · {props.oddsText}</p>
        </div>
        <button className="btn-main" onClick={openClickedACB}>
          Spin
        </button>
      </section>
    );
  }

  return (
    <section className={"border-3 border-l-[10px] border-ink bg-white px-3 py-2 text-xs leading-tight " + EDGE[props.rewardMood]}>
      <b className="uppercase">Today's wheel: {props.rewardTitle}</b>
      <br />
      <span className="text-ink/70">{props.rewardNote}</span>
    </section>
  );
}
