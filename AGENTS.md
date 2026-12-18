# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

"Udusoo öö", a browser game where the player has to write SQL to progress. The game runs SQLite in the player's browser (sql.js, WebAssembly), so every player has their own database and their queries never leave the browser. It is published as static files at <https://mikk.fyi/sqlgame>.

## Language

- Everything the player sees is in Estonian: story, tasks, buttons, feedback, the README and commit messages.
- Code is in English: variables, functions, file names and comments. Table and column names in the game database are in Estonian, because the player types them.

## Working in this repo

- Before creating an issue, check for duplicates: search open and closed issues with `gh issue list --state all --search "<keywords>"`. If a matching issue exists, reuse it or comment on it instead of creating a new one.
- Before making any change to this repository, create a GitHub issue for it (`gh issue create`) describing what will change and why. Every issue must include acceptance criteria: a checklist of concrete, verifiable conditions that define when the issue is done. Issue titles for features and other non-bug work must use the Connextra format: "As a <role>, I want <feature>, so that <benefit>". Bug reports are exempt and may use a plain descriptive title. Make the change only after the issue exists, and reference the issue number in the commit message or PR.
- Report bugs as GitHub issues with the `bug` label (`gh issue create --label bug`). Use a short, descriptive title that names the wrong behavior, for example "Progress is lost after reloading the page". The issue body must contain:
  - **Steps to reproduce:** the exact actions and SQL, in order.
  - **Expected behavior:** what should happen.
  - **Actual behavior:** what happens instead, including the exact error text or output if there is one.
  - **Environment:** the browser and its version, and the OS.
- This project does not use pull requests. Work on a feature branch (named after its issue, for example `feature/1-sql-console`). When the maintainer confirms that the feature is ready, squash-merge the branch into `main`. Do not merge on your own, and do not merge before that confirmation.
- After a squash-merge into `main`, close the feature's issue (`gh issue close <number>`) and delete the feature branch, both locally (`git branch -D <branch>`) and on `origin` if it exists there (`git push origin --delete <branch>`). The maintainer has approved these steps in advance, so do them without asking again.
- Acceptance criteria still apply to bugs. Write them as the observable fix, for example "After the steps above, reloading the page keeps the player on task 4."
- Keep changes small and focused. Avoid adding frameworks, build steps or abstraction layers that the task does not need.
- Update `README.md` if you change how the game is run or what it does.
