# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
import json
F=[];ok=lambda n,c,x='':(print(('PASS ' if c else 'FAIL ')+n,x if not c else ''))
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);cx=b.new_context(viewport={'width':1600,'height':900});cx.grant_permissions(['clipboard-read','clipboard-write']);pg=cx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));W=pg.wait_for_timeout;live=lambda:pg.evaluate('TD.live()')
    pg.add_init_script("localStorage.setItem('td@'+location.pathname.replace(/[^/]*$/,'')+':met','1')");pg.goto(EDITOR);W(900)
    # guard keeps meaning
    print(pg.evaluate(r"""[['let s=0;for(let i=0;i<5;i++){s+=i}return s',10],['let s=0;for(let i=0;i<5;i++)s+=i;return s',10],['let k=0;while(k<7)k++;return k',7],['let k=0;do{k++}while(k<3);return k',3],['let s=0;for(const x of [1,2])s+=x;return s',3],['let s="for (a;b;c)";for(;;){break}return s','for (a;b;c)'],['let c=0;for(let i=0,j=0;i<3&&j<9;i++,j+=2)for(let q=0;q<2;q++)c++;return c',6]].map(([c,v])=>[safeCode(c)!==c,new Function(safeCode(c))()===v])"""))
    # timers in the player
    def deck(s): pg.evaluate("(s)=>{TD.load(s,0)}",s);W(500)
    T=lambda:pg.evaluate("[...document.querySelectorAll('[data-ref=playerRef] [data-timer]')].map(b=>b.querySelector('.lec-timer-digits').textContent+(b.classList.contains('lec-timer--paused')?' paused':''))+' s'+TD.si+' st'+TD.step")
    Y='\\slide{A}\n\\begin{youtry}[60]\nx\n\\end{youtry}\n%s\\slide{B}\ny\n'
    deck(Y%'');W(1300);r=[T()];pg.keyboard.press('ArrowRight');W(1300);r.append(T());pg.keyboard.press('ArrowRight');W(300);r.append(T());pg.keyboard.press('ArrowLeft');W(300);r.append(T());pg.keyboard.press('ArrowRight');W(300);r.append(T());print(r)
    ok('waits, starts, leaves, returns, leaves',r[0]=='1:00 paused s0 st0' and r[1].startswith('0:5') and 'paused' not in r[1] and r[1].endswith('s0 st0') and 's1' in r[2] and r[3]=='1:00 paused s0 st0' and 's1' in r[4])
    deck('\\timers{auto}\n'+Y%'');W(1200);ok('auto',T().startswith('0:5'),T())
    deck('\\timers{click}\n'+Y%'');pg.keyboard.press('ArrowRight');W(300);ok('click: an advance leaves',' s1 ' in T(),T())
    deck(Y.replace('[60]','[60, start=auto]')%'');W(1200);ok('one timer auto',T().startswith('0:5'),T())
    deck('\\slide{A}\nx\n\\begin{only}<1->\n\\timer{90}\n\\end{only}\n\\slide{B}\ny');pg.keyboard.press('ArrowRight');W(1300);ok('a timer shown by an advance runs',T().startswith('1:2') and 'paused' not in T(),T())
    deck(Y%'\\pause\nanswer\n');pg.keyboard.press('ArrowRight');W(200);a=T();pg.keyboard.press('ArrowRight');W(200);ok('then the answer',a.endswith('st0') and T().endswith('st1'),a+T())
    deck('\\timers{x}\n'+Y%'');print(pg.evaluate('TD.parsed.warnings'))
    # examples all run
    deck('\\slide{Figures}\nSome text\n\\pause\nMore\n');pg.keyboard.press('e');W(400)
    pg.click('[data-onclick=openFigure]');W(500);pg.screenshot(path='f0.png')
    pg.fill('#fg-want','The sine curve with a moving point');pg.click('[data-way=play]');pg.click('[data-do=prompt]');W(200);clip=pg.evaluate('navigator.clipboard.readText()');open('prompt.txt','w',encoding='utf-8').write(clip);ok('prompt copied',clip.startswith('Write a figure') and 'moving point' in clip and 'Some text' in clip and 'copied' in pg.inner_text('.td-msg'),clip[:200])
    n=pg.evaluate('EXAMPLES.length')
    for i in range(n):
        pg.click('[data-mode=eg]');pg.click(f'[data-eg="{i}"]');W(1500);print('  ',i,pg.inner_text('#fg-err'),'|',pg.inner_text('.td-msg'));pg.query_selector('.td-live').screenshot(path=f'g{i}.png')
        if i==0: pg.click('#fg-look [data-look="1"]');W(300);pg.query_selector('.td-live').screenshot(path='g0b.png')
    # a reply with prose around it
    rep='Sure! Here it is:\n\n```latex\n\\begin{js}[size=2400x1200, sliders="a=0:3:1:0.5", alt="A line with slope a"]\nconst g = axes({ x: [-2, 2], y: [-2, 2] });\ng.curve((x) => input.a * x);\nif (local >= 2) g.dot(0, oops);\n\\end{js}\n```\n\nLet me know!'
    pg.evaluate('(t)=>navigator.clipboard.writeText(t)',rep);pg.click('[data-mode=ask]');pg.click('[data-pane=ask] [data-do=paste]');W(700);e=pg.inner_text('#fg-err');print('  ',e,pg.input_value('#fg-w'),pg.input_value('#fg-h'),pg.input_value('#fg-alt'));ok('error at a later click found','oops' in e and 'Line 3' in e and 'local = 2' in e);ok('scaled to fit',pg.input_value('#fg-w')=='1680' and pg.input_value('#fg-h')=='840');pg.screenshot(path='f1.png')
    pg.click('[data-do=fix]');W(200);c=pg.evaluate('navigator.clipboard.readText()');ok('fix request','oops' in c and 'stops with an error' in c)
    pg.click('[data-act=ok]');W(200);ok('asks before keeping an error','error' in pg.inner_text('.td-msg'))
    code=pg.input_value('#fg-code').replace('oops','0');pg.fill('#fg-code',code);pg.fill('#fg-w','900');pg.fill('#fg-h','560');W(900);ok('fixed',pg.inner_text('#fg-err')=='Runs without errors at all 3 steps',pg.inner_text('#fg-err'))
    print(pg.eval_on_selector_all('#fg-from option','o=>o.map(x=>x.textContent)'));pg.select_option('#fg-from','0');W(300);pg.screenshot(path='f2.png')
    # loop
    pg.fill('#fg-code','let k=0;\nwhile (true) { k++; }');W(9500);ok('endless loop stopped','3 seconds' in pg.inner_text('#fg-err'),pg.inner_text('#fg-err'));pg.fill('#fg-code',code);W(900)
    pg.click('[data-act=ok]');W(700);print(live());ok('written',"\\begin{js}<0->[size=900x560, sliders=\"a=0:3:1:0.5\", alt=\"A line with slope a\"]" in live());print(pg.evaluate('TD.parsed.warnings'))
    # slider on the slide, then arrows change slides again
    pg.evaluate('TD.toggleEditor()');W(500);pg.evaluate('document.activeElement.blur()');s=pg.query_selector('[data-ref=playerRef] .lec-slider input').bounding_box();pg.mouse.click(s['x']+s['width']*.83,s['y']+s['height']/2);W(200);v=pg.inner_text('[data-ref=playerRef] .lec-slider output');st=pg.evaluate('TD.step');pg.keyboard.press('ArrowRight');W(200);ok('slider moved, arrow advances',v=='2.5' and pg.evaluate('TD.step')==st+1,v);pg.screenshot(path='f3.png')
    c=pg.query_selector('[data-ref=playerRef] canvas').bounding_box();pg.mouse.dblclick(c['x']+50,c['y']+50);W(800);ok('double-click opens it',pg.query_selector('.td-fig') is not None and 'input.a' in pg.input_value('#fg-code'))
    pg.click('[data-mode=ask]');pg.fill('#fg-want','Make it blue');pg.click('[data-do=prompt]');W(200);c=pg.evaluate('navigator.clipboard.readText()');ok('change prompt','Change a figure' in c and 'input.a * x' in c and '(a figure is here)' in c)
    pg.fill('#fg-w','1000');W(600);pg.keyboard.press('Escape');W(200);ok('Esc asks first',pg.query_selector('.td-fig') is not None);pg.keyboard.press('Escape');W(500);ok('then drops','900x560' in live())
    # drag example works by pointer
    pg.evaluate("TD.state.editor&&TD.toggleEditor()");W(500);pg.evaluate("(s)=>{TD.load(s,0)}",live()+"\n\\slide{Drag}\nHere\n");W(400);pg.evaluate("TD.toggleEditor()");W(400);pg.evaluate("TD.navTo(1)");W(300);pg.click('[data-onclick=openFigure]');W(400);pg.click('[data-mode=eg]');pg.click('[data-eg]:has-text("Drag a point")');W(600);r=pg.query_selector('.td-this canvas').bounding_box()
    h=lambda:pg.evaluate("document.querySelector('.td-this canvas').toDataURL().length+document.querySelector('.td-this canvas').toDataURL().slice(3000,3400)");x=h();pg.mouse.move(r['x']+r['width']*.5,r['y']+80);pg.mouse.down();pg.mouse.move(r['x']+r['width']*.3,r['y']+90,steps=5);W(200);pg.mouse.up();ok('drag redraws',h()!=x);pg.click('[data-do=remove]');W(300);pg.click('[data-act=ok]');W(400);ok('one figure left',live().count('begin{js}')==1)
    pg.keyboard.press('ControlOrMeta+k');W(300);pg.keyboard.type('timers');W(200);pg.keyboard.press('Enter');W(500);ok('timers line','\\timers{auto}' in live(),live()[:200])
    print(er);b.close()
