# Instructions for an LLM: how to write a TangentDeck deck

**If you are a person:** you do not need to read this file. Give it to ChatGPT, Claude, Gemini, or another assistant, together with your notes, and ask for a talk. `start.html` (in the zip file, `Start here.html`) shows how, step by step.

**If you are an LLM:** the rest is for you. TangentDeck shows slides in a web browser. A deck is one plain text file in a language that looks like LaTeX with Beamer, but is smaller and has its own rules. A person has asked you for such a deck, or for a change to one. Use only the commands in this file. Anything else shows on the slide as typed.

## What to give back

- The whole deck in **one code block**, from the first line to the last, so that it can be copied at once. If you can save files for the person, a `.txt` file in UTF-8 takes the place of the code block
- After it, in a few lines: what the person should check, and what you left open
- If the topic, the audience, or the length is missing and you cannot guess it, ask first, in one short message. Otherwise start. One slide for each one or two minutes is usual, so 8 to 15 slides for a talk of 15 minutes. A talk that short needs no `\section` slides
- Never make up names, dates, data, quotations, or references. Where something is missing, write a clear placeholder such as `[date of the exam]` and mention it after the deck
- If a deck is too long for one reply, stop at the end of a slide, say so, and go on in the next reply
- To change a deck you were given, change only what was asked. Keep its comments, labels, colors, and figures. Give back the whole deck
- TangentDeck lists problems, such as `slide 3: \cite is not a command here, so it shows as typed`. If the person sends you some, fix every one and give back the whole deck

## The shape of a deck

```
\tangentdeck{0.1}
\title{Why Does Ice Float?}
\course{General Chemistry}
\author{Your name}
\date{October 5, 2026}
\theme{sky}
\scale{1.25}

\titleslide

\section{What we see}

\slide{A Glass of Ice Water}
Look at the ice cubes
\pause
\begin{itemize}
\item Most of each cube is \alert{under} the water
\item A small part stays above it
\end{itemize}
```

A slide starts with `\slide{Title}` and goes on until the next `\slide`, `\section`, `\titleslide`, or `\appendix`. Nothing closes it. There is no `\documentclass`, `\usepackage`, `\begin{document}`, or `\begin{frame}`.

## Rules that are different from LaTeX

1. **These stand on a line of their own**, with nothing before or after them: `\slide`, `\section`, `\titleslide`, `\pause`, `\heading`, `\columnbreak`, `\timer`, `\vspace`, `\includegraphics`, and every `\begin{...}` and `\end{...}`. The options in brackets stay on that line too, however long it gets
2. **Steps count from 0.** Step 0 is the slide as it opens. Each advance, a press of the right arrow, the space bar, or a remote, shows the next step. In Beamer it would be 1. So `<1->` means "from the first advance on"
3. **The name of a theorem or another box goes in braces**: `\begin{theorem}{Pythagoras}`. In square brackets it is lost
4. **`$` always starts a formula.** Write a price as `\$5`. Inside a formula a dollar sign does not work at all, not even `\$`, so write such a line as text: `2.5 × \$3 = \$7.50`. Write `\%`, `\&`, `\#`, and `\_` as in LaTeX
5. **`%` starts a comment only at the beginning of a line.** Never put a comment after text
6. **No Markdown.** `**bold**`, `#`, and `-` for a list show as typed
7. **Lists do not nest.** For a second level, begin the line of the `\item` with two spaces. Do this in `itemize` only, since `enumerate` goes on counting. So never indent the items of the first level
8. **No blank line inside a displayed formula**
9. **No `&` as a character inside a table.** Write "and"
10. **These do not exist**: `\cite`, `\ref`, `\label`, `\footnote`, `\textsc`, `\underline` in text, `\centering`, `\hspace`, `\newpage`, `\input`, `tikzpicture`, `figure`, `minipage`, `block`, `description`. Write a reference as words
11. Type quotation marks as “ ” and ’, not as two backticks. Any letter or sign in Unicode works

## Lines at the top

