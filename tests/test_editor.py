# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
import subprocess,time,os,shutil,glob
srv=subprocess.Popen([sys.executable,'-m','http.server','8771','--bind','127.0.0.1'],cwd='demo',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c or x else '')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);cx=b.new_context(viewport={'width':1600,'height':900},accept_downloads=True);cx.grant_permissions(['clipboard-read','clipboard-write']);pg=cx.new_page()
    er=[];pg.on('pageerror',lambda e:er.append(str(e)));W=pg.wait_for_timeout;live=lambda:pg.evaluate('TD.live()');st=lambda:pg.inner_text('[data-text=statusLabel]')
    pg.goto('http://localhost:8771/editor.html');W(1000)
    # v2 behavior, no folder
    pg.keyboard.press('ArrowRight');W(200);ok('arrows move slides when closed',pg.evaluate('TD.si')==1)
    ok('the logo and the icon are inside the file',pg.evaluate("!!document.querySelector('.ed-logo svg path')&&document.querySelector('link[rel=icon]').href.startsWith('data:')&&!document.querySelector('.ed-bar img')"))
    # the panel slides up to its place; the browser must not scroll it there first, or it jumps past the top and back
    pg.evaluate("window.tops=[];(function f(){const d=TD.drawerRef.current;tops.push([d.getBoundingClientRect().top,TD.stageRef.current.scrollTop]);if(tops.length<60)requestAnimationFrame(f)})()")
    pg.keyboard.press('/');W(600);ok('/ opens drawer',pg.evaluate('TD.state.editor'));r=pg.evaluate('tops');ok('the panel never passes the top',all(t[0]>=-.5 and t[1]==0 for t in r) and len(r)>20,str(r[:12]))
    pg.click('[data-onclick=newLecture]');W(150);pg.keyboard.type('My test');pg.keyboard.press('Enter');W(400);ok('New lecture',pg.evaluate('TD.lectureName')=='My test' and '\\titleslide' in live())
    ok('picker lists it',pg.input_value('[data-ref=pickRef]')=='My test')
    pg.click('[data-ref=filesRef]');W(300);pg.click('[data-do=copy]');W(150);pg.keyboard.press('Enter');W(400);ok('Make a copy',pg.evaluate('TD.lectureName')=='My test copy')
    pg.click('[data-ref=taRef]');pg.keyboard.press(END);pg.keyboard.type('\n\\slide{Typed');pg.keyboard.press('}');pg.keyboard.press('Enter');pg.keyboard.type('\\begin{itemize');pg.keyboard.press('}');pg.keyboard.press('Enter');pg.keyboard.type('\\item one $x^2');W(700)
    ok('brackets, $ and \\end close themselves',live().rstrip().endswith('\\slide{Typed}\n\\begin{itemize}\n  \\item one $x^2$\n\\end{itemize}'),repr(live()[-90:]))
    ok('colors match text',pg.evaluate("TD.hlRef.current.textContent.trimEnd()==TD.live().trimEnd()"));ok('preview follows typing',pg.evaluate("TD.slides[TD.si].title")=='Typed')
    v0=live();[pg.keyboard.press(UNDO) for _ in range(12)];W(500);v1=live();[pg.keyboard.press(REDO) for _ in range(12)];W(500);ok('undo and redo',v1!=v0 and live()==v0,repr(v1[-40:]))
    pg.click('[data-onclick=scaleUp]');W(600);ok('text size writes \\scale','\\scale{1.25}' in live() and pg.inner_text('[data-text=scaleLabel]')=='125%')
    pg.click('[data-onclick=fontUp]');W(100);ok('editor font size',pg.inner_text('[data-text=fontLabel]')=='26px');ok('one editor font',pg.evaluate("[TD.taRef,TD.hlRef].every(r=>getComputedStyle(r.current).fontFamily.includes('JetBrains Mono'))") and pg.query_selector('[data-ref=fontRef]') is None)
    pg.dblclick('[data-onpointerdown=onGrab]');W(500);ok('grip double-click halves',pg.evaluate('TD.dh')==620);pg.click('[title^="Full screen"]');W(400)
    g=pg.query_selector('[data-onpointerdown=onGrab]').bounding_box();pg.mouse.move(g['x']+300,g['y']+8);pg.mouse.down();pg.mouse.move(g['x']+300,g['y']+250,steps=4);pg.mouse.up();ok('drag the drawer',700<pg.evaluate('TD.dh')<900);pg.click('[title^="Full screen"]');W(400)
    # wrap a selection
    pg.evaluate("(()=>{const t=TD.taRef.current,i=t.value.indexOf('one');t.focus();t.setSelectionRange(i,i+3)})()");pg.click('[data-onclick=openInsert]');W(150);pg.click('[data-g=Text]');W(100);pg.click('.td-it:has-text("Alert")');W(500);ok('Insert wraps selection','\\alert{one}' in live())
    pg.click('[data-onclick=openThemes]');W(300);pg.click('text=Edit colors…');W(300);pg.fill('.td-name','blue');pg.dispatch_event('.td-name','change');pg.fill('.td-cell[data-role=title] .td-hex','#1E3F8A');W(200);pg.click('[data-act=insert]');W(600);ok('Theme insert','\\theme{blue}' in live() and '\\begin{theme}{blue}' in live(),live()[:260])
    with pg.expect_download() as d: pg.click('[data-onclick=publish]')
    ok('Publish is one click without images',d.value.suggested_filename=='my-test-copy.html');d.value.save_as('pub/my.html')
    with pg.expect_download() as d: pg.evaluate('TD.download()')
    ok('Save to file',d.value.suggested_filename=='My test copy.txt')
    # folder
    pg.evaluate(r'''async()=>{const d=await navigator.storage.getDirectory();TD.t=d;const f=await d.getDirectoryHandle('figures',{create:true}),v=await d.getDirectoryHandle('lectures',{create:true}),th=await d.getDirectoryHandle('themes',{create:true});
      const put=async(q,n,x)=>{const h=await q.getFileHandle(n,{create:true}),w=await h.createWritable();await w.write(x);await w.close()};TD.tput=put;
      for(const n of ['CloudDomain.png','fig-x-partition-1.svg','haus1.png','c1-4.png'])await put(f,n==='c1-4.png'?'C1-4.png':n,await (await fetch('figures/'+n)).blob());
      await put(d,'talk.tex',window.TD_DECKS['Linked images']);
      await put(v,'Lecture 7.txt','\\title{Seven}\n\\theme{sea}\n\\titleslide\n\\slide{S}\nhi $x$\n\\begin{itemize}\n\\item a\n\\item b\n\\end{itemize}\nlast\n');
      await put(th,'sea.js','(window.LECTURE_THEMES = window.LECTURE_THEMES || {})["sea"] = String.raw`\\begin{theme}{sea}\ntitle = #1E3F8A\n\\end{theme}`;\n');
      window.showDirectoryPicker=async()=>d}''')
    pg.evaluate('TD.openFolder()');W(1200);names=pg.evaluate("[...TD.pickRef.current.options].map(o=>o.value)");ok('folder decks in picker',{'talk','Lecture 7','My test'}<=set(names),str(names))
    pg.select_option('[data-ref=pickRef]','Lecture 7');W(500);ok('theme file from folder',pg.evaluate("TD.meta.themeColors.title")=='#1E3F8A')
    # image inside a list goes after the list
    pg.evaluate("(()=>{const t=TD.taRef.current,i=t.value.indexOf('item a');t.focus();t.setSelectionRange(i,i)})()");pg.keyboard.press('ArrowRight');W(200)
    pg.click('[data-onclick=openInsert]');W(100);pg.click('[data-g=Figures]');W(100);pg.click('.td-it >> nth=0');W(500);ok('Insert > image opens pop-up',pg.query_selector('.td-img') is not None);print('  pics',len(pg.query_selector_all('.td-pic')))
    pg.click('.td-pic[data-f="figures/haus1.png"]');W(500);pg.click('[data-act=ok]');ok('asks for description','Describe' in pg.inner_text('.td-msg'))
    pg.fill('#im-alt','Squares covering a segment [0, 1]');g=pg.query_selector('.td-grip').bounding_box();w0=int(pg.input_value('#im-w'));pg.mouse.move(g['x']+8,g['y']+8);pg.mouse.down();pg.mouse.move(g['x']-42,g['y']-20,steps=5);pg.mouse.up();W(300);w1=int(pg.input_value('#im-w'));ok('drag to resize',w1<w0,f'{w0}->{w1}')
    pg.screenshot(path='b1.png');pg.click('[data-act=ok]');W(700);s=live();ok('after the list',s.index('\\end{itemize}')<s.index('\\includegraphics')<s.index('last'));print('  ',[l for l in s.split('\n') if 'includeg' in l])
    pg.click('[data-onclick=openImage]');W(500);ok('Image edits the one at the cursor',pg.input_value('#im-file')=='figures/haus1.png');pg.click('[data-pos=free]');W(300)
    r=pg.query_selector('.td-sel').bounding_box();pg.mouse.move(r['x']+30,r['y']+30);pg.mouse.down();pg.mouse.move(r['x']+110,r['y']+70,steps=5);pg.mouse.up();W(300);pg.fill('#im-cap','Cover of $[0,1]$');W(300);pg.screenshot(path='b2.png');pg.click('[data-act=ok]');W(600);print('  ',[l for l in live().split('\n') if 'includeg' in l]);ok('no problems',pg.evaluate('TD.parsed.warnings.length')==0,str(pg.evaluate('TD.parsed.warnings')))
    pg.evaluate('TD.saveToFile()');W(700);t=pg.evaluate("async()=>(await (await (await TD.t.getDirectoryHandle('lectures')).getFileHandle('Lecture 7.txt')).getFile()).text()");ok('saves into its own file','haus1' in t,st())
    pg.select_option('[data-ref=pickRef]','talk');W(900);ok('missing image in status','missing' in st(),st());pg.click('[data-text=statusLabel]');W(300);pg.screenshot(path='b3.png');pg.click('[data-do=copyall]');W(300);r=pg.evaluate('navigator.clipboard.readText()');ok('the problems can be copied','talk' in r and 'missing' in r and r.count('\n- slide')==pg.evaluate("document.querySelectorAll('.td-list [data-s]').length") and 'Copied' in pg.inner_text('.td-msg'),repr(r));pg.click('[data-s]');W(300);ok('problem jumps to slide',pg.evaluate('TD.si')==3)
    pg.click('[data-onclick=openPdf]');W(300);pg.click('.td-list li:nth-child(2) input');W(200);pg.screenshot(path='b4.png');ok('pdf=off written','\\slide[pdf=off]{An image in the text}' in live(),pg.inner_text('[data-act=ok]'));pg.click('.td-list li:nth-child(2) input');W(100);ok('and removed','\\slide{An image in the text}' in live());pg.keyboard.press('Escape');W(200);ok('Esc closes pop-up only',pg.evaluate('TD.state.editor && !TD.dlg'))
    pg.click('[data-onclick=publish]');W(300);pg.screenshot(path='b5.png');pg.click('[data-act=ok]');W(800);h=pg.evaluate("async()=>(await (await TD.t.getFileHandle('talk.html')).getFile()).text()");open('pub/talk.html','w',encoding='utf-8').write(h);ok('published into folder','LECTURE_SCALE=1.2' in h,st())
    pg.keyboard.press('Escape');W(500);pg.keyboard.press('ArrowLeft');W(200);ok('closed again, arrows work',pg.evaluate('TD.si')==2)
    pg.reload();W(1200);pg.keyboard.press('e');W(500);ok('drafts survive reload','My test copy' in pg.evaluate("[...TD.pickRef.current.options].map(o=>o.value)"))
    print('errors',er);b.close()
finally: srv.terminate()
