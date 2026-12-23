# Foodini prompt log

What we asked the AI (Claude, by Anthropic) to change in Foodini. Our TA said that the major prompts are enough, so this page has the **16 major ones**, and the small ones [grouped by topic](#small-prompts-by-topic). Together they cover 90 requests and fixes that changed the code or the documentation. The last small edits to the documentation are not counted. Prompts that belong together are one entry, with "then" between them.

The short summary is in [`AI_DISCLOSURE.md`](AI_DISCLOSURE.md). An older, longer version, with every prompt on its own and the files it changed, is kept in our own repository and can be shown on request. It names Arnav as the one who asked, but that was a wrong assumption by the AI: the prompts came from all of us.

We worked on Foodini together: all three of us planned, prompted Claude and made the decisions. We used one shared Claude project, and all commits were made through Arnav's GitHub account. All three of us worked on every part of the project to some degree, and each of us did the most in one area: see [the project in three parts](../README.md#the-project-in-three-parts). In this log, "we" is the group.

**How to read an entry**
- **Request:** what we asked for, rewritten in clear wording. These are not word-for-word quotes. The original messages are kept in our Claude project and can be shown on request.
- **Whose choice:** what came from us, and what the AI decided itself.
- **Commits:** open one on GitHub to see which files changed. When we moved the project to this repository, we put all documentation in the last commit, so the earlier commits only have the code.

## Major prompts

### 1 · The first version (v1) (25 Nov)
- **Request:** Build the whole Foodini game from our group's proposal: a daily dish, ingredient and clue cards with prices, a limited budget, a penalty for wrong guesses, results you can share, free play, stats, and a leaderboard with friends. Use React and MobX, Spoonacular and Firebase.
- **Result:** The first app, with tests. It was never committed; its code became the start of version 2.
- **Whose choice:** **We:** the game and its rules, the $500 budget, and the APIs. **AI:** the file structure, the prices, the −$50 penalty, the libraries and all the code.
- **Commits:** none, it was made before this repository

### 2 · Rebuild and put it online (v2) (8 Dec)
- **Request:** Rebuild Foodini as a complete app in the cloud, put it on GitHub, deploy it with Cloudflare Pages and connect Firebase. Make the budget $100, because that is easier to relate to than $10 or $500.
- **Result:** This repository and the live site. The API key stays on the server. The other prices follow the new budget: a wrong guess costs $10.
- **Whose choice:** **We:** the rebuild, Cloudflare, Firebase and the $100 budget. **AI:** Tailwind, the proxy that hides the key, money counted in cents, the penalty and the clue prices.
- **Commits:** `91cf7b0`, `a74bc64`, the last commit

### 3 · The brutalist, Wordle-like style (8 Dec)
- **Request:** Make the app look better and the code easier to follow. Then: the design isn't working, give it a cleaner, more brutalist look inspired by Wordle, with blocky shapes.
- **Result:** Square tiles, thick borders, a money meter of 10 blocks and tabs in the navbar. Fewer and simpler views.
- **Whose choice:** **We:** the style. **AI:** the colours, the money meter and the layout.
- **Commits:** `8ea3762`, `d74edb8`

### 4 · Our own dish database (8 Dec)
- **Request:** Collect new dishes a little every day within the API limit, store them, and pick the daily dish from the stored ones without repeating any. Playing must never use the API: all API points go to growing the database. Then: use several API keys, price more dishes a day, and collect other dish types than main courses.
- **Result:** The first visit of the day collects and prices new dishes. The daily dish and free play only read from Firestore.
- **Whose choice:** **We:** the idea, the rule that playing uses no API, several keys, and more dish types. **AI:** how a dish goes from found to priced, the search order, and trying again when a run fails.
- **Commits:** `ad1b4ed`, `761ffae`, `006e34e`, `d63ffe6`, `bf0f40a`, `81396af`, `7a1718a`, `152fcae`

### 5 · The mid-review feedback (15 Dec)
- **Request:** Here is the feedback from our TA and two peer groups. Make a to-do list from it and build it.
- **Result:** State changes only in MobX actions, saving runs in reactions outside the model, a clickable chart, checked leaderboard scores, fixes for the streak and the average, guesses that allow small typos, and a suggestion click that no longer guesses by itself. See [`USER_FEEDBACK.md`](USER_FEEDBACK.md).
- **Whose choice:** **TA and peers:** the points. **We:** to build them. **AI:** the to-do list and how each point is solved.
- **Commits:** `41880b9`, `69c7adf`

### 6 · The daily spin wheel (21 Dec)
- **Request:** One of us made a spin-the-wheel feature. Review it, fix it and clean it up. Then: add bad slices and make it look scarier. Then: 10 to 15 slices, and a design that doesn't look like generic AI design.
- **Result:** Three bugs fixed. A dark casino look was built and dropped again. The wheel has 12 slices in Foodini's own style, and some of them hurt you.
- **Whose choice:** **We:** the feature, the first wheel and its prizes, the fixes, the bad slices, more slices, and dropping the casino look. **AI:** which slices, the code and the drawing.
- **Commits:** `c9dd787`, `0346fde`, `9dca2ad`, `00a2320`

### 7 · A pizza wheel and a hidden mystery tile (21 Dec)
- **Request:** Build all four bonus games from the brainstorm (pizza wheel, cloches, fortune cookie, scratch card), with sound and vibration. Then: not four separate games. Hide the scratch card and the cookie behind the cards, and make the wheel a real pizza.
- **Result:** One pizza wheel, and one mystery tile a day that opens a scratch card or a fortune cookie. The cloches and the tabs are gone.
- **Whose choice:** **We:** which ideas to use, and going back to one wheel with a hidden tile. **AI:** the brainstorm, how the games work, the drawings and the sounds.
- **Commits:** `4e59b4e`, `9bb4957`

### 8 · Streak pizza, live leaderboard and new stats (21 Dec)
- **Request:** Move the wheel to a pizza in the corner that shows the streak and a countdown. Explain the prizes behind a "?". Improve the leaderboard, stats, friends and the look, and rename the files as the course asks.
- **Result:** The corner pizza, a prize guide, a leaderboard that updates live, invitation links, more on the stats and result pages, and the file names ending in Model, View, Presenter, Service or Persistence.
- **Whose choice:** **We:** what to improve and the streak pizza (from suggested options). **AI:** the designs, the live listeners and the new parts of the pages.
- **Commits:** `1af7919`, `2c1be2b`

### 9 · Easier dishes (21 Dec)
- **Request:** The game is too hard: the dishes are too specific and the clues don't help. Then: go through every dish and clean up the list.
- **Result:** Everyday names count as right answers ("chicken curry"), well-known dishes are picked first, and there is a new letter clue. Claude went through 893 dishes: 837 got a short name and 56 were dropped.
- **Whose choice:** **We:** making it easier, and checking every dish. **AI:** the rules for the names, every short name, and which dishes to drop.
- **Commits:** `2fc20be`, `6c71a8d`, `ee10344`

### 10 · A second API: three tries that were removed (22 Dec)
- **Request:** Add a second API and check the app against the grading matrix. Then: not Wikipedia, use another one. Then: not countries, post the results to Discord. Later: remove everything about Discord.
- **Result:** A Wikipedia clue, country flags with distance hints, and Discord messages were each built and removed. What stayed from this work is the live sync between devices and no repeated answers.
- **Whose choice:** **We:** adding a second API, and removing each of the three. **AI:** suggesting them and how they were built.
- **Commits:** `e832c6b`, `440778d`, `5c700f8`, `61be451`, `2a784f0`, the last commit

### 11 · The drink challenge (22 Dec)
- **Request:** Unlock the free spin with a challenge: the same game, but you guess a drink, and the score doesn't count. Then: add more drinks.
- **Result:** The second API that stayed, TheCocktailDB. One of 97 drinks every day; if you guess it, the wheel is unlocked.
- **Whose choice:** **We:** the challenge and its rules. **AI:** the API, the list of drinks, the clues, and one try a day.
- **Commits:** `7159cfa`, `8a67251`

### 12 · Loading runs in MobX reactions (22 Dec)
- **Request:** Move the last loading steps out of the model and into MobX reactions.
- **Result:** A new file, `loadingService.js`. The model no longer imports any service.
- **Whose choice:** **AI:** suggested it, and how it is built. **We:** to do it.
- **Commits:** `08e0567`

### 13 · Cards coloured by price (22 Dec)
- **Request:** Colour the prices with a gradient. Then: colour the whole card, make the steps clearer, and give no hint about the ingredient. Then: remove the price bar over the board, and use a pen and paper emoji.
- **Result:** Five colours from green (cheap) to red (expensive) on the whole card, and 📝 on every hidden ingredient.
- **Whose choice:** **We:** the colours on the whole card (picked from mockups), no bar, and the emoji. **AI:** the five steps and the exact colours.
- **Commits:** `4bb6d3a`, `cf44826`, `dbecca9`, `6675808`

### 14 · Friends see each other (22 Dec)
- **Request:** When you add a friend, they should see you too.
- **Result:** Adding or removing a friend counts for both players, live.
- **Whose choice:** **We:** found the problem and what should happen. **AI:** how it is stored.
- **Commits:** `ba09b9f`

### 15 · Simpler code (23 Dec)
- **Request:** Go through all the code, find what is too advanced or hard to explain, and make it simple. Then show how the app developed, in pictures.
- **Result:** Big files split by subject, simpler code for the wheel, scratch card, sounds and dish database, and [`DEVELOPMENT.md`](DEVELOPMENT.md).
- **Whose choice:** **We:** code we can explain, and the document. **AI:** which code was too hard, and how it is split.
- **Commits:** `7f7cb73`, `482fd43`

### 16 · Free play is one random dish (23 Dec)
- **Request:** Test free play and make sure it works. Then: no choices, just one button for a random dish. Then: when a game is still going on, put "Resume" first and call the other button "New random dish".
- **Result:** The cuisine and diet filters are gone. You press one button and get a dish you haven't played.
- **Whose choice:** **We:** one button without filters, and resume first. **AI:** the fixes found while testing, and that dishes come back when you have played them all.
- **Commits:** `c9bd4af`, `377024d`, `a141a34`

## Small prompts, by topic

| | Topic | Prompts | What we asked for | Result | Whose choice | Commits |
|---|---|---|---|---|---|---|
| A | **Setup and API use** | 3 | Fill in the API settings and Firebase, and don't spend API points every time somebody plays (25 Nov). | Names and dishes are stored and used again, and requests wait in a queue. | **We:** fetch once and store it. **AI:** how. | none, before this repository |
| B | **The wheel: drawing and animation** | 10 | Make it spin well. Only the wheel should turn, not its shadow. A near miss, then back to the middle. A bigger, hand-made pizza, a pizza server that lifts out the slice, and pauses that build up. | The spin, the pizza and the pizza server as they are now, in ten small steps. | **We:** each step. **AI:** the drawings and the timing. | `d8baa2b`, `9dca2ad`, `0a56e5f`, `e12935d`, `20dbf2b`, `053a533`, `ec592b3`, `4ba8532`, `658e7d3` |
| C | **Price prizes and effects** | 2 | Fix the sideways scroll, let a lottery pick the card that gets the prize, and let several effects work at once. | A light runs over the cards and stamps one. Shields and curses wait in a queue. | **We:** the lottery and several effects. **AI:** the look and the queue. | `473314d`, `2d467c1` |
| D | **Scratch card and fortune cookie** | 4 | Better looks and sounds, real cracks, and a cookie that looks like a real one, from a photo. | A foil ticket, and a cookie traced from our photo in the app's style. | **We:** the photo, the style and the pick from the mockups. **AI:** the drawings. | `3d7d6ce`, `3ab1cce`, `fc39a3f`, `b0a12be` |
| E | **Opening the mystery tile** | 3 | Animate the tile. Then make the code simpler. Then only a zoom. | The card turns, the pop-up opens and the cookie or ticket zooms in, with one CSS animation. | **We:** simple code, and only the zoom. **AI:** the timing. | `75a0376`, `bc36301`, `d041542` |
| F | **Streak pizza and wheel pop-up** | 3 | A pizza instead of the flame, a slice that shows the time until the reset, and a pop-up without scrolling. Then a fix: losing the drink also took away the extra spin of the streak. | Built like that. The streak's spin is now free, and the drink only unlocks the other one. | **We:** all three, and we found the problem with the spins. **AI:** the clock hand, the sizes and how the two spins work together. | `cf4c68b`, `45f7ecd`, the commit "Make the streak spin free of the drink" |
| G | **Guess box and clues** | 4 | Names from the first letter in a list you can scroll, a letter clue that tells less, and a less blurred photo. | Built like that. The blur went from 8px to 3px. | **We:** all of it. **AI:** the order of the names. | `7159cfa`, `08e0567`, `667dff7` |
| H | **The drink banner** | 3 | Make it clear that there is a drink game and what it gives you. A better text, without an amount. | A banner above the guess box. | **We:** the goal and what the text should say. **AI:** the banner and the wording. | `f8cbc31`, `de7e76e`, `1d3faf0` |
| I | **Five front-end fixes** | 1 | Fix the five problems the AI found when it checked the app. | Plain error messages with "Try again", loading texts, a shorter How to play, and better text on small phones and in the colours. | **AI:** found and solved them. **We:** to fix all five. | `1745420`, the last commit |
| J | **Developer menu** | 5 | A menu for testing: start over, add money, pick the next prize, open the bonus games, add a day, reset the drink. | The 🛠 menu, on with `?dev` in the address. | **We:** the menu, a day button and a drink button. **AI:** the other tools. | `9c45e4b`, `f11b2cc`, `7391ee3`, `e254942`, `55187ef` |
| K | **Bugs** | 3 | The drink didn't come back after a reset, and an open second tab saved the old one again. One bug was found by Claude while testing: dishes without ingredients. | All three are fixed. | **We:** found the drink bugs. **AI:** found the dish bug, and fixed all three. | `45bd0d7`, `ddaf646`, `27eee59` |
| L | **Documentation** | 9 | This log, more pictures in `DEVELOPMENT.md`, the `ai/` folder, a cleaner user feedback page, a check of the AI documentation, this shorter version of the log, removing the beginner's guide, making clear that we all worked with the AI, and a check that all code is commented well enough. | The pages in `docs/` and `ai/`, and clearer comments in the code. While writing them, Claude also found and fixed a bug: two open copies of the app kept saving over each other. | **We:** which pages, and what goes in. **AI:** the texts, and the saving bug. | `507bc4c`, the last commit |
| M | **Separation of concerns** | 1 | Fix the four points our TA found: a button drawn in a presenter, sound and developer settings saved outside the model, login called straight from presenters, and a second component in a view file. | The button and the avatar are their own views. The settings and the login requests are in the model, and reactions save or carry them out. | **TA:** the four points. **We:** to fix them. **AI:** how, and one more second component that it found in the pizza drawing. | the commit "Fix the separation of concerns problems our TA found" |
