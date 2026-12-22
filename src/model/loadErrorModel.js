// loadErrorModel.js
// -----------------------------------------------------------------------------
// What the player reads when loading fails.
// The browser's and Firebase's own messages ("Failed to fetch") mean nothing to
// a player, so they get one plain text instead. Errors that we wrote FOR the
// player are made with playerError and are shown as they are.
// -----------------------------------------------------------------------------
const PLAIN_TEXT = "We couldn't load this. Check your internet connection, then try again.";

// canRetry: false when trying again would give the same answer (no dish fits the filters).
export function playerError(text, canRetry = true) {
  const error = new Error(text);
  error.forPlayer = true;
  error.canRetry = canRetry;
  return error;
}

// The text to show for any error, and if a "Try again" button makes sense.
export function loadErrorTexts(error) {
  if (!error) return { text: "", canRetry: false };
  if (error.forPlayer) return { text: error.message, canRetry: error.canRetry };
  return { text: PLAIN_TEXT, canRetry: true };
}