| Line | What it does |
| --- | --- |
| `\tangentdeck{0.1}` | The oldest version that can show the deck. Always write it first |
| `\title{...}`, `\author{...}`, `\date{...}` | For the title slide. If you do not know the name, write `Your name`. Leave out a date you do not know |
| `\course{...}` | The course or the event, in small letters on the title slide |
| `\theme{tangent}` | The look: `tangent` (white, teal, the default), `sky` (pale blue), `parchment` (cream), `chalkboard` (dark green), `midnight` (deep blue), `gallery` (almost black, for pictures) |
| `\scale{1.25}` | The size of all type, from 0.8 to 1.6. Use about 1.25 for a talk with mostly words, and leave it out when slides hold long formulas |
| `\copyright{© 2026 Your name}` | A line at the foot of every slide |
| `\footer{section}` | What the footer names: `section`, `slide`, `deck`, or `none` |
| `\slidenumbers{off}`, `\progressbar{off}`, `\chevron{off}` | Turns off the slide numbers, the bar at the foot, or the chevron › that shows when the next advance changes the slide |
| `\timers{advance}` | When timers start: `advance` (with the next advance, the default), `auto` (at once), or `click` (with a click on the timer) |
| `\newcommand{\dept}{Department of History}` | A command of your own for text and formulas, on one line. `\newcommand{\key}[1]{\textcolor{c2}{#1}}` takes words in braces |
| `\newmathcommand{\N}{\mathbb{N}}` | A command of your own for formulas only, in a line or displayed |

## Slides

| Line | What it makes |
| --- | --- |
| `\titleslide` | A slide with the title, author, and date |
| `\section{Name}` | A slide with the name of the section, which also shows in the footer |
| `\section*{Name}` | Changes the footer without a slide |
| `\slide{Title}` | A slide. Formulas work in the title. `\slide{}` has no title |
| `\slide[scale=1.4]{Title}` | Larger or smaller type on one slide, from 0.5 to 2. It multiplies `\scale` |
| `\slide[valign=center, align=center]{Title}` | `valign` is `top`, `center`, or `bottom`; `align` is `left`, `center`, or `right` |
| `\slide[pdf=off]{Title}` | Left out of the PDF |
| `\slide[label=proof]{Title}` | A name for links |
| `\appendix` | The slides after it are extra: they are not counted, and links lead to them |

`\goto{proof}{Why?}` in text makes a link to the slide with `label=proof`. A button there leads back. Check that every link has its label. `\href{https://arxiv.org}{the arXiv}` links to the web.

## Steps

- `\pause` on its own line: everything below it waits for the next advance. It works between paragraphs, between the items of a list, between the lines of an `align`, and inside boxes and columns. It does not work between the rows of a table
- `\uncover<2->{words}` shows words from step 2 on and keeps their place. `\only<1>{words}` shows them at step 1 alone and takes no room at other times
- `\begin{uncover}<2->` ... `\end{uncover}` and `\begin{only}<1>` ... `\end{only}` do the same for whole blocks
- `\alert<2>{words}`, `\accent<2>{words}`, and `\textcolor<2>{c1}{words}` color words at one step
- `<2>` is step 2 alone, `<1-3>` steps 1 to 3, `<2->` from step 2 on
- With `\pause`, do not count steps by hand. Use the numbers only when something has to come and go. Every step must change something

## Text and formulas

- A blank line starts a new paragraph. `\\` breaks a line. `\heading{Words}` is a small title inside a slide
- `\textbf{}`, `\emph{}`, `\texttt{}`, `\small{}`, `\large{}`, `\alert{}` (a strong color, for the one word that matters), `\accent{}`
- `\textcolor{c1}{}` to `\textcolor{c9}{}` work in text and in formulas. Use `c1` to `c4` first: they are the easiest to tell apart, also for color-blind readers. Give the same thing the same color through a whole computation
- `$...$` for a formula in a sentence. `\[ ... \]` or `$$...$$` for one on a line of its own. KaTeX sets them, so most of the mathematics of LaTeX works, with `cases`, `bmatrix`, `pmatrix`, and `array`
- `\begin{equation}`, `\begin{align}`, and `\begin{gather}` hold formulas with no `$` signs. They have no numbers and no `\label`. In `align`, a second column can hold reasons: `x &= 2 && \text{divide by 3}`
- `\medskip`, `\bigskip`, `\vfill`, and `\vspace{1em}` add space. They are rarely needed

```
\slide{Complete the Square}
\begin{align}
x^2+6x+5 &= \textcolor{c1}{x^2+6x+9}-9+5 \\
\pause
&= \textcolor{c1}{(x+3)^2}-4
\end{align}
```

## Lists, tables, columns

```
\slide{Two Ways to Travel}
\begin{columns}[5 7]
\begin{itemize}
\item Compare the times
\item Compare the costs
  \item Tickets
  \item Parking
\end{itemize}
\columnbreak
\begin{table}
& Train & Car
Time & 2 hours & 3 hours
Cost & \$40 & \$25
\end{table}
\end{columns}
```

