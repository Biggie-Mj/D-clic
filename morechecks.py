from smoke import *
def wait():p.wait_for_timeout(405)
tap('nav button',1)
p.fill('#search','Genève');tap('#list article .row button',2);wait();tap('.front');wait();tap('.answer',1);wait()
assert not read()['marks']
tap('.end button.plain',1)
tap('nav button',2)
p.select_option('#size','3')
p.select_option('#kind','recall')
p.select_option('#status','new')
tap('details summary')
p.locator('#conf .chip').nth(1).tap()
tap('.cta')
for i in range(3):
 wait();tap('.front');wait();tap('.answer',1 if i else 0)
wait();d=read();assert len(d['marks'])==3;assert d['session']['end']
print('free and plan modes OK')
tap('.end .cta');wait();tap('.front');wait();tap('.answer',1);wait()
assert read()['marks']==d['marks']
print('retry did not change calendar')
tap('.end button.plain',1);tap('header button')
p.check('#dark');p.fill('#exam','2027-01-19');p.select_option('#goal','3');tap('.cta');wait()
assert read()['prefs']['dark'];shot('night')
p.evaluate("Date.now=(function(t){return ()=>t+86400000})(Date.now())")
tap('nav button',2);tap('nav button',0);tap('.hero .cta');wait();tap('.front');wait();tap('.answer',1);wait()
assert max(v['fs']['reps'] for v in read()['marks'].values())==2
print('second FSRS review OK')
b.close()
