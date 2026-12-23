// mysteryTilePresenter.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// PRESENTER for the mystery tile's pop-up: a scratch card or a fortune cookie
// (the day decides which). The MODEL picks and saves the prize with the first
// scratch, or with the tap that breaks the cookie (model.openMystery).
// The pop-up is only rendered while it is open, so every visit starts fresh.
// Props: model, onClose()
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { BonusPopup } from "./bonusPopupPresenter.jsx";
import { FortuneCookieView } from "../views/fortuneCookieView.jsx";
import { ScratchCardView } from "../views/scratchCardView.jsx";
import { moodOf, toPrize } from "../model/bonusLogicModel.js";
import { playScratch, playFoilReveal, playCookieTap, playCookieBreak, playResult } from "../services/soundService.js";

const COOKIE_TAPS = 5; // taps that break the cookie
const COOKIE_BREAK_MS = 650; // the halves fall apart, then the result comes

export const MysteryTile = observer(function MysteryTileRender(props) {
  const model = props.model;
  const [taps, setTaps] = useState(0);
  const [landed, setLanded] = useState(false); // the result shows
  const isCookie = model.mysteryTile.kind === "cookie";
  const reward = model.mysteryReward; // null until it is drawn

  // The show is over: play the sound and show the result.
  function landACB() {
    playResult(moodOf(model.mysteryReward));
    setLanded(true);
  }
  // Each tap cracks the cookie a bit more. The last one draws the prize and breaks it.
  function tapCookieACB() {
    if (taps >= COOKIE_TAPS) return;
    setTaps(taps + 1);
    if (taps + 1 < COOKIE_TAPS) {
      playCookieTap();
      return;
    }
    playCookieBreak();
    model.openMystery();
    setTimeout(landACB, COOKIE_BREAK_MS);
  }
  function scratchStartACB() {
    model.openMystery();
  }
  function scratchDoneACB() {
    if (landed) return;
    playFoilReveal();
    landACB();
  }

  const prize = reward ? toPrize(reward) : null;
  return (
    <BonusPopup
      model={model}
      kicker={"That card hid " + (isCookie ? "a fortune cookie" : "a scratch card")}
      title="Mystery tile!"
      reward={landed ? reward : null}
      actionText={landed ? "Back to the game" : ""}
      actionDisabled={false}
      onAction={props.onClose}
      onClose={props.onClose}
      game={
        isCookie ? (
          <FortuneCookieView taps={taps} tapsNeeded={COOKIE_TAPS} fortune={landed ? prize : null} onTap={tapCookieACB} />
        ) : (
          <ScratchCardView
            prize={prize}
            serial={model.today.replaceAll("-", "").slice(2)}
            done={landed}
            onStart={scratchStartACB}
            onScratch={playScratch}
            onDone={scratchDoneACB}
          />
        )
      }
    />
  );
});
