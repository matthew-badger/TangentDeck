# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
FS="window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('Calculus',{create:true});"
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);c=b.new_context(viewport={'width':1600,'height':900},accept_downloads=True);pg=c.new_page();W=pg.wait_for_timeout;er=[];pg.on('pageerror',lambda e:er.append(str(e)))
    import http.server,threading,functools
    h=http.server.ThreadingHTTPServer(('127.0.0.1',8123),functools.partial(type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=str(DEMO)));threading.Thread(target=h.serve_forever,daemon=True).start()
    U='http://127.0.0.1:8123/editor.html';pg.add_init_script(FS);pg.goto(U);W(900)
    pg.evaluate("""async()=>{const d=await showDirectoryPicker();const w=async(n,t)=>{const h=await d.getFileHandle(n,{create:true}),s=await h.createWritable();await s.write(t);await s.close()};window.w=w;
      await w('lecture-1.txt','\\\\title{One}\\r\\n\\\\slide{First}\\r\\nhello\\r\\n');await w('lecture-2.txt','\\\\slide{Second}\\nhi\\n');await w('notes.txt','milk');await w('old.tex','\\\\slide{Old}\\nx')}""")
    R=lambda n:pg.evaluate("async(n)=>(await (await (await showDirectoryPicker()).getFileHandle(n)).getFile()).text()",n)
    WR=lambda n,t:pg.evaluate("async([n,t])=>{const s=await (await (await showDirectoryPicker()).getFileHandle(n,{create:true})).createWritable();await s.write(t);await s.close()}",[n,t])
    lab=lambda:pg.inner_text('[data-ref=homeRef]');live=lambda:pg.evaluate('TD.live()')
    def typ(t): pg.evaluate("(t)=>{const a=TD.taRef.current;a.focus();a.setSelectionRange(a.value.length,a.value.length);document.execCommand('insertText',false,t)}",t)
    pg.keyboard.press('e');W(900);ok('first time asks where',pg.query_selector('.td-files') is not None and 'Where should' in pg.inner_text('.td-title'));pg.screenshot(path='q0.png')
    pg.click('[data-do=folder]');W(900);print('  ',lab(),pg.evaluate('TD.lectureNames()'));ok('folder open',lab()=='Saved in Calculus/lecture-1.txt',lab())
    W(5000);ok('opening changes nothing',R('lecture-1.txt').count('\r\n')==3)
    typ('more\n');W(700);a=lab();W(1500);x=R('lecture-1.txt');W(3200);ok('waits, then saves',a.startswith('Saving to') and 'more' not in x and 'more' in R('lecture-1.txt') and lab().startswith('Saved in'),str([a,lab()]));ok('line endings kept','more\r\n' in R('lecture-1.txt'))
    typ('quick\n');W(400);pg.evaluate("TD.open('lecture-2')");W(700);ok('saves on leaving a deck','quick' in R('lecture-1.txt'));ok('at lecture 2',lab()=='Saved in Calculus/lecture-2.txt',lab())
    # changed outside, nothing pending
    WR('lecture-2.txt','\\slide{Second}\nedited outside\n');pg.evaluate("TD.lookAgain()");W(600);ok('outside change is read','edited outside' in live())
    # changed in both
    typ('mine\n');W(400);WR('lecture-2.txt','\\slide{Second}\ntheirs\n');W(5200);ok('clash is asked','two places' in pg.inner_text('.td-title'));pg.screenshot(path='q1.png');ok('nothing overwritten','theirs' in R('lecture-2.txt') and 'mine' in live())
    pg.click('[data-take=mine]');W(900);ok('mine kept','mine' in R('lecture-2.txt') and lab().startswith('Saved'),lab())
    pg.click('[data-ref=homeRef]');W(500);v=pg.eval_on_selector_all('.td-old button','x=>x.map(y=>y.textContent)');print('  versions',v);ok('theirs is an earlier version',any('changed outside' in t for t in v));pg.screenshot(path='q2.png')
    pg.click('.td-old button >> nth=0');W(300);ok('version shown','theirs' in pg.inner_text('.td-diff'));pg.click('[data-act=ok]');W(900);ok('went back','theirs' in live() and 'theirs' in R('lecture-2.txt'))
    pg.keyboard.press(UNDO);W(5200);ok('undo works and is saved','mine' in live() and 'mine' in R('lecture-2.txt'))
    # older file
    pg.evaluate("TD.open('old')");W(600);typ('edit\n');W(5000);ok('old file untouched',R('old.tex')=='\\slide{Old}\nx' and lab()=='Read from old.tex',lab());pg.click('[data-ref=homeRef]');W(300);pg.click('[data-do=into]');W(700);ok('text file beside it','edit' in R('old.txt') and lab()=='Saved in Calculus/old.txt',lab())
    # new deck becomes a file
    pg.click('[data-onclick=newLecture]');W(200);pg.keyboard.press('ControlOrMeta+a');pg.keyboard.type('Lecture 3: limits');pg.keyboard.press('Enter');W(900);ok('new deck is a file',lab()=='Saved in Calculus/Lecture 3 limits.txt' and '\\slide' in R('Lecture 3 limits.txt'),lab())
    # come back later: the folder has to be allowed again
    typ('% later\n');W(300);pg2=pg;pg.reload();W(1200);pg.keyboard.press('e');W(700);print('   after reload:',lab());ok('comes back','% later' in live())
    # pretend permission lapsed
    pg.evaluate("()=>{FileSystemDirectoryHandle.prototype.queryPermission=async()=>'prompt';FileSystemDirectoryHandle.prototype.requestPermission=async()=>'granted'}")
    pg.add_init_script("FileSystemDirectoryHandle.prototype.queryPermission=async()=>'prompt';FileSystemDirectoryHandle.prototype.requestPermission=async()=>'granted'");pg.reload();W(1200);pg.keyboard.press('e');W(600);ok('asks to reconnect',lab()=='Reconnect Calculus',lab());ok('decks still listed','lecture-1' in pg.evaluate('TD.lectureNames()'));typ('% offline\n');W(700);pg.click('[data-ref=homeRef]');W(6000);ok('reconnected and saved',lab().startswith('Saved in') and '% offline' in R('Lecture 3 limits.txt'),lab())
    print(er)
    # zip there and back
    pg.goto(EDITOR);W(900);pg.evaluate("localStorage.setItem('td-met','1');TD.put('td-met','1')");pg.keyboard.press('e');W(500);print('  ',lab())
    pg.evaluate("window.showDirectoryPicker=undefined")
    with pg.expect_file_chooser() as fc: pg.evaluate('TD.openFolder()')
    fc.value.set_files(mixed_folder());W(900);print('  ',lab())
    import zipfile
    with zipfile.ZipFile('zip/talk.zip','w',zipfile.ZIP_DEFLATED) as z: z.write(DEMO/'figures'/'c1-4.png','talk/figures/c1-4.png');z.writestr('talk/talk.txt','\\title{Zip}\n\\slide{Pic}\n\\includegraphics[width=600, alt="a"]{figures/c1-4.png}\n')
    pg.click('[data-ref=homeRef]');W(400);pg.screenshot(path='q3.png')
    with pg.expect_file_chooser() as fc: pg.click('[data-do=deck]')
    fc.value.set_files('zip/talk.zip');W(1200);print('  ',lab(),pg.evaluate("[TD.lectureName,TD.missing().length,document.querySelector('[data-ref=playerRef] .lec-graphic img')?.naturalWidth]"));ok('zip opens with its image',pg.evaluate("document.querySelector('[data-ref=playerRef] .lec-graphic img')?.naturalWidth")==1540)
    typ('\nadded\n');W(700);ok('says it changed',lab()=='Changed since last download',lab());pg.click('[data-ref=homeRef]');W(400)
    with pg.expect_download() as dl: pg.click('[data-do=zip]')
    dl.value.save_as('zip/out.zip');z=zipfile.ZipFile('zip/out.zip');ok('the zip is sound',z.testzip() is None and z.read('talk.txt').decode().endswith('added\n'));W(300);ok('and is up to date again',lab()=='Opened from talk.zip',lab())
    # a deck that is on the screen when a folder is opened: it asks for a name, gets a file, and saves itself from then on
    LS="async()=>{const d=await showDirectoryPicker(),o={};for await(const [n,f] of d.entries()) if(f.kind=='file') o[n]=await (await f.getFile()).text();return o}"
    for how in ('written before','opened first'):
        q=b.new_context(viewport={'width':1600,'height':900}).new_page();q.on('pageerror',lambda e:er.append(str(e)));q.add_init_script(FS);q.goto(U);q.wait_for_timeout(900);q.keyboard.press('e');q.wait_for_timeout(900)
        here=lambda:q.inner_text('[data-ref=homeRef]');wr=lambda t:q.evaluate("(t)=>{const a=TD.taRef.current;a.focus();a.setSelectionRange(a.value.length,a.value.length);document.execCommand('insertText',false,t)}",t)
        if how=='written before': q.click('[data-do=stay]');q.wait_for_timeout(400);q.evaluate("TD.open('New lecture')");q.wait_for_timeout(400);wr('% one\n');q.wait_for_timeout(600);q.click('[data-onclick=openHome]');q.wait_for_timeout(300)
        q.click('[data-do=folder]');q.wait_for_timeout(1000);ask=q.query_selector('#hm-name');ok(f'{how}: asks for a name',ask is not None and 'Calculus' in q.inner_text('.td-title'))
        if not ask: continue
        ok(f'{how}: nothing is written before the answer',q.evaluate(LS)=={});q.screenshot(path='q4.png')
        q.keyboard.type('Ping Pong');q.keyboard.press('Enter');q.wait_for_timeout(900);d=q.evaluate(LS);ok(f'{how}: is a file at once',here()=='Saved in Calculus/Ping Pong.txt' and list(d)==['Ping Pong.txt'] and ('% one' in d['Ping Pong.txt'])==(how=='written before'),str([here(),list(d)]))
        wr('% two\n');q.wait_for_timeout(5500);ok(f'{how}: saves itself',q.evaluate(LS)['Ping Pong.txt'].endswith('% two\n') and here().startswith('Saved in'),here())
        ok(f'{how}: leaves no second copy in the list',q.evaluate("[TD.lectureNames(),TD.deckRows().rows.length,TD.deckRows().copies.includes('New lecture'),TD.stored('td-src:New lecture')]")==[['Ping Pong'],1,False,None],str(q.evaluate("[TD.lectureNames(),TD.deckRows(),TD.stored('td-src:New lecture')]"))[:300]);q.close()
    # Not now: it stays a draft, and says so
    q=b.new_context(viewport={'width':1600,'height':900}).new_page();q.on('pageerror',lambda e:er.append(str(e)));q.add_init_script(FS);q.goto(U);q.wait_for_timeout(900);q.keyboard.press('e');q.wait_for_timeout(900);q.click('[data-do=folder]');q.wait_for_timeout(1000)
    if q.query_selector('#hm-name'):
        q.click('.td [data-act=close]');q.wait_for_timeout(500);ok('Not now leaves it in the browser',here()=='Only in this browser' and q.evaluate(LS)=={} and 'not in the folder' in q.get_attribute('[data-ref=homeRef]','title'),here())
    # A real folder window gives the focus back when it closes, and a real disk is slow. Looking again at a folder must not get in the way of opening one
    SLOW="""window.dir='Calculus';window.lead=0;window.showDirectoryPicker=async()=>{const d=await (await navigator.storage.getDirectory()).getDirectoryHandle(dir,{create:true}),f=()=>dispatchEvent(new Event('focus'));
      if(lead>=0){f();await new Promise(r=>setTimeout(r,lead))}else setTimeout(f,-lead);return d}"""
    seen=lambda:q.evaluate("[TD.lectureName,TD.pickRef.current.value,TD.lectureNames(),TD.paths,TD.dlg&&TD.dlg.title,TD.live()===Lecture.starter]")
    wrong=[]
    for lead in (60,10,0,-10,-60):
        q=b.new_context(viewport={'width':1600,'height':900}).new_page();q.on('pageerror',lambda e:er.append(str(e)));q.add_init_script(SLOW);q.goto(U);q.wait_for_timeout(700);q.keyboard.press('e');q.wait_for_timeout(700)
        q.evaluate("(l)=>{lead=l;const o=TD.scan;TD.scan=async function(){await new Promise(r=>setTimeout(r,40));return o.call(this)};TD.closeDialog();TD.open('New lecture').then(()=>TD.openFolder())}",lead);q.wait_for_timeout(900);x=seen()
        if x!=['New lecture','New lecture',['New lecture'],{},'Save this deck in Calculus',True]: wrong.append(('first',lead,x))
        q.keyboard.type('Ping Pong');q.keyboard.press('Enter');q.wait_for_timeout(700);q.evaluate("dir='Empty';TD.openFolder()");q.wait_for_timeout(900);x=seen()
        if x!=['New lecture','New lecture',['New lecture'],{},'Save this deck in Empty',True]: wrong.append(('second',lead,x))
        q.evaluate("TD.closeDialog();dir='Calculus';TD.openFolder()");q.wait_for_timeout(900);x=seen()
        if x!=['Ping Pong','Ping Pong',['Ping Pong'],{'Ping Pong':'Ping Pong.txt'},None,True]: wrong.append(('back',lead,x))
        if lead!=-60: q.context.close()
    ok('a new folder opens cleanly while the window gets the focus back',not wrong,str(wrong)[:900])
    # the file of the open deck is deleted outside: the deck stays on the screen and in the list
    q.evaluate("async()=>{const d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Calculus');await d.removeEntry('Ping Pong.txt');await TD.lookAgain()}");q.wait_for_timeout(500);x=seen();ok('a deck whose file is gone stays in the list',x[:4]==['Ping Pong','Ping Pong',['Ping Pong'],{}] and here()=='Only in this browser',str([x,here()]));q.context.close()
    # a file changed outside while another deck is opened at that moment: neither deck gets the other's text
    q=b.new_context(viewport={'width':1600,'height':900}).new_page();q.on('pageerror',lambda e:er.append(str(e)));q.add_init_script(SLOW);q.goto(U);q.wait_for_timeout(700);q.keyboard.press('e');q.wait_for_timeout(700)
    q.evaluate("""async()=>{TD.closeDialog();window.w=async(n,t)=>{const d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Calculus',{create:true}),s=await (await d.getFileHandle(n,{create:true})).createWritable();await s.write(t);await s.close()};
      await w('a.txt','\\\\slide{A}\\none\\n');await w('b.txt','\\\\slide{B}\\ntwo\\n');await TD.openFolder()}""");q.wait_for_timeout(600);mix=[]
    for i,late in enumerate((0,1,2,4,8,16,30)):
        mix.append(q.evaluate("""async([i,late])=>{const nap=(t)=>new Promise(r=>setTimeout(r,t));await TD.open('a');await nap(150);await w('a.txt','\\\\slide{A}\\none, version '+i+'\\n');const l=TD.lookAgain();await nap(late);await TD.open('b');await l;await nap(200);const b=TD.live();await TD.open('a');await nap(150);return b==='\\\\slide{B}\\ntwo\\n'&&TD.live()==='\\\\slide{A}\\none, version '+i+'\\n'}""",[i,late]))
    ok('decks never get mixed up',all(mix),str(mix));q.context.close()
    # a folder that waits to be reconnected keeps its decks: opening another one does not take them along
    q=b.new_context(viewport={'width':1600,'height':900}).new_page();q.on('pageerror',lambda e:er.append(str(e)));q.add_init_script(SLOW);q.goto(U);q.wait_for_timeout(700);q.keyboard.press('e');q.wait_for_timeout(700);q.evaluate("TD.closeDialog();TD.open('New lecture').then(()=>TD.openFolder())");q.wait_for_timeout(900);
    if q.query_selector('#hm-name'):
        q.keyboard.type('Ping Pong');q.keyboard.press('Enter');q.wait_for_timeout(700);q.add_init_script("FileSystemDirectoryHandle.prototype.queryPermission=async()=>'prompt'");q.reload();q.wait_for_timeout(1000);q.keyboard.press('e');q.wait_for_timeout(600);w=here();q.evaluate("dir='Empty';TD.openFolder()");q.wait_for_timeout(900);x=seen();ok('a saved deck stays with its own folder',w=='Reconnect Calculus' and x[0]=='New lecture' and x[2]==['New lecture'],str([w,x]))
    q.context.close()
    ok('no errors',not er,str(er))
    print(er);b.close()
