# Piyush Upadhyay · Engineering portfolio

[Visit the site](https://piyushu69.github.io/) · [GitHub profile](https://github.com/piyushu69)

A professional portfolio with interactive walkthroughs for enterprise AI, trade processing, FIX Gateway, CareerPilot, paid AI work and independent projects. All walkthroughs use synthetic data. The site also features a draggable parametric sculpture and three browser experiments. Press **Pause motion** to stop the animation. The site also honors the reduced motion preference.

## Run locally

Use `python3 -m http.server 8000` in this directory and open [localhost:8000](http://localhost:8000). No API keys or build step are required.

## Experiment data

The page reads a fixed snapshot in [data.js](data.js). Interactions happen in the browser.

- [Approval Ledger](https://github.com/piyushu69/approval-ledger) supplied the 32 recorded SQLite call durations and outcomes. Replay uses submission order with a visual delay.
- [Evidence Search](https://github.com/piyushu69/evidence-search) supplied 13 queries, expected sources, baseline predictions and best cosine matches. Moving the slider recalculates abstention and accuracy.
- [Iris Serve](https://github.com/piyushu69/iris-serve) supplied a 30-row holdout with two petal measurements, true labels and predictions from the four-feature model.

Space Grotesk is bundled under the [SIL Open Font License](OFL.txt). Built with Codex assistance.

## Verification

Run `node --test test.js` to check the benchmark totals, recorded outcomes and section links.
