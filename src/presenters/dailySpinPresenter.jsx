// dailySpinPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the daily spin: once a day, on the daily board, the player may
// spin a wheel for a small bonus (rewards and odds: SPIN_REWARDS in gameRules.js).
//   - DailySpinBarView sits on the game board (an invitation, or today's reward)
//   - DailySpinWheelView is the pop-up with the wheel
// The MODEL picks and saves the reward (model.spinDailyWheel) BEFORE the wheel
// moves. This presenter only keeps UI state: is the pop-up open, and the
// animation, which it runs frame by frame (requestAnimationFrame) so it can
// also move the pointer each time a slice edge passes it ("tick, tick, tick").
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { DailySpinBarView } from "../views/dailySpinBarView.jsx";
import { DailySpinWheelView } from "../views/dailySpinWheelView.jsx";
import { SPIN_REWARDS } from "../model/gameRules.js";
import { spinPenaltyChange } from "../model/gameLogic.js";

const SLICE_DEGREES = 360 / SPIN_REWARDS.length;
const SPIN_MS = 5200; // the whole spin
const WIND_UP_MS = 350; // first it pulls back a little ...
const WIND_UP_DEGREES = 14;
const EXTRA_TURNS = 6; // ... then turns this many full rounds before it stops
const MAX_POINTER_KICK = 28; // degrees the pointer flicks when an edge hits it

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
// Where on the wheel (0-360, clockwise from the wheel's own top) the pointer is.
function pointerSpot(angle) {
  return (((-angle) % 360) + 360) % 360;
}
// Fast at first, then a long, slow stop (like a real wheel losing speed).
function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}
// The wheel angle "elapsed" ms into a spin from "from" to "to".
function angleAt(from, to, elapsed) {
  if (elapsed < WIND_UP_MS) {
    return from - WIND_UP_DEGREES * Math.sin((elapsed / WIND_UP_MS) * (Math.PI / 2));
  }
  const t = Math.min(1, (elapsed - WIND_UP_MS) / (SPIN_MS - WIND_UP_MS));
  const start = from - WIND_UP_DEGREES;
  return start + (to - start) * easeOutQuart(t);
}
// The pointer flicks when an edge has just passed it, then falls back.
// (The wheel turns clockwise, so the edges push its tip to the right.)
function pointerKick(angle, speed) {
  const sinceEdge = SLICE_DEGREES - (pointerSpot(angle) % SLICE_DEGREES); // 0 right after an edge
  const fade = Math.max(0, 1 - sinceEdge / (SLICE_DEGREES * 0.45));
  return -MAX_POINTER_KICK * fade * Math.min(1, speed / 0.25);
}
// What the bar says under "Today's wheel: ...": the effect, or that it's used up.
function rewardNote(reward, game) {
  if (reward.type === "price" && !game.cardDiscount) return "Used on a card.";
  if ((reward.type === "shield" || reward.type === "curse") && spinPenaltyChange(game.guesses, game.guessEffect)) {
    return "Used on a wrong guess.";
  }
  return reward.text;
}
// "help" / "hurt" / "blank": decides the colour of a slice, its row and the result.
function moodOf(reward) {
  if (reward.good === null) return "blank";
  return reward.good ? "help" : "hurt";
}
function toSliceCB(reward) {
  return { label: reward.label, mood: moodOf(reward), jackpot: reward.id === "jackpot" };
}
function toRowCB(reward) {
  return { id: reward.id, title: reward.title, text: reward.text, mood: moodOf(reward) };
}
function countMood(mood) {
  function sameMoodCB(reward) {
    return moodOf(reward) === mood;
  }
  return SPIN_REWARDS.filter(sameMoodCB).length;
}
const ODDS_TEXT = countMood("help") + " help · " + countMood("hurt") + " hurt · " + countMood("blank") + " blank";

export const DailySpin = observer(function DailySpinRender(props) {
  const model = props.model;
  const [open, setOpen] = useState(false);
  // { from, to } while the wheel turns, else null
  const [spin, setSpin] = useState(null);
  // An already-used spin shows the wheel resting on today's reward.
  const [angle, setAngle] = useState(function startAngleCB() {
    return model.spinReward ? restingAngle(rewardIndex(model.spinReward)) : 0;
  });
  const [pointerTilt, setPointerTilt] = useState(0);
  const [justWon, setJustWon] = useState(false); // just landed: the slice blinks (and shakes if bad)

  // The animation: one new angle per screen frame until the spin is over.
  // The cleanup stops it if the pop-up closes (or the page changes) mid-spin.
  useEffect(
    function runSpinACB() {
      if (!spin) return undefined;
      let frame = 0;
      let startTime = null;
      let lastAngle = spin.from;
      function frameACB(now) {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const next = angleAt(spin.from, spin.to, elapsed);
        setAngle(next);
        setPointerTilt(pointerKick(next, Math.abs(next - lastAngle) / SLICE_DEGREES));
        lastAngle = next;
        if (elapsed < SPIN_MS) {
          frame = window.requestAnimationFrame(frameACB);
          return;
        }
        setAngle(spin.to);
        setPointerTilt(0);
        setSpin(null);
        setJustWon(true);
      }
      frame = window.requestAnimationFrame(frameACB);
      return function stopSpinACB() {
        window.cancelAnimationFrame(frame);
      };
    },
    [spin],
  );

  const reward = model.spinReward;
  if (!model.canSpin && !reward) return null; // game over without spinning

  function openACB() {
    setOpen(true);
  }
  function closeACB() {
    if (spin) setAngle(spin.to); // closed mid-spin: jump to the end
    setSpin(null);
    setPointerTilt(0);
    setJustWon(false);
    setOpen(false);
  }
  function spinACB() {
    if (!model.canSpin || spin) return;
    model.spinDailyWheel();
    // Stop on the reward, a little off its centre so it doesn't look
    // mechanical (only the look: the model already chose the reward).
    const wobble = (Math.random() - 0.5) * SLICE_DEGREES * 0.6;
    const target = restingAngle(rewardIndex(model.spinReward)) + wobble;
    const rest = (((target - angle) % 360) + 360) % 360;
    setJustWon(false);
    setSpin({ from: angle, to: angle + EXTRA_TURNS * 360 + rest });
  }

  const spinning = Boolean(spin);
  return (
    <>
      <DailySpinBarView
        canSpin={model.canSpin}
        oddsText={ODDS_TEXT}
        rewardTitle={reward ? reward.title : ""}
        rewardMood={reward ? moodOf(reward) : ""}
        rewardNote={reward ? rewardNote(reward, model.dailyGame) : ""}
        onOpen={openACB}
      />
      {open && (
        <DailySpinWheelView
          slices={SPIN_REWARDS.map(toSliceCB)}
          angle={angle}
          pointerTilt={pointerTilt}
          activeIndex={Math.floor(pointerSpot(angle) / SLICE_DEGREES) % SPIN_REWARDS.length}
          spinning={spinning}
          canSpin={model.canSpin}
          reward={reward && !spinning ? { title: reward.title, text: reward.text, mood: moodOf(reward) } : null}
          justLanded={justWon}
          oddsText={ODDS_TEXT}
          rows={SPIN_REWARDS.map(toRowCB)}
          onSpin={spinACB}
          onClose={closeACB}
        />
      )}
    </>
  );
});
