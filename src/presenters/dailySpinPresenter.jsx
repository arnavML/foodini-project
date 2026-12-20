// dailySpinPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the daily spin: once a day, on the daily board, the player may
// spin a wheel for a small bonus (rewards and odds: SPIN_REWARDS in gameRules.js).
//   - DailySpinBarView sits on the game board (an invitation, or today's reward)
//   - DailySpinWheelView is the pop-up with the wheel
// The MODEL picks and saves the reward (model.spinDailyWheel). This presenter
// only keeps UI state: is the pop-up open, is the wheel still turning, and how
// far it is turned. Shown only on the daily board (gamePresenter.jsx).
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { DailySpinBarView } from "../views/dailySpinBarView.jsx";
import { DailySpinWheelView } from "../views/dailySpinWheelView.jsx";
import { SPIN_REWARDS } from "../model/gameRules.js";

const SLICE_DEGREES = 360 / SPIN_REWARDS.length;
const SPIN_MS = 4200; // how long the wheel turns
const EXTRA_TURNS = 5; // full turns before it stops

// The wheel angle that puts the middle of slice "index" under the pointer
// (slices are drawn clockwise from the top, so we turn back by that much).
function restingAngle(index) {
  return 360 - (index + 0.5) * SLICE_DEGREES;
}
function rewardIndex(reward) {
  function sameIdCB(r) {
    return r.id === reward.id;
  }
  return SPIN_REWARDS.findIndex(sameIdCB);
}
function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
// What the bar says under "Today's spin: ..."
function rewardNote(reward, discountLeft) {
  if (reward.type === "money") return "Added to today's budget.";
  if (!discountLeft) return "Used on a card.";
  return reward.percent === 100 ? "Your next card is free." : "Your next card is " + reward.percent + "% off.";
}
function toSliceCB(reward) {
  return { label: reward.label, type: reward.type };
}

export const DailySpin = observer(function DailySpinRender(props) {
  const model = props.model;
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  // An already-used spin shows the wheel resting on today's reward.
  const [rotation, setRotation] = useState(function startAngleCB() {
    return model.spinReward ? restingAngle(rewardIndex(model.spinReward)) : 0;
  });

  const reward = model.spinReward;
  if (!model.canSpin && !reward) return null; // game over without spinning

  function openACB() {
    setOpen(true);
  }
  function closeACB() {
    setOpen(false);
    setSpinning(false);
  }
  function spinACB() {
    if (!model.canSpin || spinning) return;
    model.spinDailyWheel();
    // Turn a few full rounds, then stop on the reward, a little off its centre
    // so it doesn't look mechanical (only the look: the model already chose).
    const wobble = (Math.random() - 0.5) * SLICE_DEGREES * 0.6;
    const target = restingAngle(rewardIndex(model.spinReward)) + wobble;
    const rest = (((target - rotation) % 360) + 360) % 360;
    setRotation(rotation + EXTRA_TURNS * 360 + rest);
    if (!prefersReducedMotion()) setSpinning(true); // no animation -> show the reward at once
  }
  function spinEndACB() {
    setSpinning(false);
  }

  const discountLeft = Boolean(model.dailyGame.cardDiscount);
  return (
    <>
      <DailySpinBarView
        canSpin={model.canSpin}
        rewardLabel={reward ? reward.label : ""}
        rewardNote={reward ? rewardNote(reward, discountLeft) : ""}
        onOpen={openACB}
      />
      {open && (
        <DailySpinWheelView
          slices={SPIN_REWARDS.map(toSliceCB)}
          rotation={rotation}
          durationMs={prefersReducedMotion() ? 0 : SPIN_MS}
          spinning={spinning}
          canSpin={model.canSpin}
          reward={reward && !spinning ? { label: reward.label, description: reward.description } : null}
          onSpin={spinACB}
          onSpinEnd={spinEndACB}
          onClose={closeACB}
        />
      )}
    </>
  );
});
