# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
import base64,subprocess,http.server,threading,functools,re
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
N=str(next(d for d in (ROOT/'node_modules',ROOT.parent/'node_modules') if d.exists()))+'/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-%s-normal.woff2'
F={w:base64.b64encode(open(N%w,'rb').read()).decode() for w in(400,600)}
FS="window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('Talk',{create:true});"
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);c=b.new_context(viewport={'width':1600,'height':900},accept_downloads=True);pg=c.new_page();W=pg.wait_for_timeout;er=[];pg.on('pageerror',lambda e:er.append(str(e)))
    h=http.server.ThreadingHTTPServer(('127.0.0.1',8124),functools.partial(type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=str(DEMO)));threading.Thread(target=h.serve_forever,daemon=True).start()
    pg.add_init_script(FS+"window.print=()=>{window.printed=1}");pg.goto('http://127.0.0.1:8124/editor.html');W(900)
    pg.evaluate("""async(F)=>{const d=await showDirectoryPicker();const f=await d.getDirectoryHandle('fonts',{create:true});const w=async(d,n,t)=>{const h=await d.getFileHandle(n,{create:true}),s=await h.createWritable();await s.write(t);await s.close()};
      const u=(b)=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));await w(f,'ZedMono-Regular.woff2',u(F[400]));await w(f,'ZedMono-Bold.woff2',u(F[600]));
      await w(d,'talk.txt','\\\\title{Fonts}\\n\\\\author{Me}\\n\\\\copyright{(c) Me}\\n\\\\theme{tangent}\\n\\\\titleslide\\n\\\\slide{A title}\\nSome words iiii here\\n\\\\begin{js}[size=600x200, alt="x"]\\nctx.font="30px "+fonts.text;window.seen=ctx.font;axes({x:[0,1],y:[0,1]})\\n\\\\end{js}\\n')}""",{str(k):v for k,v in F.items()})
    pg.keyboard.press('e');W(900);pg.click('[data-do=folder]');W(1000)
    print(pg.evaluate("TD.fontFamilies()"))
    pg.click('[data-onclick=openThemes]');W(500);pg.screenshot(path='u0.png');pg.click('text=Fonts…');W(400)
    sel=lambda k,v:(pg.select_option(f'[data-f={k}] select',v),W(500))
    ok('family found','Zed Mono' in pg.inner_text('[data-f=text]'));sel('text','Zed Mono');sel('title','Source Sans 3');sel('code','?');pg.fill('[data-f=code] input','No Such Font');W(600);ok('says it is missing','No Such Font is not on this computer' in pg.inner_text('#ft-say'),pg.inner_text('#ft-say'));pg.screenshot(path='u1.png')
    pg.fill('[data-f=code] input','DejaVu Sans Mono');W(600);print('  ',pg.inner_text('#ft-say'))
    pg.click('[data-act=ok]');W(900);src=pg.evaluate('TD.live()');print(src[:330]);ok('block written once',src.count('\\begin{font}{Zed Mono}')==1 and '\\fonts{text=Zed Mono, title=Source Sans 3, code=DejaVu Sans Mono}' in src)
    ok('no problems',pg.evaluate('TD.parsed.warnings.concat(TD.missing().map(x=>x.file))')==[],str(pg.evaluate('[TD.parsed.warnings,TD.missing()]')))
    pg.evaluate('TD.player.jump(1)');W(700);w=lambda q:q.evaluate("()=>{const r=document.createRange(),e=document.querySelector('.lec-stage-slide .lec-p')||document.querySelector('.lec-p');r.selectNodeContents(e);return [Math.round(r.getBoundingClientRect().width),getComputedStyle(e).fontFamily.slice(0,30),e.offsetHeight]}")
    a=w(pg);ok('font in use','Zed Mono' in a[1] and pg.evaluate("[...document.fonts].some(f=>f.family.includes('Zed')&&f.status=='loaded')"),str(a));ok('figures get it','Zed Mono' in pg.evaluate('window.seen'),pg.evaluate('window.seen'))
    pg.screenshot(path='u2.png')
    pg.keyboard.press('Escape');pg.evaluate("TD.publishAs('talk.html')");W(1500)
    html=pg.evaluate("async()=>(await (await (await showDirectoryPicker()).getFileHandle('talk.html')).getFile()).text()");open('pubfont.html','w',encoding='utf-8').write(html)
    ok('fonts inside the page',html.count('"fonts/ZedMono-')==2 and 'Source Sans 3\';font-style' in html);print('   page',len(html)//1024,'KB')
    q=c.new_page();q.set_viewport_size({'width':1600,'height':900});q.goto((OUT/'pubfont.html').as_uri()+'#2');q.wait_for_timeout(1500);x=w(q);ok('published page has the font',q.evaluate("[...document.fonts].filter(f=>f.family.includes('Zed')).map(f=>f.status)")==['loaded','loaded'] and x[2]==a[2],str([a,x]));q.screenshot(path='u3.png');q.close()
    # PDF
    pg.evaluate("TD.toggleEditor&&TD.state.editor||TD.toggleEditor()");W(500);pg.click('[data-onclick=openPdf]');W(300);pg.click('[data-act=ok]');pg.wait_for_function('window.printed',timeout=30000);pg.pdf(path='font.pdf',prefer_css_page_size=True,print_background=True,tagged=True)
    o=subprocess.run(['pdffonts','font.pdf'],capture_output=True,text=True).stdout;print(o);t=subprocess.run(['pdftotext','font.pdf','-'],capture_output=True,text=True).stdout;ok('copyright in the PDF',t.count('(c) Me')==2,t);pg.evaluate("dispatchEvent(new Event('afterprint'))")
    # zip carries fonts
    with pg.expect_download() as d: pg.evaluate("TD.download(true)")
    import zipfile;z=zipfile.ZipFile(d.value.path()).namelist();ok('zip has the fonts','fonts/ZedMono-Bold.woff2' in z,str(z))
    # a missing file is a problem, not a crash
    pg.evaluate("TD.applyEdit(TD.live().replace('ZedMono-Bold','Gone-Bold'),null);TD.refresh()");W(700);ok('missing font reported',any('Gone' in x for x in pg.evaluate('TD.missing().map(x=>x.file)')))
    pg.evaluate("TD.applyEdit(TD.live().replace('regular = ','heavy = '),null);TD.refresh()");W(500);print('  ',pg.evaluate('TD.parsed.warnings'))
    # words that a still figure draws on the first slide to be shown: the built-in fonts have to be there, and not a stand-in
    deck='\\title{T}\n\\titleslide\n\\slide{A}\nx\n\\begin{js}[size=900x400, alt="words"]\n[["600", fonts.text], ["400", fonts.code], ["600", fonts.code], ["600", "\'Source Sans 3\', Arial"]].forEach(([k, f], i) => { ctx.font = k + " 40px " + f; ctx.fillText("word " + i, 20, 60 + 80 * i); });\n\\end{js}\n\\slide{B}\n\\textbf{y} \\texttt{z}\n\n\\begin{code}[python]\nif x:\n\\end{code}\n'
    late="window.last={};const T=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t){if(/^word/.test(t))window.last[t]=document.fonts.check(this.font);return T.apply(this,arguments)}"
    pg.evaluate('(s)=>TD.load(s,0)',deck);W(600);open('early.html','w',encoding='utf-8').write(pg.evaluate('TD.publishedHTML(true)'))
    q=c.new_page();q.add_init_script(late);q.goto((OUT/'early.html').as_uri()+'#2');q.wait_for_timeout(1500);ok('a page opened at a figure has its fonts',q.evaluate('last')=={'word %d'%i:True for i in range(4)},str(q.evaluate('last')));q.close()
    q=c.browser.new_context(viewport={'width':1600,'height':900}).new_page();q.add_init_script(late);q.goto(EDITOR);q.wait_for_function('window.TD&&TD.player');q.evaluate('(s)=>{TD.load(s,1);TD.player.jump(1)}',deck);q.wait_for_timeout(1500);ok('and so has the editor',q.evaluate('last')=={'word %d'%i:True for i in range(4)},str(q.evaluate('last')));q.close()
    print(er);b.close()
