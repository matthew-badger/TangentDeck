# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);pg=b.new_page(viewport={'width':1600,'height':900});er=[];pg.on('pageerror',lambda e:er.append(str(e)));W=pg.wait_for_timeout;live=lambda:pg.evaluate('TD.live()');G=lambda:[l for l in live().split('\n') if 'includeg' in l]
    code=lambda:pg.inner_text('#im-code').split('[')[0];opts=lambda s:pg.eval_on_selector_all(s+' option','o=>o.map(x=>[x.value,x.textContent,x.selected])')
    pg.add_init_script("localStorage.setItem('td@'+location.pathname.replace(/[^/]*$/,'')+':met','1')");pg.goto(EDITOR);W(900);pg.keyboard.press('e');W(400)
    pg.evaluate("TD.navTo(3)");W(300);pg.click('[data-onclick=openImage]');W(700);pg.screenshot(path='d0.png')
    print(opts('#im-from'));print(opts('#im-to'));print(' looks',pg.inner_text('#im-look').replace('\n',' '))
    pg.click('#im-tabs button >> nth=1');W(300);print('second',opts('#im-from'))
    pg.select_option('#im-from','2');W(400);ok('from 2',code()=='\\includegraphics<2->',code());ok('preview at 2',pg.get_attribute('[data-look="2"]','aria-pressed')=='true')
    pg.click('[data-look="1"]');W(400);pg.screenshot(path='d1.png');ok('hidden at 1','hidden' in pg.inner_text('.td-size'))
    pg.click('#im-tabs button >> nth=0');W(300);pg.select_option('#im-to','2');W(400);ok('first leaves at 2',code()=='\\includegraphics<0-1>',code());pg.screenshot(path='d2.png')
    pg.select_option('#im-to','1');W(200);ok('single step',code()=='\\includegraphics<0>',code());pg.select_option('#im-to','');W(200);ok('range gone, start kept',code()=='\\includegraphics<0->',code());pg.select_option('#im-from','');W(200);ok('spec removed',code()=='\\includegraphics',code());pg.select_option('#im-to','2');W(200)
    pg.fill('#im-w','600');W(200);ok('width keeps the range',code()=='\\includegraphics<0-1>',code())
    pg.focus('#im-from');pg.keyboard.press('ArrowDown');W(300);print('  arrow in menu',code());pg.keyboard.press('ArrowUp');W(200);print('  back',code());pg.select_option('#im-from','0');W(200);pg.select_option('#im-to','2');W(200)
    pg.click('[data-act=ok]');W(700);print('  ',*G(),sep='\n   ');ok('steps on slide',pg.evaluate('TD.slides[3].steps')==2);ok('no problems',pg.evaluate('TD.parsed.warnings.length')==0,str(pg.evaluate('TD.parsed.warnings')))
    # an image before the pauses does not push them later
    print(pg.evaluate(r"""['\\slide{A}\n\\includegraphics<2->[alt=""]{a.png}\none\n\\pause\ntwo\n\\pause\nthree','\\slide{A}\n\\includegraphics[alt=""]{a.png}\none\n\\pause\ntwo\n\\pause\nthree','\\slide{A}\none\n\\includegraphics<1->[alt=""]{a.png}'].map(s=>{const p=Lecture.parse(s);return [p.slides[0].steps,p.warnings]})"""))
    # themes
    pg.click('[data-onclick=openThemes]');W(1200);pg.screenshot(path='d3.png');pg.click('[data-t=sky]');W(400);pg.keyboard.press('Escape');pg.evaluate('TD.state.editor&&TD.toggleEditor()');W(500);pg.evaluate('document.activeElement.blur()');src=r'''\title{The Derivative}
\course{Calculus I}
\author{Your name}
\date{December 2026}
\theme{sky}
\titleslide
\section{Rates of Change}
\slide{The derivative as a limit}
\begin{columns}[6 6]
Text with \alert{alert}, \accent{accent}, $\textcolor{c1}{c_1}$ $\textcolor{c2}{c_2}$ $\textcolor{c3}{c_3}$ $\textcolor{c4}{c_4}$
\begin{itemize}
\item One point
\item Another
\end{itemize}
\begin{definition}{Derivative}
$f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}{h}$
\end{definition}
\begin{example}{}
Take $f(x)=x^2$
\end{example}
\columnbreak
\begin{plot}
f = x^2
f2 = x+1
domain = -1:3
range = -1:5
a = 1
h = 1
secant = true
tangent = true
size = 760x520
\end{plot}
\begin{table}
$x$ & $f(x)$
1 & 1
2 & 4
\end{table}
\end{columns}
'''
    pg.evaluate("(s)=>{TD.load(s,0)}",src);W(500)
    for i in range(3): pg.screenshot(path=f'e{i}.png');pg.keyboard.press('ArrowRight');W(500)
    print(pg.evaluate('TD.parsed.warnings'),er);b.close()
