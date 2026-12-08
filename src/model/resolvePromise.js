// resolvePromise.js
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
// -----------------------------------------------------------------------------
export function resolvePromise(prms, promiseState) {
  promiseState.promise = prms;
  promiseState.data = null;
  promiseState.error = null;

  if (!prms) return; // nothing to wait for

  // ACB = "asynchronous callback": called later, when the promise settles.
  function saveDataACB(result) {
    if (promiseState.promise === prms) promiseState.data = result;
  }
  function saveErrorACB(err) {
    if (promiseState.promise === prms) promiseState.error = err;
  }

  prms.then(saveDataACB).catch(saveErrorACB);
}
