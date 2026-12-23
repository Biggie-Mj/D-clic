from pathlib import Path
import tempfile,shutil
from smoke import *
from copy import deepcopy
ctx.close()
src=Path('docs').resolve()
directory=tempfile.TemporaryDirectory()
root=Path(directory.name)
import subprocess,tarfile,io
archive=subprocess.check_output(['git','archive','c50ecc6916174a55c05cc4c6297fda0003a551e0','docs'])
with tarfile.open(fileobj=io.BytesIO(archive)) as tar:tar.extractall(root,filter='data')
root=root/'docs'
srv.RequestHandlerClass=functools.partial(Server,directory=str(root))
ctx=b.new_context(viewport={'width':375,'height':667},has_touch=True,is_mobile=True)
p=ctx.new_page()
p.on('pageerror',lambda e: print('ERR',e,e.stack))
p.on('dialog',lambda d:d.accept())
import smoke
smoke.p=p
url=f'http://127.0.0.1:{srv.server_port}/'
p.goto(url)
p.wait_for_timeout(450)
p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
tap('.hero .cta');tap('.front');tap('.answer',1)
p.wait_for_timeout(450)
tap('.option',1)
p.wait_for_timeout(350)
old=read()
assert len(old['book']['cards'])==1183
x=deepcopy(old['book']['cards'][0]);x.update(id='perso',prompt='Ma question personnelle')
old['book']['cards'].append(x)
old['book']['cards'][10]['prompt']='Mon ancien texte'
old['book']['groups'][0]['name']='Mon classement'
old['off']=['perso']
old['fav']=['perso']
p.evaluate("""state=>new Promise(resolve=>{let req=indexedDB.open('declic-clairiere');req.onsuccess=()=>{let tr=req.result.transaction('journal','readwrite');tr.objectStore('journal').put(state,'app');tr.oncomplete=()=>resolve(true)}})""",old)
shutil.copytree(src,root,dirs_exist_ok=True)
print('Test du passage de 1183 cartes à la nouvelle édition avec cache actif')
p.evaluate("""async()=>{let reg=await navigator.serviceWorker.ready;await Promise.race([new Promise(res=>{navigator.serviceWorker.addEventListener('controllerchange',res,{once:true});reg.update()}),new Promise(res=>setTimeout(res,6000))]);return true}""")
p.reload()
p.wait_for_timeout(900)
now=read()
print(len(now['book']['cards']),now.get('catalogEdition'),str(p.locator('body').inner_text())[:72])
assert now['catalogEdition']==2 and len(now['book']['cards'])==1184
assert now['book']['cards'][:1184]==old['book']['cards']
assert now['book']['groups']==old['book']['groups']
for key in ['session','marks','events','off','fav','prefs']:assert old[key]==now[key],key
assert p.locator('[aria-pressed=true]').count()==1
ctx.set_offline(True)
p.reload()
p.wait_for_timeout(600)
assert read()==now
print('Progression, édition, favori, archive, création, sélection, séance, groupe, redémarrage hors ligne OK')
b.close()
