// bonusPopupPresenter.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// PRESENTER for the frame around both bonus shows (pizzaWheelPresenter.jsx and
// mysteryTilePresenter.jsx): the sound switch, the "What can I win?" guide
// behind the ? button, and the result box.
// Props:
//   model
//   kicker, title  -> the texts on top
//   game           -> the show itself, already rendered
//   reward         -> the prize (an entry of SPIN_REWARDS) once it may be seen, else null
//   actionText     -> the big button ("" = no button)
//   actionDisabled, onAction(), onClose()
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { DailyBonusView } from "../views/dailyBonusView.jsx";
import { PrizeGuideView } from "../views/prizeGuideView.jsx";
import { SPIN_REWARDS, STREAK_FOR_EXTRA_SPIN } from "../model/gameRulesModel.js";
import { moodOf, toPrize } from "../model/bonusLogicModel.js";

// The prize guide: money prizes share one tile (same effect, different
// amounts); every other prize gets its own. Good ones first, then bad luck,
// then the blank. mood: see moodOf in bonusLogicModel.js.
function guideGroup(mood, title, moneyText) {
  function sameMoodCB(reward) {
    return moodOf(reward) === mood;
  }
  function isMoneyCB(reward) {
    return reward.type === "money";
  }
  function notMoneyCB(reward) {
    return reward.type !== "money";
  }
  function toLabelCB(reward) {
    return { text: reward.label, jackpot: reward.id === "jackpot" };
  }
  function byAmountCB(a, b) {
    return Math.abs(a.amount) - Math.abs(b.amount);
  }
  function toTileCB(reward) {
    return { id: reward.id, labels: [toLabelCB(reward)], text: reward.text.replace("One card on the board, picked by lottery,", "A card, picked by lottery,"), mood };
  }
  const rewards = SPIN_REWARDS.filter(sameMoodCB);
  const money = rewards.filter(isMoneyCB).sort(byAmountCB);
  const tiles = money.length ? [{ id: mood + "-money", labels: money.map(toLabelCB), text: moneyText, mood }] : [];
  return { id: mood, title, mood, prizes: tiles.concat(rewards.filter(notMoneyCB).map(toTileCB)) };
}
// Made once, when the file loads: the prizes never change while the app runs.
const GUIDE_GROUPS = [
  guideGroup("help", "Good for you", "Money added to today's budget."),
  guideGroup("hurt", "Bad luck", "Money taken from today's budget."),
  guideGroup("blank", "Nothing", ""),
];
const GUIDE_INTRO =
  "Guess today's drink to unlock a spin. Every spin, scratch card and cookie lands on one of these. Win " + STREAK_FOR_EXTRA_SPIN + " days in a row to bake the whole pizza: then you also get a free spin every day, without the drink.";

export const BonusPopup = observer(function BonusPopupRender(props) {
  const model = props.model;
  const [guideOpen, setGuideOpen] = useState(false);

  function toggleSoundACB() {
    model.setSoundOn(!model.soundOn); // saved by settingsPersistence.js
  }
  function toggleGuideACB() {
    setGuideOpen(!guideOpen);
  }
  const result = props.reward ? toPrize(props.reward) : null;
  return (
    <DailyBonusView
      kicker={props.kicker}
      title={props.title}
      soundOn={model.soundOn}
      game={props.game}
      result={result}
      shake={Boolean(result) && result.mood === "hurt"}
      actionText={props.actionText}
      actionDisabled={props.actionDisabled}
      guide={guideOpen ? <PrizeGuideView intro={GUIDE_INTRO} groups={GUIDE_GROUPS} onBack={toggleGuideACB} /> : null}
      onAction={props.onAction}
      onToggleGuide={toggleGuideACB}
      onToggleSound={toggleSoundACB}
      onClose={props.onClose}
    />
  );
});
