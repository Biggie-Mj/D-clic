from smoke import *
def wait():p.wait_for_timeout(360)
def fit():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
p.set_viewport_size(dict(width=320,height=660))
tap('nav button',1)
p.select_option('#ordering','content')
assert 'Acteurs' in p.locator('.categoryName').first.inner_text()
p.select_option('#contentFilter','Dates')
assert '292 cartes' in p.locator('#list h2').inner_text()
p.select_option('#exercise','single')
assert '64 cartes' in p.locator('#list h2').inner_text()
p.select_option('#group','dees02')
assert '4 cartes' in p.locator('#list h2').inner_text()
fit()
tap('nav button',2);tap('.categories summary')
p.get_by_text('Dates · 292',exact=True).tap()
p.get_by_text('Sigles · 230',exact=True).tap()
fit()
tap('.categories summary');tap('.cta');wait()
state=read()
queue=state['session']['queue']
assert len(queue)==10 and all(next(c for c in state['book']['cards'] if c['id']==key)['tags'][0] in ('Dates','Sigles') for key in queue)
prev=None
for i in range(10):
 fit()
 fox=p.locator('.fox')
 art=fox.get_attribute('style')
 assert art!=prev
 prev=art
 quiz=p.locator('.option').count()

 if quiz:tap('.option');tap('.cta');wait();tap('.cta')
 else:tap('.front');wait();tap('.answer',1)
 wait()
print('Tri, filtres combinés, séance mixte, dessins consécutifs distincts OK')
b.close()
