// dailyBonusPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the daily bonus on the daily board. Two ways to win (or lose)
// a prize from SPIN_REWARDS in gameRules.js:
//   the pizza wheel  - once a day (twice with a 3-day streak), from the bar
//                      above the cards (PizzaWheelView)
//   the mystery tile - one ordinary-looking card hides a bonus; flip it and
//                      it opens as a scratch card (ScratchCardView) or a
//                      fortune cookie (FortuneCookieView)
// The MODEL draws and saves the prize (model.spinDailyWheel / model.openMystery)
// the moment the player commits (spin / first scratch / last tap); the shows
// only differ in how they reveal it. This presenter keeps the UI state of the
// show (open or not, the wheel's angle, taps...), plays sounds through
// soundService.js, and renders DailyBonusBarView + DailyBonusView.
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { DailyBonusBarView } from "../views/dailyBonusBarView.jsx";
import { DailyBonusView } from "../views/dailyBonusView.jsx";
import { PizzaWheelView } from "../views/pizzaWheelView.jsx";
import { FortuneCookieView } from "../views/fortuneCookieView.jsx";
import { ScratchCardView } from "../views/scratchCardView.jsx";
import { SPIN_REWARDS, STREAK_FOR_EXTRA_SPIN } from "../model/gameRules.js";
import { spinPenaltyChange } from "../model/gameLogic.js";
import { playTick, playCrunch, playScratch, playWin, playLose, playBlank } from "../services/soundService.js";

// ----- The pizza wheel's motion -----------------------------------------------
const SLICE_DEGREES = 360 / SPIN_REWARDS.length;
const SPIN_MS = 5200; // the whole spin
const WIND_UP_MS = 350; // first it pulls back a little ...
const WIND_UP_DEGREES = 14;
const EXTRA_TURNS = 6; // ... then turns this many full rounds before it stops
const MAX_POINTER_KICK = 28; // degrees the pointer flicks when a cut hits it
const COOKIE_TAPS = 3;
const MYSTERY_DELAY_MS = 700; // let the flipped card be seen before its show opens
const SOUND_KEY = "foodiniSound";

// The wheel angle that puts the middle of slice "index" under the pointer.
function restingAngle(index) {
  return 360 - (index + 0.5) * SLICE_DEGREES;
}
function rewardIndex(reward) {
  function sameIdCB(r) {
    return r.id === reward.id;
  }
  return SPIN_REWARDS.findIndex(sameIdCB);
}
// Where on the pizza (0-360, clockwise from its own top) the pointer is.
function pointerSpot(angle) {
  return ((-angle % 360) + 360) % 360;
}
function sliceUnderPointer(angle) {
  return Math.floor(pointerSpot(angle) / SLICE_DEGREES) % SPIN_REWARDS.length;
}
// Fast at first, then a long, slow stop (like a real wheel losing speed).
function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}
function angleAt(from, to, elapsed) {
  if (elapsed < WIND_UP_MS) return from - WIND_UP_DEGREES * Math.sin((elapsed / WIND_UP_MS) * (Math.PI / 2));
  const t = Math.min(1, (elapsed - WIND_UP_MS) / (SPIN_MS - WIND_UP_MS));
  const start = from - WIND_UP_DEGREES;
  return start + (to - start) * easeOutQuart(t);
}
// The pointer flicks when a cut has just passed it, then falls back.
function pointerKick(angle, speed) {
  const sinceCut = SLICE_DEGREES - (pointerSpot(angle) % SLICE_DEGREES); // 0 right after a cut
  const fade = Math.max(0, 1 - sinceCut / (SLICE_DEGREES * 0.45));
  return -MAX_POINTER_KICK * fade * Math.min(1, speed / 0.25);
}

// ----- Turning rewards into display data --------------------------------------
// "help" / "hurt" / "blank": decides colours everywhere.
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
function toPrize(reward) {
  return reward ? { title: reward.title, text: reward.text, mood: moodOf(reward) } : null;
}
function countMood(mood) {
  function sameMoodCB(reward) {
    return moodOf(reward) === mood;
  }
  return SPIN_REWARDS.filter(sameMoodCB).length;
}
const ODDS_TEXT = countMood("help") + " help · " + countMood("hurt") + " hurt · " + countMood("blank") + " blank";
function soundOnAtStart() {
  return window.localStorage.getItem(SOUND_KEY) !== "off";
}
const MYSTERY_NAME = { scratch: "a scratch card", cookie: "a fortune cookie" };

