// cardGridView.jsx
// -----------------------------------------------------------------------------
// The grid of square tiles. Uses the 3rd-party component ReactCardFlip (npm
// package "react-card-flip") for the flip animation. ReactCardFlip needs
// exactly two children: the FRONT (face down) and the BACK (revealed).
//
// Props:
//   cards -> [{ id, type, kind, label, emoji, priceText, oldPriceText, priceChange, text, image, flipped, canFlip, tooExpensive }]
//            tooExpensive: face down but you can't afford it -> the tile says so
//            priceChange: "down" / "up" when today's spin changed the price (else "");
//                         oldPriceText is then the normal price
//   onFlipCard(cardId)
// -----------------------------------------------------------------------------
import ReactCardFlipPackage from "react-card-flip";

// react-card-flip is an older "CommonJS" package: depending on the bundler it
// arrives directly or wrapped in { default }. This line works for both.
const ReactCardFlip = ReactCardFlipPackage.default || ReactCardFlipPackage;

// Colour of a REVEALED tile: ingredients mustard, clues sky.
const BACK_COLOR = { ingredient: "bg-mustard", clue: "bg-sky" };
const TILE = "flex h-full w-full flex-col items-center justify-center border-3 border-ink p-1 text-center";

export function CardGridView(props) {
  function renderCardCB(card) {
    function cardClickedACB() {
      props.onFlipCard(card.id);
    }
    return (
      <ReactCardFlip key={card.id} isFlipped={card.flipped} containerClassName="card-holder aspect-square">
        {/* FRONT: what kind of tile it is, and its price */}
        <button
          className={
            TILE +
            (card.priceChange === "down" ? " bg-mustard/40" : card.priceChange === "up" ? " bg-miss/25" : " bg-white") +
            " shadow-[3px_3px_0_var(--color-ink)] " +
            (card.canFlip
              ? "hover:bg-paper active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              : "cursor-not-allowed opacity-50")
          }
          onClick={cardClickedACB}
          disabled={!card.canFlip}
          title={card.canFlip ? "Flip for " + card.priceText : "Not enough money"}
        >
          {!card.tooExpensive && <span className="text-xl">{card.emoji}</span>}
          <span className="text-[10px] font-bold uppercase leading-tight">{card.label}</span>
          {card.oldPriceText && <span className="text-[10px] font-bold line-through opacity-60">{card.oldPriceText}</span>}
          <span className={"text-lg font-black leading-none" + (card.tooExpensive ? " line-through" : "")}>{card.priceText}</span>
          {card.tooExpensive && <span className="text-[9px] font-bold uppercase leading-tight">Not enough money</span>}
        </button>

        {/* BACK: the revealed ingredient or clue */}
        {card.kind === "photo" && card.image ? (
          <div className={TILE + " overflow-hidden p-0"}>
            <img
              className="blurred-photo h-full w-full object-cover"
              src={card.image}
              alt="Blurred photo of the dish"
            />
          </div>
        ) : (
          <div className={TILE + " " + BACK_COLOR[card.type]}>
            {card.type === "clue" && <span className="text-[9px] font-bold uppercase opacity-60">{card.label}</span>}
            {card.image && <img className="h-9 w-9 object-contain mix-blend-multiply" src={card.image} alt="" />}
            <span className="text-xs font-bold uppercase leading-tight break-words">{card.text}</span>
          </div>
        )}
      </ReactCardFlip>
    );
  }
  return <div className="grid grid-cols-4 gap-2">{props.cards.map(renderCardCB)}</div>;
}
