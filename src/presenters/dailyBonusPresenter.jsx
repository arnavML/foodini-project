// dailyBonusPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the daily bonus on the daily board. Two ways to win (or lose)
// a prize from SPIN_REWARDS in gameRulesModel.js:
//   the pizza wheel  - once a day (twice with a 3-day streak), from the
//                      pizza button in the corner of the board, next to the
//                      money (DailyPizzaView, which also shows the streak)
//   the mystery tile - one ordinary-looking card hides a bonus; flip it and
//                      it opens as a scratch card (ScratchCardView) or a
//                      fortune cookie (FortuneCookieView)
// The MODEL draws and saves the prize (model.spinDailyWheel / model.openMystery)
// the moment the player commits (spin / first scratch / last tap); the shows
// only differ in how they reveal it. This presenter keeps the UI state of the
// show (open or not, the wheel's angle, taps...), plays sounds through
// soundService.js, and renders DailyPizzaView + DailyBonusView (with the
// prize guide, PrizeGuideView, behind its ? button).
// -----------------------------------------------------------------------------
import { useState, useEffect, useRef } from "react";
import { observer } from "mobx-react-lite";
import { DailyPizzaView } from "../views/dailyPizzaView.jsx";
import { PrizeGuideView } from "../views/prizeGuideView.jsx";
import { DailyBonusView } from "../views/dailyBonusView.jsx";
import { PizzaWheelView, slicingMs } from "../views/pizzaWheelView.jsx";
import { FortuneCookieView } from "../views/fortuneCookieView.jsx";
import { ScratchCardView } from "../views/scratchCardView.jsx";
import { SPIN_REWARDS, STREAK_FOR_EXTRA_SPIN } from "../model/gameRulesModel.js";
import { msUntilTomorrow } from "../model/dateModel.js";
import {
  playTick,
  playSlice,
  playLiftSlice,
  playScratch,
  playFoilReveal,
  playCookieTap,
  playCookieBreak,
  playWin,
  playLose,
  playBlank,
} from "../services/soundService.js";

// ----- The pizza wheel's motion -----------------------------------------------
// Like a real prize wheel: a pull back, a fast spin that loses speed, and at
// the end the pointer leans on the next cut, almost slips over it... and the
// wheel stops. A short pause, then the bent pointer springs straight and pops
// the pizza back until the pointer is in the middle of the prize slice.
// The prize is already chosen by the model; this is only the show.
const SLICE_DEGREES = 360 / SPIN_REWARDS.length;
const SPIN_MS = 6000; // the spin until it stops
const HOLD_MS = 280; // the pause on the near miss ...
const POP_MS = 900; // ... then the pop back to the middle of the slice
const POP_OVERSHOOT = 1.5; // how far past the middle it swings before settling (easeOutBack)
const PRE_LIFT_MS = 1000; // a second to see the prize under the server ...
const DIP_MS = 260; // ... which dips a little under the slice ...
const DIP = 0.12;
const LIFT_MS = 1100; // ... and lifts it out
const WIND_UP_MS = 350; // first it pulls back a little ...
const WIND_UP_DEGREES = 14;
const EXTRA_TURNS = 6; // ... then turns this many full rounds before it stops
// The pointer (the pizza server): every cut has a peg on the crust. A peg
// that reaches the server's tip pushes it aside, up to MAX_BEND degrees, then
// slips under it and the next slice is under the pointer. A spring brings the
// cutter back (it wobbles after every peg at speed).
// PEG_TO_SERVER = (radius of the peg circle) / (length of the server), from
// pizzaWheelView.jsx: pegs at 90/202 = 0.446 of the wheel's width, the server
// (pivot to blade edge) 0.21 * 51.4/64 = 0.169.
const MAX_BEND = 34;
const PEG_TO_SERVER = 0.446 / 0.169;
const RADIANS = Math.PI / 180;
// How far past the top a peg gets (pushing the server) before it slips.
const SLIP_DEGREES = Math.asin(Math.sin(MAX_BEND * RADIANS) / PEG_TO_SERVER) / RADIANS;
const SPRING = 900; // stiffness
const DAMPING = 16;
const SLICE_SOUND_GAP_MS = 240; // = CUT_STAGGER_S in pizzaWheelView.jsx
const COOKIE_TAPS = 5; // knocks that break the fortune cookie
const COOKIE_SLIP_MS = 650; // the halves fall apart, then the slip comes out
const MYSTERY_DELAY_MS = 700; // let the flipped card be seen before its show opens
const SOUND_KEY = "foodiniSound";

