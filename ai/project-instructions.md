# How our AI was set up

Foodini has no configuration files for AI tools (such as `CLAUDE.md`, custom agents or skills) in the repository. Claude worked in a Claude project, and its setup had two parts. Private notes, keys and account details are left out.

## 1. The project instructions

One standing instruction was saved in the project's settings. It is about git, not about the code:

> Make all commits under Arnav's identity. Do not add "Co-Authored-By: Claude", "Claude-Session" or "Generated with Claude Code" lines to commit messages or pull requests, and do not add a "Requested by" line.

This means that **the git history does not show which commits were made with AI**. It also shows only one name, although all three of us worked with Claude: we used one shared Claude project and Arnav's GitHub account. The work itself is described in the [prompt log](../docs/PROMPT_LOG.md), and who did the most in which area is in [the README](../README.md#the-project-in-three-parts).

## 2. Working rules

Claude also kept notes between conversations, so that a new conversation follows the same rules. They were not written as one file. This list was put together from those notes for the hand-in on 23 December.

**Code**
- React with MobX, split into Model, View, Presenter, Service and Persistence, as in the course.
- Every file in `src` that belongs to the architecture ends in one of those five names.
- The model imports no service. Loading and saving run in MobX reactions.
- Callback names end in `CB`, and `ACB` when the callback changes something.
- The code has to be simple enough for us to explain: plain CSS and one timer before anything clever.

**Design**
- Flat colours, black outlines and hard shadows. No gradients and no glow.
- For a new design: show drafts first, and build the one we pick.

**Way of working**
- Add every request that changes the code to the prompt log, and say whose choice each decision was. (For the hand-in, the small requests were grouped by topic.)
- Never invent user tests or feedback. What has not been done stays empty.
- Ask before anything goes to the live site.
- Playing the game never uses the recipe API. All API points go to making our own dish database bigger.
