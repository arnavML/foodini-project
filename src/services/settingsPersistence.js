// settingsPersistence.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// PERSISTENCE of the settings that belong to this BROWSER, not to the account:
// is the sound on, and is the developer menu on. They are kept in localStorage.
//
// It works like firebasePersistence.js: the saved values go into the model once,
// at the start, and after that a REACTION saves every change of the model.
// -----------------------------------------------------------------------------
import { setSoundOn } from "./soundService.js";

// The names under which the browser remembers the settings.
const SOUND_KEY = "foodiniSound"; // "on" or "off"
const DEV_KEY = "foodiniDevMode"; // "1", or not there

// Called ONCE from main.jsx. watchFunction is MobX's reaction(check, effect).
// isDevServer: true when running with  npm run dev  (the developer menu is then always on)
export function connectSettings(model, watchFunction, isDevServer) {
  const storage = window.localStorage;

  // ----- Read the saved settings into the model -------------------------------
  // Opening the page once with ?dev in the address turns the developer menu on.
  if (new URLSearchParams(window.location.search).has("dev")) storage.setItem(DEV_KEY, "1");
  model.setDevMenuOn(isDevServer || storage.getItem(DEV_KEY) === "1");
  model.setSoundOn(storage.getItem(SOUND_KEY) !== "off"); // on, until the player turns it off
  setSoundOn(model.soundOn);

  // ----- Save them when they change -------------------------------------------
  function soundCB() {
    return model.soundOn;
  }
  function saveSoundACB(on) {
    storage.setItem(SOUND_KEY, on ? "on" : "off");
    setSoundOn(on); // the sound effects follow the model
  }
  watchFunction(soundCB, saveSoundACB);

  function devMenuCB() {
    return model.devMenuOn;
  }
  function saveDevMenuACB(on) {
    if (on) storage.setItem(DEV_KEY, "1");
    else storage.removeItem(DEV_KEY);
  }
  watchFunction(devMenuCB, saveDevMenuACB);
}
