// howToPlayPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the "How to play" pop-up. It renders nothing (null) unless
// model.showHowToPlay is true. That flag is set on a player's FIRST visit
// (see firebasePersistence.js) and by the "?" button in the navbar.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { HowToPlayView } from "../views/howToPlayView.jsx";
import { START_BUDGET, WRONG_GUESS_PENALTY, CLUE_CARDS, MAX_SPIN_BONUS } from "../model/gameRulesModel.js";
import { formatMoney, priceLevel, priceScaleTexts } from "../model/gameLogicModel.js";

export const HowToPlay = observer(function HowToPlayRender(props) {
  if (!props.model.showHowToPlay) return null;

  function closeACB() {
    props.model.closeHowToPlay();
  }
  function postResultsACB(yes) {
    props.model.setPostResults(yes);
  }
  function toExampleCB(clue) {
    return { emoji: clue.emoji, label: clue.label, priceText: formatMoney(clue.price), priceLevel: priceLevel(clue.price) };
  }
  return (
    <HowToPlayView
      budgetText={formatMoney(START_BUDGET)}
      penaltyText={formatMoney(WRONG_GUESS_PENALTY)}
      maxSpinBonusText={formatMoney(MAX_SPIN_BONUS)}
      priceScale={priceScaleTexts()}
      clues={CLUE_CARDS.map(toExampleCB)}
      postResults={props.model.postResults}
      onPostResults={postResultsACB}
      onClose={closeACB}
    />
  );
});
