// tests/settings.test.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Checks the settings of this browser (sound, developer menu) with a fake
// localStorage: old saved values are read into the model, and a change in the
// model is saved. Also checks that login and logout are requests in the model.
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { observable, reaction } from "mobx";
import { model, modelActions } from "../src/model/FoodiniModel.js";
import { connectSettings } from "../src/services/settingsPersistence.js";

// A new model connected to a fake browser. saved = what localStorage holds,
// search = the part of the address after the page, e.g. "?dev".
function openApp(saved, search = "", isDevServer = false) {
  globalThis.window = {
    location: { search },
    localStorage: {
      getItem: (key) => (key in saved ? saved[key] : null),
      setItem: (key, value) => {
        saved[key] = value;
      },
      removeItem: (key) => {
        delete saved[key];
      },
    },
  };
  const m = observable(model, modelActions);
  connectSettings(m, reaction, isDevServer);
  return m;
}

test("sound is on for a new player, and turning it off is remembered", () => {
  const saved = {};
  const m = openApp(saved);
  assert.equal(m.soundOn, true);
  m.setSoundOn(false);
  assert.equal(saved.foodiniSound, "off");
  assert.equal(openApp(saved).soundOn, false); // the next visit
  m.setSoundOn(true);
  assert.equal(saved.foodiniSound, "on");
});

test("the developer menu is off, until the page is opened with ?dev", () => {
  const saved = {};
  assert.equal(openApp(saved).devMenuOn, false);
  assert.equal(openApp(saved, "?dev").devMenuOn, true);
  const m = openApp(saved); // the next visit, without ?dev
  assert.equal(m.devMenuOn, true);
  m.setDevMenuOn(false);
  assert.equal(openApp(saved).devMenuOn, false);
});

test("the developer menu is always on with npm run dev, without saving it", () => {
  const saved = {};
  assert.equal(openApp(saved, "", true).devMenuOn, true);
  assert.deepEqual(saved, {});
});

test("login and logout are requests, and every click counts", () => {
  const m = observable(model, modelActions);
  const seen = [];
  reaction(
    () => m.loginRequest,
    (request) => seen.push(request.type),
  );
  m.setLoginError("Login failed");
  m.requestLogin();
  assert.equal(m.loginError, "");
  m.requestLogin();
  m.requestLogout();
  assert.deepEqual(seen, ["login", "login", "logout"]);
});
