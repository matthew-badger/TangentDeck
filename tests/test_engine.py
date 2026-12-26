# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# Small decks that each once went wrong
import re
from common import *
from playwright.sync_api import sync_playwright
ok = lambda n, c, x='': print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1600, 'height': 900}); W = pg.wait_for_timeout; er = []; pg.on('pageerror', lambda e: er.append(str(e))); pg.goto(EDITOR); W(900)
    def load(s, wait=400): pg.evaluate('(s)=>{TD.load(s,0)}', s); W(wait)
    Q = lambda e: pg.evaluate("(()=>{const R=document.querySelector('[data-ref=playerRef]');return " + e + "})()")
    gap = "(()=>{const [a,b]=[...R.querySelectorAll('.lec-p')].map(x=>x.getBoundingClientRect());return b.top-a.bottom})()"; g = {}
    for c in ('', '\\medskip', '\\bigskip', '\\vfill'): load('\\slide{A}\none\n\n' + c + '\n\ntwo\n'); g[c] = Q(gap)
    ok('medskip < bigskip < vfill', g[''] < g['\\medskip'] < g['\\bigskip'] and g['\\vfill'] > 300, str(g))
    load('\\slide{A}\n\\begin{js}[size=300x200, alt="on [0, 1] it rises"]\nctx.fillRect(0,0,9,9)\n\\end{js}\n'); ok('a bracket in alt text', Q("R.querySelector('canvas')?.getAttribute('aria-label')") == 'on [0, 1] it rises')
    load('\\slide{A}\n\\begin{table}\n$f(x)$ & b\n1 & 2\n\\end{table}\n'); ok('math in a table header keeps its case', Q("getComputedStyle(R.querySelector('th .katex')).textTransform") == 'none')
    load('\\slide{A}\none \\\\ two\n'); ok('a line break in text', Q("R.querySelector('.lec-p').innerText") == 'one\ntwo')
    load('\\newcommand{\\A}[1]{\\textcolor{c1}{#1}}\n\\slide{A}\n$\\A{x}$\n'); ok('a command of one\'s own, with a color', pg.evaluate('TD.slides.length') == 1 and Q("R.querySelectorAll('.katex-error').length") == 0 and Q("!!R.querySelector('.katex .lec-c1')"))
    load('\\slide{A}\n$\\frac{1}$\n', 1500); ok('a formula that cannot be read is reported', 'formula' in str(pg.evaluate('TD.parsed.warnings')), str(pg.evaluate('TD.parsed.warnings')))
    load('\\slide{A}\nx \\uncover<1->{$$x^2$$} y\n'); ok('display math that waits', Q("R.querySelectorAll('.katex-display').length") == 1)
    load('\\title{One}\n\\slide{A}\n\\goto{z}{go}\n\\slide[label=z]{Z}\nz\n'); pg.click('[data-ref=playerRef] .lec-goto'); W(300); a = Q("R.innerText.includes('Back to slide')"); load('\\title{Two}\n\\slide{A}\nx\n\\slide{B}\ny\n'); pg.evaluate('TD.player.jump(1)'); W(300); ok('the way back stays in its deck', a and not Q("[...R.querySelectorAll('button')].some(e=>e.textContent.includes('Back to slide')&&getComputedStyle(e).display!=='none')"))
    load('\\slide{A}\n\\timer[up]{2}\n\\slide{B}\nx\n'); pg.keyboard.press('ArrowRight'); W(3000); ok('a stopwatch stops at its limit', Q("R.querySelector('.lec-timer-digits').textContent") == '0:02')
    load('\\slide{A}\n\\begin{align}\nf(x)+1 &= b \\\\\n\\pause\n&= c+d \\\\\n&= e\n\\end{align}\n'); x = Q("[...R.querySelectorAll('.katex-html .mrel')].map(e=>Math.round(e.getBoundingClientRect().left))"); ok('equals signs line up after a pause', len(x) == 3 and max(x) - min(x) <= 1, str(x))
    plot = '\\slide{A}\n\\begin{plot}\nf = x^2\ndomain = -1:3\nrange = -1:5\n%ssize = 700x500\nalt = A parabola\n\\end{plot}\n'
    ink = lambda: Q("(()=>{const h=TD.meta.themeColors['plot.point'],k=[1,3,5].map(i=>parseInt(h.substr(i,2),16)),c=R.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i+3]>250&&k.every((v,j)=>Math.abs(d[i+j]-v)<3);return n})()")
    load(plot % '', 1200); a = ink(); load(plot % 'points = 2\n', 1200); b1 = ink(); load(plot % 'points = 2\na = 1\n', 1200); c1 = ink(); ok('points marks only what it names', a < 5 and b1 > 60 and c1 > 2 * b1, str([a, b1, c1]))
    # what the engine does not know is said in words, never left on the slide in silence
    def says(src, wait=400): load(src, wait); return pg.evaluate('TD.parsed.warnings')
    for n, src, word in (('in text', '\\slide{A}\nHello\\footnote{See Rudin} there\n', '\\footnote'), ('alone on a line', '\\slide{A}\n\\cite{rudin}\n', '\\cite'), ('in a list', '\\slide{A}\n\\begin{itemize}\n\\item \\underline{x}\n\\end{itemize}\n', '\\underline'),
            ('in a slide title', '\\slide{The \\textsc{title}}\nx\n', '\\textsc'), ('in a box title', '\\slide{A}\n\\begin{theorem}{\\textsc{Name}}\nx\n\\end{theorem}\n', '\\textsc'), ('in a table', '\\slide{A}\n\\begin{table}\na & \\foo{b}\n\\end{table}\n', '\\foo'), ('math outside a formula', '\\slide{A}\nLet \\alpha be\n', '\\alpha'), ('without its braces', '\\slide{A}\nsome \\small text\n', '\\small')):
        w = says(src); ok('an unknown command ' + n, len(w) == 1 and w[0].startswith('slide 1: ' + word + ' '), str(w))
    w = says('\\slide{A}\n$\\foo{x}+1$\n', 1500); ok('an unknown command in a formula', len(w) == 1 and '\\foo' in w[0], str(w))
    w = says('\\slide{A}\n\\begin{theorem}{T}\nx\n\\slide{B}\ny\n'); ok('an environment that is never closed', len(w) == 1 and w[0].startswith('slide 1: ') and '\\end{theorem}' in w[0], str(w))
    w = says('\\slide{A}\nx\n\\end{theorem}\n'); ok('an end without a beginning', w == ['slide 1: \\end{theorem} has no \\begin{theorem} on this slide'], str(w))
    w = says('\\slide{Erd\\H{o}s, Fran\\c{c}ois, na\\"{\\i}ve \\& $\\alpha\\cdot\\beta$}\n\\textbf{a} \\emph{\\alert<1>{b}} \\href{https://a.b/\\c}{c} \\(\\gamma\\) \\\\ d \\\\[6px] 5\\% \\$3 \\textbackslash x \\ss \\only<1>{$x$} \\large{e}\n\\[ \\delta \\]\n\\begin{code}[latex]\n\\foo{bar}\n\\end{code}\n', 1500); ok('and what it knows is not', w == [], str(w))
    for c in ('\\steps{3}', '\\autofit{1.4}', '\\spread{on}'): w = says('\\slide{A}\nx\n' + c + '\n'); ok(c + ' is gone, and it says so', any(c.split('{')[0] in q for q in w) and pg.evaluate('TD.slides[0].steps') == 0, str(w))
    for v, bad in (('0.1', 0), ('0.1.0', 0), ('0.0.9', 0), ('0.2', 1), ('0.10', 1), ('1', 1)): w = says('\\tangentdeck{' + v + '}\n\\slide{A}\nx\n'); ok('a deck for version ' + v, len(w) == bad and (not bad or 'asks for TangentDeck ' + v + ' or newer' in w[0]) and pg.evaluate('TD.slides.length') == 1, str(w))
    w = says('\\tangentdeck{new}\n\\slide{A}\nx\n'); ok('a version that is not a number', len(w) == 1 and 'such as 0.1' in w[0], str(w))
    ok('a new lecture says its version first', pg.evaluate("Lecture.starter.startsWith('\\\\tangentdeck{0.1}\\n') && Lecture.parse(Lecture.starter).warnings.length == 0"))
    pg.evaluate("TD.load('% a note\\n\\\\title{T}\\n\\\\slide{A}\\nx\\n',0)"); W(300); pg.evaluate("TD.state.editor||TD.toggleEditor()"); W(500); pg.evaluate("TD.insertSnippet('version')"); W(300); a = pg.evaluate('TD.live()'); pg.evaluate("TD.insertSnippet('version')"); W(300); ok('Insert puts it above the title, once', a.startswith('% a note\n\\tangentdeck{0.1}\n\\title{T}') and pg.evaluate('TD.live()') == a, a); pg.evaluate("TD.state.editor&&TD.toggleEditor()"); W(400)
    w = says('\\slide[maxscale=2]{A}\nx\n'); ok('maxscale is gone, and it says so', len(w) == 1 and 'maxscale' in w[0], str(w))
    # the chevron shows when the next advance leaves the slide, and a deck can turn it off
    seen = lambda: Q("(()=>{const c=getComputedStyle(R.querySelector('.lec-cue'));return c.display!='none'&&+c.opacity>.4})()"); two = '\\slide{A}\nx\n\\pause\ny\n\\slide{B}\nz\n'
    load(two); a = seen(); pg.keyboard.press('ArrowRight'); W(400); ok('the chevron waits for the last step', not a and seen())
    w = says('\\chevron{off}\n' + two); a = seen(); pg.keyboard.press('ArrowRight'); W(400); ok('a deck without the chevron', w == [] and not a and not seen(), str(w))
    w = says('\\chevron{of}\n' + two); ok('a chevron line that cannot be read', len(w) == 1 and 'write on or off' in w[0], str(w))
    pg.evaluate('TD.load(Lecture.starter,0)'); W(400); pg.evaluate("TD.insertSnippet('chevron')"); W(400); a = pg.evaluate('TD.live()'); ok('Insert turns the chevron off, in the line that is there', a.count('\\chevron{') == 1 and '\\chevron{off}' in a and not seen()); ok('a new lecture keeps that choice', '\\chevron{off}' in pg.evaluate('TD.freshDeck()'))
    # commands of one's own: \newcommand in text and in formulas, \newmathcommand only in formulas
    said = lambda: Q("[...R.querySelectorAll('.lec-p')].map(e=>e.innerText)")
    w = says('\\newcommand{\\dept}{Department of History} % the long name\n\\newcommand{\\who}[2]{\\textbf{#1} of the \\dept, room #2}\n\\newcommand{\\law}{$E=mc^2$}\n\\slide{At the \\dept}\nThe \\dept is here, and \\dept{}, too\n\n\\who{Ada}{$x^2$}\n\nSo \\law\n'); r = said()
    ok('a command of one\'s own works in text', w == [] and r[0] == 'The Department of History is here, and Department of History, too' and r[1].startswith('Ada of the Department of History, room') and Q("R.querySelector('.lec-p .lec-b').innerText") == 'Ada' and Q("R.querySelectorAll('.lec-p .katex').length") == 2, str([w, r]))
    ok('and in a slide title', Q("R.querySelector('.lec-h').innerText") == 'At the Department of History' and pg.evaluate("TD.parsed.slides[0].title") == 'At the Department of History')
    w = says('\\title{Notes of the \\dept}\n\\author{The \\dept}\n\\newcommand{\\dept}{Department}\n\\titleslide\n\\slide{A}\n\\begin{theorem}{\\dept}\nx\n\\end{theorem}\n\\begin{itemize}\n\\item one \\dept\n\\end{itemize}\n'); pg.evaluate('TD.player.jump(0)'); W(300); a = Q('R.innerText'); pg.evaluate('TD.player.jump(1)'); W(300); c = Q('R.innerText')
    ok('in the title lines above it, a box, and a list', w == [] and 'Notes of the Department' in a and 'The Department' in a and c.count('Department') >= 2 and 'dept' not in a + c, str([w, a, c]))
    w = says('\\newcommand{\\key}[1]{\\textcolor{c2}{#1}}\n\\slide{A}\nA \\key{word} and $\\key{x}+1$\n', 1500); ok('the same command in text and in a formula', w == [] and Q("!!R.querySelector('.lec-p>.lec-c2')") and Q("!!R.querySelector('.katex .lec-c2')"), str(w))
    w = says('\\newcommand{\\late}{\\uncover<1->{later}}\n\\slide{A}\nNow and \\late\n'); ok('steps inside a command of one\'s own count', w == [] and pg.evaluate('TD.slides[0].steps') == 1, str(w))
    w = says('\\newcommand{\\dept}{Department}\n\\slide{A}\n\\begin{code}\nprint(\\dept)\n\\end{code}\n\\textbackslash dept\n'); ok('code is left alone', '\\dept' in Q("R.querySelector('pre,.lec-code').innerText") and said() == ['\\dept'], str(said()))
    w = says('\\newmathcommand{\\RR}{\\mathbb{R}}\n\\slide{A}\n$x\\in\\RR$\n', 1500); ok('a math command works in a formula', w == [] and Q("R.querySelectorAll('.katex-error').length") == 0 and Q("!!R.querySelector('.katex .mathbb')"), str(w))
    w = says('\\newmathcommand{\\RR}{\\mathbb{R}}\n\\slide{A}\nThe set \\RR is large\n'); ok('and says so in text', len(w) == 1 and '\\RR works only in a formula' in w[0], str(w))
    w = says('\\newcommand{\\RR}{\\mathbb{R}}\n\\slide{A}\nThe set \\RR is large\n'); ok('math in a command used in text is named', len(w) == 1 and '\\RR contains \\mathbb, which works only in a formula' in w[0], str(w))
    w = says('\\newcommand{\\key}[1]{\\alert{#1}}\n\\slide{A}\nA \\key word\n'); ok('its braces are asked for', len(w) == 1 and '\\key needs its words in braces' in w[0], str(w))
    w = says('\\newcommand{\\loop}{a \\loop}\n\\slide{A}\nA \\loop\n'); ok('a command that uses itself', len(w) == 1 and '\\loop uses itself' in w[0], str(w))
    w = says('\\newcommand{\\alert}{x}\n\\slide{A}\nAn \\alert{old} one\n'); ok('a name that is taken', len(w) == 1 and '\\alert' in w[0] and 'another name' in w[0] and Q("R.querySelector('.lec-alert').innerText") == 'old', str(w))
    w = says('\\newcommand{\\dept}{Department\n\\slide{A}\nx\n'); ok('a definition that cannot be read', len(w) == 1 and '\\newcommand' in w[0] and 'on one line' in w[0] and pg.evaluate('TD.slides.length') == 1, str(w))
    w = says('\\newcommand{\\pair}[2][x]{(#1,#2)}\n\\slide{A}\nx\n'); ok('a default value', len(w) == 1 and 'takes no default' in w[0], str(w))
    w = says('\\newcommand{\\up}{\\pause}\n\\slide{A}\none\n\n\\up\n\ntwo\n'); ok('a command that needs its own line, inside one', len(w) == 1 and '\\up contains \\pause, which needs a line of its own' in w[0], str(w))
    w = says('\\slide{A}\none \\pause two\n'); ok('and in the middle of a line', len(w) == 1 and '\\pause needs a line of its own' in w[0], str(w))
    w = says('\\slide{A}\none\n\n\\newcommand{\\dept}{Department}\ntwo \\dept\n'); ok('a definition inside a slide does not split it', w == [] and pg.evaluate('TD.slides.length') == 1 and said() == ['one', 'two Department'], str([w, said()]))
    w = says('\\newcommand{\\H}{\\mathcal{H}}\n\\slide{A}\nErd\\H{o}s and $\\H$\n', 1500); ok('accents keep their letters', w == [] and said()[0].startswith('Erd\u0151s'), str([w, said()]))
    w = says('\\newmathcommand{\\RR}{\\mathbb{R}}\n\\slide{A}\n\\[ x\\in\\RR \\]\n\n$$ y\\in\\RR $$\n\n\\begin{align}\nz &\\in \\RR \\\\\n&= \\RR\n\\end{align}\n\n\\begin{equation}\nw\\in\\RR\n\\end{equation}\n', 1500); ok('a math command works in displayed formulas', w == [] and Q("R.querySelectorAll('.katex-error').length") == 0 and Q("R.querySelectorAll('.katex-display').length") == 4 and Q("R.querySelectorAll('.katex-html .mathbb').length") == 5, str([w, Q("R.querySelectorAll('.katex-html .mathbb').length")]))
    # c5 to c9
    more = '\\slide{A}\n' + ' '.join('\\textcolor{c%d}{w%d}' % (k, k) for k in range(5, 10)) + ' $\\textcolor{c7}{x}$\n\n\\begin{box}[color=c6]{B}\nx\n\\end{box}\n\n\\begin{plot}\nf = x^2\nstyle = c8, 5\nsize = 400x200\nalt = A curve\n\\end{plot}\n\n\\begin{js}[size=60x60, alt="a square"]\nctx.fillStyle = colors.c9; ctx.fillRect(0, 0, 60, 60);\n\\end{js}\n'
    w = says(more, 1500); hue = lambda q: Q("getComputedStyle(R.querySelector('%s')).color" % q); rgb = lambda h: 'rgb(%d, %d, %d)' % tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)); T = pg.evaluate('TD.meta.themeColors')
    ok('c5 to c9 in text, formulas, a box, a plot, and a figure', w == [] and all(hue('.lec-p .lec-c%d' % k) == rgb(T['c%d' % k]) for k in range(5, 10)) and hue('.katex .lec-c7') == rgb(T['c7']) and Q("(d=>'rgb('+[d[0],d[1],d[2]].join(', ')+')')([...R.querySelectorAll('canvas')].pop().getContext('2d').getImageData(20,20,1,1).data)") == rgb(T['c9']), str(w))
    names = pg.evaluate("Lecture.themes.available('').map(t=>t.name)"); ok('six built-in themes', names == ['tangent', 'sky', 'parchment', 'chalkboard', 'midnight', 'gallery'], str(names))
    low = pg.evaluate("(names)=>names.flatMap(n=>{const L=Lecture.themes,c=L.resolve(n).colors;return ['background',...Object.keys(c).filter(k=>/^(theorem|definition|example|note|proof|question|youtry)\\.fill$/.test(k))].flatMap(b=>[1,2,3,4,5,6,7,8,9].map(k=>[n,b,'c'+k,L.contrast(c['c'+k],c[b])]))}).filter(x=>x[3]<4.5)", names); ok('c1 to c9 can be read in every built-in theme, in boxes too', low == [], str(low))
    # how far apart two colors look (OKLab, times 100), as they are and as seen with red-green color blindness (Machado, Oliveira, Fernandes 2009)
    def linear(h): return [(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))]
    def mix(m, v): return [min(1, max(0, sum(a * b for a, b in zip(r, v)))) for r in m]
    def lab(v): c = [max(0, x) ** (1 / 3) for x in mix(((.4122214708, .5363325363, .0514459929), (.2119034982, .6806995451, .1073969566), (.0883024619, .2817188376, .6299787005)), v)]; return [sum(a * b for a, b in zip(r, c)) for r in ((.2104542553, .793617785, -.0040720468), (1.9779984951, -2.428592205, .4505937099), (.0259040371, .7827717662, -.808675766))]
    BLIND = (((.152286, 1.052583, -.204868), (.114503, .786281, .099216), (-.003882, -.048116, 1.051998)), ((.367322, .860646, -.227968), (.280085, .672501, .047413), (-.01182, .04294, .968881)))
    far = lambda a, b, m=None: 100 * sum((x - y) ** 2 for x, y in zip(*[lab(mix(m, linear(h)) if m else linear(h)) for h in (a, b)])) ** .5
    near = []; blind = []
    for n in names:
        c = pg.evaluate("(n)=>{const c=Lecture.themes.resolve(n).colors;return [1,2,3,4,5,6,7,8,9].map(k=>c['c'+k])}", n)
        for i in range(9):
            for j in range(i + 1, 9):
                if far(c[i], c[j]) < (14 if j < 4 else 7.5): near.append((n, i + 1, j + 1, round(far(c[i], c[j]), 1)))
                if j < 4 and min(far(c[i], c[j], m) for m in BLIND) < 6.5: blind.append((n, i + 1, j + 1))
    ok('the nine colors of a theme look different', near == [], str(near)); ok('and c1 to c4 also with red-green color blindness', blind == [], str(blind))
    own = lambda bg, rest='': '\\begin{theme}{mine}\nbase = tangent\nbackground = %s\n%s\\end{theme}\n\\theme{mine}\n' % (bg, rest); about = lambda w: [x for x in w if re.search(r'\bc([5-9]|10)\b', x)]
    w = says(own('#20102A') + more, 1500); c = pg.evaluate("[5,6,7,8,9].map(k=>Lecture.themes.contrast(TD.meta.themeColors['c'+k],TD.meta.themeColors.background))"); ok('a dark theme of one\'s own gets c5 to c9 that can be read', about(w) == [] and min(c) >= 4.5, str([w, c]))
    w = says(own('#20102A', 'c5 = #FFFFFF\n') + more, 1500); ok('its own c5 stays', pg.evaluate('TD.meta.themeColors.c5') == '#FFFFFF' and about(w) == [], str(w))
    w = says(own('#20102A', 'c5 = #302040\n') + '\\slide{A}\nx\n'); ok('its own c5 is checked', len(about(w)) == 1 and 'c5 on background' in about(w)[0], str(w))
    w = says(own('#7A7A7A') + '\\slide{A}\nx\n'); a = about(w); ok('no word about colors that nobody chose or used', a == [], str(a))
    w = says(own('#7A7A7A') + '\\slide{A}\nA \\textcolor{c9}{word}\n'); a = about(w); ok('but one in use that cannot be read is named', len(a) == 1 and 'color c9 is ' in a[0], str(w))
    w = says('\\slide{A}\nA \\textcolor{c10}{word}\n'); ok('c10 is unknown', len(w) == 1 and 'c1 to c9' in w[0], str(w))
    a = pg.evaluate("(()=>{const L=Lecture.themes,c=Object.assign({},L.resolve('tangent').colors,{background:'#20102A',ink:'#FFFFFF'});return L.blockText('x','tangent',c)})()"); ok('a theme written by the editor does not fix c5 to c9 for no reason', 'c5' not in a and 'background = #20102A' in a, a)
    ok('no errors', not er, str(er)); b.close()
