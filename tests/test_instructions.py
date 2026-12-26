# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# docs/INSTRUCTIONS_FOR_LLM.md teaches an assistant the language of decks. What it says has to be true: its examples run
# without a problem, the names it lists exist, and the mistakes it warns about are mistakes.
from common import *
import re
from playwright.sync_api import sync_playwright
ok = lambda n, c, x='': print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
DOC = (ROOT / 'docs' / 'INSTRUCTIONS_FOR_LLM.md').read_text(encoding='utf-8')
decks = re.findall(r'^```\n(.*?)^```$', DOC, re.M | re.S)
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1600, 'height': 900}); W = pg.wait_for_timeout; er = []
    pg.on('pageerror', lambda e: er.append(str(e))); pg.on('console', lambda m: er.append(m.text) if m.type == 'error' and 'ERR_FILE' not in m.text else 0); pg.goto(EDITOR); W(900)
    says = lambda s: pg.evaluate('(s)=>Lecture.parse(s).warnings', s)
    # every figure, at every step, out of sight
    figures = lambda: pg.evaluate("""async()=>{const P=TD.parsed,out=[];for(const s of P.slides){const d=document.createElement('div');document.body.appendChild(d);const t=Lecture.mountSlide(d,s,P.meta,{onFigure:(k,e)=>{if(e)out.push('figure: '+(e.message||e))}});for(let k=0;k<=s.steps;k++)t.setStep(k);await new Promise(r=>setTimeout(r,60));t.destroy&&t.destroy();d.remove()}return out}""")
    pg.evaluate('(s)=>TD.load(s,0)', '\\slide{A}\n\\begin{js}[size=300x200, alt="a"]\nnothing.here = 1;\n\\end{js}\n'); W(300); ok('a broken figure is noticed', len(figures()) > 0)
    ok('there are examples', len(decks) >= 10, str(len(decks)))
    for d in decks:
        name = re.findall(r'\\slide(?:\[.*?\])?\{(.*?)\}', d)[-1]; pg.evaluate('(s)=>TD.load(s,0)', d); W(700); bad = pg.evaluate('TD.parsed.warnings'); small = []
        for i in range(pg.evaluate('TD.slides.length')):
            pg.evaluate('(i)=>{TD.player.jump(i);for(let k=0;k<TD.slides[i].steps;k++)TD.player.go(1)}', i); W(250)
            s = pg.evaluate("TD.state.status"); small += [s] if 'too tall' in s else []
        bad += figures()
        ok('example: ' + name, not bad and not small and not er, str([bad, small, er])); er.clear()
    # names
    for w in 'theorem lemma proposition corollary definition example note principle conjecture openproblem question challenge proof box quote verse'.split():
        s = says('\\slide{A}\n\\begin{%s}\nx\n\\end{%s}\n' % (w, w)); ok('box ' + w, w in DOC and not s, str(s))
    for w in 'python java c cpp javascript r julia matlab sql haskell rust shell latex'.split(): s = says('\\slide{A}\n\\begin{code}[%s]\nx\n\\end{code}\n' % w); ok('code ' + w, '`' + w + '`' in DOC and not s, str(s))
    for t in pg.evaluate("Lecture.themes.available('').map(t=>t.name)"): s = says('\\theme{%s}\n\\slide{A}\nx\n' % t); ok('theme ' + t, '`' + t + '`' in DOC and not s, str(s))
    for f in ('x^2', 'sin(x)/x', 'e^(-x)', 'sqrt(x)', 'ln(x)', 'abs(x)', 'atan(x)', 'sinh', 'cosh', 'tanh', 'log10', 'cbrt', 'floor'): s = says('\\slide{A}\n\\begin{plot}\nf = %s\nalt = a\n\\end{plot}\n' % (f if '(' in f or '^' in f else f + '(x)')); ok('graph of ' + f, '`' + f + '`' in DOC and not s, str(s))
    s = says('\\slide{A}\n\\begin{plot}\nf = x^2\nf2 = x\ndomain = 0:3\nrange = 0:9\nxticks = pi/2\nyticks = 1\ngrid = false\naspect = equal\nlabel = y=x^2 @ 1.5\nlabel2 = x\nxlabel = x\nylabel = y\ncaption = c\npoints = 1, 2\nholes = 2\narea = 0:2\nriemann = 8\nrtype = mid\na = 1\nh = 1\nsecant = true\nstyle = c1, 4, dashed\nstyle2 = c2\ntangent.style = c3\nsecant.style = c4\nalt = a\n\\end{plot}\n'); ok('graph settings', not s, str(s))
    # mistakes
    for w in re.findall(r'\\(\w+)`', DOC[DOC.index('**These do not exist**'):].split('\n')[0]): s = says('\\slide{A}\nx \\%s{y}\n' % w); ok('no \\' + w, len(s) == 1, str(s))
    ok('steps start at 0', pg.evaluate("Lecture.parse('\\\\slide{A}\\nx\\n\\\\pause\\ny').slides[0].steps") == 1)
    sub = pg.evaluate("Lecture.parse('\\\\slide{A}\\n\\\\begin{itemize}\\n\\\\item a\\n  \\\\item b\\n\\\\end{itemize}').slides[0].blocks[0].items.map(x=>x.sub)"); ok('two spaces make a second level', sub == [False, True], str(sub))
    b.close()
