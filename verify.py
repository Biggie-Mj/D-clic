from smoke import *
from pathlib import Path
BASE = len(json.loads(Path('DEES.json').read_text())['cards'])
def press(s):
 p.get_by_role('button',name=s,exact=True).first.tap()
def home():
 p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_timeout(450)
def wait(ms=360):p.wait_for_timeout(ms)
def setVal(q,v):p.fill(q,v)
def select(id,v):p.select_option(id,v)
def label(x):return p.locator('body').inner_text().find(x)>=0
def dims(tag):
 diff=p.evaluate('document.documentElement.scrollWidth-innerWidth')
 if diff>0:print('overflow',tag,diff)
def sample():
 for wid,hei in [(320,568),(375,667),(390,844),(430,932),(1000,890)]:
  p.set_viewport_size(dict(width=wid,height=hei))
  for li in [0,2,1,3]:
   tap('nav button',li);dims([wid,li])
  tap('header button');dims('settings')
  tap('nav button',1);tap('.pair .cta');dims('edit')
  tap('header button');tap('.alt');dims('io')
 print('mobile checked')
sample()
p.set_viewport_size(dict(width=390,height=844))
tap('nav button',0);tap('.hero .cta');tap('.front');wait();tap('.answer',1);wait()
assert len(read()['events'])==1
tap('.option',1);wait(150)
s=read()['session']
p.reload();wait()
assert read()['session']==s and p.locator('[aria-pressed=true]').count()==1
tap('.cta');wait();tap('.cta');wait();press('Annuler la dernière réponse');wait();assert len(read()['events'])==1
print('undo, reload ok')
tap('header button');tap('nav button',1);tap('.pair .cta')
setVal('#prompt','Question test');setVal('#answer','Bonne réponse');setVal('#newgroup','Maths');press('Enregistrer');wait()
assert read()['book']['cards'][0]['prompt']=='Question test'
tap('.pair .cta');select('#kind','multiple');setVal('#prompt','QCM ?')
for k,t1 in enumerate(['mon','ton','ils']):
 r=p.locator('.optform').nth(k);r.locator('input').nth(1).fill(t1)
 if k<2:r.locator('input').nth(0).check()
press('Enregistrer');wait();assert len(read()['book']['cards'])==BASE+2
print('editor ok')
tap('.alt')
def preview(j):
 setVal('#paste',json.dumps(j));press('Prévisualiser')
x=json.load(open('test-pack.json'))
for c in x['cards']:c['id']='import.'+c['id']
x['cards'][0]['id']='newtest'
preview(x);wait();print(p.locator('dialog').inner_text()[:100]);tap('dialog .cta');wait();assert len(read()['book']['cards'])==BASE+5
preview(x);wait();assert p.locator('dialog .cta').is_disabled()
tap('dialog button')
x['cards'][0]['prompt']='Changed';x['cards'][0]['revision']=2
preview(x);tap('dialog .cta');wait();assert read()['book']['cards'][0]['prompt']=='Changed'
x['cards'][1]['correctOptionIds']=['whut'];preview(x);assert p.locator('#problem').inner_text()
print('import, duplicate, update, bad packet OK')
with p.expect_download() as ev:press('Sauvegarde complète')
ev.value.save_as('tmp.json')
orig=json.load(open('tmp.json'))['state']
p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
ctx.set_offline(True)
p.reload();wait(400);assert label('Aujourd’hui')
print('offline restart ok');ctx.set_offline(False)
ctx.clear_cookies()
p.goto('about:blank');q=p.context.new_page();q.goto(f'http://127.0.0.1:{srv.server_port}/');q.evaluate("async()=>await new Promise(r=>{let req=indexedDB.deleteDatabase('declic-clairiere');req.onsuccess=r;req.onblocked=r})") if False else None
q.close()
ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
p=ctx.new_page();p.set_default_timeout(3000);p.on('pageerror',lambda e: print('ERR',e,e.stack));p.on('dialog',lambda d:d.accept());home()
import smoke;smoke.p=p
t('Importer ou sauvegarder')
p.set_input_files('#file','tmp.json');tap('dialog .cta');wait()
data=read()
for k in ['book','marks','events','session']:assert orig[k]==data[k],k
print('restore OK')
tap('nav button',2);select('#size','3');select('#mode','exam');select('#kind','quiz')
tap('.cta')
for i in range(3):
 wait();tap('.option');tap('.cta')
wait();assert label('Séance terminée')
assert read()['marks']==orig['marks']
print('exam OK')
p.goto(Path('docs/index.html').resolve().as_uri());wait();assert label('Aujourd’hui')
print('file launch ok')
b.close()
