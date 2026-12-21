// dailyBonusPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the daily bonus. Once a day (twice with a 3-day streak), on
// the daily board, the player may draw a bonus: something that helps, hurts
// or does nothing (SPIN_REWARDS in gameRules.js). They choose HOW to draw it:
//   pizza wheel (PizzaWheelView)   - spin, the pointer ticks past the slices
//   three cloches (ClochesView)    - lift one, then see what you missed
//   fortune cookie (FortuneCookieView) - tap to crack it open
//   scratch card (ScratchCardView) - scratch the foil off
// The MODEL draws and saves the result (model.spinDailyWheel) the moment the
// player commits (spin / lift / crack / first scratch); the games only differ
// in the show. This presenter keeps the UI state of the show (which game,
// the wheel's angle, which cloche, taps...), plays sounds through
// soundService.js, and renders DailyBonusBarView + DailyBonusView.
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { DailyBonusBarView } from "../views/dailyBonusBarView.jsx";
import { DailyBonusView } from "../views/dailyBonusView.jsx";
import { PizzaWheelView } from "../views/pizzaWheelView.jsx";
import { ClochesView } from "../views/clochesView.jsx";
import { FortuneCookieView } from "../views/fortuneCookieView.jsx";
import { ScratchCardView } from "../views/scratchCardView.jsx";
import { SPIN_REWARDS, BONUS_GAMES, STREAK_FOR_EXTRA_SPIN } from "../model/gameRules.js";
import { spinPenaltyChange } from "../model/gameLogic.js";
import { playTick, playLift, playCrunch, playScratch, playWin, playLose, playBlank } from "../services/soundService.js";

// ----- The pizza wheel's motion -----------------------------------------------
const SLICE_DEGREES = 360 / SPIN_REWARDS.length;
const SPIN_MS = 5200; // the whole spin
const WIND_UP_MS = 350; // first it pulls back a little ...
const WIND_UP_DEGREES = 14;
const EXTRA_TURNS = 6; // ... then turns this many full rounds before it stops
const MAX_POINTER_KICK = 28; // degrees the pointer flicks when a cut hits it
const COOKIE_TAPS = 3;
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
// "count" other rewards, picked at random, for the cloches you didn't lift.
function randomOtherRewards(reward, count) {
  const others = SPIN_REWARDS.filter(function notMineCB(r) {
    return r.id !== reward.id;
  });
  const start = Math.floor(Math.random() * others.length);
  const picked = [];
  for (let k = 0; k < count; k++) picked.push(others[(start + k * 5) % others.length]); // 5: spread them out
  return picked;
}

