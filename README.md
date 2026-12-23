# 🍝 Foodini

**A daily food-guessing game.** Every day there is one hidden dish, the same for every player. You start with **$100**. Face-down cards hide the dish's ingredients and some clues, and each card costs money to flip. Guess the dish with as much money left as you can. A wrong guess costs **$10**. **Your score is the money you have left.**

**Who is it for?** People who like food and like short daily puzzles such as Wordle: students, friends and families who want something to compare over lunch. **What do they get?** A game of a few minutes a day, a streak and statistics to keep, a live leaderboard with friends, and a dish to learn about (or cook) every day.

DH2642 Interaction Programming and the Dynamic Web, KTH HT26.
Group: Radoa Ahmed, Jima Khadrou, Arnav.

- **Live app:** https://foodini-8vd.pages.dev
- Built with React 18, MobX, Tailwind CSS, Firebase (Auth + Firestore), Vite, and **two web APIs that bring data into the game**: Spoonacular (recipes, ingredients and prices, through our own server function on Cloudflare) and TheCocktailDB (the drink challenge, called from the browser).

---

## Features

| Screen | What you can do |
|---|---|
| **Login** | Sign in with Google. Your games are saved to your account. |
| **How to play** | A short pop-up on your first visit (and from the **?** button) with the rules and clue prices. |
| **Daily** (game board) | Flip priced cards: **ingredient cards** (priced from Spoonacular's real price breakdown: pricier ingredients cost more) and **clue cards** (origin, dish type, diet, cooking time, the first letter and number of words, blurred photo). Guess by typing (small typos and filler words like "easy" or "homemade" are forgiven) or by picking a suggestion (a scrollable list from the first letter), which fills the box so you can check it before pressing Guess. Giving up scores $0. Tiles you can't afford say "Not enough money". Progress is saved, so reloading can't reset the game. **Drink challenge:** guess today's drink to unlock a spin on the pizza wheel. It is the same game with a cocktail from TheCocktailDB: one try a day, the same drink for everyone, and its money doesn't count for your score. **Daily bonus:** the drink gives one spin on the pizza wheel, and a 3-day streak gives a free one every day, even if you lose or skip the drink. Also, one ordinary-looking card on the board is a **mystery tile**: flip it and it opens as a scratch card or a fortune cookie (same prizes as the wheel, with sound effects and phone vibration). 12 prizes: 7 help (+$5 to a +$25 jackpot, a free card, half price (these and double price hit one face-down card, picked by a card lottery that runs over the board), a shield that makes your next wrong guess free), 4 hurt (−$5, −$10, double price, a curse that doubles your next wrong guess) and 1 blank. The guess box shows what the next wrong guess costs. A money loss never leaves you below $1, and draws are saved, so reloading can't give extra draws. |
| **Result** | Your score, an emoji share row you can copy (`🥕🟦❌✅`), the dish's photo, a summary and a link to the recipe. |
| **Free play** | Practice with a random dish from our own dish database, as often as you like. Uses no API calls. Doesn't count toward your streak or the leaderboard. |
| **Stats** | Games played, win %, streak, average score (all games; a lost game counts as $0) and best score, a calendar of the last four weeks, a chart of daily scores (click a bar to see that day's dish), how many cards you needed, and your solved dishes. |
| **Leaderboard** | Today's top scores, for everyone or friends only. It updates live. Add friends with an invite link or friend code: you then see each other. |
| **On several devices** | Your games are saved to your account and synced live: a card you flip on your phone flips on your laptop too. |

## Setup (for developers)

You need [Node.js](https://nodejs.org) (LTS).

```bash
npm install
cp .env.example .env.local    # then paste the Spoonacular key into .env.local (gitignored)
npm run dev                   # http://localhost:8080
npm test                      # game-rule tests + proxy tests
npm run build                 # deployable version in dist/ (NOT minified, as the course requires)
```

**Developer menu (for testing):** open https://foodini-8vd.pages.dev/?dev, log in and click 🛠 in the bottom-right corner. You can start today's game over, add $50, skip the drink challenge, choose the next prize, open the bonus games and show the answer, so you don't have to wait a day to test again. It stays on in that browser until you click "Turn off developer mode", and it is on by default with `npm run dev`. It changes the game of the account you are logged in with, and "Clear my stats" deletes that account's game history. The leaderboard keeps the first score you posted today.

## Architecture (MVP + MobX)

- **Model** (`src/model/`): all state lives in one MobX observable, `FoodiniModel.js`. State only changes inside **MobX actions** (`enforceActions` is on in `main.jsx`); the game rules are pure functions in the `...LogicModel.js` files, one subject per file.
- **Persistence** runs as a **side effect of the model**: the model never calls Firestore. Reactions in `services/firebasePersistence.js` watch the model, save the fields that changed, and post a finished daily score to the leaderboard. The player's document is read with `onSnapshot`, so a change made in another tab or on another device shows up live.
- **Settings of this browser** (sound, developer menu) are in the model too. A reaction in `services/settingsPersistence.js` saves them in `localStorage`.
- **Loading** works the same way: the model imports no service. Reactions in `services/loadingService.js` watch the model and load the dishes, the drink, the leaderboard and friends.
- **Presenters** (`src/presenters/`) read the model and pass small props to **views** (`src/views/`), which only render.

### What each file does

| File | Purpose |
|---|---|
| `index.html` | The one HTML page; React fills `<div id="root">`. |
| `src/main.jsx` | Start-up: turns on MobX `enforceActions`, makes the model observable with its actions, connects saving and loading, sets up the new-day check, renders the app. |
| **Model** | |
| `src/model/FoodiniModel.js` | The application state (user, games, history, friends, promise states), its actions and computed values. |
| `src/model/gameRulesModel.js` | Every game number in one place: budget, wrong-guess penalty, card prices, API budget. |
| `src/model/gameProgressModel.js` | What one game remembers (flipped cards, guesses, prizes), and what a flip or a prize changes in it. |
| `src/model/devToolsModel.js` | The state and actions of the developer menu, apart from the real game. |
| `src/model/gameLogicModel.js` | The game rules as pure functions: cards and their prices, balance, status, share text, shared callbacks. |
| `src/model/dishNameModel.js` | Dish names as pure functions: a short everyday name, the suggestions, and checking a guess (typo-tolerant). |
| `src/model/pickDishModel.js` | Picks which dish comes next, for the daily dish and free play. |
| `src/model/bonusLogicModel.js` | The daily bonus as pure functions: picking a prize, the card lottery, the mystery tile, discounts. |
| `src/model/statsLogicModel.js` | Streak, stats and chart data as pure functions. |
| `src/model/formatModel.js` | Writes money, dates, countdowns and plurals as text. |
| `src/model/dishAnswersModel.js` | The hand-checked answer name of every dish, and the dishes we dropped. |
| `src/model/drinkListModel.js` | The well-known drinks of the drink challenge, chosen by hand. |
| `src/model/drinkLogicModel.js` | The drink challenge as pure functions: today's drink, its cards, checking a guess. |
| `src/model/resolvePromiseModel.js` | The course's promise-state helper with the race-condition check (its callbacks are MobX actions). |
| `src/model/loadErrorModel.js` | The plain texts the player reads when loading fails. |
| `src/model/friendLinksModel.js` | Who added or removed whom: the newest decision counts for both players. |
| `src/model/dateModel.js` | Date keys like `2026-12-15`, "yesterday", and a string hash for the same card order for everyone. |
| **Services** | |
| `src/services/firebaseService.js` | Starts Firebase once and shares `auth` and `db`. |
| `src/services/soundService.js` | Sound effects (Web Audio, no files) and phone vibration for the daily bonus. |
| `src/services/firebasePersistence.js` | Persistence: login/logout, keeping the model and the player's document in sync (live, both ways), and the reactions that save it and post daily scores. |
| `src/services/settingsPersistence.js` | Reads and saves the settings of this browser (sound, developer menu) with reactions. |
| `src/services/foodService.js` | Every Spoonacular call (through our proxy), rate-limited to 1 request per second. |
| `src/services/loadingService.js` | Loading: the MobX reactions that watch the model and request what it needs. |
| `src/services/drinkService.js` | TheCocktailDB: ingredients, glass and photo of today's drink. |
| `src/services/dishCacheService.js` | Our own dish database in Firestore and the daily job that grows it with our API points. |
| `src/services/dailyDishService.js` | Picks "today's dish", the same for everyone, and stores it in Firestore (transaction). |
| `src/services/leaderboardService.js` | Daily scores (live, with Firestore `onSnapshot`), public profiles and friend-code lookups in Firestore. |
| **Presenters** | |
| `src/presenters/ReactRootPresenter.jsx` | Top component: loading / login / the pages, and the hash router. |
| `src/presenters/loginPresenter.jsx` | Google sign-in for `LoginView`. |
| `src/presenters/navbarPresenter.jsx` | The top bar: highlights the open page, help and log out. |
| `src/presenters/gamePresenter.jsx` | The game board: flipping cards, guessing, giving up. |
| `src/presenters/loadingPresenter.jsx` | One promise state in, `SuspenseView` out (loading text, error text, "Try again"). |
| `src/presenters/useCardLotteryPresenter.js` | The card lottery as a hook: moves the light over the cards, step by step. |
| `src/presenters/dailyBonusPresenter.jsx` | The pizza button on the board, and which bonus pop-up is open. |
| `src/presenters/pizzaWheelPresenter.jsx` | The pizza wheel's show, phase by phase, with the spin calculated for every frame. |
| `src/presenters/mysteryTilePresenter.jsx` | The mystery tile's show: a scratch card or a fortune cookie. |
| `src/presenters/bonusPopupPresenter.jsx` | The frame around both shows: sound switch, prize guide, result. |
| `src/presenters/resultPresenter.jsx` | The result page and copying the share text. |
| `src/presenters/freePlayPresenter.jsx` | Starts a practice game with a random dish, or resumes one. |
| `src/presenters/statsPresenter.jsx` | Personal stats and charts; remembers which chart bar was clicked. |
| `src/presenters/leaderboardPresenter.jsx` | Today's leaderboard (everyone or friends) and the friends list. |
| `src/presenters/howToPlayPresenter.jsx` | The "How to play" pop-up. |
| `src/presenters/devMenuPresenter.jsx` | The developer menu for testing (on with `npm run dev` or by opening the site once with `?dev`). |
| `src/presenters/useCopyToClipboardPresenter.js` | Shared helper: copy a text, then show "Copied ✓". |
| **Views** | |
| `src/views/suspenseView.jsx` | Loading animation with a text / error with "Try again" / no data. |
| `src/views/loginView.jsx` | The welcome screen with the Google button. |
| `src/views/navbarView.jsx` | Tabs (Daily, Free play, Stats, Leaderboard), streak, help, Log out. |
| `src/views/gameBoardView.jsx` | Layout of the game page. |
| `src/views/statusView.jsx` | Money left, money bar and your guesses. |
| `src/views/guessBoxView.jsx` | Guess input, suggestions, Guess and Give up buttons. |
| `src/views/drinkBannerView.jsx` | The invitation on the daily board to play the drink game and win a spin. |
| `src/views/backToDishView.jsx` | The small "← Dish" button on the drink board. |
| `src/views/drinkResultView.jsx` | The end of the drink challenge: which drink it was and whether the spin is unlocked. |
| `src/views/cardGridView.jsx` | The tiles, with the react-card-flip animation. |
| `src/views/dailyPizzaView.jsx` | The streak pizza in the board's corner: spins left, a slice per streak day, the countdown to the next pizza, and "Open" for a waiting mystery tile. |
| `src/views/prizeGuideView.jsx` | The prize guide behind the bonus pop-up's ? button. |
| `src/views/dailyBonusView.jsx` | The daily-bonus pop-up: ? guide button, sound toggle, the show and the result. |
| `src/views/pizzaWheelView.jsx` | The pizza wheel: the prize tags, the slicing, and the lifted prize slice (only the pizza turns; the server and the shadow stay put). |
| `src/views/pizzaDrawingView.jsx` | The pizza itself, drawn in SVG. |
| `src/views/pizzaServerView.jsx` | The pizza server that points at the prize and lifts the slice out. |
| `src/views/fortuneCookieView.jsx` | Mystery tile show: tap the fortune cookie to crack it open. |
| `src/views/scratchCardView.jsx` | Mystery tile show: a scratch card (a `<canvas>` foil you scratch off). |
| `src/views/resultView.jsx` | Score, share text and the dish. |
| `src/views/freePlayView.jsx` | One button that deals a random dish. |
| `src/views/statsView.jsx` | Stat tiles, a 4-week calendar, the Recharts score chart (click a bar for that day's dish), cards-to-solve bars and solved-dish photos. |
| `src/views/leaderboardPageView.jsx` | Layout of the leaderboard page. |
| `src/views/leaderboardView.jsx` | The live ranking with Everyone/Friends tabs, a podium for the top 3 and your place. |
| `src/views/friendsView.jsx` | Your friends with their score today (live), an invite link, your code, adding and removing friends. |
| `src/views/avatarView.jsx` | The square with a player's first letter, for the leaderboard and the friends list. |
| `src/views/howToPlayView.jsx` | The rules pop-up. |
| `src/views/priceScaleView.jsx` | The five price colours, from green (cheap) to red (expensive), and the bar that explains them. |
| `src/views/devMenuView.jsx` | The 🛠 button and the developer panel: start today over, spin again, reset today's drink, pick the next prize, run the card lottery, open a scratch card or fortune cookie, flip the mystery tile, add money, show the answer, clear stats. |
| `src/css/index.css` | Tailwind import, our six colours and shared classes. |
| `src/config/firebaseConfig.js` | Firebase web settings (not secret). |
| **Other** | |
| `functions/api/spoonacular/[[path]].js` | Cloudflare Pages Function: our Spoonacular proxy that adds the secret key and caches answers. |
| `firestore.rules` | Who may read/write what in Firestore, including leaderboard score validation ($0 to $175: the budget plus the biggest possible bonuses). |
| `tests/gameLogic.test.js` | Tests of the game rules. |
| `tests/loading.test.js` | Checks that a change in the model loads the right thing, with fake services. |
| `tests/settings.test.js` | Checks that the sound and developer menu settings are read and saved, and that login and logout go through the model. |
| `tests/friendLinks.test.js` | Tests of the friendship rules. |
| `tests/modelActions.test.js` | Plays a game with MobX's strictest mode and fails on any state change outside an action. |
| `tests/drink.test.js` | Tests of the drink challenge with a fake drinks API. |
| `tests/proxy.test.js` | Tests of the proxy with a fake Spoonacular. |
| `ai/` | How our AI was set up, how we used and checked it, and what we learned (asked for by the course). |
| `docs/` | Development in pictures, AI disclosure, prompt log, user feedback log. |

**Why a proxy?** The browser calls `/api/spoonacular/...` on our own domain. The Pages Function adds the secret key (a Cloudflare environment secret), only allows the two endpoints we use, and caches repeated answers. So the key is never shipped to users, there are no CORS problems, and our small API quota lasts longer.

**Deployment:** The live site runs on Cloudflare Pages, connected to our original private GitHub repo. Every push to `main` there builds (`npm run build`, output `dist`) and deploys automatically. Firestore security rules are in `firestore.rules`.

## Third-party components and libraries

Components written by others that the user **sees**:

| Library | Where it's used | What it does |
|---|---|---|
| [`react-card-flip`](https://www.npmjs.com/package/react-card-flip) | `src/views/cardGridView.jsx` | The flip animation of every game card |
| [`recharts`](https://recharts.org) | `src/views/statsView.jsx` | The bar chart (daily scores). Clicking a bar fires Recharts' `onClick`, which `statsPresenter.jsx` handles to show that day's dish. |

Other libraries and tools: `react`, `react-dom`, `mobx`, `mobx-react-lite`, `react-router-dom` (page navigation), `firebase` (login + database), `tailwindcss` (styling), `vite` (dev server and build), Cloudflare Pages (hosting + the proxy function).

Data: [Spoonacular API](https://spoonacular.com/food-api) and [TheCocktailDB](https://www.thecocktaildb.com/api.php) (free public key, one request per player and day). To save our small API quota, dishes and dish names are cached in Firestore. Ingredient images come from Spoonacular's CDN.

## The project in three parts

We made Foodini together: the ideas, the prompts and the decisions came from all three of us, in one shared Claude project. The project has three parts. No part was made by one person alone: the person named in the table did the most in that area, and all three of us worked on every area to some degree.

| Part | What is in it | Main files | Who mainly did it |
|---|---|---|---|
| **1. The game** | The rules, the budget and the prices, the ingredient and clue cards, guessing and suggestions, everyday dish names, the score, the board and the result page, free play | `gameRulesModel.js`, `gameLogicModel.js`, `gameProgressModel.js`, `dishNameModel.js`, `pickDishModel.js`, `gamePresenter.jsx`, `resultPresenter.jsx`, `freePlayPresenter.jsx` | Arnav |
| **2. Data and accounts** | The two APIs (Spoonacular and TheCocktailDB), our proxy, the dish database that grows every day, Google login, saving and live syncing, the leaderboard and friends, the security rules | `foodService.js`, `drinkService.js`, `dishCacheService.js`, `dailyDishService.js`, `loadingService.js`, `firebasePersistence.js`, `leaderboardService.js`, `friendLinksModel.js`, `leaderboardPresenter.jsx`, `firestore.rules` |  Jima |
| **3. Design and bonuses** | The style of the app, the drink challenge, the pizza wheel, the mystery tile (scratch card and fortune cookie), the card lottery, sounds, the streak and the statistics page | `index.css`, `drinkLogicModel.js`, `bonusLogicModel.js`, `statsLogicModel.js`, `dailyBonusPresenter.jsx`, `pizzaWheelPresenter.jsx`, `mysteryTilePresenter.jsx`, `useCardLotteryPresenter.js`, `soundService.js`, `statsPresenter.jsx` | Radoa |

`FoodiniModel.js` holds the state for all three parts.


## How the design developed

[`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) shows every part of the app version by version, in pictures, with what changed.

## User feedback

See [`docs/USER_FEEDBACK.md`](docs/USER_FEEDBACK.md) for the feedback we got (users, mid review, our own playtesting) and what we changed because of it.

## Use of AI

The code in this repo was written with generative AI (Claude), as the course allows for the project; the game idea and design decisions are ours. The prompts, and who decided what, are disclosed in [`docs/AI_DISCLOSURE.md`](docs/AI_DISCLOSURE.md). Which tools we used, how we checked their work and what we learned is in [`ai/README.md`](ai/README.md).