- `itemize` and `enumerate` hold only items and `\pause`. `\item[a)]` sets a mark of your own
- In a table, every line is a row and `&` separates the cells. Give no column types. The first row is the heading, set in capitals. Put a unit there into a formula, as in `$\text{kg}$`, or it becomes KG. `\begin{table}[noheader]` has none
- `\begin{columns}[5 7]` divides the width in that ratio, and `\columnbreak` starts the next column. Two columns are best, three are possible. Do not put columns inside columns
- A `\pause` in the left column also delays the right one. `\begin{columns}[1 1, parallel]` counts the steps of each column by itself

## Boxes

- `theorem`, `lemma`, `proposition`, `corollary`, `definition`, `example`, `note`, `principle`, `conjecture`, `openproblem`, each with a name in braces or without one
- `question` and `challenge`, for the audience
- `proof`, which ends with a square
- `\begin{box}[color=c3]{Key idea}` has your own title and color

A practice problem with a clock, here 90 seconds. The clock starts with the next advance:

```
\slide{You Try}
\begin{youtry}[90]
Find all solutions of $x^2-5x+6=0$
\end{youtry}

\slide{You Try: Solution}
Solve $x^2-5x+6=0$
\begin{align}
(x-2)(x-3) &= 0 \\
\pause
x=2 \quad&\text{or}\quad x=3
\end{align}
```

`\begin{youtry}[time=off]` has no clock. `\timer{60}` is a clock alone, and `\timer[up]{}` counts up.

## Code, quotations, verse

```
\slide{Add the Numbers}
\begin{code}[python, numbers, highlight="1 | 2-3 | 4"]
total = 0
for k in range(10):
    total += k
print(total)
\end{code}
```

Each part of `highlight` is a step, and the first part shows as the slide opens. Languages with colors: `python`, `java`, `c`, `cpp`, `javascript`, `r`, `julia`, `matlab`, `sql`, `haskell`, `rust`, `shell`, `latex`. Keep lines under about 70 characters, or 35 in half a slide.

```
\slide[scale=1.4]{The Tyger}
\begin{verse}[numbers=2]
Tyger Tyger, burning bright,
In the forests of the night;
\end{verse}
\pause
\begin{quote}[by="Galileo Galilei", source="The Assayer"]
Philosophy is written in this grand book, the universe
\end{quote}
```

`verse` keeps every line as you break it. Quote only words you are sure of.

## Images

Use an image only if the person has one and gives its file name. Say after the deck which files have to be in which folder.

```
\slide{The Harbor in 1890}
\includegraphics[width=900, alt="Sailing ships at a long wooden pier"]{figures/harbor.jpg}

\slide[image=figures/harbor.jpg, panel=left, alt="Sailing ships at a long wooden pier", credit="City archive"]{Look at the Pier}
Words beside the image
```

- `width` is in units of the slide, which is 1920 wide and 1080 high. `alt` says what the image shows and is always needed
- `image=` on a slide fills the whole slide. With `panel=left` or `panel=right`, the words get that side to themselves
- PNG, JPEG, SVG, WebP, and GIF work. PDF files do not

## Graphs of a formula

```
\slide{A Parabola and Its Tangent Line}
\begin{plot}
f = x^2
domain = -1:3
range = -1:8
a = 1
tangent = true
label = y=x^2
size = 1200x700
alt = The parabola y = x squared with its tangent line at x = 1
\end{plot}
```

One setting to a line. All but `f` can be left out:

- `f` and `f2`: one or two formulas in `x`, such as `x^2`, `sin(x)/x`, `e^(-x)`, `sqrt(x)`, `ln(x)`, `abs(x)`. There are also the other trigonometric functions with their inverses, such as `atan(x)`, and `sinh`, `cosh`, `tanh`, `log10`, `cbrt`, and `floor`. These are not LaTeX and have no `$`
- `domain = a:b`, `range = a:b`, `xticks = pi/2`, `yticks = 1`, `grid = false`, `aspect = equal`
- `label`, `label2`, `xlabel`, `ylabel`, `caption`: a label is a formula without `$`. `label = y=x^2 @ 1.5` puts it at $x=1.5$
- `points = 1, 2` marks points on the curve, and `holes = 2` draws open circles
- `area = 0:2` shades under the curve. `riemann = 8` draws rectangles, with `rtype = left`, `mid`, or `right`
- `a` with `tangent = true` draws a tangent line. `a`, `h`, and `secant = true` draw a secant line
- `style = c1, 4, dashed` sets color, width, and dashes of the curve; also `style2`, `tangent.style`, and `secant.style`

