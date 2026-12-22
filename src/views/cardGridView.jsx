// cardGridView.jsx
// -----------------------------------------------------------------------------
// The grid of square tiles. Uses the 3rd-party component ReactCardFlip (npm
// package "react-card-flip") for the flip animation. ReactCardFlip needs
// exactly two children: the FRONT (face down) and the BACK (revealed).
//
// Props:
//   cards -> [{ id, type, kind, label, emoji, priceText, oldPriceText, priceChange, text, image, flipped, canFlip, tooExpensive, waitText }]
//            priceLevel: 0 (cheap) to 4 (expensive) -> the colour of the face-down card
//            tooExpensive: face down but you can't afford it -> the tile says so
//            waitText: "No set origin" on an Origin card that can't be flipped (else "")
//            priceChange: "down" / "up" when today's spin changed the price (else "");
//                         oldPriceText is then the normal price
//            mystery: this flipped card was today's mystery tile (it gets a "?" mark)
//            the card lottery (gamePresenter.jsx): lit = the light is on this card now,
//            landed = the lottery just stopped here, dim = the lottery runs but not here,
//            stamp = { text, good } on the card a price prize changed (else null)
//   mysteryPhase -> the turned-over mystery tile now does this: "shake", "burst" or "" (nothing)
//   lotteryText -> the line shown over the board while the lottery runs ("" = none)
//   lotteryGood -> true for a good prize (free / half), false for double
//   onFlipCard(cardId)
// -----------------------------------------------------------------------------
import ReactCardFlipPackage from "react-card-flip";
import { PRICE_COLORS } from "./priceScaleView.jsx";

// react-card-flip is an older "CommonJS" package: depending on the bundler it
// arrives directly or wrapped in { default }. This line works for both.
const ReactCardFlip = ReactCardFlipPackage.default || ReactCardFlipPackage;

// (max-[359px]: = smaller texts on very small phones, where a tile is only about 60px wide)

// The 14-pointed star behind the bursting mystery tile.
function burstPointCB(_, i) {
  const angle = (i / 28) * Math.PI * 2;
  const radius = i % 2 ? 62 : 92;
  return (Math.cos(angle) * radius).toFixed(1) + "," + (Math.sin(angle) * radius).toFixed(1);
}
const BURST_POINTS = Array.from({ length: 28 }, burstPointCB).join(" ");

// Colour of a REVEALED tile: ingredients mustard, clues sky.
const BACK_COLOR = { ingredient: "bg-mustard", clue: "bg-sky" };
const TILE = "flex h-full w-full flex-col items-center justify-center border-3 border-ink text-center";
// Ink colour of a stamp: green for a good prize, red for a bad one.
function stampColor(stamp) {
  return stamp.good ? "border-hit text-hit" : "border-miss text-miss";
}

