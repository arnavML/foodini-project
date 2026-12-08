// cardGridView.jsx
// -----------------------------------------------------------------------------
// The grid of face-down cards. Uses the 3rd-party component ReactCardFlip
// (npm package "react-card-flip") for the flip animation. ReactCardFlip needs
// exactly two children: the FRONT (face down) and the BACK (revealed).
//
// Props:
//   cards -> array of { id, type, kind, label, emoji, priceText, text, image,
//                       flipped, canFlip }
//   onFlipCard(cardId)
// -----------------------------------------------------------------------------
import ReactCardFlipPackage from "react-card-flip";

// react-card-flip is an older "CommonJS" package. Depending on the bundler the
// component arrives directly or wrapped in { default: ... }. This line handles
// both, so it works in "npm run dev" AND in the built app.
const ReactCardFlip = ReactCardFlipPackage.default || ReactCardFlipPackage;

const FRONT_COLORS = {
  ingredient: "bg-gradient-to-br from-tomato to-tomato-dark text-white",
  clue: "bg-gradient-to-br from-plum to-indigo-800 text-white",
};

export function CardGridView(props) {
  function renderCardCB(card) {
    function cardClickedACB() {
      props.onFlipCard(card.id);
    }
    const locked = !card.flipped && !card.canFlip;
    return (
      <ReactCardFlip
        key={card.id}
        isFlipped={card.flipped}
        flipDirection="horizontal"
        containerClassName="card-holder h-40"
      >
        {/* FRONT: face down. Shows only the kind of card and its price. */}
        <button
          className={
            "flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl shadow-md transition " +
            FRONT_COLORS[card.type] +
            (locked ? " cursor-not-allowed opacity-40" : " hover:-translate-y-1 hover:shadow-xl")
          }
          onClick={cardClickedACB}
          disabled={!card.canFlip}
          title={card.canFlip ? "Pay " + card.priceText + " to flip" : "You can't flip this card"}
        >
          <span className="text-3xl">{card.emoji}</span>
          <span className="text-xs font-medium uppercase tracking-wide opacity-90">{card.label}</span>
          <span className="mt-1 rounded-full bg-white/25 px-3 py-0.5 text-lg font-bold">{card.priceText}</span>
        </button>

        {/* BACK: the revealed ingredient or clue. */}
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl bg-white p-2 text-center shadow-md ring-2 ring-crust">
          {card.kind === "photo" && card.image ? (
            <div className="h-full w-full overflow-hidden rounded-xl">
              <img
                className="blurred-photo h-full w-full object-cover"
                src={card.image}
                alt="Blurred photo of the dish"
              />
            </div>
          ) : (
            <>
              {card.image ? (
                <img className="h-14 w-14 object-contain" src={card.image} alt="" />
              ) : (
                <span className="text-2xl">{card.emoji}</span>
              )}
              <span className="text-[11px] uppercase tracking-wide text-ink/50">{card.label}</span>
              <span className="text-sm font-semibold capitalize leading-tight">{card.text}</span>
            </>
          )}
        </div>
      </ReactCardFlip>
    );
  }
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{props.cards.map(renderCardCB)}</div>;
}
