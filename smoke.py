import http.server,threading,functools
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Server,directory="docs"))
threading.Thread(target=srv.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
import time,os,json
w=sync_playwright().start()
b=w.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu'])
ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
p=ctx.new_page()
p.on('pageerror',lambda e: print('ERR',e,e.stack))
p.on('console',lambda e: print('console',e.text[:200]) if e.type=='error' else None)
p.on('dialog',lambda d:d.accept())
p.set_default_timeout(2300)
p.goto(f'http://127.0.0.1:{srv.server_port}/')
p.wait_for_timeout(500)
def tap(x,n=0):p.locator(x).nth(n).tap()
def t(s):p.get_by_text(s,exact=True).first.tap()
def shot(name):
 p.wait_for_timeout(350)
 p.screenshot(path=name+'.png',full_page=True)
 print(name,p.evaluate('[document.body.scrollWidth,document.body.scrollHeight]'),p.locator('body').inner_text()[:100])
def read():return p.evaluate("""async()=>await new Promise(r=>{let d=indexedDB.open('declic-clairiere');d.onsuccess=()=>{let q=d.result.transaction('journal').objectStore('journal').get('app');q.onsuccess=()=>{let x=q.result;if(!x?.split)return r(x);let o=q.transaction.objectStore('journal'),a=o.get('cards'),b=o.get('shelf');b.onsuccess=()=>{x.book=a.result;x.shelf=b.result;delete x.split;r(x)}}}})""")
if __name__=='__main__':
 shot('home')
 tap('.hero .cta');shot('front')
 tap('.front');shot('back')
 tap('.answer');shot('quiz')
 tap('.option',1);tap('.cta');shot('corr')
 tap('.cta');tap('.front');p.wait_for_timeout(400);tap('.answer',1)
 p.reload();shot('next');print('count',len(read()['events']))
 tap('header button');t('Progrès');shot('stats');t('Cartes');shot('lib');t('Séances');shot('custom')
 b.close()