export function CardGridView(props) {
  // The mark on the mystery tile's back.
  function mysteryMark(card) {
    if (!card.mystery) return null;
    return (
      <span className="absolute -right-1 -top-1 z-10 flex h-5 w-5 items-center justify-center border-2 border-ink bg-white text-xs font-black" title="Mystery tile">
        ?
      </span>
    );
  }
  // Behind the mystery tile when it bursts: a flat star, like in a comic.
  function burst(card) {
    if (!card.mystery || props.mysteryPhase !== "burst") return null;
    return (
      <svg
        className="pointer-events-none absolute -inset-[45%] h-[190%] w-[190%]"
        viewBox="-100 -100 200 200"
        style={{ animation: "mystery-burst 0.6s ease-out both" }}
        aria-hidden="true"
      >
        <polygon points={BURST_POINTS} fill="#ffffff" stroke="#111111" strokeWidth="5" strokeLinejoin="miter" />
      </svg>
    );
  }
  // How the whole tile moves (the lottery's bump, or the mystery tile opening).
  function tileMotion(card) {
    if (card.landed) return { animation: "lottery-bump 0.5s ease-out both" };
    if (card.mystery && props.mysteryPhase === "shake") return { animation: "mystery-shake 0.7s ease-in-out both" };
    if (card.mystery && props.mysteryPhase === "burst") return { animation: "mystery-recoil 0.45s ease-out both" };
    return undefined;
  }
  // The stamp on a card a price prize changed: big and slammed on when the
  // lottery lands, then a small tag in the corner for as long as it lasts.
  function stampMark(card) {
    if (!card.stamp) return null;
    if (card.landed) {
      return (
        <span
          className={
            "pointer-events-none absolute left-1/2 top-1/2 z-20 whitespace-nowrap border-4 bg-white/85 px-1.5 py-0.5 text-sm font-black tracking-wider outline-2 outline-offset-2 outline-current " +
            stampColor(card.stamp)
          }
          style={{ animation: "lottery-stamp 0.42s cubic-bezier(0.3, 0, 0.2, 1) both" }}
        >
          {card.stamp.text}
        </span>
      );
    }
    return (
      <span
        className={
          "pointer-events-none absolute -left-1.5 -top-2 z-20 -rotate-12 whitespace-nowrap border-2 bg-white px-1 text-[9px] font-black leading-tight tracking-wider " +
          stampColor(card.stamp)
        }
      >
        {card.stamp.text}
      </span>
    );
  }
  // The front's colour: the lottery light first, then its price. No colour = you can't flip it.
  function frontColor(card) {
    if (card.lit || card.landed) return props.lotteryGood ? " bg-mustard" : " bg-miss text-white";
    if (card.tooExpensive || card.waitText) return " bg-white";
    return " " + PRICE_COLORS[card.priceLevel];
  }
  // Lifted when lit, pressed in when you click it, faded when you can't pay for it.
  function frontMotion(card) {
    if (card.lit) return " -translate-x-[2px] -translate-y-[2px] shadow-[6px_6px_0_var(--color-ink)]";
    if (card.landed) return " shadow-[6px_6px_0_var(--color-ink)]";
    if (card.dim) return " opacity-40 shadow-[3px_3px_0_var(--color-ink)]";
    if (card.canFlip) {
      return " shadow-[3px_3px_0_var(--color-ink)] hover:brightness-95 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none";
    }
    if (card.tooExpensive || card.waitText) return " shadow-[3px_3px_0_var(--color-ink)] cursor-not-allowed opacity-50";
    return " shadow-[3px_3px_0_var(--color-ink)]";
  }
  function renderCardCB(card) {
    function cardClickedACB() {
      props.onFlipCard(card.id);
    }
    return (
      <ReactCardFlip
        key={card.id}
        isFlipped={card.flipped}
        containerClassName={"card-holder relative aspect-square" + (card.lit || card.landed || (card.mystery && props.mysteryPhase) ? " z-10" : "")}
        containerStyle={tileMotion(card)}
      >
        {/* FRONT: what kind of tile it is, and its price */}
        <button
          className={
            TILE +
            " relative transition-[background-color,filter,opacity,transform,box-shadow] duration-150" +
            frontColor(card) +
            frontMotion(card)
          }
          onClick={cardClickedACB}
          disabled={!card.canFlip}
          title={card.canFlip ? "Flip for " + card.priceText : card.tooExpensive ? "Not enough money" : card.waitText}
        >
          {stampMark(card)}
          <span className="flex w-full min-h-0 grow flex-col items-center justify-center px-0.5">
            {!card.tooExpensive && (
              // smaller (gone on phones) when the old price takes a line too, so a two-line label still fits
              <span className={card.oldPriceText ? "hidden text-sm leading-none font-black sm:inline" : "mb-0.5 text-base font-black leading-none max-[359px]:text-xs sm:text-xl"}>{card.emoji}</span>
            )}
            <span className="text-[10px] font-bold uppercase leading-tight max-[359px]:text-[8px]">{card.label}</span>
            {card.oldPriceText && <span className="text-[10px] font-bold leading-none line-through opacity-75">{card.oldPriceText}</span>}
            {card.tooExpensive && <span className="text-[9px] font-bold uppercase leading-tight max-[359px]:text-[8px]">Not enough money</span>}
            {card.waitText && <span className="text-[9px] font-bold uppercase leading-tight max-[359px]:text-[8px]">{card.waitText}</span>}
          </span>
          {/* the price, on white so it reads well on every colour */}
          <span
            className={
              "mb-0.5 border-2 border-ink bg-white px-1.5 text-base font-black leading-tight text-ink max-[359px]:text-xs sm:mb-1 sm:text-lg" + (card.tooExpensive ? " line-through" : "")
            }
          >
            {card.priceText}
          </span>
        </button>

        {/* BACK: the revealed ingredient or clue */}
        {card.kind === "photo" && card.image ? (
          <div className={TILE + " relative overflow-hidden"}>
            <img
              className="blurred-photo h-full w-full object-cover"
              src={card.image}
              alt="Blurred photo of the answer"
            />
          </div>
        ) : (
          <div id={card.mystery ? "mystery-tile" : undefined} className="relative h-full w-full">
            {burst(card)}
            <div className={TILE + " relative p-1 " + BACK_COLOR[card.type]}>
              {mysteryMark(card)}
              {card.type === "clue" && <span className="text-[9px] font-bold uppercase opacity-75 max-[359px]:text-[8px]">{card.label}</span>}
              {card.image && <img className="h-9 w-9 object-contain mix-blend-multiply" src={card.image} alt="" />}
              <span className="max-w-full text-xs font-bold uppercase leading-tight break-words max-[359px]:text-[9px]">{card.text}</span>
            </div>
          </div>
        )}
      </ReactCardFlip>
    );
  }
  return (
    <div id="card-grid" className="relative">
      {props.lotteryText && (
        <p
          className={
            "absolute left-1/2 top-0 z-30 -translate-x-1/2 -translate-y-[calc(100%+6px)] whitespace-nowrap border-3 border-ink px-2 py-1 text-xs font-black uppercase shadow-[3px_3px_0_var(--color-ink)] animate-pop " +
            (props.lotteryGood ? "bg-mustard" : "bg-miss text-white")
          }
          role="status"
        >
          {props.lotteryText}
        </p>
      )}
      <div className="grid grid-cols-4 gap-2">{props.cards.map(renderCardCB)}</div>
    </div>
  );
}
