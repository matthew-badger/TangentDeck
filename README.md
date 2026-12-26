# TangentDeck

[tangentdeck.com](https://tangentdeck.com)

A free, open source editor for lectures and talks. Write in a LaTeX-like language, much as in Beamer, and present in a browser with interactive figures.

**Version 0.1.0, a beta.** Earlier versions carried a semester of calculus and several research talks by the author; this one is newer than that. Keep your own copies of the decks you care about, and please report what breaks.

**To start**, download the zip file of the newest [release](https://github.com/matthew-badger/TangentDeck/releases), unpack it, and open `TangentDeck.html` in your browser. In Chrome and Edge, decks save themselves into a folder. Firefox and Safari cannot do that, so there you download a deck to save it. Safari has had little testing.

## One file, wherever you want it

TangentDeck is a single file, `TangentDeck.html`. Open it in your browser. There is nothing to install, and it works without an internet connection.

Copy it as many times as you like and arrange things however suits you:

- **A copy in each folder.** Put one beside the slides for a course, another beside a talk. Each copy keeps its own drafts, and images in its folder show up by themselves.
- **One copy for many decks.** Keep a semester of lectures in one folder and switch between them from the menu beside **Files**.
- **A copy to share.** Send the file to a colleague, or put it on a web site.

Worth knowing:

- **Open decks only from people you trust.** Figures are JavaScript, so a deck can run code, as a program does. That goes for published pages too.
- Decks are plain text files (`.txt`) that open in any text editor. Other text files and papers in the folder are left out of the menu.
- The words beside the name of the deck always say where it lives. **Files** opens and saves decks, and lists all of them.
- To update, replace each copy of `TangentDeck.html` with the new one. Your decks are separate files and are not touched.
- A published deck does not need the editor. It is a web page of its own, plus any images it links to.

## Slides from an assistant

ChatGPT, Claude, Gemini, or another assistant can write a deck from your notes. Attach [INSTRUCTIONS_FOR_LLM.md](docs/INSTRUCTIONS_FOR_LLM.md), which teaches it the language, together with your notes, and ask for a talk. Then make a new lecture in the editor and paste the answer over the source. The start page, `Start here.html` in the zip file, has the steps and a request to copy. Check what the assistant wrote: the facts, the formulas, and any figures, which are code.

## Sample lectures

| Deck | What it shows |
| --- | --- |
| [Art history - The Great Wave](samples/Art%20history%20-%20The%20Great%20Wave.txt) | Pictures that fill the slide, zoom in, and carry labels |
| [Calculus - The Fundamental Theorem](samples/Calculus%20-%20The%20Fundamental%20Theorem.txt) | Graphs that draw themselves, a squeeze argument, the Euler spiral, two You Trys |
| [Computer science - Binary search](samples/Computer%20science%20-%20Binary%20search.txt) | Code that moves in step with a picture, a theme of its own, an appendix |
| [First day - Welcome to statistics](samples/First%20day%20-%20Welcome%20to%20statistics.txt) | Tables, a stopwatch, live data from the room, a grade calculator, links to answers, slides left out of the PDF |
| [History - The map and the pump](samples/History%20-%20The%20map%20and%20the%20pump.txt) | A map that zooms, a chart, quotations, evidence for and against |
| [Linear algebra - How many multiplications](samples/Linear%20algebra%20-%20How%20many%20multiplications.txt) | Commands of your own (`\newcommand`), colors that follow each term, sliders |
| [Literature - Reading a sonnet](samples/Literature%20-%20Reading%20a%20sonnet.txt) | Verse in large type, words that change color step by step, no formulas or figures |
| [Music - Why chords sound right](samples/Music%20-%20Why%20chords%20sound%20right.txt) | Figures that make sound, a keyboard to play, a bold theme |
| [Number theory - Sato-Tate](samples/Number%20theory%20-%20Sato-Tate.txt) | A research talk that counts points on elliptic curves live, with backup proofs |
| [Quantum mechanics - Waves and barriers](samples/Quantum%20mechanics%20-%20Waves%20and%20barriers.txt) | Line-by-line derivations, and a wave equation solved while you watch |
| [Science for children - The Moon](samples/Science%20for%20children%20-%20The%20Moon.txt) | One sentence to a slide, very large type, puzzles to drag, notes for the teacher |
| [Spanish - Ser y estar](samples/Spanish%20-%20Ser%20y%20estar.txt) | Accents, a dialogue that unfolds, a cat to place, a game with score |

Open the `samples` folder from **Files**, or drop one of the files on the editor. The art history and history lectures use images from `samples/figures`, so open the whole folder for those. The lectures are in the public domain under [CC0](samples/LICENSE); change them into your own. The images are credited in [samples/figures/CREDITS.md](samples/figures/CREDITS.md).

## Where decks live

| Home | How it is saved | Browsers |
| --- | --- | --- |
| A folder on your computer | Into the file, about 4 seconds after you stop typing and at least every 30 seconds while you type | Chrome, Edge |
| A deck file you opened, `.txt` or `.zip` | You download it again | Any |
| This browser only | As a draft, which is lost if you clear your browsing data | Any |

- **Opening a folder.** If the deck on the screen is not in a file yet, TangentDeck asks for a name and saves it there. After **Not now** it stays in this browser, until you choose **Files > Save into** the folder.
- **Reconnecting.** Browsers ask for permission again when a page is reopened. Press **Reconnect** and the folder is back. Changes made before that are kept in the browser and then saved.
- **Names.** A deck that lives in this browser can be renamed: choose **Rename this deck** at the end of the menu beside **Files**. A deck in a folder goes by the name of its file.
- **The list of decks** in the Files panel says where each one lives. **Remove** takes a draft out of this browser, and **Put back** undoes it until the panel closes. **Close this folder** takes its decks out of the list. Neither ever deletes a file on your computer, and work that is in no file yet stays in the list as a draft.
- **Earlier versions** are listed in the Files panel. One is kept at most every ten minutes, and always before something is replaced. The last 30 stay in this browser.
- **Changed in two places.** If the file was changed outside the editor while you were changing it here, nothing is overwritten. The editor shows both and asks which to go on with.
- **Sharing.** **Download with its images** makes a `.zip` that opens here directly and unpacks anywhere. You can also drop a `.zip` or `.txt` on the window. The editor remembers the last one you opened, with its images, until you open a folder or another file.
- Published pages (`.html`) and decks that end in `.tex` open too. They are never changed; saving makes a `.txt` file beside them.
- Moving or renaming a folder leaves drafts and earlier versions behind, because the browser keeps them by location. The files themselves move with it.

## The editor

Press `e` or click **{ } source** to open the editor over the slide.

- **Insert** (Ctrl+K): search by name, or pick a group. The panel shows what each command makes. Selected text is wrapped by the text commands.
- **Theme**: six built-in looks: `tangent` (the default), `sky`, `parchment`, `chalkboard`, `midnight`, and `gallery`. **Edit colors** makes your own.
- **Image**: shows the whole slide. Click any image on it to resize, move, describe, or remove it, or add a new one. **Appears** and **Disappears** set the steps at which it shows, and the numbers under the slide preview each step. Double-clicking an image on a slide opens the same panel. An image file dropped on the window is copied into `figures/`.
- **Save PDF**: one page per slide, at its last step, on Letter or A4 landscape or at the slide's own size. Unchecked slides are marked `pdf=off` in the source.
- **Graph**: the graph of one or two formulas, with a shaded area, points, labels, a tangent line, a secant line, or rectangles under it. Each line can have its own color, thickness, and dashes. The slide on the right follows as you type. Double-clicking a graph on a slide opens the same panel. It changes only the lines you change; comments and other settings in the source stay.
- **Figure**: JavaScript figures. **Describe it** turns a sentence into a prompt for ChatGPT, Claude, Gemini, or another assistant; **Paste reply** takes the code out of the answer. **Code** is for your own, and **Examples** has eleven to start from, among them votes from the room, a timeline, words to sort, and a secant line that turns into a tangent. The slide on the right runs the figure at every step and reports errors. Nothing reaches the deck until you press Done. Double-clicking a figure on a slide opens the same panel.
- **Publish standalone HTML**: one click, unless the deck links to images. Then it first lists the images to upload with the page.
- **Status line**, at the foot of the editor: says in red what is wrong and where. Click it to see every problem in the deck and jump to its slide. **Copy all** copies the list, for example to give it to the assistant that wrote the deck.
- **Slide type - 120% +**: writes `\scale{1.2}` in the source, so the text size travels with the deck.

## Images

`\includegraphics[width=900, alt="What the image shows"]{figures/name.svg}`

| Setting | Meaning |
| --- | --- |
| `alt` | Description for screen readers and the PDF. `alt=""` marks decoration |
| `width` | Slide units (a slide is 1920 by 1080), a percent, or `0.6\textwidth` |
| `height` | Slide units. Give width or height, and the other follows |
| `align` | `left`, `center`, or `right` |
| `at` | `at=1040:190` puts the top left corner there, outside the text |
| `caption` | A line below the image. Formulas work |

An image appears with the text above it. To set the steps yourself, write them after the command: `\includegraphics<2->` shows it from step 2 on, `<1-3>` during steps 1 to 3. Step 0 is the slide as it opens. The PDF prints the last step, so an image that has disappeared by then is not in it.

SVG, PNG, JPEG, GIF, WebP, and AVIF work. Browsers cannot show PDF or EPS figures, so export those as SVG.

## Colors

`\textcolor{c1}{...}` to `\textcolor{c9}{...}` color words and parts of a formula. Every theme has its own nine, which can be read on its background: blue, orange, purple, green, rose, teal, olive or yellow, violet, and brown. Use `c1` to `c4` first. They are the easiest to tell apart, also for color-blind viewers. The names work in boxes, graphs, and figures too.

A theme of your own can set them, in **Theme > Edit colors**. If it leaves out `c5` to `c9`, they come from a built-in theme and suit its background.

## Boxes of your own

`\begin{box}[color=c3]{Key idea}` makes a box with your title and color. **Insert > Boxes > Box of your own** has a form for it, and opens the box at the cursor if there is one. `color` takes `c1` to `c9`, a theme or palette name, or `#rrggbb`; `fill` sets the background. Without a title it is a plain outline.

## Commands of your own

```
\newcommand{\dept}{Department of History}
\newcommand{\key}[1]{\textcolor{c2}{#1}}
\newmathcommand{\N}{\mathbb{N}}
```

`\newcommand` works in text and in formulas: `The \dept`, `a \key{key} word`, `$\key{x}+1$`. `[1]` says that it takes words in one pair of braces, and `#1` is where they go; up to nine are possible. `\newmathcommand` works only in formulas, in a line or displayed, and the editor says so if you use it in text. Each definition is one line, best placed at the top. A space after a command stays, so `The \dept is` needs no `{}`. Names that mean something in text already, such as `\alert`, cannot be used again. **Insert > Deck** has both.

## Matrices

`bmatrix`, `pmatrix`, `vmatrix`, and `array` work in any formula, and augmented matrices with `\left[\begin{array}{cc|c} ... \end{array}\right]`. Insert has a matrix and a row reduction under **Lists & math**.

## Version

A new lecture starts with `\tangentdeck{0.1}`. It says that the deck needs TangentDeck 0.1 or newer. An older TangentDeck still opens the deck, and says in the status line that a newer one is needed. The line can be left out.

## The chevron

A small chevron › at the right edge of a slide shows when the next advance changes the slide. An advance is a press of the right arrow, the space bar, or a remote. Until then, there is more to come on this one. `\chevron{off}` near the top of the deck turns it off, and **Insert > Deck > Turn off the chevron** writes that line. The PDF never shows it.

## You Try timers

A You Try shows its full time and waits. The next advance starts the countdown, and the one after that moves on. Clicking the timer or pressing `t` also starts and pauses it. A line near the top of the deck changes this:

| Line | A timer starts |
| --- | --- |
| `\timers{advance}` | on the next advance (the same as having no line) |
| `\timers{auto}` | as soon as it shows |
| `\timers{click}` | only on a click or `t` |

One timer can differ: `\begin{youtry}[60, start=auto]` or `\timer[start=click]{90}`. A `\timer` on its own that is revealed by an advance starts with that advance.

`\timer[up]{}` counts up from zero, and `\timer[up]{120}` stops at two minutes. Add `seconds` to show 75 instead of 1:15, and `size=3` to make either kind of timer larger.

## JavaScript figures

`\begin{js}[size=900x560, alt="..."]` ... `\end{js}` holds a short program that draws on a canvas. The Figure panel's prompt has the full description. The main helpers:

- `axes({ x: [-2, 2], y: [-1, 4] })` draws axes with equal units. `equal: false` lets the units differ, and `box: [left, top, width, height]` puts it in a part of the canvas, for two graphs in one figure. It returns `curve`, `area`, `line`, `dot`, `text`, and the conversions `X`, `Y`, `x`, and `y`.
- `sliders="a=0:3:1:0.1"` in the brackets puts a slider under the figure; the code reads `input.a`.
- `g.arrow`, `g.path`, `g.field`, and `g.solution` draw vectors, paths, slope or vector fields, and solutions of differential equations. `matrix(rows, x, y)` writes a matrix on the figure.
- `hint="Drag the red point"` in the brackets puts a line under the figure that says how to use it. The PDF leaves it out.
- `onFrame((t) => ...)` animates, with `t` in seconds. `still=8` in the brackets chooses the moment that the PDF shows.
- `onPointer((p) => ...)` follows the mouse or a finger, and `redraw()` runs the code again.

## Fonts

Slides use Spectral, with JetBrains Mono for code and labels. Source Sans 3 comes with TangentDeck too. **Theme > Fonts** chooses others and writes one line:

```
\fonts{text=Lato, title=Lato, code=Fira Code}
```

There are two ways to use a font that does not come with TangentDeck.

- **Put its files in the deck's folder.** They are named once, as below, and go inside the page when you publish, so every reader sees them. Use `woff2` files where you can; they are the smallest. Check that the font's license lets you embed it. Fonts under the SIL Open Font License do.
- **Name a font on your computer**, such as `Georgia`. Nothing is copied. A reader without it sees the built-in font.

```
\begin{font}{Lato}
regular = fonts/Lato-Regular.woff2
bold = fonts/Lato-Bold.woff2
italic = fonts/Lato-Italic.woff2
\end{font}
```

A theme can choose fonts as well, with `font.text`, `font.title`, and `font.code`, and can set `title.align` and `title.scale`. Formulas keep their own fonts.

## Images behind a slide

```
\slide[image=figures/wave.jpg, panel=left, alt="A great wave", credit="Hokusai, about 1831"]{Look at the Boats}
Words in the panel
\mark[at=0.3:0.6, size=0.12]{A boat}
\pause
\view[zoom=3, focus=0.3:0.6]
```

Without `panel` the image fills the slide. `at` and `focus` are places on the image, across and down from 0 to 1. `fit=contain` shows all of it, and `shade` from 0 to 1 dims it under words. The options work on `\section` and `\titleslide` too.

## Code, quotations, and verse

```
\begin{code}[python, numbers, highlight="1 | 2-3"]
for k in range(3):
    total = k * k
    print(total)
\end{code}
```

Each part of `highlight` is a step. Colors are built in for Python, Java, C, C++, JavaScript, R, Julia, MATLAB, SQL, Haskell, Rust, shell, and LaTeX. `\begin{quote}[by="...", source="..."]` sets a quotation, and `\begin{verse}[numbers=5]` keeps every line as you break it. `\alert<2>{...}`, `\accent<2>{...}`, and `\textcolor<2>{c1}{...}` color words at one step.

`\copyright{...}` puts a line at the foot of every slide and every page of the PDF.

## Text as in LaTeX

`--` and `---` make dashes, `~` a space that does not break, and `\"o`, `\'e`, `\H{o}`, `\c{c}`, `\v{s}`, `\L`, `\ss`, and their relatives work in text, titles, and names.

## Build it

The source is in `src/`. To make `dist/TangentDeck.html` from it:

```
npm install
npm run build
```

| File | What it does |
| --- | --- |
| `engine.js` | Reads a deck, draws and plays the slides. A published page carries this and nothing else from here |
| `editor.html`, `editor.js`, `page.css` | The window, the source panel, and typing help |
| `files.js` | Folders, saving, earlier versions |
| `figure.js`, `graph.js`, `box.js`, `panel.js`, `tools.js` | The panels |

To test it, with Python, Chrome, and Poppler (for `pdftotext` and `pdffonts`) installed:

```
pip install -r tests/requirements.txt
python3 tests/run.py
```

## How it was made

Matthew Badger designed TangentDeck: what it does, how it looks, and what was left out. Claude, an AI model made by Anthropic, wrote all of the code under Matthew Badger's direction, starting with the first versions in the summer of 2026. Claude also wrote most of the documentation and the sample lectures. The models were several versions of Claude Opus, from 4.8 to 5.6. Automated tests check the program. If you find a mistake, in the program or in a lecture, please write to tangentdeck@gmail.com.

## License

TangentDeck is copyright 2026 Matthew Badger, under the [Mozilla Public License 2.0](LICENSE). The decks you make are yours, and the samples are in the public domain: see [DECKS.md](DECKS.md). Included software and fonts are listed in [THIRD-PARTY.md](THIRD-PARTY.md).