export const DailyBonus = observer(function DailyBonusRender(props) {
  const model = props.model;
  const [open, setOpen] = useState(false);
  const [gameId, setGameId] = useState(BONUS_GAMES[0].id);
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
  // cloches
  const [plates, setPlates] = useState([null, null, null]);
  const [picked, setPicked] = useState(null);
  const [clocheStage, setClocheStage] = useState("choose");
  // fortune cookie
  const [taps, setTaps] = useState(0);
  // scratch card (a new key = a fresh card with new foil)
  const [cardKey, setCardKey] = useState(0);
  const [justLanded, setJustLanded] = useState(false);

  function sound(play) {
    if (soundOn) play();
  }
  // The end of every show: the result appears, with a matching sound.
  function land() {
    const reward = model.spinReward;
    setRound("landed");
    setJustLanded(true);
    const mood = reward ? moodOf(reward) : "blank";
    if (mood === "help") sound(playWin);
    if (mood === "hurt") sound(playLose);
    if (mood === "blank") sound(playBlank);
  }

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
  // Cloches: after yours lifts, the other two lift too.
  useEffect(
    function revealOthersACB() {
      if (clocheStage !== "lifted") return undefined;
      const timer = window.setTimeout(function liftOthersACB() {
        setClocheStage("all");
        land();
      }, 900);
      return function cancelACB() {
        window.clearTimeout(timer);
      };
    },
    [clocheStage],
  );

  const rewards = model.spinRewards;
  if (!model.canSpin && rewards.length === 0) return null; // game over without a draw

  // ----- Event handlers ---------------------------------------------------------
  function resetRound() {
    setRound("idle");
    setJustLanded(false);
    setPlates([null, null, null]);
    setPicked(null);
    setClocheStage("choose");
    setTaps(0);
    setCardKey(cardKey + 1);
  }
  function openACB() {
    resetRound();
    setOpen(true);
  }
  function closeACB() {
    if (spin) setAngle(spin.to); // closed mid-spin: jump to the end
    setSpin(null);
    setPointerTilt(0);
    setOpen(false);
  }
  function pickGameACB(id) {
    if (round === "running") return;
    setGameId(id);
    resetRound();
  }
  function toggleSoundACB() {
    window.localStorage.setItem(SOUND_KEY, soundOn ? "off" : "on");
    setSoundOn(!soundOn);
  }
  // Draws the bonus in the model. False if no draw was left.
  function draw() {
    if (!model.canSpin || round !== "idle") return false;
    model.spinDailyWheel();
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
  function pickClocheACB(index) {
    if (!draw()) return;
    const mine = model.spinReward;
    const others = randomOtherRewards(mine, 2);
    const shown = [0, 1, 2].map(function plateCB(i) {
      return toPrize(i === index ? mine : others.pop());
    });
    setPlates(shown);
    setPicked(index);
    setClocheStage("lifted");
    sound(playLift);
  }
  function tapCookieACB() {
    if (round !== "idle" || !model.canSpin) return;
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
      if (model.canSpin) resetRound(); // another draw is left
      else closeACB();
      return;
    }
    if (gameId === "wheel") spinACB();
  }

  // ----- Props for the views ----------------------------------------------------
  const game = model.dailyGame;
  // Only the LATEST price reward can still be waiting for a card.
  let latestPrice = null;
  rewards.forEach(function rememberPriceCB(r) {
    if (r.type === "price") latestPrice = r;
  });
  function toResultCB(reward) {
    let note = reward.text;
    if (reward.type === "price" && (reward !== latestPrice || !game.cardDiscount)) note = "Used on a card.";
    if ((reward.type === "shield" || reward.type === "curse") && spinPenaltyChange(game.guesses, game.guessEffect)) {
      note = "Used on a wrong guess.";
    }
    return { title: reward.title, note, mood: moodOf(reward) };
  }
  const extra = model.spinsAllowed > 1 ? " · " + STREAK_FOR_EXTRA_SPIN + "-day streak bonus" : "";
  const drawsText = (model.spinsLeft === 1 ? "1 draw left" : model.spinsLeft + " draws left") + extra;
  const landed = round === "landed";
  const latest = model.spinReward;

  let gameView = null;
  if (gameId === "wheel") {
    gameView = (
      <PizzaWheelView
        slices={SPIN_REWARDS.map(toSliceCB)}
        angle={angle}
        pointerTilt={pointerTilt}
        activeIndex={sliceUnderPointer(angle)}
        spinning={Boolean(spin)}
        landed={landed}
        justLanded={justLanded}
        canSpin={model.canSpin && round === "idle"}
        onSpin={spinACB}
      />
    );
  }
  if (gameId === "cloches") {
    gameView = <ClochesView plates={plates} picked={picked} stage={clocheStage} canPick={model.canSpin && round === "idle"} onPick={pickClocheACB} />;
  }
  if (gameId === "cookie") {
    gameView = (
      <FortuneCookieView
        taps={taps}
        tapsNeeded={COOKIE_TAPS}
        cracked={landed}
        fortune={landed ? toPrize(latest) : null}
        canTap={model.canSpin && round === "idle"}
        onTap={tapCookieACB}
      />
    );
  }
  if (gameId === "scratch") {
    gameView = (
      <ScratchCardView
        key={cardKey}
        prize={round === "idle" ? null : toPrize(latest)}
        canScratch={model.canSpin && round === "idle"}
        done={landed}
        onStart={scratchStartACB}
        onScratch={scratchACB}
        onDone={scratchDoneACB}
      />
    );
  }

  let actionText = "";
  if (landed) actionText = model.canSpin ? "Draw again (" + model.spinsLeft + " left)" : "Back to the game";
  else if (gameId === "wheel") actionText = spin ? "Spinning" : "Spin";

  return (
    <>
      <DailyBonusBarView canDraw={model.canSpin} drawsText={drawsText} results={rewards.map(toResultCB)} onOpen={openACB} />
      {open && (
        <DailyBonusView
          games={BONUS_GAMES}
          gameId={gameId}
          gamesLocked={round === "running"}
          drawsText={model.canSpin || landed ? drawsText : "No draws left today"}
          soundOn={soundOn}
          game={gameView}
          result={landed ? toPrize(latest) : null}
          shake={landed && justLanded && latest && moodOf(latest) === "hurt"}
          actionText={actionText}
          actionDisabled={!landed && (Boolean(spin) || !model.canSpin)}
          oddsText={ODDS_TEXT}
          rows={SPIN_REWARDS.map(toRowCB)}
          onPickGame={pickGameACB}
          onAction={actionACB}
          onToggleSound={toggleSoundACB}
          onClose={closeACB}
        />
      )}
    </>
  );
});
