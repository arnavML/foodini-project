// loadErrorModel.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// What the player reads when loading fails.
// The browser's and Firebase's own messages ("Failed to fetch") mean nothing to
// a player, so they get one plain text instead. Errors that we wrote FOR the
// player are made with playerError and are shown as they are.
// -----------------------------------------------------------------------------
const PLAIN_TEXT = "We couldn't load this. Check your internet connection, then try again.";

// An error whose text may be shown to the player (forPlayer marks it).
export function playerError(text) {
  const error = new Error(text);
  error.forPlayer = true;
  return error;
}

// The text to show for any error ("" = no error).
export function loadErrorText(error) {
  if (!error) return "";
  return error.forPlayer ? error.message : PLAIN_TEXT;
}
