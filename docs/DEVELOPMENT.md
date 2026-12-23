# How Foodini developed

This page shows every part of the app version by version, and what changed each time. In every picture, **Version 1** is the oldest version shown and the **green** label is the version in the app now. The parts were changed at different moments, so Version 3 of the wheel is not from the same time as Version 3 of the board.

The very first version of the app is from before this repository. All the pictures were made by running the old versions of the code again with the same sample data (the players and scores are made up). Dates are left out of the screenshots.

What people told us, and what we changed because of it, is in [`USER_FEEDBACK.md`](USER_FEEDBACK.md).

- **The game:** [The game board](#the-game-board), [The board while you play](#the-board-while-you-play), [The face-down cards](#the-face-down-cards), [Guessing: after one letter](#guessing-after-one-letter), [Guessing: typing a word](#guessing-typing-a-word), [Giving up](#giving-up), [Cards you can't pay for](#cards-you-cant-pay-for), [The clues](#the-clues)
- **The daily bonus:** [The pizza wheel](#the-pizza-wheel), [The moment you win](#the-moment-you-win), [The way in to the bonus](#the-way-in-to-the-bonus), [What the streak pizza shows](#what-the-streak-pizza-shows), [The fortune cookie](#the-fortune-cookie), [The scratch card](#the-scratch-card), [How the mystery tile opens](#how-the-mystery-tile-opens), [The drink challenge](#the-drink-challenge), [The card lottery](#the-card-lottery)
- **The other pages:** [The result page](#the-result-page), [The stats page](#the-stats-page), [The leaderboard](#the-leaderboard), [How to play](#how-to-play), [Free play](#free-play), [When loading fails](#when-loading-fails)
- **Ideas we removed:** [Tried and removed](#tried-and-removed)
- **[The code](#the-code)**

## The game

### The game board
The board changed more than any other part. It went through three soft designs before it became square tiles with thick black borders. Then the daily bonus moved in, first as a bar and later as a pizza in the corner. Last came the colours that show how expensive a card is.

![The game board, version by version](development/01-board.png)

### The board while you play
The same board after flipping some cards and one wrong guess. You should see at once what you know, what you guessed, and what you can still pay for.

![The board while you play, version by version](development/24-board-playing.png)

### The face-down cards
You decide which card to buy by its price, so the price should be easy to see. In the last version you can compare the cards without reading a number.

![The face-down cards, version by version](development/02-cards.png)

### Guessing: after one letter
The suggestions now start at the first letter.

![Guessing: after one letter, version by version](development/03-guess-letter.png)

### Guessing: typing a word
Recipe names from the API are long and very exact. Now every dish has a short everyday name.

![Guessing: typing a word, version by version](development/04-guess-word.png)

### Giving up
Giving up ends the game with $0, so the page now says that before you do it.

![Giving up, version by version](development/05-give-up.png)

### Cards you can't pay for
The card itself now tells you why you can't flip it. That also works on a phone, where you can't hover.

![Cards you can't pay for, version by version](development/06-too-expensive.png)

### The clues
A clue should help, but not give the answer away.

![The clues, version by version](development/07-clues.png)

## The daily bonus

### The pizza wheel
The wheel changed a lot too. It started as a normal wheel of fortune and ended as a pizza that fits a food game.

![The pizza wheel, version by version](development/08-wheel.png)

### The moment you win

![The moment you win, version by version](development/09-wheel-win.png)

### The way in to the bonus
The bar above the guess box took a lot of space, so it became a small pizza in the corner. A banner explains the drink game.

![The way in to the bonus, version by version](development/10-bonus-button.png)

### What the streak pizza shows
Every day you win in a row bakes one slice. A full pizza gives a free spin every day.

![What the streak pizza shows, version by version](development/11-streak.png)

### The fortune cookie

![The fortune cookie, version by version](development/12-cookie.png)

### The scratch card

![The scratch card, version by version](development/13-scratch-card.png)

### How the mystery tile opens
One ordinary card on the board hides a fortune cookie or a scratch card.

![How the mystery tile opens, version by version](development/14-mystery-tile.png)

### The drink challenge
You unlock the wheel by guessing the drink of the day. The drinks come from our second API.

![The drink challenge, version by version](development/15-drink.png)

### The card lottery
Prizes that change a price go to one card, picked by a lottery.

![The card lottery, version by version](development/16-lottery.png)

## The other pages

### The result page

![The result page, version by version](development/17-result.png)

### The stats page

![The stats page, version by version](development/18-stats.png)

### The leaderboard

![The leaderboard, version by version](development/19-leaderboard.png)

### How to play
The rules became shorter. The details are under "All the rules".

![How to play, version by version](development/20-how-to-play.png)

### Free play

![Free play, version by version](development/23-free-play.png)

### When loading fails

![When loading fails, version by version](development/21-errors.png)

## Ideas we removed

### Tried and removed
We built these, tried them, and took them out again.

![Tried and removed, version by version](development/22-removed.png)

## The code

| Part | First | Now |
|---|---|---|
| Saving | The model posted scores to Firebase itself. | A MobX reaction watches the model and saves. |
| Loading | The model started its own loading. | MobX reactions load too, so the model uses no service. |
| Changing the state | Any code could change the model. | Only named MobX actions can. |
| File names | Mixed names. | Every name ends in Model, View, Presenter, Service or Persistence. |
| Two devices | Each open copy only knew its own changes. | Changes show up live in every open copy. |
| Dish names | The raw recipe titles. | 837 short answers, checked one by one. |
| Data sources | Spoonacular. | Spoonacular, and TheCocktailDB for the drinks. |
| Friends | Only the person who added a friend saw them. | Friends see each other. |
| Model files | Two files of more than 800 lines. | Split by subject: names, cards, bonus, stats, formatting. |
| Pizza wheel | Many flags and timers in one file. | Phases with names, one after the other. |