// Where on the pizza (0-360, clockwise from its own top) the pointer is.
// It goes DOWN while the pizza turns clockwise.
function pointerSpot(angle) {
  return ((-angle % 360) + 360) % 360;
}
// While the pizza turns forward, a slice ends when its peg slips under the
// cutter (SLIP_DEGREES after the drawn cut reaches the pointer).
function sliceUnderPointer(angle) {
  return Math.floor(pointerSpot(angle) / SLICE_DEGREES) % SPIN_REWARDS.length;
}
// Once it pops back (or stands still), the slice the server points at as drawn.
function sliceShown(angle) {
  return Math.floor(pointerSpot(angle + SLIP_DEGREES) / SLICE_DEGREES) % SPIN_REWARDS.length;
}
// How far the next cut is from the pointer (it reaches the pointer at 0).
function nextCutDistance(angle) {
  return pointerSpot(angle) % SLICE_DEGREES;
}
// The wheel angle where the pointer stops on slice "index", "gap" degrees
// before that slice's next cut: the near miss.
function stopAngle(index, gap) {
  return 360 - (index * SLICE_DEGREES + gap);
}
// The wheel angle where the pointer (as drawn) points at the middle of slice
// "index": where the pop back ends, and where the wheel is when the pop-up
// opens again after a spin. (The pizza is drawn SLIP_DEGREES further on, see
// the PizzaWheelView angle below.)
function restingAngle(index) {
  return 360 - ((index + 0.5) * SLICE_DEGREES + SLIP_DEGREES);
}
function rewardIndex(reward) {
  function sameIdCB(r) {
    return r.id === reward.id;
  }
  return SPIN_REWARDS.findIndex(sameIdCB);
}
// Fast at first, then a long, slow crawl (a real wheel losing speed).
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}
// Quick, swings a little past the end, then settles on it.
function easeOutBack(t) {
  const c = POP_OVERSHOOT;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}
