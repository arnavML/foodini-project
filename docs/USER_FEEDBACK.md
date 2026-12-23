# User feedback and improvements

What people told us about Foodini, and what we changed because of it. The parts are kept apart, because they are not the same kind of evidence:

1. **Prototype phase:** what users ran into in the early versions.
2. **Formative phase:** what users ran into in the later versions.
3. **Mid-review feedback:** what two peer groups and our TA wrote.
4. **Our own testing and ideas:** not user feedback.

More pictures of every version are in [`DEVELOPMENT.md`](DEVELOPMENT.md).

## Who tried the app

Parts 1 and 2 come from our group's own feedback document. Two people each played the app in a longer session. We didn't write down the exact dates, so the table shows the period.

| Phase | Who | When | How long | What they did |
|---|---|---|---|---|
| Prototype | A friend of Radoa's: Cristel | Between the proposal (25 Nov) and the mid review (9 Dec): 30th Nov | 40 minutes | Tested the early prototype. Played the whole daily game and tried the other features of that time: free play, the stats and the leaderboard. Ran into the search and the blurred photo, among other things (1.2 and 1.3) |
| Formative | A friend of Arnav's: Maxym | Between the mid review (9 Dec) and the final hand-in (23 Dec): 19th Dec | 45 minutes | Tested the working app. Played the whole daily game and tried the other features of that version. The drink challenge was missed (2.2) |

We also got shorter, informal feedback. These are not test sessions:
- **Friends:** a few friends tried the app for about 5 minutes each and told us what they thought. They also mentioned the search and the blurred photo (1.2 and 1.3), just like the first tester. Nobody took notes at the time, so we wrote those two points down from memory on 22 Dec.
- **Our TA and two peer groups:** their written comments from the mid review are in part 3.

## 1. Prototype phase

### 1.1 Guessing by accident
- **What happened:** users clicked a name in the suggestion list while they were just exploring, and that counted as a guess. A wrong guess costs $10. One of the peer groups reported the same problem.
- **What we changed:** clicking a name only fills in the guess box. The guess counts when you press Guess. "Give up" also asks "Score $0?" first, so one misclick can't end the game.

![Guessing: typing a word, version by version](development/04-guess-word.png)

### 1.2 Finding a dish by a keyword
- **What happened:** to users, the search only seemed to show names that start with what they typed, so a keyword from the middle of a name didn't work.
- **What we found:** the search did look inside the names, but it needed two letters and showed only the first six matches from A to Z. So many matches stayed hidden.
- **What we changed:** the list opens after one letter, shows every match and can be scrolled. Typing "curry" finds "Chicken Curry".

![Guessing: after one letter, version by version](development/03-guess-letter.png)

### 1.3 The blurred photo didn't help
- **What happened:** the photo was so blurred that users couldn't recognise anything. It is also the most expensive clue ($30), so it felt useless.
- **What we changed:** the blur went from 8px to 3px. You now see shapes, not only colours, so the clue is worth its price.

![The photo clue before and after](development/26-photo-blur.png)

### 1.4 Running out of money
- **What happened:** it was not clear that you couldn't pay for a card, and running out of money felt sudden. One of the peer groups also said that the message only showed on hover, which phones don't have.
- **What we changed:** a card you can't pay for says "Not enough money" and its price is crossed out. What a wrong guess costs is shown under the guess box.

