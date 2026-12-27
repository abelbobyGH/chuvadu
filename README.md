# Chuvadu (ചുവട്)

Phone-first exercise website for women over 50, in English and Malayalam.
Plain HTML, CSS and JavaScript: no build step and no server code.

## Run it

    python -m http.server 8093 --directory web

Open http://localhost:8093. 
## Publish it

GitHub Pages serves the `gh-pages` branch, which is a copy of `web/`. After committing to `main`:

    git push
    git subtree push --prefix web origin gh-pages

## Where things are

| File | What it holds |
| --- | --- |
| `web/js/data/exercises.js` | Exercises, safety notes, routines and tips, in both languages |
| `web/js/data/moves.js` | The poses, props and character for each illustration |
| `web/js/body.js` | Draws the woman: body, face, hands, clothes |
| `web/js/figure.js` | Poses, movement, arrows and step pictures |
| `web/js/i18n.js` | Interface text in both languages |
| `web/js/plan.js` | Chooses today's session from the answers, and sets the timings |
| `web/js/player.js` | The guided session |
| `web/js/app.js` | Screens and navigation |
| `web/js/store.js` | Saves answers and progress on the device only |
| `web/sw.js` | Offline support. Add new files to its list and raise the number in `CACHE` |
| `docs/back-care-research.md` | Evidence behind the back exercises, with questions for the physiotherapist |
| `tools/` | Pages used to check illustrations and make the icon. Copy into `web` to use |

To add an exercise, add its text to `exercises.js` and its poses to `moves.js` under the same id.

## Before a public launch

- A physiotherapist reviews every exercise, warning and routine.
- A fluent Malayalam reader checks all the text.
- Test on real Android and iPhone handsets.
