// resolvePromiseModel.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// The course's promise-state helper (same idea as in the Dinner Planner lab).
//
// A "promise state" is a little object that remembers ONE promise and what
// happened to it:
//     { promise, data, error }
// The views look at it to decide what to show:
//     no promise         -> "no data"
//     promise, no data   -> loading image
//     data               -> the real content
//     error              -> the error message
//
// RACE CONDITION CHECK: if the user starts a new request before the old one
// finished, the old one may come back LAST and overwrite the newer result.
// We prevent that by only saving the result if promiseState.promise is still
// the promise that produced it (promiseState.promise === prms).
//
// MobX ACTIONS: the app runs with enforceActions on (main.jsx), so the model's
// state may only change inside an action. The callbacks below run LATER (when
// the network answers), outside any model method, so we wrap them in
// action() ourselves.
// -----------------------------------------------------------------------------
import { action } from "mobx";

export function resolvePromise(prms, promiseState) {
  promiseState.promise = prms;
  promiseState.data = null;
  promiseState.error = null;

  if (!prms) return; // nothing to wait for

  // ACB = "asynchronous callback": called later, when the promise settles.
  const saveDataACB = action(function saveDataACB(result) {
    if (promiseState.promise === prms) promiseState.data = result;
  });
  const saveErrorACB = action(function saveErrorACB(err) {
    if (promiseState.promise !== prms) return;
    promiseState.error = err;
    if (!err.forPlayer) console.error(err); // the player sees a plain text, so keep the real one here
  });

  prms.then(saveDataACB).catch(saveErrorACB);
}
