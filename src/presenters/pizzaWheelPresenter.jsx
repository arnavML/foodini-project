// pizzaWheelPresenter.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// PRESENTER for the pizza wheel's pop-up. The MODEL picks and saves the prize
// the moment the player spins (model.spinDailyWheel); everything here is only the
// show. The show goes through these phases, one after the other:
//   slicing -> ready -> spinning -> stopped -> lifted -> landed
// During "spinning" this file calculates the wheel's angle for every frame. The
// movements of the other phases are CSS animations in pizzaWheelView.jsx.
// The pop-up is only rendered while it is open, so every visit starts fresh.
// Props: model, nextText ("5h 12m" until the next spin), onClose()
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { BonusPopup } from "./bonusPopupPresenter.jsx";
import { PizzaWheelView, CUT_COUNT, CUT_GAP_S, SLICING_MS } from "../views/pizzaWheelView.jsx";
import { SPIN_REWARDS, STREAK_FOR_EXTRA_SPIN } from "../model/gameRulesModel.js";
import { moodOf } from "../model/bonusLogicModel.js";
import { plural } from "../model/formatModel.js";
import { playTick, playSlice, playLiftSlice, playResult } from "../services/soundService.js";

// The numbers behind the show. Angles are in degrees, times in milliseconds.
const SLICE_DEGREES = 360 / SPIN_REWARDS.length;
const SPIN_MS = 6000; // how long the wheel turns
const FULL_TURNS = 6; // before it stops
const LIFT_AFTER_MS = 2200; // it swings back to the prize, and you see it for a second
const LAND_AFTER_MS = 1100; // the slice is lifted out
// Every cut has a peg on the crust. When a peg passes the top it pushes the
// server aside, and PEG_DEGREES later it slips past.
const PEG_DEGREES = 12;
const MAX_TILT = 34; // how far a peg pushes the server at most
// The wheel stops with a peg against the server that hasn't slipped past: it
// looks as if it could just go one slice further.
const ALMOST_NEXT = PEG_DEGREES * 0.7;

// Fast at first, then slower and slower. progress and the result go from 0 to 1.
function slowDown(progress) {
  const left = 1 - progress;
  return 1 - left * left * left;
}
// Which slice the server is on when the pizza is turned this far. The pizza turns
// clockwise, so the slices pass the top in the opposite order.
function sliceAt(angle) {
  const turned = (angle - PEG_DEGREES + 360) % 360;
  return Math.floor((360 - turned) / SLICE_DEGREES) % SPIN_REWARDS.length;
}
// How far a peg pushes the server aside.
function tiltAt(angle) {
  const pastTop = angle % SLICE_DEGREES; // how far the last peg is past the top
  return pastTop < PEG_DEGREES ? (-MAX_TILT * pastTop) / PEG_DEGREES : 0;
}
// The angle with the middle of this slice at the top.
function middleOf(index) {
  return 360 - (index + 0.5) * SLICE_DEGREES;
}
// A prize -> what the view needs to draw its slice.
function toSliceCB(reward) {
  return { label: reward.label, mood: moodOf(reward), jackpot: reward.id === "jackpot" };
}

