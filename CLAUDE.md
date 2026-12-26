# TangentDeck

An editor and a player for lectures and talks, designed by Matthew Badger. Claude writes the code, and wrote most of the documentation and the samples; `README.md`, `docs/about.html`, and the Licenses panel say so. A deck is a plain text file in a LaTeX-like language. The whole program is one file, `dist/TangentDeck.html`, which works offline. A published deck is one HTML page that carries its own copy of the engine.

If `HANDOFF.md` is here, read it before planning new work. It has the state of the project, the decisions made, and what comes next.

## Commands

```
npm install                                  # once: KaTeX, Speech Rule Engine, fonts
npm run build                                # src/ -> dist/TangentDeck.html
pip install -r tests/requirements.txt        # once: playwright and pillow; tests use the Chrome on this computer
python3 tests/run.py                         # every test, 5 to 10 minutes
python3 tests/run.py engine samples          # some of them
python3 tests/shots.py "Spanish" 3,5         # a picture of a deck, or of some slides: tests/out/shots.png
```

Set `TD_CHROME` to the path of a Chrome or Chromium if Playwright cannot find one. Some tests read PDFs with `pdftotext` and `pdffonts`, from Poppler or a TeX installation. Never edit `dist/`; build it. Git ignores `dist/` and `tests/out/`, where everything the tests make goes.

## Where things are

| File | What it holds |
| --- | --- |
| `src/engine.js` | Themes, formula compiler, parser, rendering, plots, figure helpers, player, printing, published page. A published deck carries this file. It must not depend on the editor |
| `src/editor.js` | The window: source panel, drafts, coloring, typing help, theme editor. Defines the class `Editor`; the running one is `window.TD` |
| `src/editor.html`, `src/page.css` | The markup of the window, and all of the editor's look: the colors and the type of `docs/site.css`. The build writes the logo from `docs/images` into the page |
| `src/tools.js` | Pop-ups, Insert, theme gallery, fonts, image panel, Save PDF, Publish |
| `src/files.js` | Folders, saving, earlier versions, `.zip` and `.txt` files |
| `src/figure.js`, `src/graph.js`, `src/box.js`, `src/panel.js` | Figure panel with its prompt for assistants, graph panel, box panel, shared storage |
| `build.mjs` | Puts everything into one page. `TD_OUT` and `TD_EXTRA` make the pages for the tests |
| `samples/` | Twelve lectures (CC0) and their images |
| `docs/` | The web site, finished files served by GitHub Pages. It holds a built editor and the published lectures, so replace them there before a release. `INSTRUCTIONS_FOR_LLM.md` teaches assistants to write decks; `test_instructions.py` runs its examples |

Inside `engine.js`: `parse(source)` gives `{ meta, slides, themes, warnings }`, `slideHTML(slide, meta)` gives the markup, `mountSlide(...)` makes it live, and `player(...)` shows a deck. They are all on `window.Lecture`.

## Rules

- Plain JavaScript, no framework, no network requests, nothing to install for the person who uses it.
- Every source file starts with the MPL 2.0 notice. Samples start with the CC0 notice.
- A mistake in a deck gives a warning in the status line, in words, with the slide number. It never fails silently and never breaks the slide.
- A new command needs: the parser, a warning for wrong use, an entry in the Insert menu (`INSERT` in `tools.js` and `snippets()` in `editor.js`), a line in `README.md`, a line in `docs/INSTRUCTIONS_FOR_LLM.md`, and a test.
- Fix a bug by first writing the test that shows it.
- After a change to the engine, run every test and look at a few samples with `shots.py`. Passing tests do not show that a slide looks right.
- Change the language of decks rarely. `\tangentdeck{0.1}` at the top of a deck names the oldest version that can show it. A new deck writes `DECK_VERSION` from `engine.js`. Raise it only when the language gains something that older versions cannot show, not with every release.
- Names of assistants are listed in alphabetical order, with Gemini among them.
- Do not add a feature without asking.

## Words

The same thing has the same name in the editor, on the site, and in the documents.

- **Deck**: the text file and the talk in it. **Lecture** only for the samples and the button **New lecture**.
- **Advance**: a press of the right arrow, the space bar, or a remote. A click on a slide does not advance it, so never write "the next click". **Step**: what an advance shows.
- **Image**: a picture from a file. **Graph**: a `plot` block. **Figure**: a `js` block. A figure may draw a picture.
- **Problem**: what the line at the foot of the editor reports.
- **LaTeX-like language**, **interactive figures**, **web site**, American spelling, and a comma before the last "and" of a list.
- No period at the end of a table cell or of a line on the site or a slide. Messages in the editor that are whole sentences have one; labels, hints, and problems do not.

## Writing slides

These hold for the samples, the site, and any slide written here.

- Large type that uses the whole slide. One idea or one worked example to a slide.
- No period at the end of a line of text. Periods only between sentences.
- Short, plain sentences in the active voice. Never talk about the slides or the talk itself.
- Leave text up to be read. Use `\pause` for a reveal that matters, not for each line.
- Color follows a term through a computation: `c1` to `c4`, the same color for the same thing on every slide. `c5` to `c9` are there for the rare slide that needs more.
- State the problem before solving it, and again on the solution slide. Show each step.
- Decimals are cut off with an ellipsis, as in $1.4983\ldots$, not rounded with $\approx$.
- Display fractions, except for simple numerical ones.
- A figure that can be used says how, with `hint="Drag the point"`. Without one it looks like a still picture. Every figure has `alt`.
- An animation plays once or twice and stops. `still=8` picks the moment for the PDF.
- You Try and timers only where they help. A You Try is a short problem that needs nothing complicated held in mind, with "Next slide: You Try" on the slide before.
- No two samples look alike. Keep proved and claimed results apart.
