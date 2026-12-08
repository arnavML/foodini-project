// howToPlayView.jsx
// -----------------------------------------------------------------------------
// "How to play" pop-up: shown on a player's first visit and from the "?" button.
// Props:
//   budgetText, penaltyText -> "$100", "$10"
//   clues                   -> [{ emoji, label, priceText }]
//   onClose()
// -----------------------------------------------------------------------------
export function HowToPlayView(props) {
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }
  function renderClueCB(clue) {
    return (
      <li key={clue.label} className="flex justify-between">
        <span>
          {clue.emoji} {clue.label}
        </span>
        <b>{clue.priceText}</b>
      </li>
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={backdropClickedACB}>
      <div
        className="panel max-h-[90vh] w-full max-w-md overflow-y-auto p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-title"
      >
        <h2 id="how-title" className="title">
          How to play
        </h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-ink/80">
          <li>There is one hidden dish a day, the same for everyone.</li>
          <li>
            You start with <b>{props.budgetText}</b>. Each card costs money to flip.
          </li>
          <li>
            <b className="text-tomato">Red cards</b> show an ingredient. The pricier the ingredient, the pricier the
            card.
          </li>
          <li>
            <b className="text-plum">Purple cards</b> show a clue (prices below).
          </li>
          <li>
            Guess whenever you like. A wrong guess costs <b>{props.penaltyText}</b>.
          </li>
          <li>Your score is the money you have left.</li>
        </ol>
        <ul className="mt-4 space-y-1 rounded-xl bg-cream p-3 text-sm">{props.clues.map(renderClueCB)}</ul>
        <button className="btn-main mt-5 w-full py-3" onClick={closeClickedACB}>
          Let's play
        </button>
      </div>
    </div>
  );
}
