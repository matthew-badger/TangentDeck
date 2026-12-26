/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// The Figure pop-up: JavaScript figures, written by hand or by an assistant, tried out before they reach the deck.

// Loops in code being tried get a time limit, so a slip cannot freeze the editor. Line numbers stay the same.
// (Strings, comments, and templates are passed over. If the result does not compile, the code runs as written.)
function guardLoops(code) {
  const G = 'window.Lecture.slow()';
  const end = (i) => { // past the string, comment, or template that starts at i, or i itself
    const c = code[i];
    if (c === '/' && code[i + 1] === '/') { const n = code.indexOf('\n', i); return n < 0 ? code.length : n; }
    if (c === '/' && code[i + 1] === '*') { const n = code.indexOf('*/', i + 2); return n < 0 ? code.length : n + 2; }
    if (c === '"' || c === "'" || c === '`') { for (let k = i + 1; k < code.length; k++) { if (code[k] === '\\') k++; else if (code[k] === c) return k + 1; } return code.length; }
    return i;
  };
  let out = '', i = 0;
  while (i < code.length) {
    const e = end(i); if (e > i) { out += code.slice(i, e); i = e; continue; }
    const m = /^(for|while)\s*\(/.exec(code.slice(i, i + 40));
    if (!m || /[\w$.]/.test(code[i - 1] || '')) { out += code[i++]; continue; }
    const a = i + m[0].length; let d = 1, k = a; const semi = [];
    while (k < code.length && d) { const n = end(k); if (n > k) { k = n; continue; } const c = code[k]; if (/[([{]/.test(c)) d++; else if (/[)\]}]/.test(c)) d--; else if (c === ';' && d === 1) semi.push(k); k++; }
    if (d) { out += code.slice(i); break; }
    const inner = (s) => guardLoops(s), last = k - 1;
    if (m[1] === 'while') out += m[0] + '(' + G + ',(' + inner(code.slice(a, last)) + ')))';
    else if (semi.length === 2) { const test = code.slice(semi[0] + 1, semi[1]); out += m[0] + inner(code.slice(a, semi[0])) + ';' + (test.trim() ? '(' + G + ',(' + inner(test) + '))' : G) + ';' + inner(code.slice(semi[1] + 1, last)) + ')'; }
    else out += code.slice(i, k);
    i = k;
  }
  return out;
}
function safeCode(code) {
  const g = guardLoops(code);
  try { new Function('{' + g + '\n}'); return g; } catch (e) { return code; }
}
window.Lecture.slow = () => { if (performance.now() - window.Lecture.figureStart() > 3000) throw new Error('a loop ran for more than 3 seconds, so it was stopped'); return true; };

const EXAMPLES = [
  ['Changes step by step', 'A curve, then its tangent line', '\\begin{js}[size=900x600, alt="The parabola y = x squared with the point (1, 1), then its tangent line there"]\nconst g = axes({ x: [-2, 3], y: [-1, 4] });\ng.curve(\'x^2\');\nif (local >= 1) {                    // the next step\n  g.line(0, -1, 1, 1, { extend: true, dash: true });\n  g.text(\'slope 2\', 2, 2.4, { color: \'tangent\' });\n}\ng.dot(1, 1);\n\\end{js}'],
  ['Votes from the room', 'Click to count the answers to a question', '\\begin{js}[size=900x600, hint="Click above a word to add a vote, and on the word to take one back", alt="A bar chart with three answers and the number of votes for each"]\nconst ANSWERS = [\'Yes\', \'No\', \'Not sure\'], COLORS = [\'c1\', \'c2\', \'c3\'];   // your own answers, up to four\nif (!state.votes) state.votes = ANSWERS.map(() => 0);\nconst wide = w / ANSWERS.length, base = h - 80, most = Math.max(10, ...state.votes);\nctx.textAlign = \'center\';\nANSWERS.forEach((word, k) => {\n  const mid = (k + 0.5) * wide, tall = state.votes[k] / most * (base - 90);\n  ctx.fillStyle = colors.grid; ctx.fillRect(mid - wide * 0.36, 60, wide * 0.72, base - 60);\n  ctx.fillStyle = colors[COLORS[k]]; ctx.fillRect(mid - wide * 0.36, base - tall, wide * 0.72, tall);\n  ctx.fillStyle = colors.ink; ctx.font = \'40px \' + fonts.text; ctx.fillText(word, mid, base + 50);\n  ctx.font = \'40px \' + fonts.code; ctx.fillText(state.votes[k], mid, 42);\n});\nonPointer((p) => {\n  if (p.type !== \'down\') return;\n  const k = Math.min(ANSWERS.length - 1, Math.max(0, Math.floor(p.x / wide)));\n  state.votes[k] = Math.max(0, state.votes[k] + (p.y < base ? 1 : -1)); redraw();\n});\n\\end{js}'],
  ['A timeline', 'Click a year to read what happened', '\\begin{js}[size=900x500, hint="Click a year", alt="A timeline of messages over a distance: the telegraph in 1844, the telephone in 1876, radio stations in 1920, two computers in 1969, and the World Wide Web in 1991"]\nconst DATES = [[1844, \'A telegraph message goes\', \'from Washington to Baltimore\'], [1876, \'Alexander Graham Bell\', \'patents the telephone\'],\n  [1920, \'Radio stations begin\', \'to broadcast every day\'], [1969, \'Two computers\', \'exchange a message\'], [1991, \'The World Wide Web\', \'opens to everyone\']];\nconst from = 1830, to = 2005, X = (year) => 50 + (year - from) / (to - from) * (w - 100), y = h - 130;\nif (state.on === undefined) state.on = 0;\nctx.textAlign = \'center\'; ctx.lineWidth = 5; ctx.strokeStyle = colors.axis;\nctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(w - 20, y); ctx.stroke();\nDATES.forEach(([year], k) => {\n  const on = k === state.on;\n  ctx.fillStyle = colors[on ? \'c2\' : \'c1\']; ctx.beginPath(); ctx.arc(X(year), y, on ? 22 : 14, 0, 2 * Math.PI); ctx.fill();\n  ctx.font = \'32px \' + fonts.code; ctx.fillText(year, X(year), y + 70);\n});\nconst [year, ...words] = DATES[state.on];\nctx.fillStyle = colors.c2; ctx.font = \'72px \' + fonts.code; ctx.fillText(year, w / 2, 90);\nctx.fillStyle = colors.ink; ctx.font = \'48px \' + fonts.text; words.forEach((line, k) => ctx.fillText(line, w / 2, 175 + 62 * k));\nonPointer((p) => {\n  if (p.type !== \'down\') return;\n  const far = DATES.map(([year]) => Math.abs(X(year) - p.x)); state.on = far.indexOf(Math.min(...far)); redraw();\n});\n\\end{js}'],
  ['Words to sort', 'Drag each word into its group', '\\begin{js}[size=900x600, hint="Drag each word into its group", alt="Six words to drag into two groups, nouns and verbs, with a count of the words in the right place"]\nconst GROUPS = [\'Nouns\', \'Verbs\'], WORDS = [[\'river\', 0], [\'arrive\', 1], [\'music\', 0], [\'forget\', 1], [\'idea\', 0], [\'sing\', 1]];   // each word and its group\nif (!state.at) { state.at = WORDS.map((q, k) => [(k + 0.5) * w / WORDS.length, 50]); state.hold = -1; }\nconst top = 110, wide = w / GROUPS.length, group = ([x, y]) => y < top ? -1 : Math.min(GROUPS.length - 1, Math.floor(x / wide));\nctx.textAlign = \'center\'; ctx.textBaseline = \'middle\';\nGROUPS.forEach((name, k) => {\n  ctx.strokeStyle = colors.accent; ctx.lineWidth = 4; ctx.strokeRect(k * wide + 10, top, wide - 20, h - top - 70);\n  ctx.fillStyle = colors.accent; ctx.font = \'38px \' + fonts.text; ctx.fillText(name, (k + 0.5) * wide, top + 40);\n});\nlet right = 0;\nWORDS.forEach(([word, k], i) => {\n  const ok = group(state.at[i]) === k; right += ok;\n  ctx.fillStyle = colors[ok ? \'c4\' : \'ink\']; ctx.font = \'42px \' + fonts.text; ctx.fillText(word, ...state.at[i]);\n});\nctx.fillStyle = colors.ink; ctx.font = \'34px \' + fonts.text; ctx.fillText(right === WORDS.length ? \'All in place\' : right + \' of \' + WORDS.length + \' in place\', w / 2, h - 28);\nonPointer((p) => {\n  if (p.type === \'down\') state.hold = state.at.findIndex(([x, y]) => Math.abs(x - p.x) < 80 && Math.abs(y - p.y) < 32);\n  if (p.type === \'up\') state.hold = -1;\n  if (!p.down || state.hold < 0) return;\n  state.at[state.hold] = [Math.max(60, Math.min(w - 60, p.x)), Math.max(30, Math.min(h - 100, p.y))]; redraw();\n});\n\\end{js}'],
  ['Several steps, moving smoothly', 'Rectangles under a curve, doubling each time', '\\begin{js}[size=900x600, frames=4, alt="Rectangles under the curve y = x squared from 0 to 2: 4, then 8, 16, and 32 of them"]\nconst COUNTS = [4, 8, 16, 32], n = COUNTS[local];\nconst f = (x) => x * x;\nonFrame((t) => {\n  const u = Math.min(t / 0.8, 1), e = 1 - Math.pow(1 - u, 3);   // 0 to 1, then it holds\n  ctx.clearRect(0, 0, w, h);\n  const g = axes({ x: [-0.5, 2.5], y: [-0.5, 4.5], equal: false });\n  const d = 2 / n;\n  ctx.fillStyle = colors.area; ctx.strokeStyle = colors.curve2; ctx.lineWidth = 2;\n  for (let k = 0; k < n; k++) {\n    const top = f((k + 1) * d) * e;\n    ctx.beginPath(); ctx.rect(g.X(k * d), g.Y(top), g.X(d) - g.X(0), g.Y(0) - g.Y(top)); ctx.fill(); ctx.stroke();\n  }\n  g.curve(f);\n  g.text(n + \' rectangles\', 0.1, 4, { size: 32 });\n});\n\\end{js}'],
  ['Plays by itself', 'A point runs along a curve twice, then rests', '\\begin{js}[size=900x600, alt="A point moves along the sine curve from left to right, with its height marked"]\nconst f = (x) => Math.sin(x);\nonFrame((t) => {\n  const T = 4, x = t < 2 * T ? -4 + 8 * ((t / T) % 1) : 1.5;     // two passes, then stay at 1.5\n  ctx.clearRect(0, 0, w, h);\n  const g = axes({ x: [-4, 4], y: [-2, 2] });\n  g.curve(f);\n  g.line(x, 0, x, f(x), { color: \'secant\' });\n  g.dot(x, f(x));\n});\n\\end{js}'],
  ['A slider', 'The parabola y = ax\u00b2 for any a', '\\begin{js}[size=900x540, sliders="a=-2:2:1:0.1", alt="The parabola y = a x squared, with a slider for a"]\nconst g = axes({ x: [-4, 4], y: [-3, 3] });\ng.curve((x) => input.a * x * x);\n\\end{js}'],
  ['A slider, in calculus', 'A secant line turns into the tangent line', '\\begin{js}[size=900x600, sliders="h=0:2:2:0.05", hint="Move h to 0", alt="The parabola y = x squared with its tangent line at (1, 1) and the secant line from there to the point where x is 1 + h, with a slider for h"]\nconst f = (x) => x * x, a = 1, tangent = 2 * a, h = input.h;      // h, not the height of the canvas\nconst g = axes({ x: [-1, 4], y: [-1, 9.5], equal: false });\ng.curve(f);\ng.line(a, f(a), a + 1, f(a) + tangent, { extend: true, dash: true });\nif (h > 0) {\n  const slope = (f(a + h) - f(a)) / h;\n  g.line(a, f(a), a + 1, f(a) + slope, { extend: true, color: \'secant\' });\n  g.dot(a + h, f(a + h), { color: \'secant\' });\n  g.text(\'secant slope \' + slope.toFixed(2), 0.15, 8.6, { color: \'secant\' });\n} else g.text(\'tangent slope \' + tangent, 0.15, 8.6, { color: \'tangent\' });\ng.dot(a, f(a));\n\\end{js}'],
  ['A slider that counts', 'Riemann sums with n rectangles', '\\begin{js}[size=900x600, sliders="n=1:64:4:1", hint="Move n to add rectangles", alt="Rectangles under the curve y = x squared from 0 to 2, with a slider for their number and the sum of their areas"]\nconst f = (x) => x * x, lo = 0, hi = 2, n = input.n, d = (hi - lo) / n;\nconst g = axes({ x: [-0.5, 2.5], y: [-0.5, 4.5], equal: false });\nlet sum = 0;\nctx.fillStyle = colors.area; ctx.strokeStyle = colors.curve2; ctx.lineWidth = 2;\nfor (let k = 0; k < n; k++) {\n  const x = lo + k * d, y = f(x);              // left ends; f(x + d) for right, f(x + d / 2) for the middle\n  sum += y * d;\n  ctx.beginPath(); ctx.rect(g.X(x), g.Y(y), g.X(d) - g.X(0), g.Y(0) - g.Y(y)); ctx.fill(); ctx.stroke();\n}\ng.curve(f);\nconst cut = (v) => { const t = Math.floor(v * 1e4 + 1e-6) / 1e4; return Math.abs(v - t) < 1e-9 ? String(t) : t.toFixed(4) + \'\u2026\'; };\ng.text(\'sum \' + cut(sum), 0.08, 4.1, { size: 32 });\ng.text(\'area \' + cut(8 / 3), 0.08, 3.6, { size: 32 });\n\\end{js}'],
  ['Dragging', 'Drag a point; its tangent line follows', '\\begin{js}[size=900x600, alt="The curve y = x cubed minus 3x with a point that can be dragged along it, and the tangent line there"]\nif (state.a === undefined) state.a = 0.5;\nconst f = (x) => x * x * x - 3 * x, slope = 3 * state.a * state.a - 3;\nconst g = axes({ x: [-3, 3], y: [-4, 4], equal: false });\ng.curve(f);\ng.line(state.a, f(state.a), state.a + 1, f(state.a) + slope, { extend: true, dash: true });\ng.dot(state.a, f(state.a), { r: 15 });\ng.text(\'slope \' + slope.toFixed(1), 0.3, 3.4);\nonPointer((p) => {\n  if (p.down) { state.a = Math.max(-2.2, Math.min(2.2, g.x(p.x))); redraw(); }\n});\n\\end{js}'],
  ['A random path', 'The same walk every time, drawn step by step', '\\begin{js}[size=900x600, alt="A random walk in the plane, drawn from its start at the origin"]\nlet seed = 7;\nconst random = () => (seed = seed * 16807 % 2147483647) / 2147483647;   // the same path every time\nconst path = [[0, 0]], N = 4000;\nfor (let k = 0; k < N; k++) {\n  const q = path[k], a = 2 * Math.PI * random();\n  path.push([q[0] + 5 * Math.cos(a), q[1] + 5 * Math.sin(a)]);\n}\nconst xs = path.map((p) => p[0]), ys = path.map((p) => p[1]);\nconst lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];\nconst s = Math.min((w - 60) / (hi[0] - lo[0]), (h - 60) / (hi[1] - lo[1]));      // fit it to the canvas\nconst X = (p) => w / 2 + (p[0] - (lo[0] + hi[0]) / 2) * s, Y = (p) => h / 2 + (p[1] - (lo[1] + hi[1]) / 2) * s;\nonFrame((t) => {\n  const m = Math.min(N, Math.floor(t / 6 * N));\n  ctx.clearRect(0, 0, w, h);\n  ctx.strokeStyle = colors.curve; ctx.lineWidth = 2; ctx.beginPath();\n  for (let k = 0; k <= m; k++) ctx.lineTo(X(path[k]), Y(path[k]));\n  ctx.stroke();\n  ctx.fillStyle = colors.alert; ctx.beginPath(); ctx.arc(X(path[m]), Y(path[m]), 9, 0, 2 * Math.PI); ctx.fill();\n});\n\\end{js}']
];
const WAYS = [['auto', 'Let the assistant choose', 'Choose what makes the point best: a still picture, a change at each step, as the presenter advances (test local with literal numbers), or a motion that plays once and holds (onFrame). Prefer steps when the idea has stages.'],
  ['still', 'Still picture', 'It does not move or change: one step.'],
  ['click', 'Changes step by step', 'It changes as the presenter advances. Test the variable local with literal numbers: step 0 is what shows first, and each later step waits for one more advance.'],
  ['play', 'Plays by itself', 'It moves by itself. Use onFrame. Play once or twice, then hold a picture that makes the point; do not loop forever.'],
  ['slider', 'Slider', 'The viewer sets a number with a slider. Declare it in the options as sliders="name=least:greatest:start:step" and read input.name.'],
  ['drag', 'Dragging', 'The viewer drags something on the figure. Use onPointer, state, and redraw as in the instructions, and make the target at least 30 units wide.']];

// What an assistant needs to know to write a figure that works here.
function figureSpec(o) {
  const c = o.colors, dark = window.Lecture.themes.contrast(c.background, '#FFFFFF') > 4.5;
  return `# How a TangentDeck figure works

A figure is a block of plain JavaScript that draws on a canvas in a lecture slide. Answer with one code block that holds exactly this and nothing else inside it:

\\begin{js}[size=WIDTHxHEIGHT, alt="What the finished picture shows, in a sentence"]
...JavaScript...
\\end{js}

## Options in the brackets, separated by commas
- size=${o.w}x${o.h}: the canvas in slide units. A slide is 1920 by 1080. The space here is ${o.room} wide; keep the height at most 760.
- alt="...": required, for screen readers. Use no double quotes inside it.
- frames=n: the number of steps. Needed only when the code uses local other than by comparing it with literal numbers.
- sliders="a=0:3:1:0.1, n=1:50:10:1": sliders under the figure, as name=least:greatest:start:step.
- hint="Drag the red point": a short line under the figure that says how to use it. Give one whenever the viewer can drag, click, or move a slider.

## What the code can use (it is the body of a function; nothing needs importing)
- ctx, w, h: a 2D canvas context, already scaled for sharp screens, and the canvas size. Draw in these units. Never set canvas.width or canvas.height. The canvas is clear when the code starts.
- local: the step, starting at 0. Each time the presenter advances, the next step shows, up to the last. The number of steps is read from comparisons with literal numbers, such as local >= 1 and local >= 2, so write those numbers literally.
- The whole code runs again from the start each time local changes, a slider moves, or redraw() is called. So draw everything that belongs to the current step, not only what is new.
- state: an object that keeps its contents between runs while the slide is showing. Give values a start with if (state.a === undefined) state.a = 1;
- onFrame((t) => { ... }): runs the function on every screen refresh, with t in seconds since this run began. Call ctx.clearRect(0, 0, w, h) first inside it and draw the whole picture. It stops by itself. For a PDF, still=8 in the options prints the picture as it is at t = 8.
- input.a: the value of the slider named a.
- onPointer((p) => { ... }): the mouse or a finger on the canvas. p.type is 'down', 'move', 'up', or 'leave', p.down says whether it is pressed, and p.x, p.y are canvas units. To follow a drag: if (p.down) { state.a = ...; redraw(); }
- axes({ x: [-2, 2], y: [-1, 4] }): draws a grid, axes, and tick labels, and returns g, below. One unit is the same length both ways, and the window grows to fill the canvas. Add equal: false to stretch it instead, and grid: false or ticks: false to leave those out. For two graphs in one figure, give each its part of the canvas: box: [left, top, width, height].
  - g.X(x), g.Y(y) turn numbers into canvas units; g.x(px), g.y(py) go back. g.x0, g.x1, g.y0, g.y1 are the ends of the window.
  - g.curve(f, { color, width, dash: true, from, to }), where f is a function or a formula such as 'x^2'
  - g.area(f, a, b, { color }) shades between the curve and the horizontal axis
  - g.line(x1, y1, x2, y2, { color, width, dash, extend }); extend: true continues it across the window
  - g.arrow(x1, y1, x2, y2, { color, width }) for a vector; g.path([[x, y], ...], { color, width, fill, close }) for a path or a filled region
  - g.field(f): f(x, y) gives a slope for a slope field, or [u, v] for a vector field. g.solution(f, x0, y0, { color, time }) draws the solution of that equation through a point
  - g.dot(x, y, { color, r, open }) and g.text(words, x, y, { color, size, align, dx, dy })
- matrix([[1, 2], [3, 4]], px, py, { size, color, colors, places }): writes a matrix with its left middle at (px, py) in canvas units, and returns its width. colors takes one color name for each column.
- colors: use these names, so that the figure follows the slide theme. In g options give the name in quotes, such as color: 'c1'; with ctx write colors.c1.
  ${['ink', 'muted', 'background', 'accent', 'alert', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'curve', 'curve2', 'secant', 'tangent', 'point', 'axis', 'text', 'grid', 'area'].map((k) => k + ' ' + c[k]).join(', ')}
  c1 to c9 tell things apart; start with c1. ink is for text; area and grid are for fills and faint lines. The slide is ${dark ? 'dark' : 'light'}.

## Style
- It is seen from the back of a lecture room: text at least 28 units high, lines at least 3 wide, dots at least 9 in radius.
- For text drawn with ctx write ctx.font = '30px ' + fonts.code, or fonts.text for words in the typeface of the slides. Canvas text cannot show LaTeX; keep labels to a few plain characters such as x, f(x), or \u03b8.
- Keep labels inside the canvas and off the curves. Draw nothing decorative. Do not repeat the slide's title or text.
- Get the mathematics exactly right, and compute points from the formula rather than placing them by eye.
- Random pictures must come out the same each time: use a small seeded generator, not Math.random.
- No libraries, no network, no DOM elements, no timers other than onFrame.

## Example
${EXAMPLES[0][2]}
`;
}

Object.assign(Editor.prototype, {
  /* ---------- the figures in the source ---------- */
  jsLines(src, env) { // each js block, or plot: its lines, its slide, and its place among the slide's figures
    const l = src.split('\n'), p = window.Lecture.parse(src).slides, out = [], open = new RegExp('^\\s*\\\\begin\\{' + (env || 'js') + '\\}'), shut = new RegExp('^\\s*\\\\end\\{' + (env || 'js') + '\\}');
    p.forEach((s, k) => {
      let n = 0; const stop = p[k + 1] ? p[k + 1].line : l.length;
      for (let i = s.line; i < stop; i++) if (open.test(l[i])) { let j = i; while (j < stop - 1 && !shut.test(l[j])) j++; out.push({ line: i, end: j, slide: k, n: n++ }); i = j; }
    });
    return out;
  },
  jsBlock(src, line, env) { // what the engine read for the block on that line
    const at = this.jsLines(src, env).find((x) => x.line === line); if (!at) return null;
    const found = [], walk = (b) => (b || []).forEach((x) => { if (x.type === (env || 'js')) found.push(x); if (x.cols) x.cols.forEach(walk); walk(x.blocks); });
    const s = window.Lecture.parse(src).slides[at.slide]; walk(s.blocks);
    return found[at.n] ? { at: at, block: found[at.n], slide: s } : null;
  },
  // Options of the \begin{js} line, changed the way an image line is
  jsHead(head, change, spec) {
    let t = this.setOptions(head.replace(/\\begin\{js\}/, '\\beginjs'), change);
    if (spec !== undefined) t = t.replace(/^(\s*\\beginjs)\s*(?:<[^>]*>)?/, (m, c) => c + (spec ? '<' + spec + '>' : ''));
    return t.replace('\\beginjs', '\\begin{js}');
  },

  /* ---------- Figure ---------- */
  openFigure(line, fresh) {
    if (this.pending) this.refresh();
    const ta = this.taRef.current, src = this.live(), cur = src.slice(0, ta.selectionStart).split('\n').length - 1;
    const have = this.jsLines(src), here = have.find((e) => (typeof line === 'number' ? e.line === line : cur >= e.line && cur <= e.end)), on = have.filter((e) => e.slide === this.si);
    const F = this.fg = { src: src, start: src, si: here ? here.slide : this.si, line0: here ? here.end : cur, errs: [], ask: this.figAsk || (this.figAsk = { want: '', way: ['auto'], text: true }) };
    const B = (act, label, main) => '<button type="button" class="td-btn' + (main ? ' td-btn--primary' : '') + '" data-do="' + act + '">' + label + '</button>';
    const box = this.openDialog({
      title: 'Figures on this slide', ok: 'Done', done: () => this.finishFigures(), close: () => { clearTimeout(F.timer); if (F.ctrl) F.ctrl.destroy(); this.fg = null; },
      stay: () => { if (F.src === F.start && !F.dirty || F.warned) return false; F.warned = true; this.tell('Press Esc again to drop your changes.', true); return true; },
      body: '<div class="td-img td-fig"><div class="td-l"><div class="td-seg" role="group" aria-label="How to make it">' + [['ask', 'Describe it'], ['code', 'Code'], ['eg', 'Examples']].map((m) => '<button type="button" class="td-btn" data-mode="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' +
        '<div class="td-pane" data-pane="ask"><label class="td-fld"><span id="fg-ask"></span><textarea id="fg-want" rows="6"></textarea></label><div><span class="td-lab">How it moves</span><div class="td-ctl" style="flex-wrap:wrap;gap:10px">' + WAYS.map((m) => '<button type="button" class="td-btn" data-way="' + m[0] + '">' + m[1] + '</button>').join('') + '</div></div>' +
        '<label class="td-check"><input type="checkbox" id="fg-text"> Send this slide\u2019s text along, for context</label>' +
        '<ol class="td-how"><li>' + B('prompt', 'Copy prompt', 1) + ' <button type="button" class="td-link" data-do="see">Show it</button></li><li>Give it to ChatGPT, Claude, Gemini, or another assistant, and copy the reply</li><li>' + B('paste', 'Paste reply', 1) + '</li></ol><textarea id="fg-seen" class="td-src" readonly aria-label="The prompt" hidden></textarea>' +
        '<p class="td-say"><button type="button" class="td-link" data-do="spec">Copy the instructions alone</button> to keep in a project or custom assistant. Then you only have to describe the figure.</p></div>' +
        '<div class="td-pane" data-pane="code"><textarea id="fg-code" class="td-src" spellcheck="false" aria-label="Code" wrap="off"></textarea><div id="fg-err" role="status"></div><div class="td-ctl">' + B('paste', 'Paste reply') + B('fix', 'Copy a request to fix it') + '</div>' +
        '<label class="td-fld"><span>Description, for screen readers and the PDF</span><textarea id="fg-alt" rows="2"></textarea></label><label class="td-fld"><span>Sliders, as name=least:greatest:start:step</span><input id="fg-sl" spellcheck="false" placeholder="a=0:3:1:0.1"></label><label class="td-fld"><span>Hint under the figure, on how to use it</span><input id="fg-hint" placeholder="Drag the red point"></label></div>' +
        '<div class="td-pane" data-pane="eg"><p class="td-say">Each one is working code. Change its words, numbers, and formulas to your own.</p><ul class="td-list">' + EXAMPLES.map((x, i) => '<li><button type="button" data-eg="' + i + '"><span><b>' + x[0] + '</b><br>' + x[1] + '</span></button></li>').join('') + '</ul></div></div>' +
        '<div class="td-r"><div class="td-ctl td-tabs" id="fg-tabs"></div><div class="td-view td-live"><div></div></div>' +
        '<div class="td-ctl" id="fg-ctl"><label class="td-ctl">Size <input type="number" id="fg-w" min="100" max="1920" step="10" aria-label="Width"></label><label class="td-ctl">by <input type="number" id="fg-h" min="60" max="1000" step="10" aria-label="Height"></label><label class="td-ctl">Appears <select id="fg-from"></select></label><button type="button" class="td-btn" data-do="remove">Remove</button></div>' +
        '<div class="td-ctl" id="fg-look"><span>Preview at</span><div class="td-seg" role="group" aria-label="Preview at step"></div><button type="button" class="td-btn" data-do="again">Play again</button><span id="fg-note" style="color:var(--td-soft)"></span></div></div></div>'
    });
    const q = (s) => box.querySelector(s);
    q('#fg-want').value = F.ask.want; q('#fg-text').checked = F.ask.text;
    box.addEventListener('click', (e) => {
      const at = (s) => { const x = e.target.closest(s); return x && box.contains(x) ? x : null; };
      const m = at('[data-mode]'), y = at('[data-way]'), g = at('[data-eg]'), t = at('[data-tab]'), k = at('[data-look]'), d = at('[data-do]'), f = at('.td-live [data-js]');
      if (m) this.figMode(m.dataset.mode, true);
      if (y) { // the first two stand alone; the others combine
        const w = y.dataset.way, alone = /auto|still/;
        let on = F.ask.way.indexOf(w) >= 0 ? F.ask.way.filter((k) => k !== w) : alone.test(w) ? [w] : F.ask.way.filter((k) => !alone.test(k)).concat(w);
        F.ask.way = on.length ? on : ['auto']; this.figAskDraw();
      }
      if (g) { this.takeFigure(EXAMPLES[+g.dataset.eg][2]); }
      if (t && t.dataset.tab !== String(this.figNow())) this.pickFigure(t.dataset.tab === 'new' ? null : +t.dataset.tab);
      if (k) { F.look = +k.dataset.look; this.lookFigure(); }
      if (f) { const i = [].indexOf.call(box.querySelectorAll('.td-live [data-js]'), f), e2 = this.jsLines(this.figSource()).find((x) => x.slide === F.si && x.n === i); if (e2 && e2.line !== this.figNow()) this.pickFigure(e2.line); }
      if (d) this.figDo(d.dataset.do);
    });
    box.addEventListener('input', (e) => {
      const el = e.target, id = el.id;
      if (id === 'fg-want') { F.ask.want = el.value; this.figAskDraw(); return; }
      if (id === 'fg-text') { F.ask.text = el.checked; this.figAskDraw(); return; }
      if (el.closest('.td-live')) return;   // a slider in the preview
      F.dirty = true; F.warned = F.sure = false; this.tell('');
      if (id === 'fg-code') F.code = el.value;
      if (id === 'fg-alt') F.alt = el.value;
      if (id === 'fg-hint') F.hint = el.value;
      if (id === 'fg-sl') F.sliders = el.value;
      if (id === 'fg-w') F.w = +el.value;
      if (id === 'fg-h') F.h = +el.value;
      if (id === 'fg-from') { F.spec = el.value === '' ? '' : el.value + '-'; F.look = null; }
      clearTimeout(F.timer); F.timer = setTimeout(() => this.fg === F && this.drawFigure(), id === 'fg-from' ? 0 : id === 'fg-code' ? 600 : 250);
    });
    q('#fg-code').addEventListener('paste', (e) => { // a whole reply can be pasted here as it is
      const t = e.clipboardData.getData('text/plain');
      if (/```|\\begin\{js\}/.test(t)) { e.preventDefault(); this.takeFigure(t); }
    });
    this.pickFigure(typeof line === 'object' && fresh ? null : here ? here.line : on.length && !fresh ? on[0].line : null);
  },
  figNow() { const F = this.fg; return F.edit ? F.line : F.code.trim() ? F.line + 1 : 'new'; },
  pickFigure(line) {
    const F = this.fg, box = this.dlg.box, q = (s) => box.querySelector(s);
    if (F.ready && !this.commitFigure()) return;
    F.ready = true;
    const g = line === null ? null : this.jsBlock(F.src, line), l = F.src.split('\n'), b = g && g.block;
    const kv = g ? window.Lecture.options((this.figHeadParts(l[line])[2] || '')).kv : {};
    Object.assign(F, { edit: !!g, dirty: false, sure: false, look: null, head: g ? l[line] : '\\begin{js}', line: g ? line : this.imageSpot(F.src, F.line0, F.si), end: g ? g.at.end : 0,
      code: g ? l.slice(line + 1, g.at.end).join('\n') : '', w: b ? b.w : 900, h: b ? b.h : 560, alt: b ? b.alt : '', hadAlt: !b || !!(b.alt || b.caption), sliders: kv.sliders || '', hint: kv.hint || '', frames: kv.frames || '', spec: g ? this.figHeadParts(l[line])[1] : '' });
    if (!g) { const t = this.jsBlock(l.slice(0, F.line + 1).concat('\\begin{js}[alt="x"]', '\\end{js}', l.slice(F.line + 1)).join('\n'), F.line + 1); F.room = t ? t.block.room : 1680; F.w = Math.min(900, F.room); }
    else F.room = b.room;
    this.tell(''); this.figFields(); this.drawFigure();
    this.figMode(g ? 'code' : 'ask', true);
  },
  figHeadParts(t) { const m = t.match(/^\s*\\begin\{js\}\s*(?:<([^>]*)>)?\s*(?:\[((?:"[^"]*"|[^\]])*)\])?/) || []; return ['', (m[1] || '').trim(), m[2] || '']; },
  figFields() {
    const F = this.fg, q = (s) => this.dlg.box.querySelector(s), put = (s, v) => { if (q(s).value !== String(v)) q(s).value = v; };
    put('#fg-code', F.code); put('#fg-alt', F.alt); put('#fg-sl', F.sliders); put('#fg-hint', F.hint); put('#fg-w', F.w); put('#fg-h', F.h);
  },
  figMode(m, focus) {
    const box = this.dlg.box; this.fg.mode = m;
    box.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    box.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== m; });
    this.figAskDraw();
    if (focus) { const el = box.querySelector(m === 'ask' ? '#fg-want' : m === 'code' ? '#fg-code' : '[data-eg]'); el.focus({ preventScroll: true }); }
  },
  figAskDraw() {
    const F = this.fg, q = (s) => this.dlg.box.querySelector(s), old = !!F.code.trim();
    q('#fg-ask').textContent = old ? 'What should change in this figure?' : 'What should the figure show?';
    q('#fg-want').placeholder = old ? 'Label the point, and make the tangent line appear in a second step' : 'The graph of y = x\u00b2 with a secant line through (1, 1) that turns into the tangent line there. Show its slope.';
    this.dlg.box.querySelectorAll('[data-way]').forEach((b) => b.setAttribute('aria-pressed', F.ask.way.indexOf(b.dataset.way) >= 0));
    if (!q('#fg-seen').hidden) q('#fg-seen').value = this.figPrompt();
  },

  /* ---------- to and from an assistant ---------- */
  figSpecText() { const F = this.fg; return figureSpec({ w: Math.min(F.w || 900, F.room), h: F.h || 560, room: F.room, colors: window.Lecture.figureColors(this.parsed.meta.themeColors) }); },
  figPrompt(err) {
    const F = this.fg, now = F.code.trim() ? this.figText().trim() : '', ways = WAYS.filter((m) => F.ask.way.indexOf(m[0]) >= 0 && !(now && m[0] === 'auto'));
    const s = this.parsed.slides, l = F.src.split('\n'), sl = window.Lecture.parse(F.src).slides, a = sl[F.si].line, z = sl[F.si + 1] ? sl[F.si + 1].line : l.length;
    const text = l.slice(a, z).join('\n').replace(/\\begin\{js\}[\s\S]*?\\end\{js\}/g, '(a figure is here)').trim();
    const ask = F.ask.want.trim() || (now ? '(say what should change)' : '(describe the figure)');
    const task = err ? 'This TangentDeck figure stops with an error. Fix it and send back the whole block.\n\nError' + (err.local > 0 ? ' at local = ' + err.local : '') + ': ' + err.text
      : (now ? 'Change a figure on a lecture slide, and send back the whole block.\n\nWhat to change: ' : 'Write a figure for a lecture slide.\n\nWhat it should show: ') + ask + (ways.length ? '\n\nHow it moves:\n' + ways.map((m) => '- ' + m[2]).join('\n') : '');
    return task + (now ? '\n\nThe figure now:\n\n' + now : '') + (F.ask.text && !err && text ? '\n\nThe slide it goes on, in TangentDeck\'s LaTeX-like source, for context only:\n\n' + text : '') + '\n\n' + this.figSpecText();
  },
  async figDo(act) {
    const F = this.fg, q = (s) => this.dlg.box.querySelector(s);
    if (act === 'prompt') {
      if (!F.ask.want.trim()) { this.tell(F.code.trim() ? 'First say what should change.' : 'First describe the figure.', true); q('#fg-want').focus(); return; }
      this.copyOut(this.figPrompt(), 'Prompt copied. Give it to an assistant, copy the reply, then press Paste reply.');
    }
    if (act === 'spec') this.copyOut(this.figSpecText(), 'Instructions copied.');
    if (act === 'fix') { const e = F.errs[0]; if (e) this.copyOut(this.figPrompt(e), 'Request copied, with the code and the error.'); else { this.figMode('ask', true); this.tell('Nothing is broken. Say what should change, then copy the prompt.'); } }
    if (act === 'see') { const s = q('#fg-seen'); s.hidden = !s.hidden; s.value = this.figPrompt(); }
    if (act === 'again') this.drawFigure(F.look);
    if (act === 'remove') this.removeFigure();
    if (act === 'paste') {
      let t = null;
      try { t = await navigator.clipboard.readText(); } catch (e) { }
      if (this.fg !== F) return;
      if (t && t.trim()) this.takeFigure(t);
      else { this.figMode('code', true); this.tell('Press ' + (/Mac/.test(navigator.platform) ? '\u2318' : 'Ctrl+') + 'V here to paste the reply.'); q('#fg-code').select(); }
    }
  },
  // instead: what to select for copying by hand, where the browser allows no other way
  copyOut(text, done, instead) {
    const by = () => { // where the browser does not hand over the clipboard
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;left:-999px;top:0'; this.dlg.box.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove();
      if (ok) { this.tell(done); return; }
      if (instead) { getSelection().selectAllChildren(this.dlg.box.querySelector(instead)); this.tell('Copy the selected text.', true); return; }
      const s = this.dlg.box.querySelector('#fg-seen'); this.figMode('ask'); s.hidden = false; s.value = text; s.focus(); s.select(); this.tell('Copy the selected text.', true);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => this.dlg && this.tell(done), by); else by();
  },
  // A reply, a block, or bare code. Options that come with it are taken too.
  takeFigure(t) {
    const F = this.fg; t = t.replace(/\r/g, '').replace(/\u00a0/g, ' ');
    const m = t.match(/^[ \t]*(\\begin\{js\}[^\n]*)\n([\s\S]*?)\n?[ \t]*\\end\{js\}/m), fences = (t.match(/```[^\n]*\n[\s\S]*?```/g) || []).map((x) => x.replace(/^```[^\n]*\n/, '').replace(/\n?```$/, '')).sort((a, b) => b.length - a.length);
    const code = m ? m[2] : fences.length ? fences[0] : t;
    if (/^\s*(<!doctype|<html|<svg|<script)/i.test(code)) { this.tell('That is a whole web page, not a figure. Copy the prompt and ask again.', true); return; }
    if (!m && !fences.length && !/[=;(]/.test(code)) { this.tell('There is no code in what was pasted.', true); return; }
    F.code = code.replace(/\s+$/, ''); F.dirty = true; F.sure = F.warned = false; F.look = null;
    if (m) {
      const o = window.Lecture.options(this.figHeadParts(m[1])[2]).kv, z = String(o.size || '').match(/^(\d+)\s*x\s*(\d+)$/);
      if (z) { const k = Math.min(1, F.room / z[1]); F.w = Math.round(z[1] * k); F.h = Math.round(z[2] * k); }
      if (o.alt) F.alt = o.alt; F.frames = o.frames || ''; F.sliders = o.sliders || ''; F.hint = o.hint || '';
    } else F.frames = '';
    this.figMode('code', true); this.figFields(); this.drawFigure();
    this.tell(F.errs.length ? '' : 'It runs. Try it on the right, then press Done.');
  },

  /* ---------- writing it ---------- */
  figText() {
    const F = this.fg, qu = (s) => '"' + s.replace(/(^|[\s([])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/\s*\n\s*/g, ' ').trim() + '"';
    const was = F.head, ch = { size: (F.w || 900) + 'x' + (F.h || 560), frames: F.frames ? F.frames : null, sliders: F.sliders.trim() ? qu(F.sliders) : null, hint: F.hint.trim() ? qu(F.hint) : null };
    if (F.alt.trim() || !F.edit) ch.alt = qu(F.alt); else ch.alt = null;
    return this.jsHead(was, ch, F.spec) + '\n' + F.code + '\n\\end{js}';
  },
  figSource() {
    const F = this.fg, l = F.src.split('\n');
    if (!F.code.trim() || F.edit && !F.dirty) return F.src;
    if (F.edit) l.splice(F.line, F.end - F.line + 1, ...this.figText().split('\n')); else l.splice(F.line + 1, 0, ...this.figText().split('\n'));
    return l.join('\n');
  },
  commitFigure() {
    const F = this.fg, q = (s) => this.dlg.box.querySelector(s);
    if (!F.dirty || !F.edit && !F.code.trim()) return true;
    clearTimeout(F.timer);
    if (!F.code.trim()) { this.tell('The code is empty. Press Remove to take the figure out.', true); return false; }
    if (!F.alt.trim() && F.hadAlt) { this.figMode('code'); this.tell('Describe the picture in a sentence.', true); q('#fg-alt').focus(); return false; }
    this.drawFigure();
    if (F.errs.length && !F.sure) { F.sure = true; this.figMode('code'); this.tell('This code stops with an error. Press again to keep it anyway.', true); return false; }
    F.src = this.figSource(); if (!F.edit) { F.edit = true; F.line++; }
    F.head = F.src.split('\n')[F.line]; F.end = F.line + F.code.split('\n').length + 1; F.line0 = F.end; F.dirty = false; return true;
  },
  removeFigure() {
    const F = this.fg;
    if (F.edit) { const l = F.src.split('\n'); l.splice(F.line, F.end - F.line + 1); F.src = l.join('\n'); F.line0 = Math.max(0, F.line - 1); }
    F.ready = false; F.code = '';
    const left = this.jsLines(F.src).filter((e) => e.slide === F.si);
    this.pickFigure(left.length ? left[0].line : null);
  },
  finishFigures() {
    const F = this.fg; if (!this.commitFigure()) return;
    const src = F.src, line = F.edit ? F.line : F.line0, si = F.si, same = src === F.start;
    this.closeDialog(); if (same) return;
    this.applyEdit(src, src.split('\n').slice(0, line + 1).join('\n').length); this.si = si; this.refresh();
  },

  /* ---------- the preview ---------- */
  drawFigure(look) {
    const F = this.fg, L = window.Lecture, box = this.dlg.box, q = (s) => box.querySelector(s), view = q('.td-live').firstElementChild;
    clearTimeout(F.timer);
    const src = this.figSource(), p = L.parse(src), slide = p.slides[Math.min(F.si, p.slides.length - 1)], now = this.figNow();
    const g = now === 'new' ? null : this.jsBlock(src, now);
    F.node = g; F.steps = slide.steps; F.errs = [];
    // run every step once out of sight, to find errors that wait for a later click
    if (g) {
      let at = 0; const d = document.createElement('div'), t = L.mountSlide(d, slide, p.meta, { prepare: safeCode, onFigure: (k, err, local) => { if (k === g.at.n && !F.errs.length) F.errs.push(this.figError(err, local)); } });
      for (at = 0; at <= slide.steps && !F.errs.length; at++) t.setStep(at);
      t.destroy();
    }
    if (F.ctrl) F.ctrl.destroy();
    F.ctrl = L.mountSlide(view, slide, p.meta, { prepare: safeCode, onFit: (k, scrolls) => { if (this.fg !== F) return; q('#fg-note').textContent = scrolls ? 'Too tall: this slide would scroll' : ''; q('#fg-note').className = scrolls ? 'td-bad' : ''; },
      onFigure: (k, err, local) => { if (this.fg === F && g && k === g.at.n && !F.errs.length) { F.errs.push(this.figError(err, local)); this.figErrors(); } } });
    const el = g && view.querySelectorAll('[data-js]')[g.at.n]; if (el) el.classList.add('td-this');
    q('#fg-ctl').style.visibility = q('#fg-look').style.visibility = g ? '' : 'hidden';
    const all = this.jsLines(src).filter((e) => e.slide === F.si);
    q('#fg-tabs').innerHTML = all.map((e, i) => '<button type="button" class="td-btn" data-tab="' + e.line + '" aria-pressed="' + (e.line === now) + '">Figure ' + (i + 1) + '</button>').join('') + '<button type="button" class="td-btn" data-tab="new" aria-pressed="' + (now === 'new') + '">+ New figure</button>';
    if (g) {
      const own = this.figOwn(), a = g.block.from, opt = (v, t, s) => '<option value="' + v + '"' + (s ? ' selected' : '') + '>' + t + '</option>', O = [opt('', 'with the text above it (' + (own.from ? 'step ' + own.from : 'start') + ')', !F.spec)];
      for (let k = 0; k <= Math.max(own.last + 1, F.spec ? a : 0); k++) O.push(opt(k, k ? 'at step ' + k + (k > own.last ? ', a new one' : '') : 'when the slide opens', F.spec && k === a));
      if (document.activeElement !== q('#fg-from')) q('#fg-from').innerHTML = O.join('');
      const row = []; for (let k = 0; k <= slide.steps; k++) row.push('<button type="button" class="td-btn' + (k >= a && k <= g.block.to ? ' td-seen' : '') + '" data-look="' + k + '" aria-label="' + (k ? 'Step ' + k : 'Start') + '">' + (k || 'start') + '</button>');
      q('#fg-look .td-seg').innerHTML = row.join('');
    }
    if (typeof look === 'number') F.look = look;
    this.lookFigure(); this.figErrors();
  },
  figOwn() { // the slide's steps, and where unmarked content is by now, when this figure has no steps of its own
    const F = this.fg, keep = [F.spec, F.code, F.dirty]; F.spec = ''; F.dirty = true; const at = this.figNow(); F.code = ' ;';
    const g = this.jsBlock(this.figSource(), at); F.spec = keep[0]; F.code = keep[1]; F.dirty = keep[2];
    return { from: g ? g.block.from : 0, last: g ? g.slide.steps : 0 };
  },
  lookFigure() {
    const F = this.fg, b = F.node && F.node.block;
    if (F.look === null || F.look > F.steps) F.look = b ? Math.min(F.steps, b.from) : F.steps;
    F.ctrl.setStep(F.look);
    this.dlg.box.querySelectorAll('[data-look]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.look === F.look));
  },
  figError(err, local) {
    const m = String(err && err.stack || '').match(/<anonymous>:(\d+):\d+/), n = this.fg ? this.fg.code.split('\n').length : 0, line = m && err.name !== 'SyntaxError' ? +m[1] - 2 : 0;
    return { text: ((err && err.message) || String(err)), line: line > 0 && line <= n ? line : 0, local: local || 0 };
  },
  figErrors() {
    const F = this.fg, el = this.dlg.box.querySelector('#fg-err'), e = F.errs[0], fix = this.dlg.box.querySelector('[data-do=fix]');
    el.className = e ? 'td-bad' : 'td-good';
    el.textContent = !F.code.trim() ? '' : e ? (e.line ? 'Line ' + e.line + ': ' : '') + e.text + (e.local ? ' (at local = ' + e.local + ')' : '') : 'Runs without errors' + (F.node && F.node.block.frames > 1 ? ' at all ' + F.node.block.frames + ' steps' : '');
    if (e && F.code.trim() && e.line) el.textContent += ' \u2014 ' + F.code.split('\n')[e.line - 1].trim().slice(0, 60);
    fix.hidden = !e;
  }
});
