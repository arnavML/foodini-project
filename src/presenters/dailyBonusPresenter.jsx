// dailyBonusPresenter.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// PRESENTER for the daily bonus in the corner of the daily board. There are two
// ways to win (or lose) a prize from SPIN_REWARDS in gameRulesModel.js:
//   the pizza wheel  - one spin for guessing today's drink, and a free one
//                      with a 3-day streak. No spin ready, but the drink isn't
//                      played yet? Then the pizza button opens the drink game
//                      instead (model.startDrinkGame)
//   the mystery tile - one ordinary-looking card hides a scratch card or a
//                      fortune cookie; it opens when that card is flipped
// This file shows the pizza button (DailyPizzaView) and decides which pop-up is
// open: PizzaWheel or MysteryTile.
// Props:
//   model
//   startOpen            -> open the wheel at once (just back from the drink game)
//   onOpenChange(isOpen) -> a pop-up opened or closed
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { DailyPizzaView } from "../views/dailyPizzaView.jsx";
import { PizzaWheel } from "./pizzaWheelPresenter.jsx";
import { MysteryTile } from "./mysteryTilePresenter.jsx";
import { STREAK_FOR_EXTRA_SPIN } from "../model/gameRulesModel.js";
import { msUntilTomorrow } from "../model/dateModel.js";
import { countdownText, plural } from "../model/formatModel.js";

const MYSTERY_DELAY_MS = 700; // the flipped card can be seen before its pop-up opens
const CLOCK_MS = 30000; // how often the countdown is updated
const DAY_MS = 24 * 60 * 60 * 1000;

export const DailyBonus = observer(function DailyBonusRender(props) {
  const model = props.model;
  const needsDrink = model.spinLocked && !model.canSpin; // no spin yet, but the drink can give one
  const [open, setOpen] = useState(props.startOpen && model.canSpin ? "wheel" : null); // null, "wheel" or "mystery"
  const [now, setNow] = useState(new Date()); // for "New in 5h 12m"

  function startClockACB() {
    function tickACB() {
      setNow(new Date());
    }
    const timer = setInterval(tickACB, CLOCK_MS);
    function stopACB() {
      clearInterval(timer);
    }
    return stopACB;
  }
  useEffect(startClockACB, []);

  // The mystery tile was flipped: open its pop-up, once the card has turned over.
  function openMysteryLaterACB() {
    if (!model.mysteryWaiting) return undefined;
    const timer = setTimeout(openMysteryACB, MYSTERY_DELAY_MS);
    function stopACB() {
      clearTimeout(timer);
    }
    return stopACB;
  }
  // (devMysteryOpens: the developer menu's "open it now")
  useEffect(openMysteryLaterACB, [model.mysteryWaiting, model.devMysteryOpens]);

  // The game page wants to know: its card lottery waits until the pop-up is closed.
  function tellOpenACB() {
    props.onOpenChange(open !== null);
  }
  useEffect(tellOpenACB, [open]);

  function openMysteryACB() {
    setOpen("mystery");
  }
  function openWheelACB() {
    if (needsDrink) {
      model.startDrinkGame();
      window.scrollTo(0, 0);
    } else setOpen("wheel");
  }
  function closeACB() {
    setOpen(null);
  }

  // The streak up to yesterday: a win today is already in model.streak.
  function wonTodayCB(entry) {
    return entry.mode === "daily" && entry.dateKey === model.today && entry.won;
  }
  const wonToday = model.history.some(wonTodayCB);
  const baked = Math.min(wonToday ? model.streak - 1 : model.streak, STREAK_FOR_EXTRA_SPIN);
  const msLeft = msUntilTomorrow(now);
  const nextText = countdownText(msLeft);

  let helpText = "Pizza wheel: next pizza in " + nextText + ". ";
  if (model.canSpin) helpText = "Pizza wheel: " + plural(model.spinsLeft, "spin") + " left. ";
  if (needsDrink) helpText = "Pizza wheel: guess today's drink to unlock a spin. ";
  helpText += "Streak " + baked + "/" + STREAK_FOR_EXTRA_SPIN + ": win " + STREAK_FOR_EXTRA_SPIN + " days in a row for a free spin every day.";

  return (
    <>
      <DailyPizzaView
        locked={needsDrink}
        spinsLeft={model.canSpin ? model.spinsLeft : 0}
        slices={STREAK_FOR_EXTRA_SPIN}
        baked={baked}
        dayDone={1 - Math.min(1, msLeft / DAY_MS)}
        wonToday={wonToday}
        nextText={nextText}
        helpText={helpText}
        mysteryWaiting={model.mysteryWaiting}
        onOpenWheel={openWheelACB}
        onOpenMystery={openMysteryACB}
      />
      {open === "wheel" && <PizzaWheel model={model} nextText={nextText} onClose={closeACB} />}
      {open === "mystery" && <MysteryTile key={model.devMysteryOpens} model={model} onClose={closeACB} />}
    </>
  );
});
