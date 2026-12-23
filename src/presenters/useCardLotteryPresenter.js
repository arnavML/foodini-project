// useCardLotteryPresenter.js
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The CARD LOTTERY, as a hook for gamePresenter.jsx. When a prize makes a card
// free, half price or double price, the model has already picked the card. Here
// we only SHOW it: a light hops over the face-down cards, slows down, and lands
// on that card. Until then the card shows its normal price.
//
// Every price prize has a number n (1, 2, 3...). We remember the last number the
// board has shown (seen), so a prize with a higher number still needs its lottery.
//
// Returns:
//   lottery      -> null, or { bonus, path, step, landed } while it runs:
//                   path = the ids of the cards the light visits, step = where
//                   it is now (-1 = not started), landed = it has stopped
//   shownBonuses -> the price prizes the board may show
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { lotteryPath, lotteryHopMs } from "../model/bonusLogicModel.js";
import { playLotteryHop, playStamp, playResult } from "../services/soundService.js";

const START_MS = 550; // time to scroll the board into view first
const HOLD_MS = 1900; // how long the light stays on the chosen card

export function useCardLottery(model, bonusOpen) {
  const [seen, setSeen] = useState(model.priceBonusCount); // prizes from before are not replayed
  const [lottery, setLottery] = useState(null);
  const count = model.priceBonusCount;

  // Start: there is a prize we haven't shown yet, and no pop-up is open.
  function startACB() {
    if (count < seen) setSeen(count); // a new day or a new game: the numbers start again
    if (lottery || bonusOpen) return;
    function isNewCB(bonus) {
      return bonus.n > seen;
    }
    const bonus = model.priceBonusList.find(isNewCB); // the oldest one first
    if (!bonus) return;
    setLottery({ bonus, path: lotteryPath(model.faceDownCardIds, bonus.cardId), step: -1, landed: false });
    const grid = document.getElementById("card-grid");
    if (grid) grid.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  useEffect(startACB, [count, seen, bonusOpen, lottery]);

  // Run: every change of the lottery sets a timer for its next change.
  function runACB() {
    if (!lottery) return undefined;
    const { bonus, path, step, landed } = lottery;
    function nextACB() {
      if (landed) {
        setSeen(bonus.n);
        setLottery(null);
      } else if (step < path.length - 1) {
        playLotteryHop();
        setLottery({ ...lottery, step: step + 1 });
      } else {
        playStamp();
        playResult(bonus.percent > 0 ? "help" : "hurt");
        setLottery({ ...lottery, landed: true });
      }
    }
    let wait = START_MS;
    if (step >= 0) wait = lotteryHopMs(step, path.length);
    if (landed) wait = HOLD_MS;
    const timer = setTimeout(nextACB, wait);
    function stopACB() {
      clearTimeout(timer);
    }
    return stopACB;
  }
  useEffect(runACB, [lottery]);

  function isShownCB(bonus) {
    return bonus.n <= seen || (lottery !== null && lottery.landed && lottery.bonus.n === bonus.n);
  }
  return { lottery, shownBonuses: model.priceBonusList.filter(isShownCB) };
}