The width is at most 1680, or about 800 in half a slide, and the height at most 760.

## Figures

For anything else that is drawn or moves, write JavaScript in a `js` block. Use a figure where moving something helps to understand it, not as decoration. A deck does not need one.

```
\slide{The Area of a Triangle}
\begin{js}[size=1200x700, sliders="b=1:8:6:0.5", hint="Move the slider to change the base", alt="A triangle of height 4 on a base that can change, with its area written above"]
const g = axes({ x: [0, 9], y: [0, 6] }), b = input.b;
g.path([[0, 0], [b, 0], [2, 4]], { color: 'c1', width: 5, fill: 'area', close: true });
g.text('base ' + b + ', height 4, area ' + 2 * b, 0.4, 5.3, { color: 'c1', size: 38 });
\end{js}
```

**In the brackets:** `size=WIDTHxHEIGHT` (at most 1680 by 760, about 800 wide in half a slide); `alt="..."`, always; `hint="..."`, how to use the figure, whenever it can be used; `sliders="name=least:greatest:start:step"`, several with commas between them; `still=8`, the second of an animation that the PDF shows; `frames=n`, the number of steps, only if the code uses `local` without comparing it with plain numbers. Use no double quotes inside a value.

**In the code**, which is the body of a function:

- `ctx`, `w`, `h`: a 2D canvas context and its size. Never change the size of the canvas
- `input.b`: the value of the slider `b`
- `local`: the step, from 0. Write the numbers out, as in `if (local >= 1) { ... }`. Each one adds a step
- The code runs again from the start at every step, at every move of a slider, and after `redraw()`. So always draw the whole picture
- `state`: an object that keeps its values between runs. Start with `if (state.x === undefined) state.x = 1;`
- `onPointer((p) => { ... })`: `p.x` and `p.y` in canvas units, `p.type` is `'down'`, `'move'`, `'up'`, or `'leave'`, and `p.down` is true while the button is pressed. To drag: `if (p.down) { state.x = g.x(p.x); redraw(); }`
- `onFrame((t) => { ... })`: an animation, with `t` in seconds. Begin with `ctx.clearRect(0, 0, w, h)` and draw everything. Let it play once or twice and stop
- `axes({ x: [-2, 2], y: [-1, 4] })` draws axes and returns `g`. Its options are `equal: false` (the two scales may differ), `grid: false`, `ticks: false`, and `box: [left, top, width, height]` for a part of the canvas
- `g.X(x)`, `g.Y(y)` turn numbers into canvas units; `g.x(px)`, `g.y(py)` go back
- `g.curve(f, { color, width, dash, from, to })`, where `f` is a function or a formula such as `'x^2'`; `g.area(f, a, b, { color })`; `g.line(x1, y1, x2, y2, { color, width, dash, extend })`; `g.arrow(x1, y1, x2, y2, { color, width })`; `g.path([[x, y], ...], { color, width, fill, close })`; `g.dot(x, y, { color, r, open })`; `g.text(words, x, y, { color, size, align, dx, dy })`
- `g.field(f)`: a slope field if `f(x, y)` gives a number, a vector field if it gives `[u, v]`. `g.solution(f, x0, y0, { color })` draws the solution through a point
- Curves, lines, areas, and paths are cut off at the edge of the axes. Dots and text are not, so keep them inside
- `matrix([[1, 2], [3, 4]], px, py, { size, color })` writes a matrix at a place in canvas units
- Colors by name, so that they fit every theme: `ink`, `muted`, `background`, `accent`, `alert`, `c1` to `c9`, `curve`, `axis`, `grid`, `area`. In the options of `g` write `'c1'`; with `ctx` write `colors.c1`
- `ctx.font = '32px ' + fonts.text`, or `fonts.code`. Text at least 28 high, lines at least 3 wide, dots at least 9 in radius. A canvas cannot show LaTeX

No libraries, no network, no page elements, no `setTimeout`. Random pictures use a small generator with a fixed seed, not `Math.random`. Compute positions from the formulas. Do not place them by eye.

## How much fits on a slide

Without `\scale`, a slide with a title holds about 12 short lines of about 100 characters. At `\scale{1.25}` it holds 10 lines of 85, and at 1.5 it holds 8 lines of 70. A displayed formula takes the room of two or three lines, and a box one more than its text. Type that does not fit is made smaller by itself, so nothing is cut off, but the back row suffers. Aim for half of what fits. Split a full slide in two.

## How to write good slides

