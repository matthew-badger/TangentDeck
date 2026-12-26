# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# The Graph panel: making a graph, changing one, and leaving alone what it does not show
from common import *
from playwright.sync_api import sync_playwright
ok = lambda n, c, x='': print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1600, 'height': 900}); W = pg.wait_for_timeout; er = []; pg.on('pageerror', lambda e: er.append(str(e))); pg.add_init_script(MET); pg.goto(EDITOR); W(900)
    live = lambda: pg.evaluate('TD.live()'); warns = lambda: pg.evaluate('TD.parsed.warnings'); up = lambda: pg.query_selector('.td-graph') is not None; done = lambda: (pg.click('[data-act=ok]'), W(600))
    def load(s, si=0): pg.evaluate('([s,i])=>{TD.load(s,i)}', [s, si]); W(400)
    def put(k, v): pg.fill('#gr-' + k, v); W(450)
    more = lambda: pg.evaluate("document.querySelectorAll('.td-graph details').forEach(d=>d.open=true)")
    look = lambda: pg.evaluate("document.querySelector('.td-graph .td-this canvas').toDataURL()")
    pg.keyboard.press('e'); W(500)
    # a new one, from the toolbar
    load('\\slide{A}\nThe graph\n'); pg.evaluate("TD.caretToLine(1)"); pg.click('[data-onclick=openGraph]'); W(500); ok('the button opens it', up()); a = look(); ok('no field runs under the preview', pg.evaluate("(()=>{const e=document.querySelector('.td-graph .td-r').getBoundingClientRect().left;return [...document.querySelectorAll('.td-graph .td-l input, .td-graph .td-l select')].every(i=>i.getBoundingClientRect().right<=e)})()"))
    put('f', 'sin(x)'); ok('the preview follows', look() != a)
    put('x0', '-pi'); put('x1', 'pi'); put('a0', '0'); put('a1', 'pi/2'); put('points', '1'); pg.screenshot(path='graph1.png'); done(); s = live()
    ok('written below the text', '\nThe graph\n\\begin{plot}\n' in s and '\\end{plot}' in s, s); ok('with its settings', all(('\n' + l + '\n') in s for l in ('f = sin(x)', 'domain = -pi:pi', 'area = 0:pi/2', 'points = 1')) and 'range' not in s, s); ok('and no problems', warns() == [], str(warns()))
    # what the panel does not show stays as it was written
    src = '\\slide{A}\nHi\n\n\\begin{plot}<1->[style = dashed]\n  % the parabola\n  f = x^2   % a comment\n  domain = -1:3\n  a = 1\n  secant = true\n  holes2 = 1\n  label = y=x^2 @ 2\n\\end{plot}\nAfter\n\\begin{plot}\nf = x\nsize = 400x300\n\\end{plot}\n'
    load(src); pg.evaluate('TD.toggleEditor()'); W(500); r = pg.locator('[data-ref=playerRef] [data-plot] canvas').nth(1).bounding_box(); pg.mouse.dblclick(r['x'] + 60, r['y'] + 60); W(900); ok('a double-click opens the graph that was clicked', up() and pg.input_value('#gr-f') == 'x')
    done(); ok('nothing changed, nothing written', live() == src, live()); W(400)
    pg.evaluate('TD.state.editor||TD.toggleEditor()'); W(500); pg.evaluate('TD.caretToLine(5)'); pg.click('[data-onclick=openGraph]'); W(500); ok('the button opens the one at the cursor', pg.input_value('#gr-f') == 'x^2'); more()
    ok('other settings are listed', pg.input_value('#gr-other') == 'holes2 = 1', pg.input_value('#gr-other'))
    put('f', 'x^2-1'); pg.screenshot(path='graph2.png'); done(); s = live(); ok('one line changes, the rest stays', s == src.replace('f = x^2   %', 'f = x^2-1   %'), s)
    # a formula that cannot be read
    pg.evaluate('TD.caretToLine(5)'); pg.click('[data-onclick=openGraph]'); W(500); put('f', 'x^^2'); ok('a bad formula is said beside the graph', pg.inner_text('#gr-err').strip() != '', pg.inner_text('#gr-err')); pg.click('[data-act=ok]'); W(300); ok('and is not written without asking', up() and 'x^^2' not in live())
    pg.keyboard.press('Escape'); W(200); ok('Esc asks first', up()); pg.keyboard.press('Escape'); W(400); ok('then drops', not up() and live() == s)
    # two on a slide, equal units, a range, taking one out
    pg.evaluate('TD.caretToLine(5)'); pg.click('[data-onclick=openGraph]'); W(500); pg.click('#gr-tabs [data-tab] >> nth=1'); W(500); ok('tabs lead to the other graph', pg.input_value('#gr-f') == 'x'); pg.check('#gr-equal'); W(400); put('y0', '-1'); ok('half a range is asked about', 'both' in pg.inner_text('#gr-err').lower(), pg.inner_text('#gr-err')); put('y1', '2'); done(); s = live(); ok('equal units and a range', 'aspect = equal' in s and 'range = -1:2' in s and warns() == [], s + str(warns()))
    pg.evaluate('TD.caretToLine(5)'); pg.click('[data-onclick=openGraph]'); W(500); pg.click('[data-do=remove]'); W(500); done(); s = live(); ok('Remove', s.count('\\begin{plot}') == 1 and 'the parabola' not in s and 'After' in s, s)
    # from the Insert menu, in a column
    load('\\slide{A}\n\\begin{columns}[1 1]\nLeft\n\\columnbreak\nRight\n\\end{columns}\n'); pg.evaluate('TD.caretToLine(4)'); pg.keyboard.press('ControlOrMeta+k'); W(300); pg.keyboard.type('graph'); W(200); pg.click('.td-it >> nth=0'); W(600); ok('Insert opens it', up()); done(); s = live(); ok('in its column, no wider than it', 'Right\n\\begin{plot}' in s and warns() == [], s + str(warns()))
    # tangent line, secant line, rectangles
    load('\\slide{A}\nHi\n'); pg.evaluate('TD.caretToLine(1)'); pg.click('[data-onclick=openGraph]'); W(500); more(); a = look(); num = lambda: pg.is_checked('#gr-readout')
    pg.check('#gr-tangent'); W(450); t = look(); ok('a tangent line, without numbers', t != a and not num()); pg.check('#gr-secant'); put('step', '1'); ok('a secant line, with its numbers', look() != t and num()); pg.screenshot(path='graph3.png'); pg.uncheck('#gr-readout'); W(450)
    done(); s = live(); ok('written as settings', all(('\n' + l + '\n') in s for l in ('tangent = true', 'secant = true', 'h = 1', 'readout = false')) and warns() == [], s + str(warns())); ok('and described', 'the tangent line at x = 1 and the secant line from x = 1 to x = 2' in pg.get_attribute('[data-ref=playerRef] [data-plot] canvas', 'aria-label'))
    pg.evaluate('TD.caretToLine(3)'); pg.click('[data-onclick=openGraph]'); W(500); ok('read back', pg.is_checked('#gr-tangent') and pg.is_checked('#gr-secant') and not num() and pg.input_value('#gr-step') == '1'); put('step', '0'); ok('h = 0 is asked about', 'h cannot be 0' in pg.inner_text('#gr-err'), pg.inner_text('#gr-err'))
    pg.uncheck('#gr-secant'); pg.uncheck('#gr-tangent'); put('step', '') if pg.is_enabled('#gr-step') else None; put('n', '6'); pg.select_option('#gr-rtype', 'mid'); W(450); put('a0', '0'); put('a1', '2'); pg.screenshot(path='graph4.png'); done(); s = live(); ok('rectangles', 'riemann = 6' in s and 'rtype = mid' in s and 'secant' not in s and warns() == [], s + str(warns()))
    # colors and line styles, for the lines that are there
    load('\\slide{A}\nHi\n'); pg.evaluate('TD.caretToLine(1)'); pg.click('[data-onclick=openGraph]'); W(500); more(); a = look(); lines = lambda: pg.evaluate("[...document.querySelectorAll('#gr-who [data-line]')].filter(b=>b.offsetWidth).map(b=>b.textContent)"); state = lambda: (pg.input_value('#gr-wide'), pg.evaluate("[...document.querySelectorAll('#gr-lines [aria-pressed=true]')].map(b=>b.dataset.line||b.dataset.dash||b.dataset.ink)"))
    ok('one curve, one line to style', lines() == ['First curve'] and state() == ('4', ['style', 'theme', 'solid']), str([lines(), state()]))
    rows = '(sel,other)=>{const b=[...document.querySelectorAll(sel)],r=b.map(x=>x.getBoundingClientRect()),o=document.querySelector(other).getBoundingClientRect(),t=x=>Math.round(x.top);return b.length==13&&r.every(x=>x.width>=24&&Math.abs(x.width-x.height)<.5)&&r.slice(0,9).every(x=>t(x)==t(r[0]))&&r.slice(9).every(x=>t(x)==t(r[9]))&&t(r[9])>t(r[0])&&Math.abs(o.top-r[9].top)<20}'
    ok('colors are round and large enough to hit: c1 to c9 in one row, the others in the next', pg.evaluate('([s,o])=>(' + rows + ')(s,o)', ['#gr-lines [data-ink]:not(.td-btn)', '#gr-ink']))
    pg.click('#gr-lines [data-ink=c2]'); pg.click('#gr-lines [data-dash=dotted]'); put('wide', '7'); ok('the preview shows it', look() != a and state() == ('7', ['style', 'c2', 'dotted']), str(state()))
    put('f2', 'x+1'); pg.check('#gr-tangent'); pg.check('#gr-secant'); W(450); ok('every line can be chosen', lines() == ['First curve', 'Second curve', 'Tangent line', 'Secant line'], str(lines()))
    pg.click('[data-line=style2]'); ok('a second curve starts dashed', state() == ('3', ['style2', 'theme', 'dashed']), str(state())); pg.click('#gr-lines [data-dash=solid]'); pg.click('[data-line="tangent.style"]'); pg.click('#gr-lines [data-ink=c4]'); pg.click('[data-line="secant.style"]'); pg.fill('#gr-ink', '#123456'); W(450); pg.screenshot(path='graph5.png')
    done(); s = live(); ok('styles are written', all(('\n' + l + '\n') in s for l in ('style = c2, dotted, 7', 'style2 = solid', 'tangent.style = c4', 'secant.style = #123456')) and warns() == [], s + str(warns()))
    pg.evaluate('TD.caretToLine(3)'); pg.click('[data-onclick=openGraph]'); W(500); ok('and read back', state() == ('7', ['style', 'c2', 'dotted']) and pg.evaluate("document.querySelector('#gr-lines').open"), str(state())); pg.click('#gr-lines [data-ink=theme]'); pg.click('#gr-lines [data-dash=solid]'); put('wide', '4'); pg.click('[data-line=style2]'); put('f2', ''); ok('a line that is gone is not styled', state()[1][0] == 'style', str(state())); done(); s = live(); ok('back to the theme leaves no line', '\nstyle =' not in s and warns() == [], s)
    # too many rectangles do not stop the browser
    for v in ('1000000000', 'many'): load('\\slide{A}\n\\begin{plot}\nf = x^2\nriemann = ' + v + '\n\\end{plot}\n'); w = warns(); ok('riemann = ' + v + ' is questioned', len(w) == 1 and 'at most 1000' in w[0], str(w))
    # the deck that a new lecture starts from
    pg.evaluate('TD.load(Lecture.starter,0)'); W(600); ok('the starter has no problems', warns() == [], str(warns())); ok('its graph has a tangent line alone', 'tangent = true' in live() and 'secant' not in live())
    pg.keyboard.press('Escape'); W(300); pg.evaluate('TD.closeDialog()'); pg.evaluate('TD.openBox()'); W(500); ok('so are those for a box', pg.evaluate('([s,o])=>(' + rows + ')(s,o)', ['.td-dots [data-c]', '#bx-any']))
    ok('no errors', not er, str(er)); b.close()
