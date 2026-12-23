# How we used AI in Foodini

The course asks every project for this folder: the files that set up our AI, and answers to four questions. All three of us worked with Claude, in one shared project. Claude wrote the text on this page from our own answers, our prompt log and the git history.

| File | What it is |
|---|---|
| `ai/README.md` | This page. |
| [`ai/project-instructions.md`](project-instructions.md) | How our AI was set up: its standing instructions and working rules. |
| [`docs/AI_DISCLOSURE.md`](../docs/AI_DISCLOSURE.md) | The summary: who did what, and a table of the major requests. |
| [`docs/PROMPT_LOG.md`](../docs/PROMPT_LOG.md) | The major requests one by one and the small ones by topic: what was asked, the result, and whose choice each decision was. |

## 1. What AI tooling we use

| Tool | What for |
|---|---|
| **Claude** (Anthropic), in a Claude project shared by all conversations about Foodini | Planning, writing all the code, tests and documentation |
| **Claude Code** in the cloud | Changing the repository, running the tests and opening pull requests |
| **Claude in Chrome** | Checking the live site, reading our dish database and the Firebase console |

The app itself uses no AI. Nothing in the game is generated while you play.

## 2. For which tasks we used AI, and what we did without it

| Task | With AI | Without AI |
|---|---|---|
| **Idea and rules** | Brainstorming and wording the proposal | The game: priced cards that reveal a hidden dish, a budget, one dish a day, a leaderboard, free play. Later also the $100 budget, the drink challenge and the mystery tile |
| **Code** | All of it was written by Claude, including the tests | Telling Claude what the code should do, sometimes down to which functions we wanted. Reading the code and helping to find bugs |
| **The first spin wheel** | One of us made the first version with AI. Claude then reviewed, fixed and later rebuilt it | The idea of a wheel you can spin every day |
| **Design** | Drawing and building every version | Choosing: what stays, what goes, and which of several drafts is used. The style of the app and the photo that the fortune cookie is traced from |
| **Dish names** | Claude went through 893 dishes, wrote 837 short names and dropped 56 | The decision that every dish had to be checked |
| **Accounts and keys** | Step-by-step help | Making the Spoonacular keys and the Firebase project, and adding the keys to Cloudflare |
| **User feedback** | Writing it down in a table, and building the changes | Two test sessions, talking to friends, and playing the game ourselves to find problems |
| **Documentation** | Written by Claude | Deciding which pages we need and what goes in them. The table in the main README of who did the most in which area. Correcting the AI, for example when it wrote that only one of us had worked with it |

In short, we came up with the game ideas and concepts, chose the rules and made the design decisions. We guided Claude, and Claude wrote the code. Some things we did together with it: it helped us brainstorm, and it drew mockups that we picked from.

## 3. How we verified the AI output

- **Playing it.** We looked at the result of the changes in pictures, on a preview website or on the live site, and asked for changes when it was not right. Many requests in the prompt log are corrections of an earlier result.
- **Asking before it goes live.** From 21 December, changes were put on the live site only after one of us said yes.
- **Automatic tests.** 83 tests check the game rules, loading, friends, the drink game, the settings and our API proxy. One test plays a game in MobX's strictest mode and fails if anything changes the state outside an action. Claude wrote these tests too, so they are not independent proof.
- **Trying it in a browser.** Claude also ran the app itself: whole games, no network, small screens, and two copies open at the same time.
- **A test copy of the database.** Saving, friends and the security rules were tried in the Firebase emulator, away from the real data.
- **People outside the group.** Two peer groups and our TA reviewed the app and the code at the mid review.
- **Understanding the code.** We described what the functions should do, read through the code Claude wrote, and helped with the debugging until we understood what was going on. When something was too hard to explain, we asked for a simpler version (log #15 and E).

### Mistakes in the AI's work, and how they were found

| What was wrong | Found by | Log |
|---|---|---|
| The streak stayed after you lost a game | A peer group | #5 |
| One click on a suggestion guessed at once and could cost $10 | A peer group | #5 |
| The wheel looked like a casino and did not fit the app | Us | #6 |
| The dish names were far too specific to guess | Us, playing | #9 |
| A Wikipedia clue, country flags and Discord messages were built but did not make the game better | Us, trying them | #10 |
| Some dishes had no ingredients, so their board was almost empty | Claude, testing | K |
| A reset drink came back when the game was open in two tabs | Us | K |
| A friend you added did not see you | Us | #14 |
| An animation worked, but its code was too hard to explain | Us | E |
| The "pescetarian" filter never found a dish, because the API spells it differently | Claude, testing | #16 |
| Two open copies with a different date kept overwriting each other's save, which used up Firebase's free writes for the day | Claude, checking the live site | L |

## 4. What we learned about working with AI

What our log shows:

- **A vague request gives a generic result.** Asking for a "darker, more addictive" wheel gave a casino wheel that did not fit the app. A clear rule ("flat colours, black outline, same style as the app") or a photo to follow worked much better.
- **It is easy to build too much.** Three features were finished and then removed. Asking for a few drafts first, and picking one, saved work later on.
- **Working code is not always code you can explain.** We had to ask for simpler code more than once.
- **Tests that pass do not mean the game is good.** The tests could not see that the names were too hard or that a picture did not fit. People playing it could.
- **Write down who decided what.** Keeping the log after every request was much easier than remembering it later.

**What went well:** Claude was fast. It could build a feature, change it and test it in a short time, so we could try an idea in the real app instead of only talking about it. It also found some bugs that we had not seen, such as dishes without ingredients.

**What we had to correct:** Claude often did more than we needed, or something that did not fit. We turned down the Wikipedia, country and Discord ideas after trying them, and we had to ask several times for a simpler animation, a different look or less text. It also guessed when it did not know something: it wrote in our documents that only one of us had worked with it, and we had to correct that.

**What we take with us:** AI is good at building what you describe, but we still had to decide what the game should be, try it ourselves and check what the AI said.
