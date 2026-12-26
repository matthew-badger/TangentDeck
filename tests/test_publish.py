# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# A published page leaves out the fonts its deck does not use. Each deck is published with every font and played to the end.
# The fonts the browser really loaded there must all be in the ordinary page. The engine reads all built-in fonts ahead, which
# would hide what the deck needs, so that is turned off in the page called watch: there the browser loads a font when a word needs it.
from common import *
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import io
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
# two pictures are the same if no color differs by more than 2 of 255: the browser shades the strip at the foot a little differently at times
pic=lambda q:Image.open(io.BytesIO(q.screenshot())).convert('RGB')
alike=lambda a,b:max(m for _,m in ImageChops.difference(a,b).getextrema())<=2
HEAD='\\title{Fonts $\\mathfrak{g}$}\n\\author{Me}\n'
STILL=HEAD+r'''\titleslide
\section{A \textbf{section} with $\mathcal{F}$}
\slide{Alphabets}
$\mathbb{R}$, $\mathscr{L}$, $\mathsf{Sf}$, $\mathtt{tt}$, $\mathbf{v}$, $\boldsymbol{\alpha}$, $\mathit{fi}$
\[ \Biggl(\int_0^1 \frac{\sqrt{1+\dfrac{x^2}{y}}}{\Bigl[\sum_{k} a_k\Bigr]}\,dx\Biggr) \]
\pause
Some \emph{emphasis}, \textbf{bold}, and \texttt{code}
\slide{A quotation}
\begin{quote}[by="Someone"]
Words
\end{quote}
\begin{code}[python]
def f(x):  # a comment
    return x
\end{code}
\slide{A graph}
\begin{plot}
f = x^2
domain = -1:2
\end{plot}
'''
FIGURE=HEAD+r'''\slide{A figure}
\begin{js}[size=900x400, alt="Words"]
ctx.fillStyle = colors.ink;
ctx.font = 'italic 40px ' + fonts.text; ctx.fillText('Italic', 20, 60);
ctx.font = 'bold 40px ' + fonts.title; ctx.fillText('Bold', 20, 160);
ctx.font = '600 40px ' + fonts.code; ctx.fillText('Code', 20, 260);
\end{js}
'''
PLAIN='\\title{Plain}\n\\author{Me}\n\\titleslide\n\\slide{Words}\nOnly words here\n'
LAZY='FontFace.prototype.load=function(){return Promise.resolve(this)}'
LOADED="[...document.fonts].filter(f=>f.status==='loaded').map(f=>[f.family.replace(/[\"']/g,''),f.weight,f.style].join(' '))"
FACES="[...document.fonts].map(f=>[f.family.replace(/[\"']/g,''),f.weight,f.style].join(' '))"
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);c=b.new_context(viewport={'width':1280,'height':720});pg=c.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.goto(EDITOR);pg.wait_for_timeout(900)
    decks=[(f.stem.split(' - ')[0],f.read_text(encoding='utf-8')) for f in sorted(SAMPLES.glob('*.txt'))]+[('every alphabet',STILL),('a sans serif title',STILL.replace('\\author','\\fonts{title=Source Sans 3}\n\\author')),('gallery',STILL.replace('\\author','\\theme{gallery}\n\\author')),('words in a figure',FIGURE),('plain words',PLAIN)]
    for at,(name,src) in enumerate(decks):
        pg.evaluate('(s)=>TD.load(s,0)',src);pg.wait_for_timeout(300);page={};still=at>=12   # nothing moves in the decks written here, so pictures of them can be compared
        for k in ('watch','full','small')if still else ('watch','small'):
            t=pg.evaluate('(all)=>TD.publishedHTML(all)',k!='small');f=DEMO/f'fonts-{k}.html';f.write_text(t,encoding='utf-8');q=c.new_page();q.on('pageerror',lambda e:er.append(str(e)));k=='watch' and q.add_init_script(LAZY);q.goto(f.as_uri());q.wait_for_timeout(400);page[k]=(q,len(t)//1024)
        watch,small=page['watch'][0],page['small'][0];full=page['full'][0] if still else None;n=watch.evaluate('Lecture.parse(LECTURE_SOURCE).slides.reduce((a,s)=>a+s.steps+1,0)');same=True
        for i in range(n):
            watch.wait_for_timeout(700 if still else 70)     # the fades take a moment
            if still: small.wait_for_timeout(100);same=same and alike(pic(full),pic(small))
            for q,_ in page.values(): q.keyboard.press('ArrowRight')
        watch.wait_for_timeout(300);used,have=watch.evaluate(LOADED),small.evaluate(FACES);gone=[x for x in used if x not in have]
        ok(f'{name}: every font it loads is in the page',used and not gone,str(gone))
        if still: ok(f'{name}: looks the same',same)
        print('  ',name,page['watch'][1],'->',page['small'][1],'KB,',len(used),'fonts loaded,',len(have),'kept of',len(watch.evaluate(FACES)))
        if name=='plain words': ok('no math fonts in a deck without formulas',not any('KaTeX' in x for x in have),str(have))
        for q,_ in page.values(): q.close()
    ok('no errors',not er,str(er));b.close()
