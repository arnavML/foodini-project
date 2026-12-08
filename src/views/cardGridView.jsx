// cardGridView.jsx
// -----------------------------------------------------------------------------
// The grid of cards. Uses the 3rd-party component ReactCardFlip (npm package
// "react-card-flip") for the flip animation. ReactCardFlip needs exactly two
// children: the FRONT (face down) and the BACK (revealed).
//
// Props:
//   cards -> [{ id, type, kind, label, emoji, priceText, text, image, flipped, canFlip }]
//   onFlipCard(cardId)
// -----------------------------------------------------------------------------
import ReactCardFlipPackage from "react-card-flip";

// react-card-flip is an older "CommonJS" package: depending on the bundler it
// arrives directly or wrapped in { default }. This line works for both.
const ReactCardFlip = ReactCardFlipPackage.default || ReactCardFlipPackage;

// Ingredient cards are red, clue cards are purple.
const FRONT_COLOR = {
  ingredient: "bg-tomato hover:bg-tomato-dark",
  clue: "bg-plum hover:bg-plum/90",
};

export function CardGridView(props) {
  function renderCardCB(card) {
    function cardClickedACB() {
      props.onFlipCard(card.id);
    }
    return (
      <ReactCardFlip key={card.id} isFlipped={card.flipped} containerClassName="card-holder h-36">
        {/* FRONT: only what kind of card it is, and its price */}
        <button
          className={
            "flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl text-white shadow transition " +
            FRONT_COLOR[card.type] +
            (card.canFlip ? " hover:-translate-y-0.5 hover:shadow-lg" : " cursor-not-allowed opacity-35")
          }
          onClick={cardClickedACB}
          disabled={!card.canFlip}
          title={card.canFlip ? "Flip for " + card.priceText : "Not enough money left"}
        >
          <span className="text-2xl">{card.emoji}</span>
          <span className="text-xs uppercase tracking-wider opacity-80">{card.label}</span>
          <span className="text-xl font-bold">{card.priceText}</span>
        </button>

        {/* BACK: the revealed ingredient or clue */}
        {card.kind === "photo" && card.image ? (
          <div className="h-full w-full overflow-hidden rounded-2xl ring-2 ring-plum/30">
            <img
              className="blurred-photo h-full w-full object-cover"
              src={card.image}
              alt="Blurred photo of the dish"
            />
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl bg-white p-2 text-center ring-2 ring-crust">
            {card.image ? (
              <img className="h-12 w-12 object-contain" src={card.image} alt="" />
            ) : (
              <span className="text-2xl">{card.emoji}</span>
            )}
            <span className="caps">{card.label}</span>
            <span className="text-sm font-semibold capitalize leading-tight">{card.text}</span>
          </div>
        )}
      </ReactCardFlip>
    );
  }
  return <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{props.cards.map(renderCardCB)}</div>;
}
