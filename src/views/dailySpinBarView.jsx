// dailySpinBarView.jsx
// -----------------------------------------------------------------------------
// A slim bar on the daily game board, between the money and the guess box.
//   not spun yet -> invites you to spin, with a button that opens the wheel
//   spun         -> shows what today's spin gave you
// Props:
//   canSpin      -> true while today's spin is still unused
//   rewardLabel  -> "+$10" / "Free card" ... ("" before the spin)
//   rewardNote   -> "Added to today's budget." / "Your next card is free." ...
//   onOpen()     -> open the wheel
// -----------------------------------------------------------------------------
export function DailySpinBarView(props) {
  function openClickedACB() {
    props.onOpen();
  }

  if (props.canSpin) {
    return (
      <section className="flex items-center gap-3 border-3 border-ink bg-mustard px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]">
        <span className="text-2xl motion-safe:animate-wiggle" aria-hidden="true">
          🎡
        </span>
        <div className="flex-1 leading-tight">
          <p className="caps">Daily spin</p>
          <p className="text-xs">One free spin today: extra money or a cheaper card.</p>
        </div>
        <button className="btn-main" onClick={openClickedACB}>
          Spin
        </button>
      </section>
    );
  }

  return (
    <section className="flex items-center gap-3 border-3 border-dashed border-ink/50 px-3 py-2">
      <span className="text-xl" aria-hidden="true">
        🎡
      </span>
      <p className="flex-1 text-xs leading-tight">
        <b className="uppercase">Today's spin: {props.rewardLabel}</b>
        <br />
        {props.rewardNote}
      </p>
    </section>
  );
}
