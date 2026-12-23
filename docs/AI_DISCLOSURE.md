# Use of generative AI in Foodini

The DH2642 project allows AI-generated code **as long as every member understands it and the prompts are disclosed**. This file is that disclosure.

**Tool used:** Claude (Anthropic)

The folder [`ai/`](../ai/README.md) has the short answers the course asks for: which tools, which tasks, how we checked the output and what we learned.

## Summary
- **The code was written by Claude.** It wrote the whole first version (v1, 25 Nov, never committed) from our group's proposal, then rebuilt it in the cloud on 8 Dec (v2, this repo). The prompts came from all three of us.
- **We worked together.** All three of us planned, prompted Claude and made the decisions. We used one shared Claude project, and all commits were made through Arnav's GitHub account. All three of us worked on every part of the project to some degree, and each of us did the most in one area: see [the project in three parts](../README.md#the-project-in-three-parts).
- **The game design came from us.** The proposal (flip priced cards to reveal clues about a hidden dish, limited budget, daily challenge, leaderboard, free play, stats), the clue cards, the name, the $100 budget, building our own dish database a little every day, spending all API points only on growing that database, and using several API keys were our decisions. Claude made the implementation choices: file structure, Firestore layout, the proxy, styling details, prices and the code itself. `PROMPT_LOG.md` notes who decided what for each change.
- **What we did by hand:** created the Spoonacular keys and the Firebase project, added the keys as Cloudflare secrets, and authorised the GitHub–Cloudflare Pages link.
- **Other AI help:** brainstorming the idea and wording the proposal, and drafting the evidence for the self-assessment sheet.

## Prompt log

[`PROMPT_LOG.md`](PROMPT_LOG.md) has the major prompts one by one, and the small ones grouped by topic (90 requests and fixes in total, without the last small edits to the documentation). For each it says what we asked, the result, whose choice it was, and the commits. The prompts are rewritten in clearer wording and are not word-for-word quotes. The original messages are kept in our Claude project and can be shown on request.

| # | Date | Major prompt | Result |
|---|---|---|---|
| 1 | 25 Nov | The first version (v1) | The whole first app, from our group's proposal |
| 2 | 8 Dec | Rebuild and put it online (v2) | A rebuild in the cloud with a $100 budget: this repository and the live site |
| 3 | 8 Dec | The brutalist, Wordle-like style | Square tiles, thick borders and few colours |
| 4 | 8 Dec | Our own dish database | New dishes are collected every day; playing uses no API |
| 5 | 15 Dec | The mid-review feedback | The points of our TA and two peer groups, built |
| 6 | 21 Dec | The daily spin wheel | Our first wheel, fixed and redesigned |
| 7 | 21 Dec | A pizza wheel and a hidden mystery tile | One pizza wheel, and a scratch card or cookie behind a card |
| 8 | 21 Dec | Streak pizza, live leaderboard and new stats | The bonus moved to a corner pizza; live scores; files renamed |
| 9 | 21 Dec | Easier dishes | Everyday names, and 893 dishes checked |
| 10 | 22 Dec | A second API: three tries that were removed | Wikipedia, countries and Discord: built and removed |
| 11 | 22 Dec | The drink challenge | Guess a drink to unlock the wheel (TheCocktailDB) |
| 12 | 22 Dec | Loading runs in MobX reactions | The model imports no service any more |
| 13 | 22 Dec | Cards coloured by price | Five colours from cheap to expensive |
| 14 | 22 Dec | Friends see each other | Adding a friend counts for both |
| 15 | 23 Dec | Simpler code | Hard code simplified, and the development in pictures |
| 16 | 23 Dec | Free play is one random dish | One button, no filters |

The small prompts are about: setup and API use, the wheel: drawing and animation, price prizes and effects, scratch card and fortune cookie, opening the mystery tile, streak pizza and wheel pop-up, guess box and clues, the drink banner, five front-end fixes, developer menu, bugs, documentation.

## How we make sure we understand it
- Before the hand-in, each of us goes through the code and makes sure we can explain it.
- When code was too hard to explain, we asked for a simpler version (see the prompt log, entry 15 and topic E).
- Code that we change by hand is added to this file.