These are good habits. What the person asks for comes first.

- One idea or one worked example to a slide. The title says what it is about
- Short, plain sentences in the active voice. A slide is not a page of notes
- No period at the end of a line of text. Periods only between sentences
- Large type that uses the slide. Give a slide with few words `[scale=1.3]` to `[scale=1.6]`, so that it is not empty below
- Use `\pause` for a reveal that matters, not before every line
- State a problem before solving it, and state it again on the slide with the solution. Show every step
- Follow a term through a computation with one color, `c1` to `c4`
- Now and then ask the audience something, with `question` or `youtry`
- Never talk about the slides themselves, as in "on this slide we will see"
- Do not end with a slide that only says "Thank you" or "Questions?" unless the person wants one

## A complete example

```
\tangentdeck{0.1}
\title{Why Does Ice Float?}
\course{General Chemistry}
\author{Your name}
\date{October 5, 2026}
\theme{sky}
\scale{1.25}

\titleslide

\slide[scale=1.4]{A Glass of Ice Water}
Most of an ice cube is under the water. A small part stays above it
\pause
\begin{question}
What decides how much stays above?
\end{question}

\slide[scale=1.3]{Two Densities}
\begin{definition}{Density}
Mass divided by volume: $\rho=\dfrac{m}{V}$
\end{definition}
\pause
\begin{table}
Material & Density in $\text{g/cm}^3$
\textcolor{c2}{Ice} & 0.92
\textcolor{c1}{Water} & 1.00
\end{table}

\slide[scale=1.3]{How Much Is Under Water?}
A floating block weighs as much as the water it pushes away
\begin{align}
\textcolor{c2}{\rho_{\text{ice}}}\,V &= \textcolor{c1}{\rho_{\text{water}}}\,V_{\text{under}} \\
\pause
\frac{V_{\text{under}}}{V} &= \frac{\textcolor{c2}{\rho_{\text{ice}}}}{\textcolor{c1}{\rho_{\text{water}}}}=\frac{\textcolor{c2}{0.92}}{\textcolor{c1}{1.00}}=0.92
\end{align}
\pause
So $92\%$ of the ice is under water

\slide[scale=1.1]{Try Other Materials}
\begin{columns}[5 7]
Cork has density $0.2$, and oak about $0.7$

\begin{question}
What happens when the density reaches $1$?
\end{question}
\columnbreak
\begin{js}[size=900x640, sliders="d=0.1:1:0.92:0.01", hint="Move the slider to change the density d", alt="A block floating in water. The part under water is as large as its density in grams per cubic centimeter"]
const d = input.d, side = 280, top = 300, left = (w - side) / 2, y = top - side * (1 - d);
ctx.fillStyle = colors.c2; ctx.globalAlpha = 0.85; ctx.fillRect(left, y, side, side);
ctx.fillStyle = colors.c1; ctx.globalAlpha = 0.25; ctx.fillRect(0, top, w, h - top); ctx.globalAlpha = 1;
ctx.strokeStyle = colors.c1; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, top); ctx.stroke();
ctx.fillStyle = colors.ink; ctx.font = '40px ' + fonts.text; ctx.textAlign = 'center';
ctx.fillText(Math.round(100 * d) + '% under water', w / 2, h - 20);
\end{js}
\end{columns}

\slide[scale=1.4]{You Try}
\begin{youtry}[60]
A block of wood has density $0.6$ g/cm³. How much of it is \alert{above} the water?
\end{youtry}

\slide[scale=1.4]{You Try: Solution}
A block of wood has density $0.6$ g/cm³. How much of it is \alert{above} the water?
\pause

Under water: $\dfrac{0.6}{1.00}=60\%$
\pause

Above water: $100\%-60\%=40\%$

\slide[scale=1.4]{What to Remember}
\begin{itemize}
\item A block floats if its density is less than that of water
\item The part under water equals the ratio of the densities
\end{itemize}
```

## Before you answer, check

1. Every `\begin` has its `\end` on the same slide, and each stands on a line of its own
2. Every command is in this file. No `\cite`, no `\footnote`, no Markdown
3. Every `$` that is not a formula is written `\$`, no `\$` is inside a formula, and every formula is closed
4. Names of theorems and boxes are in braces, and first-level items are not indented
5. Every figure, graph, and image has `alt`
6. Every `\goto` has a slide with that `label`
7. The mathematics and the facts are right, and nothing was made up
8. No slide is crowded
9. The whole deck is in one code block or one file, and starts with `\tangentdeck{0.1}`