![Cards you can't pay for, version by version](development/06-too-expensive.png)

## 2. Formative phase

### 2.1 Comparing the prices of the cards
- **What happened:** the prices are spread over the board in no order. A user chose a card and only then noticed a cheaper one.
- **What we changed:** the whole card is coloured by its price, in five steps from green (cheap) to red (expensive), so you can compare the cards without reading every price.

![The face-down cards, version by version](development/02-cards.png)

### 2.2 The drink challenge was missed
- **What happened:** a user never found the drink challenge. The only way in was the small "Unlock" pizza in the corner, and it didn't look like something to press.
- **What we changed:** the daily board now has a banner above the guess box that says what to do and what you get for it. You can ignore it and play the dish right away, if you don't want a chance at an advantage from the wheel.

![Finding the drink game, before and after](development/25-drink-banner.png)

## 3. Mid-review feedback

Written feedback from two peer-review groups and our TA (11–15 Dec 2026). Points 1–13 were changed in one commit (`docs/PROMPT_LOG.md`, entry 5).

| # | From | What they said | How serious? | What we changed |
|---|---|---|---|---|
| 1 | Peer group A | Not clear that giving up scores $0 even with money left | med | The give-up confirmation now asks "Score $0?", the result says "you gave up, so it's $0", and "How to play" says it (`guessBoxView`, `resultView`, `howToPlayView`) |
| 2 | Peer group A | The navbar says "FREE" and "TOP" but the pages say "Free play" and "Leaderboard" | low | Tabs renamed to Daily / Free play / Stats / Leaderboard (`navbarView`) |
| 3 | Peer group A | You can know the dish but miss the exact recipe name | med | Guesses now ignore filler words ("easy", "homemade"…), word order, plurals and about one typo per 6 letters (`isCorrectGuess` in `dishNameModel.js`) |
| 4 | Peer group A | Average score only counts won games | low | The average now counts every game (a loss is $0) (`computeStats`) |
| 5 | Peer group A | The streak stays after losing today's game | high (bug) | A lost daily game now resets the streak to 0 (`computeStreak`) |
| 6 | Peer group A | Leaderboard scores aren't validated | med | `firestore.rules` only accepts whole-cent scores from $0 to $100, a lost game must score $0, and no extra fields |
| 7 | Peer group B | Clicking a suggestion submits it at once; a misclick costs $10 | high | A click only fills in the box; you press Guess to confirm (`guessBoxView`, `pickSuggestion` in the model) |
| 8 | Peer group B | "Not enough money" only shows on hover, which phones don't have | med | Tiles you can't afford show "Not enough money" and a crossed-out price (`cardGridView`) |
| 9 | Peer group B | "Exit" should say "Log out" | low | Renamed (`navbarView`) |
| 10 | Peer group B | `isWonCB` / `isWrongCB` / `isReadyCB` and the clipboard code are written twice | low (code) | Exported once from `gameLogicModel.js`; one `useCopyToClipboard` helper |
| 11 | TA | Use MobX actions / a state manager | high (grading) | `enforceActions` is on and every state change is a model action (`modelActions`), checked by `tests/modelActions.test.js` |
| 12 | TA | Persistence should come from the model | high (grading) | The model no longer calls Firestore. Reactions in `firebasePersistence.js` save the data and post the daily score |
| 13 | TA | Show a third-party component | med | Clicking a bar in the Recharts chart now shows that day's dish (the chart's own click event) |
| 14 | TA | Get user feedback; the app looks simple, needs more features | high | New features were added on 21–22 Dec (daily pizza spin, mystery tile, live leaderboard, drink challenge with a second API; `docs/PROMPT_LOG.md`, entries 6–11). The feedback from users is in parts 1 and 2 |

## 4. Our own testing and ideas

This is **not user feedback**: we made the app, so we know how it works.

### Problems we found while playing

Found by us on 21–22 Dec. The entry (a number or a letter) points to `docs/PROMPT_LOG.md`.

| Date | Problem | What we changed | Entry |
|---|---|---|---|
| 21 Dec | The bonus pop-up scrolled sideways on a computer | It no longer scrolls sideways | C |
| 21 Dec | After winning a free card, any card you clicked was free, which felt flat | A card lottery picks one card and shows which one | C |
| 21 Dec | The wheel pop-up needed scrolling, and its list of today's prizes wasn't needed | It fits in one panel and the list is gone | F |
| 21 Dec | Too hard: the dish names were far too specific, and the clues didn't help with them | Everyday names count as right answers, well-known dishes are picked first, "Dish type" is more useful, and there is a new letter clue | 9 |
| 21 Dec | The dish list was messy | All 893 priced dishes were checked: 837 got an everyday name, 56 were dropped | 9 |
| 22 Dec | You had to type two letters before you saw any names, and only a few were shown | Names from the first letter, in a list you can scroll | G |
| 22 Dec | The letter clue gave away too much | It only tells the first letter and the number of words | G |

### Ideas we added

The TA asked for more features (point 14). What to build was our own choice:
- **The daily pizza wheel.** One of us proposed it, chose 6 good prizes and made the first version with AI. It now has 12 slices: 7 help, 4 hurt and 1 is blank. It has sound with a mute button, and vibration on phones.
- **More to do every day:** the drink challenge that unlocks the wheel, a free extra spin after a streak of three days, and a scratch card or fortune cookie hidden behind one of the cards.
- **Friends:** a live leaderboard with a podium, invitation links, and friends who see each other's scores.
- **Following your progress:** a calendar of four weeks and your best streak on the stats page, and your streak, your rank today and the time until the next dish on the result page.
- **Playing on more than one device:** the game is saved and synced, and a new day starts at midnight.

![The pizza wheel, version by version](development/08-wheel.png)

### Ideas we tried and removed

Four separate mini-games, a dark casino wheel, clues from Wikipedia, and country flags with a distance hint. They didn't fit the game.

## How we run a test (30 minutes)
1. Find someone in our target group (likes food and short daily puzzles) who hasn't seen the app. Say: "We are testing the app, not you. Please think out loud. I won't help."
2. Give them the tasks one at a time and watch silently: play today's dish, unlock and spin the pizza, find your place on the leaderboard, play a free dish of your choice.
3. Write down where they hesitate, misclick or get confused, and what they say.
4. Afterwards, ask: *What was the goal? What was confusing? Which clue helped most, and least? Would you play again tomorrow? What would you change?*
5. Don't defend the design. Write the notes the same day, then list what we changed because of them.
