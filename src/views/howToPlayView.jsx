// howToPlayView.jsx
// -----------------------------------------------------------------------------
// "How to play" pop-up. Shown automatically on a player's first visit, and
// any time from the "?" button in the navbar.
// Props:
//   budgetText, penaltyText -> "$10.00", "$1.00"
//   exampleCards            -> [{ emoji, label, priceText }] a few real prices
//   onClose()
// -----------------------------------------------------------------------------
export function HowToPlayView(props) {
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }
  function renderExampleCB(card) {
    return (
      <li key={card.label} className="flex items-center justify-between rounded-lg bg-cream px-3 py-1.5 text-sm">
        <span>
          {card.emoji} {card.label}
        </span>
        <b>{card.priceText}</b>
      </li>
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={backdropClickedACB}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-title"
      >
        <h2 id="how-title" className="font-display text-3xl font-bold">
          How to play
        </h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5">
          <li>
            Every day there is <b>one hidden dish</b>, the same for everyone.
          </li>
          <li>
            You start with <b>{props.budgetText}</b>.
          </li>
          <li>
            <b>Flip cards</b> to get hints. <span className="text-tomato">Red cards</span> show an ingredient: pricier
            ingredients cost more to flip. <span className="text-plum">Purple cards</span> show a clue, like the cuisine
            or a blurred photo.
          </li>
          <li>
            Type your <b>guess</b> whenever you think you know it. A wrong guess costs <b>{props.penaltyText}</b>.
          </li>
          <li>
            Your <b>score</b> is the money you have left when you guess right.
          </li>
        </ol>
        <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-ink/60">Clue prices</h3>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">{props.exampleCards.map(renderExampleCB)}</ul>
        <button
          className="mt-6 w-full rounded-xl bg-tomato px-4 py-3 font-semibold text-white hover:bg-tomato-dark"
          onClick={closeClickedACB}
        >
          Let's play!
        </button>
      </div>
    </div>
  );
}