const TOTAL_MS = SPIN_MS + HOLD_MS + POP_MS + PRE_LIFT_MS + LIFT_MS;
// How far the prize slice is lifted out (0 to 1) at this moment of the spin.
// After the pop back it rests a second on the prize; at the end of that wait
// the server dips a little (getting under the slice), then a quick pull with
// a small bounce.
function liftAt(elapsed) {
  const waited = elapsed - SPIN_MS - HOLD_MS - POP_MS;
  if (waited < PRE_LIFT_MS - DIP_MS) return 0;
  if (waited < PRE_LIFT_MS) return -DIP * Math.sin(((waited - PRE_LIFT_MS + DIP_MS) / DIP_MS) * (Math.PI / 2));
  const t = (waited - PRE_LIFT_MS) / LIFT_MS;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
}
// spin = { from, to (the near miss), settled (the middle of the slice) }
function angleAt(spin, elapsed) {
  if (elapsed < WIND_UP_MS) return spin.from - WIND_UP_DEGREES * Math.sin((elapsed / WIND_UP_MS) * (Math.PI / 2));
  const start = spin.from - WIND_UP_DEGREES;
  if (elapsed < SPIN_MS) {
    const t = (elapsed - WIND_UP_MS) / (SPIN_MS - WIND_UP_MS);
    return start + (spin.to - start) * easeOutCubic(t);
  }
  if (elapsed < SPIN_MS + HOLD_MS) return spin.to; // will it slip over? ...
  const t = Math.min(1, (elapsed - SPIN_MS - HOLD_MS) / POP_MS); // ... no: pop!
  return spin.to + (spin.settled - spin.to) * easeOutBack(t);
}
// How much the peg of the next cut bends the server at this wheel angle
// (negative = pushed along with the turn). The peg slips when the next cut's
// distance reaches 0, so it touches the server SLIP_DEGREES before that.
function bendFor(pastTop) {
  if (pastTop <= 0) return 0;
  return -Math.asin(Math.min(1, PEG_TO_SERVER * Math.sin(Math.min(pastTop, SLIP_DEGREES) * RADIANS))) / RADIANS;
}
function pegBend(angle) {
  return bendFor(SLIP_DEGREES - nextCutDistance(angle)); // > 0: the peg is pushing
}
// While the pizza pops back, only the peg that started the prize slice (the
// one the server was leaning on) can still push it.
function pegBendBack(angle, index) {
  const intoSlice = pointerSpot(angle) - index * SLICE_DEGREES;
  if (intoSlice < 0 || intoSlice > SLIP_DEGREES) return 0;
  return bendFor(SLIP_DEGREES - intoSlice);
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
// The prize guide: money prizes share one tile (same effect, different
// amounts); every other prize gets its own. Good ones first, then bad luck,
// then the blank.
function guideGroup(id, title, mood, moneyText) {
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
  const tiles = money.length ? [{ id: id + "-money", labels: money.map(toLabelCB), text: moneyText, mood }] : [];
  return { id, title, mood, prizes: tiles.concat(rewards.filter(notMoneyCB).map(toTileCB)) };
}
const GUIDE_GROUPS = [
  guideGroup("help", "Good for you", "help", "Money added to today's budget."),
  guideGroup("hurt", "Bad luck", "hurt", "Money taken from today's budget."),
  guideGroup("blank", "Nothing", "blank", ""),
];
const GUIDE_INTRO =
  "Every spin, scratch card and cookie lands on one of these. Win " + STREAK_FOR_EXTRA_SPIN + " days in a row to bake the whole pizza for 2 spins a day.";
// "5h 12m" / "12m" until the next day starts.
function countdownText(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? hours + "h " + (minutes % 60) + "m" : minutes + "m";
}
function toPrize(reward) {
  return reward ? { title: reward.title, text: reward.text, mood: moodOf(reward) } : null;
}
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
  const [popping, setPopping] = useState(false); // the spin is over, the pizza pops back
  const [lift, setLift] = useState(0); // the prize slice lifted out, 0 to 1
  const [slicing, setSlicing] = useState(false); // the pizza is being sliced (when the wheel opens)
  // fortune cookie
  const [taps, setTaps] = useState(0);
  // scratch card (a new key = a fresh card with new foil)
  const [cardKey, setCardKey] = useState(0);
  const [justLanded, setJustLanded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false); // the prize guide (the ? button)
  // The clock, for "new pizza in 5h 12m": ticks every 30 seconds.
  const [now, setNow] = useState(Date.now);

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

  // The pizza wheel's animation: a new angle every screen frame. The pointer
  // is a small spring: a cut pushes it aside, and when the cut slips past it
  // snaps back with a tick. The cleanup stops it if the pop-up closes mid-spin.
  useEffect(
    function runSpinACB() {
      if (!spin) return undefined;
      let frame = 0;
      let startTime = null;
      let lastTime = null;
      let lastAngle = spin.from;
      let bend = 0; // the pointer's angle
      let bendSpeed = 0;
      let lastLift = 0;
      function frameACB(now) {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const seconds = lastTime === null ? 0 : Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const next = angleAt(spin, elapsed);
        const forward = elapsed < SPIN_MS;
        if (forward && sliceUnderPointer(next) !== sliceUnderPointer(lastAngle)) sound(playTick);
        if (!forward) setPopping(true);
        // spring back towards straight, but never less bent than the cut forces it
        bendSpeed += (-SPRING * bend - DAMPING * bendSpeed) * seconds;
        bend += bendSpeed * seconds;
        const forced = forward ? pegBend(next) : pegBendBack(next, spin.index);
        if (bend > forced) {
          bend = forced;
          bendSpeed = Math.min(0, bendSpeed);
        }
        setAngle(next);
        const nextLift = liftAt(elapsed);
        if (nextLift > 0 && lastLift <= 0) sound(playLiftSlice);
        lastLift = nextLift;
        setLift(nextLift);
        setPointerTilt(bend);
        lastAngle = next;
        if (elapsed < TOTAL_MS) {
          frame = window.requestAnimationFrame(frameACB);
          return;
        }
        setAngle(spin.settled);
        setPointerTilt(0);
        setLift(1);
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
  // The slicing animation: a sound for every cut, then the wheel can spin.
  useEffect(
    function sliceACB() {
      if (!slicing) return undefined;
      const cuts = SPIN_REWARDS.length / 2;
      const timers = [];
      for (let k = 0; k < cuts; k++) {
        timers.push(
          window.setTimeout(function cutSoundACB() {
            sound(playSlice);
          }, k * SLICE_SOUND_GAP_MS + 60),
        );
      }
      timers.push(
        window.setTimeout(function slicedACB() {
          setSlicing(false);
        }, slicingMs(SPIN_REWARDS.length)),
      );
      return function cancelACB() {
        timers.forEach(window.clearTimeout);
      };
    },
    [slicing],
  );
  // Flipping the mystery tile opens its show, once the card has turned over.
  // Tell the game page when the pop-up opens or closes (the board's card
  // lottery waits until it is closed).
  function reportOpenACB() {
    if (props.onOpenChange) props.onOpenChange(show !== null);
  }
  useEffect(reportOpenACB, [show]);

  const mysteryWaiting = model.mysteryWaiting;
  const showNow = useRef(show); // the timer below reads the CURRENT show, not the one from when it started
  showNow.current = show;
  useEffect(
    function openMysteryLaterACB() {
      if (!mysteryWaiting) return undefined;
      const timer = window.setTimeout(function openMysteryACB() {
        if (showNow.current !== null) return; // something else is open
        resetRound(); // a fresh scratch card / cookie
        setShow("mystery");
      }, MYSTERY_DELAY_MS);
      return function cancelACB() {
        window.clearTimeout(timer);
      };
    },
    [mysteryWaiting, model.devMysteryOpens], // (devMysteryOpens: the developer menu's "open it now")
  );

  useEffect(function tickClockACB() {
    const timer = window.setInterval(function tickACB() {
      setNow(Date.now());
    }, 30000);
    return function stopClockACB() {
      window.clearInterval(timer);
    };
  }, []);

  const rewards = model.spinRewards;
  const mysteryReward = model.mysteryReward;

  // ----- Event handlers ---------------------------------------------------------
  function resetRound() {
    setLift(0);
    setRound("idle");
    setJustLanded(false);
    setTaps(0);
    setCardKey(cardKey + 1);
  }
  function openWheelACB() {
    resetRound();
    setGuideOpen(false);
    setShow("wheel");
    if (model.canSpin) setSlicing(true); // a fresh pizza: slice it first
  }
  function openMysteryACB() {
    resetRound();
    setGuideOpen(false);
    setShow("mystery");
  }
  function closeACB() {
    if (spin) {
      // closed mid-spin: jump to the end
      setAngle(spin.settled);
      setPointerTilt(0);
      setLift(1);
    }
    setSpin(null);
    setSlicing(false);
    setGuideOpen(false);
    setShow(null);
  }
  function toggleGuideACB() {
    setGuideOpen(!guideOpen);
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
    if (slicing || !draw()) return;
    // Stop on the result just before its next cut (a near miss), with the gap
    // a little different every time (only the look: the model already chose).
    const gap = SLIP_DEGREES * (0.15 + Math.random() * 0.35);
    const index = rewardIndex(model.spinReward);
    const rest = (((stopAngle(index, gap) - angle) % 360) + 360) % 360;
    const to = angle + EXTRA_TURNS * 360 + rest;
    // the pop back turns the pizza the other way, to the middle of the slice
    const settled = to - (stopAngle(index, gap) - restingAngle(index));
    setPopping(false);
    setLift(0);
    setSpin({ from: angle, to, settled, index });
  }
  function tapCookieACB() {
    if (!canDraw || taps >= COOKIE_TAPS) return;
    const next = taps + 1;
    setTaps(next);
    if (next < COOKIE_TAPS) {
      sound(function knockACB() {
        playCookieTap((next - 1) / (COOKIE_TAPS - 2));
      });
      return;
    }
    sound(playCookieBreak);
    draw(); // the model draws the prize now; it shows once the halves are apart
    window.setTimeout(land, COOKIE_SLIP_MS);
  }
  function scratchStartACB() {
    draw();
  }
  function scratchACB(speed) {
    sound(function scrapeACB() {
      playScratch(speed);
    });
  }
  function scratchDoneACB() {
    if (round !== "running") return;
    sound(playFoilReveal);
    land();
  }
  function actionACB() {
    if (round === "landed") {
      if (show === "wheel" && model.canSpin) resetRound(); // another spin is left
      else closeACB();
      return;
    }
    if (show === "wheel" && !model.canSpin) closeACB(); // nothing to spin: "Back to the game"
    else if (show === "wheel") spinACB();
  }

  // ----- Props for the views ----------------------------------------------------
  const game = model.dailyGame;
  // Every prize of today, oldest first (the mystery tile's last: an
  // approximation, the order of a spin and the tile isn't saved).
  const all = rewards.map(function fromWheelCB(reward) {
    return { reward, source: "Spin" };
  });
  if (mysteryReward) all.push({ reward: mysteryReward, source: "Mystery tile" });
  // Which prizes are still waiting and which were used. Several can be active
  // at once: each price prize is on its own card until it is flipped, and
  // shields/curses queue up for the next wrong guesses. Matched by kind,
  // oldest first: the oldest ones are the first to be used.
  const leftOnBoard = {}; // percent -> price prizes still on a card
  model.priceBonusList.forEach(function countCB(bonus) {
    leftOnBoard[bonus.percent] = (leftOnBoard[bonus.percent] || 0) + 1;
  });
  const priceSeen = {}; // percent -> price prizes of that kind met so far (newest first)
  const effectUsed = {}; // "shield"/"curse" -> how many were used
  model.guessEffectList.forEach(function countCB(effect) {
    if (effect.used) effectUsed[effect.kind] = (effectUsed[effect.kind] || 0) + 1;
  });
  const effectSeen = {};
  function noteFor(entry) {
    const reward = entry.reward;
    if (reward.type === "price") {
      // walking newest first: the newest of a kind are the ones still on the board
      priceSeen[reward.percent] = (priceSeen[reward.percent] || 0) + 1;
      return priceSeen[reward.percent] <= (leftOnBoard[reward.percent] || 0) ? reward.text : "Used on a card.";
    }
    if (reward.type === "shield" || reward.type === "curse") {
      effectSeen[reward.type] = (effectSeen[reward.type] || 0) + 1; // oldest first
      return effectSeen[reward.type] <= (effectUsed[reward.type] || 0) ? "Used on a wrong guess." : reward.text;
    }
    return reward.text;
  }
  const notes = [];
  for (let i = all.length - 1; i >= 0; i--) if (all[i].reward.type === "price") notes[i] = noteFor(all[i]);
  for (let i = 0; i < all.length; i++) if (all[i].reward.type !== "price") notes[i] = noteFor(all[i]);
  function toResultCB(entry, index) {
    const reward = entry.reward;
    return { source: entry.source, title: reward.title, note: notes[index], mood: moodOf(reward) };
  }
  const extra = model.spinsAllowed > 1 ? " · " + STREAK_FOR_EXTRA_SPIN + "-day streak bonus" : "";
  const spinsText = (model.spinsLeft === 1 ? "1 spin left" : model.spinsLeft + " spins left") + extra;
  const landed = round === "landed";
  // The streak up to yesterday (a win today is already in model.streak).
  function wonTodayCB(entry) {
    return entry.mode === "daily" && entry.dateKey === model.today && entry.won;
  }
  const wonToday = model.history.some(wonTodayCB);
  const baked = Math.min(model.streak - (wonToday ? 1 : 0), STREAK_FOR_EXTRA_SPIN);
  const dayDone = Math.min(1, Math.max(0, 1 - msUntilTomorrow(new Date(now)) / 86400000));
  let pizzaHelp = "Pizza wheel: " + (model.canSpin ? spinsText : "next pizza in " + countdownText(msUntilTomorrow(new Date(now)))) + ". ";
  pizzaHelp +=
    baked >= STREAK_FOR_EXTRA_SPIN
      ? "Your streak baked the whole pizza: 2 spins a day."
      : "Streak " + baked + "/" + STREAK_FOR_EXTRA_SPIN + ": win " + STREAK_FOR_EXTRA_SPIN + " days in a row for a 2nd spin.";
  pizzaHelp += " Today's slice fills up like a clock until the next pizza at midnight.";
  const nextText = countdownText(msUntilTomorrow(new Date(now)));
  const today = all.map(toResultCB);
  const guide = guideOpen ? <PrizeGuideView intro={GUIDE_INTRO} groups={GUIDE_GROUPS} onBack={toggleGuideACB} /> : null;
  const mysteryKind = model.mysteryTile ? model.mysteryTile.kind : "scratch";

  // The slice to light up: the one under the server while it spins, the prize
  // once the spin has stopped (also while it pops back), else the one shown.
  let wheelIndex = sliceShown(angle);
  if (spin) wheelIndex = popping && model.spinReward ? rewardIndex(model.spinReward) : sliceUnderPointer(angle);
  let view = null;
  if (show === "wheel") {
    view = (
      <DailyBonusView
        kicker={model.canSpin ? spinsText : "Next pizza in " + nextText}
        title="Pizza wheel"
        soundOn={soundOn}
        game={
          <PizzaWheelView
            slices={SPIN_REWARDS.map(toSliceCB)}
            angle={angle + SLIP_DEGREES /* drawn so that a peg slips exactly when the slice changes */}
            pointerTilt={pointerTilt}
            activeIndex={wheelIndex}
            spinning={Boolean(spin)}
            landed={landed}
            justLanded={justLanded}
            canSpin={canDraw && !slicing}
            slicing={slicing}
            lift={lift}
            onSpin={spinACB}
          />
        }
        result={landed ? toPrize(latest) : null}
        shake={landed && justLanded && latest && moodOf(latest) === "hurt"}
        actionText={
          landed || !model.canSpin
            ? model.canSpin
              ? "Spin again (" + model.spinsLeft + " left)"
              : "Back to the game"
            : spin
              ? "Spinning"
              : slicing
                ? "Slicing…"
                : "Spin"
        }
        actionDisabled={!landed && model.canSpin && (Boolean(spin) || slicing)}
        guide={guide}
        today={today}
        onAction={actionACB}
        onToggleGuide={toggleGuideACB}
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
        serial={game ? game.dateKey.replace(/-/g, "").slice(2) : ""}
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
        guide={guide}
        today={today}
        onAction={actionACB}
        onToggleGuide={toggleGuideACB}
        onToggleSound={toggleSoundACB}
        onClose={closeACB}
      />
    );
  }

  return (
    <>
      <DailyPizzaView
        spinsLeft={model.canSpin ? model.spinsLeft : 0}
        slices={STREAK_FOR_EXTRA_SPIN}
        baked={baked}
        dayDone={dayDone}
        wonToday={wonToday}
        nextText={nextText}
        helpText={pizzaHelp}
        mysteryWaiting={mysteryWaiting}
        onOpenWheel={openWheelACB}
        onOpenMystery={openMysteryACB}
      />
      {view}
    </>
  );
});
