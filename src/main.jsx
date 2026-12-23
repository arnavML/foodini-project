// main.jsx
// Main contributors: Arnav, Radoa Ahmed and Jima Khadrou
// -----------------------------------------------------------------------------
// The STARTING POINT of the app (index.html loads this file).
// It wires the parts together:
//   1. make the model reactive (MobX observable)
//   2. connect it to Firebase (login + saving)
//   3. connect it to the APIs (loading)
//   4. connect it to this browser's settings (sound, developer menu)
//   5. start today's game when a new day begins
//   6. show the React app on the page
// -----------------------------------------------------------------------------
import { createRoot } from "react-dom/client";
import { configure, observable, reaction } from "mobx";
import { model, modelActions } from "./model/FoodiniModel.js";
import { connectToFirebase } from "./services/firebasePersistence.js";
import { connectLoading } from "./services/loadingService.js";
import { connectSettings } from "./services/settingsPersistence.js";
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

// 3. Loading: the dishes, the drink, the leaderboard... (also reactions, see loadingService.js).
connectLoading(reactiveModel, reaction);

// 4. The settings of this browser (also reactions, see settingsPersistence.js).
connectSettings(reactiveModel, reaction, import.meta.env.DEV);

// 5. A new day: at midnight, and when the player comes back to an old tab.
function midnightACB() {
  reactiveModel.checkNewDay(false);
  waitForMidnight();
}
// (One second after midnight, so the date has surely changed when we check it.)
function waitForMidnight() {
  setTimeout(midnightACB, msUntilTomorrow(new Date()) + 1000);
}
// (Timers can stand still while a tab is hidden or the phone sleeps, so we also
// check when the tab is shown again.)
function tabShownACB() {
  if (document.visibilityState === "visible") reactiveModel.checkNewDay(true);
}
waitForMidnight();
document.addEventListener("visibilitychange", tabShownACB);

// 6. Show the app.
createRoot(document.getElementById("root")).render(<ReactRoot model={reactiveModel} />);

// Handy for debugging: type  myModel  in the browser console.
window.myModel = reactiveModel;
