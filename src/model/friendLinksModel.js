// friendLinksModel.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Friendship works BOTH ways, but a player may only write their own data in
// Firestore. So each player publishes their own decisions in their profile:
//     friendLinks: { <other uid>: { friend: true/false, at: <time in ms> } }
// Everyone reads the decisions the others made about them, and the NEWEST one
// counts for both: adding someone adds you on their side too, and so does
// removing.
// -----------------------------------------------------------------------------

// My new decision about someone. It must be newer than the last one we know,
// also when the other player's clock is ahead of mine.
export function newFriendLink(friend, oldLink, now = Date.now()) {
  return { friend, at: Math.max(now, oldLink ? oldLink.at + 1 : 0) };
}

// Every decision of mine. A friend added before friendLinks existed has none
// yet, so they get the oldest possible one.
export function allFriendLinks(friends, links) {
  const all = {};
  function addOldFriendCB(friend) {
    all[friend.uid] = { friend: true, at: 0 };
  }
  friends.forEach(addOldFriendCB);
  function copyLinkCB(uid) {
    all[uid] = { friend: links[uid].friend, at: links[uid].at };
  }
  Object.keys(links).forEach(copyLinkCB);
  return all;
}

// profiles = the players who decided something about me:
//   [{ uid, name, photoURL, friendLinks }]
// Returns my friends and links after taking over every decision that is newer
// than mine, or null when nothing changes.
export function applyFriendLinks(myUid, friends, links, profiles) {
  const mine = allFriendLinks(friends, links);
  let newFriends = friends;
  let newLinks = links;
  function applyProfileCB(profile) {
    const theirs = (profile.friendLinks || {})[myUid];
    if (!theirs || !Number.isSafeInteger(theirs.at) || profile.uid === myUid) return;
    if (mine[profile.uid] && mine[profile.uid].at >= theirs.at) return; // mine is as new, or newer
    function otherUidCB(friend) {
      return friend.uid !== profile.uid;
    }
    newFriends = newFriends.filter(otherUidCB);
    if (theirs.friend) newFriends = [...newFriends, { uid: profile.uid, name: profile.name, photoURL: profile.photoURL || null }];
    newLinks = { ...newLinks, [profile.uid]: { friend: Boolean(theirs.friend), at: theirs.at } };
  }
  profiles.forEach(applyProfileCB);
  return newLinks === links ? null : { friends: newFriends, friendLinks: newLinks };
}
