// dailySpinBarView.jsx
// -----------------------------------------------------------------------------
// A slim, dark bar on the daily game board, between the money and the guess box.
//   not spun yet -> dares you to spin, with a button that opens the wheel
//   spun         -> shows what today's spin did (green if good, red if bad)
// Props:
//   canSpin      -> true while today's spin is still unused
//   rewardLabel  -> "+$10" / "Free card" / "−$5" ... ("" before the spin)
//   rewardGood   -> the spin helped (true) or hurt (false)
//   rewardNote   -> "Added to today's budget." / "Your next card is free." ...
//   onOpen()     -> open the wheel
// -----------------------------------------------------------------------------
export function DailySpinBarView(props) {
  function openClickedACB() {
    props.onOpen();
  }

  if (props.canSpin) {
    return (
      <section className="flex items-center gap-3 border-3 border-miss bg-ink px-3 py-2 text-paper shadow-[0_0_16px_rgba(232,67,46,0.45)]">
        <span className="text-2xl animate-wiggle" aria-hidden="true">
          🎰
        </span>
        <div className="flex-1 leading-tight">
          <p className="caps text-mustard">The wheel</p>
          <p className="text-xs text-paper/80">One spin a day. Win money or cheap cards… or lose some.</p>
        </div>
        <button
          className="border-3 border-paper bg-miss px-4 py-2 font-black uppercase tracking-widest text-white shadow-[3px_3px_0_var(--color-mustard)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          onClick={openClickedACB}
        >
          Spin
        </button>
      </section>
    );
  }

  return (
    <section
      className={
        "flex items-center gap-3 border-3 border-dashed px-3 py-2 " +
        (props.rewardGood ? "border-hit text-ink" : "border-miss text-miss")
      }
    >
      <span className="text-xl" aria-hidden="true">
        🎰
      </span>
      <p className="flex-1 text-xs leading-tight">
        <b className="uppercase">Today's spin: {props.rewardLabel}</b>
        <br />
        {props.rewardNote}
      </p>
    </section>
  );
}