export const DailyBonus = observer(function DailyBonusRender(props) {
  const model = props.model;
  // Which show is open: null (none), "wheel" or "mystery".
  const [show, setShow] = useState(null);
  const [soundOn, setSoundOn] = useState(soundOnAtStart);
  // One round = one draw. "idle" (not drawn yet) -> "running" (drawn, the show
  // is on) -> "landed" (the result is showing).
  const [round, setRound] = useState("idle");
  // pizza wheel
  const [spin, setSpin] = useState(null); // { from, to } while turning
  const [angle, setAngle] = useState(function startAngleCB() {
    return model.spinReward ? restingAngle(rewardIndex(model.spinReward)) : 0;
  });
  const [pointerTilt, setPointerTilt] = useState(0);
  // fortune cookie
  const [taps, setTaps] = useState(0);
  // scratch card (a new key = a fresh card with new foil)
  const [cardKey, setCardKey] = useState(0);
  const [justLanded, setJustLanded] = useState(false);

  // The prize of the open show (the latest one, for the wheel).
  const latest = show === "mystery" ? model.mysteryReward : model.spinReward;

  function sound(play) {
    if (soundOn) play();
  }
  // The end of every show: the result appears, with a matching sound.
  function land() {
    setRound("landed");
    setJustLanded(true);
  }
  // The sound is played once the prize is known (after the model saved it).
  useEffect(
    function landSoundACB() {
      if (!justLanded) return;
      const mood = latest ? moodOf(latest) : "blank";
      if (mood === "help") sound(playWin);
      if (mood === "hurt") sound(playLose);
      if (mood === "blank") sound(playBlank);
    },
    [justLanded],
  );

  // The pizza wheel's animation: a new angle every screen frame, a tick at
  // every cut. The cleanup stops it if the pop-up closes mid-spin.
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
        if (sliceUnderPointer(next) !== sliceUnderPointer(lastAngle)) sound(playTick);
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
        land();
      }
      frame = window.requestAnimationFrame(frameACB);
      return function stopSpinACB() {
        window.cancelAnimationFrame(frame);
      };
    },
    [spin],
  );
  // Flipping the mystery tile opens its show, once the card has turned over.
  const mysteryWaiting = model.mysteryWaiting;
  useEffect(
    function openMysteryLaterACB() {
      if (!mysteryWaiting) return undefined;
      const timer = window.setTimeout(function openMysteryACB() {
        setShow(function onlyIfClosedCB(current) {
          return current === null ? "mystery" : current;
        });
      }, MYSTERY_DELAY_MS);
      return function cancelACB() {
        window.clearTimeout(timer);
      };
    },
    [mysteryWaiting],
  );

  const rewards = model.spinRewards;
  const mysteryReward = model.mysteryReward;
  const anything = model.canSpin || rewards.length > 0 || mysteryWaiting || mysteryReward;
  if (!anything) return null; // game over with nothing drawn

  // ----- Event handlers ---------------------------------------------------------
  function resetRound() {
    setRound("idle");
    setJustLanded(false);
    setTaps(0);
    setCardKey(cardKey + 1);
  }
  function openWheelACB() {
    resetRound();
    setShow("wheel");
  }
  function openMysteryACB() {
    resetRound();
    setShow("mystery");
  }
  function closeACB() {
    if (spin) setAngle(spin.to); // closed mid-spin: jump to the end
    setSpin(null);
    setPointerTilt(0);
    setShow(null);
  }
  function toggleSoundACB() {
    window.localStorage.setItem(SOUND_KEY, soundOn ? "off" : "on");
    setSoundOn(!soundOn);
  }
  // Can the open show still draw?
  const canDraw = round === "idle" && (show === "mystery" ? mysteryWaiting : model.canSpin);
  // Draws the prize in the model. False if there was nothing to draw.
  function draw() {
    if (!canDraw) return false;
    if (show === "mystery") model.openMystery();
    else model.spinDailyWheel();
    setRound("running");
    return true;
  }
  function spinACB() {
    if (!draw()) return;
    // Stop on the result, a little off the slice's centre so it doesn't look
    // mechanical (only the look: the model already chose).
    const wobble = (Math.random() - 0.5) * SLICE_DEGREES * 0.6;
    const target = restingAngle(rewardIndex(model.spinReward)) + wobble;
    const rest = (((target - angle) % 360) + 360) % 360;
    setSpin({ from: angle, to: angle + EXTRA_TURNS * 360 + rest });
  }
  function tapCookieACB() {
    if (!canDraw) return;
    sound(playCrunch);
    const next = taps + 1;
    setTaps(next);
    if (next < COOKIE_TAPS) return;
    draw();
    land();
  }
  function scratchStartACB() {
    draw();
  }
  function scratchACB() {
    sound(playScratch);
  }
  function scratchDoneACB() {
    if (round === "running") land();
  }
  function actionACB() {
    if (round === "landed") {
      if (show === "wheel" && model.canSpin) resetRound(); // another spin is left
      else closeACB();
      return;
    }
    if (show === "wheel") spinACB();
  }

  // ----- Props for the views ----------------------------------------------------
  const game = model.dailyGame;
  // Every prize of today, oldest first (the mystery tile's last: an
  // approximation, the order of a spin and the tile isn't saved).
  const all = rewards.map(function fromWheelCB(reward) {
    return { reward, source: "Spin" };
  });
  if (mysteryReward) all.push({ reward: mysteryReward, source: "Mystery tile" });
  // Only the LATEST price prize can still be waiting for a card, and only the
  // latest shield/curse can still be waiting for a wrong guess.
  function lastOfType(types) {
    let found = null;
    all.forEach(function rememberCB(entry) {
      if (types.includes(entry.reward.type)) found = entry;
    });
    return found;
  }
  const latestPrice = lastOfType(["price"]);
  const latestEffect = lastOfType(["shield", "curse"]);
  function toResultCB(entry) {
    const reward = entry.reward;
    let note = reward.text;
    if (reward.type === "price" && (entry !== latestPrice || !game.cardDiscount)) note = "Used on a card.";
    if (reward.type === "shield" || reward.type === "curse") {
      if (entry !== latestEffect) note = "Replaced by a later bonus.";
      else if (spinPenaltyChange(game.guesses, game.guessEffect)) note = "Used on a wrong guess.";
    }
    return { source: entry.source, title: reward.title, note, mood: moodOf(reward) };
  }
  const extra = model.spinsAllowed > 1 ? " · " + STREAK_FOR_EXTRA_SPIN + "-day streak bonus" : "";
  const spinsText = (model.spinsLeft === 1 ? "1 spin left" : model.spinsLeft + " spins left") + extra;
  const landed = round === "landed";
  const mysteryKind = model.mysteryTile ? model.mysteryTile.kind : "scratch";

  let view = null;
  if (show === "wheel") {
    view = (
      <DailyBonusView
        kicker={model.canSpin || landed ? spinsText : "No spins left today"}
        title="Pizza wheel"
        soundOn={soundOn}
        game={
          <PizzaWheelView
            slices={SPIN_REWARDS.map(toSliceCB)}
            angle={angle}
            pointerTilt={pointerTilt}
            activeIndex={sliceUnderPointer(angle)}
            spinning={Boolean(spin)}
            landed={landed}
            justLanded={justLanded}
            canSpin={canDraw}
            onSpin={spinACB}
          />
        }
        result={landed ? toPrize(latest) : null}
        shake={landed && justLanded && latest && moodOf(latest) === "hurt"}
        actionText={landed ? (model.canSpin ? "Spin again (" + model.spinsLeft + " left)" : "Back to the game") : spin ? "Spinning" : "Spin"}
        actionDisabled={!landed && (Boolean(spin) || !model.canSpin)}
        oddsText={ODDS_TEXT}
        rows={SPIN_REWARDS.map(toRowCB)}
        onAction={actionACB}
        onToggleSound={toggleSoundACB}
        onClose={closeACB}
      />
    );
  }
  if (show === "mystery") {
    let mysteryGame = (
      <ScratchCardView
        key={cardKey}
        prize={round === "idle" ? null : toPrize(latest)}
        canScratch={canDraw}
        done={landed}
        onStart={scratchStartACB}
        onScratch={scratchACB}
        onDone={scratchDoneACB}
      />
    );
    if (mysteryKind === "cookie") {
      mysteryGame = (
        <FortuneCookieView
          taps={taps}
          tapsNeeded={COOKIE_TAPS}
          cracked={landed}
          fortune={landed ? toPrize(latest) : null}
          canTap={canDraw}
          onTap={tapCookieACB}
        />
      );
    }
    view = (
      <DailyBonusView
        kicker={"That card hid " + MYSTERY_NAME[mysteryKind]}
        title="Mystery tile!"
        soundOn={soundOn}
        game={mysteryGame}
        result={landed ? toPrize(latest) : null}
        shake={landed && justLanded && latest && moodOf(latest) === "hurt"}
        actionText={landed ? "Back to the game" : ""}
        actionDisabled={false}
        oddsText={ODDS_TEXT}
        rows={SPIN_REWARDS.map(toRowCB)}
        onAction={actionACB}
        onToggleSound={toggleSoundACB}
        onClose={closeACB}
      />
    );
  }

  return (
    <>
      <DailyBonusBarView
        canSpin={model.canSpin}
        spinsText={spinsText}
        mysteryWaiting={mysteryWaiting}
        mysteryText={"It hid " + MYSTERY_NAME[mysteryKind] + "."}
        results={all.map(toResultCB)}
        onOpenWheel={openWheelACB}
        onOpenMystery={openMysteryACB}
      />
      {view}
    </>
  );
});