export const PizzaWheel = observer(function PizzaWheelRender(props) {
  const model = props.model;
  const reward = model.spinReward; // today's latest prize, or null
  const prizeIndex = SPIN_REWARDS.indexOf(reward);
  const [phase, setPhase] = useState(model.canSpin ? "slicing" : "ready");
  const [angle, setAngle] = useState(reward ? middleOf(prizeIndex) : 0);
  const [spin, setSpin] = useState(null); // { from, to }: the angles of this spin

  // "slicing": one sound per cut, then the player can spin.
  function sliceACB() {
    if (phase !== "slicing") return undefined;
    const timers = [];
    for (let cut = 0; cut < CUT_COUNT; cut++) timers.push(setTimeout(playSlice, cut * CUT_GAP_S * 1000));
    function readyACB() {
      setPhase("ready");
    }
    timers.push(setTimeout(readyACB, SLICING_MS));
    function stopACB() {
      timers.forEach(clearTimeout);
    }
    return stopACB; // (React calls this when the pop-up closes)
  }
  useEffect(sliceACB, [phase]);

  // "spinning": the browser calls frameACB before it draws each frame.
  function spinWheelACB() {
    if (phase !== "spinning") return undefined;
    const startTime = performance.now();
    let lastAngle = spin.from;
    let frame = requestAnimationFrame(frameACB);
    function frameACB() {
      const progress = Math.min(1, (performance.now() - startTime) / SPIN_MS); // 0 to 1
      const newAngle = spin.from + (spin.to - spin.from) * slowDown(progress);
      if (sliceAt(newAngle) !== sliceAt(lastAngle)) playTick();
      lastAngle = newAngle;
      setAngle(newAngle);
      if (progress < 1) {
        frame = requestAnimationFrame(frameACB);
        return;
      }
      // It stopped with a peg against the server. Now it swings back.
      setPhase("stopped");
      setAngle(spin.to - ALMOST_NEXT - SLICE_DEGREES / 2); // the middle of the prize slice
    }
    function stopACB() {
      cancelAnimationFrame(frame);
    }
    return stopACB;
  }
  useEffect(spinWheelACB, [phase]);

  // "stopped" -> "lifted" -> "landed", with a pause before each.
  function nextPhaseACB() {
    function liftACB() {
      playLiftSlice();
      setPhase("lifted");
    }
    function landACB() {
      playResult(moodOf(reward));
      setPhase("landed");
    }
    let timer = null;
    if (phase === "stopped") timer = setTimeout(liftACB, LIFT_AFTER_MS);
    if (phase === "lifted") timer = setTimeout(landACB, LAND_AFTER_MS);
    function stopACB() {
      clearTimeout(timer);
    }
    return stopACB;
  }
  useEffect(nextPhaseACB, [phase]);

  // The prize is picked first. Then we calculate the angle where the wheel must stop
  // to land on it, and start turning.
  function spinACB() {
    if (phase !== "ready" || !model.canSpin) return;
    model.spinDailyWheel(); // picks the prize
    const startOfPrize = 360 - SPIN_REWARDS.indexOf(model.spinReward) * SLICE_DEGREES;
    setSpin({ from: angle % 360, to: FULL_TURNS * 360 + startOfPrize + ALMOST_NEXT });
    setPhase("spinning");
  }
  // The big button: close, get ready for the next spin, or spin.
  function actionACB() {
    if (!model.canSpin) props.onClose();
    else if (phase === "landed") setPhase("ready"); // another spin is left
    else spinACB();
  }

  const landed = phase === "landed";
  let actionText = "Back to the game";
  if (model.canSpin) actionText = landed ? "Spin again (" + model.spinsLeft + " left)" : "Spin";
  if (phase === "slicing") actionText = "Slicing…";
  const moving = phase === "spinning" || phase === "stopped" || phase === "lifted";
  if (moving) actionText = "Spinning";

  let kicker = "Next pizza in " + props.nextText;
  if (model.spinLocked) kicker = "Guess the drink for one more spin";
  if (model.canSpin) kicker = plural(model.spinsLeft, "spin") + " left";
  // (the free spin of the streak is used first)
  if (model.canSpin && model.spinsAllowed > 1 && !model.spinRewards.length) kicker += " · " + STREAK_FOR_EXTRA_SPIN + "-day streak bonus";

  return (
    <BonusPopup
      model={model}
      kicker={kicker}
      title="Pizza wheel"
      reward={landed ? reward : null}
      actionText={actionText}
      actionDisabled={moving || phase === "slicing"}
      onAction={actionACB}
      onClose={props.onClose}
      game={
        <PizzaWheelView
          slices={SPIN_REWARDS.map(toSliceCB)}
          phase={phase}
          angle={angle}
          tilt={phase === "spinning" ? tiltAt(angle) : 0}
          activeIndex={phase === "spinning" ? sliceAt(angle) : prizeIndex}
          canSpin={phase === "ready" && model.canSpin}
          onSpin={spinACB}
        />
      }
    />
  );
});
