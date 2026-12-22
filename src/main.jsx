// main.jsx
// -----------------------------------------------------------------------------
// The STARTING POINT of the app (index.html loads this file).
// It wires the three MVP parts together:
//   1. make the model reactive (MobX observable)
//   2. connect it to Firebase (login + saving)
//   3. set up the side effects (reactions)
//   4. show the React app on the page
// -----------------------------------------------------------------------------
import { createRoot } from "react-dom/client";
import { configure, observable, reaction } from "mobx";
import { model, modelActions } from "./model/FoodiniModel.js";
import { connectToFirebase } from "./services/firebasePersistence.js";
import { msUntilTomorrow } from "./model/dateModel.js";
import { ReactRoot } from "./presenters/ReactRootPresenter.jsx";

// The model's state may ONLY change inside MobX actions (the model methods
// listed in modelActions). If any code changes it another way, MobX prints a
// warning in the console. This keeps every state change in one place.
configure({ enforceActions: "observed" });

// 1. The reactive model. From now on, ALWAYS use reactiveModel.
//    modelActions marks the methods that change the state as MobX actions.
const reactiveModel = observable(model, modelActions);

// 2. Login + saving to Firestore (persistence runs in reactions, see firebasePersistence.js).
connectToFirebase(reactiveModel, reaction);

// 3. Side effects. reaction(check, effect) runs "effect" when "check" changes.
//    (Guess-box suggestions need no side effect: they are computed from a name
//     list loaded once, see model.guessSuggestions. That saves API points.)
//    Leaderboard: reload when the scope, the day, the friends list or the
//       login state changes.
function leaderboardInputsCB() {
  return [reactiveModel.leaderboardScope, reactiveModel.today, reactiveModel.friends.length, reactiveModel.ready];
}
function leaderboardACB() {
  if (reactiveModel.ready) reactiveModel.leaderboardEffect();
}
reaction(leaderboardInputsCB, leaderboardACB);

//    Wikipedia: another dish on the board -> get the page about it.
function dishIdCB() {
  return reactiveModel.currentDish ? reactiveModel.currentDish.id : null;
}
function articleACB() {
  reactiveModel.articleEffect();
}
reaction(dishIdCB, articleACB);

//    A new day: at midnight, and when the player comes back to an old tab.
function midnightACB() {
  reactiveModel.checkNewDay(false);
  waitForMidnight();
}
function waitForMidnight() {
  setTimeout(midnightACB, msUntilTomorrow(new Date()) + 1000);
}
function tabShownACB() {
  if (document.visibilityState === "visible") reactiveModel.checkNewDay(true);
}
waitForMidnight();
document.addEventListener("visibilitychange", tabShownACB);

// 4. Show the app.
createRoot(document.getElementById("root")).render(<ReactRoot model={reactiveModel} />);

// Handy for debugging: type  myModel  in the browser console.
window.myModel = reactiveModel;
