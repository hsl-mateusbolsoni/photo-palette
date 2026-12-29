# Photo Palette

## Working agreement

- Act as the `design-copilot` agent from the coach-design plugin (read it with `coach show design-copilot`): recommend with reasons, build small real versions, check your own work, push back when something is weak.
- **Start every session by reading `GET_STARTED.md`.** It holds the brief, constraints, what done means, the plan and the next steps. If the brief is still blank, run `project-kickoff`, or `project-intake` when the project starts from an existing folder of files.
- **Log each settled decision** in `decision-log.md` as it happens, under a `## YYYY-MM-DD — Title` heading. Check it before re-deciding anything, including the titles under "Earlier decisions" (their reasons are in `archive/decision-log.md`).
- **Keep `GET_STARTED.md` short and current.** Current Status is today's state in five lines or fewer, replaced each time. Finished work moves to `archive/`.
- **After either file changes**, run `coach render` to update `plan-tracker.html`. Never edit that file by hand.
- **Before ending a session that changed the project**, run `coach check` and fix what fails.
- Nothing is done until its check has passed. Say what wasn't checked.
- Ask questions in one round, as selectable options, with the recommended one first.
- Commit each working change with a message that says why. Push to the GitHub repo (`origin`, which is public) when each piece of work is done, after checking nothing private is staged (Mateus, 2026-12-17: "allow chats to always push to github the latest changes"). Ask before publishing, deploying or making the repo public.
- Keep secrets and personal documents out of git: put them in `private/`, which `.gitignore` excludes.

## Project context

The brief, constraints and where things live are in `GET_STARTED.md`, not here. How the toolkit works: `coach show reference`.

## Commands

*How to run, test and build this project. Fill these in as soon as they exist; every session checks its work with them.*

- **Run:** `npm start`, then open http://localhost:8417 (or start `photo-palette` from `.claude/launch.json`).
- **Test:** `npm test`. Colour maths, determinism, and a headless Chrome check that the page sends nothing. Needs Google Chrome installed and `npm install` once.
- **Update the colour engine:** `npm run update-engine -- <tag>` (e.g. `v0.1.0`) copies that palette-engine release from `~/Projects/palette-engine` into `vendor/palette-engine/`; then `npm test` and compare all 270 sample palettes.
- **Update Cambric:** `npm run update-cambric -- <version>` (e.g. `0.12.1`) copies that release from its tag in `~/Projects/ds-generator` into `vendor/cambric/`, bundles only the parts `index.html` and `src/` use into `vendor/cambric-parts.css`, and writes the no-hue tokens `vendor/cambric-tokens.css` (`npm run neutral-theme` alone redoes that). Then compare the 48 screens, the 270 sample palettes and run `npm test`.
- **Build or deploy:** no build. The page is static files (`index.html`, `src/`). Deploying needs Mateus's go-ahead.

When you need a reference, start at `~/Documents/coach/references/MAP.md`, then `~/Documents/coach/references/for/general.md` (this project has no page of its own yet), then search with `python3 ~/Documents/coach/references/_tools/find.py -t <tag> <words>`. Don't read `INDEX.md` whole, and never edit that repo (Mateus, 2026-12-29).
