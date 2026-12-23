// tests/friendLinks.test.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Checks the rules of friendLinksModel.js: the newest decision counts for both.
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { newFriendLink, allFriendLinks, applyFriendLinks } from "../src/model/friendLinksModel.js";

const anna = { uid: "anna", name: "Anna", photoURL: null };

test("a new decision is always newer than the last one", () => {
  assert.deepEqual(newFriendLink(true, undefined, 50), { friend: true, at: 50 });
  assert.deepEqual(newFriendLink(false, { friend: true, at: 80 }, 50), { friend: false, at: 81 }, "her clock is ahead");
});

test("friends from before this existed are published too", () => {
  const links = allFriendLinks([anna], {});
  assert.deepEqual(links, { anna: { friend: true, at: 0 } });
  const profile = { uid: "bo", name: "Bo", friendLinks: links };
  assert.deepEqual(applyFriendLinks("anna", [], {}, [profile]).friends, [{ uid: "bo", name: "Bo", photoURL: null }]);
});

test("nothing changes for the same, an older, a missing or a broken decision", () => {
  const links = { anna: { friend: true, at: 10 } };
  const said = (value) => [{ ...anna, friendLinks: { me: value } }];
  assert.equal(applyFriendLinks("me", [anna], links, said({ friend: true, at: 10 })), null);
  assert.equal(applyFriendLinks("me", [anna], links, said({ friend: false, at: 9 })), null);
  assert.equal(applyFriendLinks("me", [anna], links, said(undefined)), null);
  assert.equal(applyFriendLinks("me", [anna], links, said({ friend: false, at: "99" })), null);
  assert.equal(applyFriendLinks("me", [anna], links, [anna]), null);
});
