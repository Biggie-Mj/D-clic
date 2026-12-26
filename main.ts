import {fsrs,createEmptyCard,Rating} from 'ts-fsrs'
import guide from './recueil.json'
import {makeBook,upgradeGuided} from './guided.cjs'
const base=makeBook(guide)
const upgradeCatalog=(s,b)=>upgradeGuided(s,b,__LEGACY__)
import icons from './icons.json'
const e=x=>String(x??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]))
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2),$=s=>document.querySelector(s),root=$('main'),ico=i=>icons[i]||''
const day=(t=Date.now())=>{let d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const human=t=>new Date(t).toLocaleString('fr-FR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}),norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
const copy=x=>JSON.parse(JSON.stringify(x)),mix=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[j],b[i]]=[b[i],b[j]]}return b}
const fs=fsrs({enable_fuzz:false}),uniq=a=>[...new Set(a)], stamp=()=>Date.now()
const blank=()=>({version:1,shelf:{docs:[],meta:{},size:17},catalogEdition:base.revision,book:copy(base),marks:{},fav:[],off:[],events:[],session:null,presets:[],prefs:{goal:10,exam:'',dark:false,motion:true},page:'home',saved:'',rev:0})
let db,S=blank(),page='home',persist=true,fail='',undoImport=null,modal=null,filter='all',query='',topic='',showN=24,current=null,draft=null,staged=null,period=0,statGroup='',clock=0,elapsed=0,locked=false
let options={groups:[],tags:[],kind:'any',status:'any',size:10,minutes:0,shuffle:true,mode:'plan',maxNew:10,allTags:false}
let index=new Map()
function reindex(){index=new Map(S.book.cards.map(c=>[c.id,c]))}
const get=id=>index.get(id),items=()=>S.book.cards,groups=()=>S.book.groups,active=()=>{const disabled=new Set(S.off);return items().filter(c=>!disabled.has(c.id))},gname=id=>groups().find(g=>g.id===id)?.name||'Sans groupe',group=c=>c.groupIds?.map(gname).join(' · ')||'Sans groupe'
function openDB(){return new Promise((ok,no)=>{const a=indexedDB.open('declic-clairiere',1);a.onupgradeneeded=()=>a.result.createObjectStore('journal');a.onsuccess=()=>{db=a.result;const tx=db.transaction('journal'),o=tx.objectStore('journal'),t=o.get('app'),cards=o.get('cards'),shelf=o.get('shelf')
 tx.oncomplete=()=>{let x=t.result;if(x&&x.split){x.book=cards.result;x.shelf=shelf.result;delete x.split}ok(x)}
 tx.onabort=()=>no(tx.error)};a.onerror=()=>no(a.error);a.onblocked=()=>no()})}
let storedBook,storedShelf
function asset(key){
 return new Promise((ok,no)=>{const a=db.transaction('journal').objectStore('journal').get('file:'+key);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error)})
}
function store(files=[]){
 if(!persist||fail)return
 try{
 let last=S.rev;S.rev++
 const {book,shelf,...state}=S
 const snapshot=structuredClone({...state,split:true})
 const cards=storedBook===book?null:structuredClone(book),docs=storedShelf===shelf?null:structuredClone(shelf)
 storedBook=book;storedShelf=shelf
 if(page==='review'||page==='end'){
 try{localStorage.setItem('clairiere:pending',JSON.stringify({parent:last,rev:S.rev,session:S.session,events:S.events,marks:S.marks,fav:S.fav,page}))}catch{}
 }
 let t=db.transaction('journal','readwrite'),o=t.objectStore('journal'),r=o.get('app')
 r.onsuccess=()=>{if((r.result?.rev||0)!==last){fail='Modifications dans un autre onglet. Recharge cette page avant de continuer.';t.abort();return}if(r.result&&!r.result.split)o.put(r.result,'before2')
 if(cards)o.put(cards,'cards')
 if(docs){
  o.put(docs,'shelf')
  const keep=new Set([...docs.docs,...(undoImport?.shelf?.docs||[])].map(d=>'file:'+d.file))
  const keys=o.getAllKeys(IDBKeyRange.bound('file:','file;'))
  keys.onsuccess=()=>{for(const key of keys.result)if(!keep.has(key))o.delete(key)}
 }
 for(const [id,file] of files)o.put(file,'file:'+id)
 o.put(snapshot,'app')}
 t.oncomplete=()=>{try{if((JSON.parse(localStorage.getItem('clairiere:pending'))?.rev||0)<=snapshot.rev)localStorage.removeItem('clairiere:pending')}catch{}}
 t.onabort=()=>{fail=fail||'Écriture impossible. Exporte ta sauvegarde avant de quitter.';warn()}
 }catch{fail='Stockage indisponible. Exporte tes données avant de quitter.';warn()}
}
function warn(){$('#warning').textContent=fail||(!persist?'Stockage indisponible ici. Pense à exporter tes données.':'')}
const save=()=>{S.page=page;store()}
function download(obj,name){let link=document.createElement('a');let u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));link.href=u;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}
const packOf=cs=>({...S.book,id:'selection.'+uid(),title:'Ma sélection',cards:cs,groups:groups().filter(g=>cs.some(c=>c.groupIds.includes(g.id))),sources:S.book.sources.filter(r=>cs.some(c=>c.sourceIds?.includes(r.id)))})
async function backup(){try{
 let files={}
 for(const d of S.shelf.docs)if(d.file&&!files[d.file]){
 const blob=await asset(d.file);if(!blob)throw Error()
 files[d.file]=await new Promise((ok,no)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(blob)})
 }
 S.saved=day();download({format:'declic-backup',version:1,state:S,files},'Declic-sauvegarde-'+day()+'.json');save();toast('Export demandé. Vérifie le fichier dans tes téléchargements.')}catch{toast('Sauvegarde incomplète. Vérifie le stockage et les pièces jointes.')}}
const due=c=>S.marks[c.id]?.fs?.due,ready=c=>!!due(c)&&Date.parse(due(c))<=stamp()
function state(c){const m=S.marks[c.id];if(!m)return 'new';if(!m.ok)return 'weak';if(m.doubt)return 'unsure';if(m.acquired)return 'solid';return c.type==='recall'?'work':'quiz'}
const names={new:'Nouvelle',weak:'À renforcer',unsure:'Hésitation',quiz:'QCM réussi',solid:'Consolidée',work:'En consolidation',due:'À échéance',fav:'Favoris',off:'Archivées',all:'Toutes',any:'Toutes'}
function prioritize(cs,shuffle=false,only=false,limit=10000){
 let pool=shuffle?mix(cs):[...cs],rank=c=>ready(c)?(state(c)==='weak'?0:1):!due(c)?2:3
 pool=pool.filter(c=>!only||rank(c)<3).sort((a,b)=>rank(a)-rank(b)||(rank(a)<2?Date.parse(due(a))-Date.parse(due(b)):0))
 let seen=new Set(),second=[],first=[]
 for(const c of pool){if(!due(c)&&limit--<=0)continue;let key=c.conceptId||c.id;(seen.has(key)?second:first).push(c);seen.add(key)}
 return [...first,...second]
}
const modeNames={plan:'Révision espacée',free:'Entraînement libre',exam:'Examen blanc',retry:'Reprise'}
const session=()=>S.session,nowCard=()=>get(session()?.queue[session().history.length])
function start(cards,mode='plan',minutes=0){
 if(!cards.length)return toast('Aucune carte dans cette sélection.')
 if(S.session&&!S.session.end&&S.session.queue.length&&!confirm('Remplacer la séance en pause ? Tes réponses validées restent enregistrées.'))return
 undoImport=null;elapsed=0
 S.session={id:uid(),queue:cards.map(c=>c.id),mode,history:[],sel:[],orders:Object.fromEntries(cards.filter(c=>c.options).map(c=>[c.id,mix(c.options.map(o=>o.id))])),end:false,minutes,spent:0}
 goto('review')
}
function tick(){if(clock)elapsed+=Math.min(stamp()-clock,120000);clock=page==='review'&&!document.hidden?stamp():0}
function schedule(c,ok,t,doubt=false){
 const m=S.marks[c.id]||{},input=m.fs?{...m.fs,due:new Date(m.fs.due),last_review:new Date(m.fs.last_review)}:createEmptyCard(new Date(t))
 let next=fs.next(input,new Date(t),ok?(doubt?Rating.Hard:Rating.Good):Rating.Again).card
 let days=ok&&!doubt?uniq([...(m.days||[]),day(t)]):[],first=m.first||t
 S.marks[c.id]={fs:copy(next),ok,doubt,first,days,acquired:ok&&!doubt&&days.filter(d=>d!==day(first)).length>=2&&t-first>=604800000,last:t}
}
let audio,gesture
function feedbackFX(ok){
 try{
 if(S.prefs.buzz)navigator.vibrate?.(ok?15:30)
 if(S.prefs.sound){audio??=new AudioContext();let o=audio.createOscillator(),v=audio.createGain();o.frequency.value=ok?660:330;v.gain.value=.045;v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+.2)}
 }catch{}
 const fx=document.createElement('span');fx.className='effect '+(ok?'good':'again');fx.textContent=ok?'✓  Bien joué !':'À revoir';fx.setAttribute('role','status');fx.prepend(Object.assign(document.createElement('span'),{className:'pic set5',style:'background-position:'+((S.events.length%4)*100/3)+'% '+(ok?100/3:200/3)+'%'}));document.body.append(fx);setTimeout(()=>fx.remove(),700)
}
document.addEventListener('touchstart',ev=>{gesture=ev.target.closest('.flip .back')&&!ev.target.closest('button,a')&&ev.touches.length===1?ev.touches[0]:null},{passive:true})
document.addEventListener('touchend',ev=>{if(!gesture)return;let t=ev.changedTouches[0],x=t.clientX-gesture.clientX,y=t.clientY-gesture.clientY;gesture=null;if(Math.abs(x)>95&&Math.abs(y)<38&&!getSelection()?.toString())record(x>0)},{passive:true})
function record(success,doubt=false){
 let s=session(),c=nowCard();if(page!=='review'||!s||s.end||!c||locked)return
 if(c.type==='recall'?!s.back:!s.judged)return
 locked=true;setTimeout(()=>locked=false,250);tick()
 let ok=!!success&&!s.help,t=stamp(),ms=Math.max(0,elapsed),ev={id:uid(),sid:s.id,card:c.id,rev:c.revision||1,type:c.type,ok,mode:s.mode,t,ms,day:day(t),aid:!!s.help,doubt,sel:s.sel.slice(),prior:S.marks[c.id]?.last||null}
 let prev=S.marks[c.id]||null
 if(s.mode!=='exam')feedbackFX(ok);if(s.mode==='plan')schedule(c,ok,t,doubt)
 s.history.push({...ev,prev});S.events.push(ev);s.spent+=ms;s.sel=[];s.back=s.judged=s.help=false;clock=elapsed=0
 s.end=s.history.length===s.queue.length;goto(s.end?'end':'review')
}
function undo(){
 let s=session(),h=s.history.at(-1);if(!h||S.events.at(-1)?.id!==h.id)return toast('Impossible d’annuler cette réponse.')
 s.history.pop();S.events.pop();if(s.mode==='plan'){if(h.prev)S.marks[h.card]=h.prev;else delete S.marks[h.card]}
 s.judged=false;s.sel=h.sel;s.back=h.type==='recall';s.help=h.aid;s.spent-=h.ms;s.end=false;clock=elapsed=0;goto('review')
}
let acts=[],dialogActs=[]
function bind(fn){const arr=modal?dialogActs:acts;return (modal?'m':'a')+String(arr.push(fn)-1)}
function b(fn,label,icon='',cls='plain',extra=''){return `<button type="button" class="${cls}" data-ev="${bind(fn)}" ${extra}>${ico(icon)}${label}</button>`}
function choice(fn,on,label,icon='',cl='chip'){return b(fn,label,icon,cl+(on?' selected':''),'aria-pressed="'+on+'"')}
const round=(fn,k,t,cl='')=>b(fn,'',k,'round '+cl,'aria-label="'+e(t)+'" title="'+e(t)+'"'),cta=(fn,t,k='arrow-right',disable=false)=>b(fn,t+ico(k),'','cta',disable?'disabled':''),pill=(k,t)=>`<span class="pill">${ico(k)}${t}</span>`
const pet='<span class="pet" aria-hidden="true"></span>',brand=()=>`<div class="brand">${ico('leaf')}Déclic</div>`
const bar=(n,m)=>`<div class="track"><i style="width:${100*n/(m||1)}%"></i></div>`,meter=(n,m,lab)=>`<span class="meter" style="--pct:${100*n/(m||1)}%"><b>${lab||n+'/'+m}</b></span>`
const top=(title,k='settings-2',fn=()=>goto('settings'))=>`<header>${brand()}${round(fn,k,k==='settings-2'?'Réglages et sauvegardes':'Retour')}</header><div class="row heading"><h1>${title}</h1>${['library','custom','stats','shelf'].includes(page)?sprite(6,{library:1,custom:2,stats:3,shelf:4}[page]):''}</div>`
const positions={}
function jump(p){const y=positions[p]||0;const from=$('nav .on i')?.getBoundingClientRect().left;goto(p);scrollTo(0,y)
 const marker=$('nav .on i')
 if(marker&&from!=null&&S.prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)marker.animate([{transform:'translateX('+(from-marker.getBoundingClientRect().left)+'px)',opacity:.4},{transform:'translateX(0)',opacity:1}],{duration:200,easing:'ease-out'})
}
const nav=()=>'<nav aria-label="Navigation">'+['home','guidePage','shelf','custom','stats'].map((p,i)=>b(()=>jump(p),'<i>'+ico(['house','layers','book-open','sliders-horizontal','chart-no-axes-column'][i])+'</i>'+['Accueil','Recueil','Fiches','Séances','Progrès'][i],'',page===p?'on':'',page===p?'aria-current="page"':'')).join('')+'</nav>'
let timer
function toast(t){let n=$('#toast');n.textContent=t;clearTimeout(timer);timer=setTimeout(()=>n.textContent='',3600)}
function close(){let update=!!$('#tracking');modal=null;$('#modal').close();$('#modal').innerHTML='';if(update)render()}
function dialog(title,content){
 modal=true;dialogActs=[];let d=$('#modal');d.innerHTML=`<header><h2>${e(title)}</h2>${round(close,'x','Fermer')}</header><div class="block">${content()}</div>`
 if(!d.open)d.showModal()
}
document.addEventListener('click',ev=>{let x=ev.target.closest('[data-ev]');if(!x)return;const code=x.dataset.ev;(code[0]==='m'?dialogActs:acts)[+code.slice(1)]?.()})
$('#modal').oncancel=ev=>{ev.preventDefault();close()}
function goto(p){positions[page]=scrollY;if(modal)close();if(page==='review')tick();if(page==='reader'&&p!=='reader')readerOrigin='';page=p;clock=0;save();render(true)}
function render(top=false){
 const adv=$('#expert')?.open;const expanded=top?[]:Array.from(document.querySelectorAll('#conf details'),t=>[t.open,t.querySelector('.chips')?.scrollTop])
 if(modal){modal=null;$('#modal').close();$('#modal').innerHTML=''}acts=[]
 document.body.classList.toggle('dark',S.prefs.dark);document.body.classList.toggle('calm',!S.prefs.motion);warn()
 let fn={home,guidePage,library,shelf,reader,custom,review,end,settings,stats,io,edit}[page]||home
 root.innerHTML=`<div class="inner ${page}">${fn()}</div>${['review','end','edit','reader'].includes(page)?'':nav()}`
 document.querySelectorAll('#conf details').forEach((t,i)=>{t.open=!!expanded[i]?.[0];if(t.open){let chips=t.querySelector('.chips');if(chips)chips.scrollTop=expanded[i][1]||0}})
 if(adv&&$('#expert'))$('#expert').open=true; if(top){scrollTo(0,0);$('.inner').classList.add('enter')}
 if(page==='guidePage'){guideActions=acts.length;updateGuide()}
 if(page==='reader')afterRead();else if(attachmentURL){URL.revokeObjectURL(attachmentURL);attachmentURL=''}
 if(page==='review')tick()
}
function change(fn){fn();save();render()}
const goList=(f='all',g='')=>{filter=f;query='';topic=g;contentFilter='';exercise='';showN=24;goto('library')}
function supplements(){
 options={groups:[],tags:['Compléments'],kind:'any',status:'any',size:10,minutes:0,shuffle:true,mode:'plan',maxNew:10,allTags:true}
 goto('custom')
}
// Entrelacer les deux séries sans modifier l’ordre des cartes dans la bibliothèque.
function dailyPool(){
 const live=active()
 const queues=new Map()
 for(const c of live){
   const key=c.groupIds[0]||''
   if(!queues.has(key))queues.set(key,[])
   queues.get(key).push(c)
 }
 // Rotate formats and topics while FSRS still places due exercises first.
 const rows=[...queues.values()].map((a,i)=>a.slice(i%a.length).concat(a.slice(0,i%a.length)))
 const ordered=[]
 for(let n=0;ordered.length<live.length;n++)for(const a of rows)if(a[n])ordered.push(a[n])
 return ordered
}
function home(){
 let queue=prioritize(dailyPool(),false,true).slice(0,S.prefs.goal),s=session(),resume=s&&!s.end,n=resume?s.queue.length-s.history.length:queue.length,a=active(),weaks=a.filter(c=>state(c)==='weak'),count=a.filter(c=>S.marks[c.id]).length,trained=uniq(S.events.filter(ev=>ev.day===day()&&ev.mode==='plan'&&!S.off.includes(ev.card)).map(ev=>ev.card)).length
 let d=S.prefs.exam&&Math.round((Date.parse(S.prefs.exam)-Date.parse(day()))/86400000)
 let plus=a.filter(c=>c.tags.includes('Compléments')).length
 let h=resume?'Reprendre<br>ma séance':!n?'À jour !':!count?'Politiques<br>sociales':'Révision<br>du jour'
 return `<header>${brand()}<div class="inline">${pill('sprout',trained+' / '+S.prefs.goal)}${round(()=>goto('settings'),'settings-2','Réglages')}</div></header>
 <div class="row"><h1>Aujourd’hui</h1>${d!==''&&d>=0?pill('flag',d===0?'Jour J':'J − '+d):''}</div>
 <section class="panel hero">${pet}<div class="bodycopy">${pill('leaf',resume?'En pause':n?'Ta sélection':'Bravo')}<h2>${h}</h2><small>${ico('layers')}${n?n+' carte'+(n>1?'s':'')+' · ≈ '+Math.ceil(n*.6)+' min':'À ton rythme'}</small></div>
 ${cta(()=>resume?goto('review'):n?start(queue):goto('custom'),resume?'Continuer':n?'Commencer':'Séance libre')}</section>
 <div class="row caption"><small>${resume?modeNames[s.mode]:n?queue.filter(ready).length+' à échéance · '+queue.filter(c=>!due(c)).length+' inédites':'Aucune carte due'}</small>${b(why,'Pourquoi ?','circle-help')}</div>
 ${guideLink()}
 <div class="block"><h2>À ton rythme</h2><div class="pair">${[['rotate-ccw','À revoir',weaks.length?weaks.length+' à renforcer':'Aucune erreur',()=>weaks.length?start(prioritize(weaks).slice(0,S.prefs.goal),'retry'):goto('stats')],['sliders-horizontal','Sur mesure','Créer une séance',()=>goto('custom')]].map(([k,t,u,f])=>b(f,`<span class="row"><i class="badge">${ico(k)}</i>${ico('chevron-right')}</span>${t}<small>${u}</small>`,'','tile')).join('')}</div></div>
 ${plus?b(supplements,`<i class="badge">${ico('book-open')}</i><div>Réviser les compléments<small>${plus} cartes · Choisir ma séance</small></div><span class="chev">${ico('chevron-right')}</span>`,'','panel summary'):''}
 ${b(()=>goto('stats'),meter(count,a.length,Math.round(100*count/(a.length||1))+'%')+`<div>Ma progression<small>${count} / ${a.length} cartes étudiées</small></div><span class="chev">${ico('chevron-right')}</span>`,'','panel summary')}
 ${s?.end?b(()=>goto('end'),'Dernier bilan','flag'):b(()=>goto('io'),'Importer ou sauvegarder','file-up')}`
}
function why(){dialog('Ta sélection',()=>`<p>Les cartes dues passent en premier, en commençant par les erreurs. Déclic complète avec des nouveautés et espace les variantes d’une même notion.</p><p>L’objectif compte les cartes distinctes travaillées en révision espacée aujourd’hui. Le temps est estimé à 36 secondes par carte.</p><p>Une séance libre ou une reprise te permet de t’entraîner sans repousser ta prochaine échéance.</p>${cta(()=>goto('settings'),'Régler mon objectif')}`)}

const source=c=>`<div class="sources">${(c.sourceIds||[]).map(id=>S.book.sources.find(r=>r.id===id)).filter(Boolean).map(r=>`<a target="_blank" rel="noopener noreferrer" href="${e(r.url)}">${e(r.title)}${ico('external-link')}</a>`).join('')}${c.id?.startsWith('dees')?'<small>'+e(c.reference||'Fiches DEES')+' · 23 déc. 2026</small>':''}</div>`
const extra=c=>`${c.explanation?'<p>'+e(c.explanation)+'</p>':''}${c.tip?'<div class="note"><b>'+ico('lightbulb')+'À retenir</b>'+e(c.tip)+'</div>':''}${source(c)}`
function fav(c){let on=S.fav.includes(c.id);return round(()=>change(()=>{S.fav=on?S.fav.filter(x=>x!==c.id):[...S.fav,c.id]}),'bookmark',on?'Retirer des favoris':'Ajouter aux favoris',on?'on':'')}
function review(){
 const s=session(),c=nowCard()
 if(!c||s.end)return cta(()=>goto('home'),'Accueil')
 let head=`<header>${round(()=>goto('home'),'pause','Pause et reprise')}<div class="step"><b>${modeNames[s.mode]} · ${s.history.length+1}/${s.queue.length}</b>${bar(s.history.length+1,s.queue.length)}</div>${fav(c)}</header>`
 if(s.minutes)head+=`<small class="center">Objectif · ${s.minutes} min &nbsp; / &nbsp; ${Math.round(s.spent/60000)} min de réponses</small>`
 if(c.type!=='recall')return head+quiz(c)
 return head+`<div class="stack ${s.back?'flip':''}"><button type="button" data-ev="${bind(turn)}" class="face front" ${s.back?'inert':''}>${pill('book-open',e(group(c)))}<span class="focus">${fox(c)}<span class="eyebrow">${e(content(c)==='Autres'?c.tags?.[0]||'Rappel libre':labelFor(content(c)))}</span><span class="title copy ${c.prompt.length>105?'long':''}">${e(c.prompt)}</span></span><span class="hint">${ico('rotate-3d')}Toucher pour retourner</span></button>
 <section class="face back" ${s.back?'':'inert'}>${pill('badge-check','Réponse attendue')}<div class="copy ${c.answer.length>85?'explain':'title'}">${e(c.answer)}</div>${extra(c)}${b(turn,'Revoir la question','rotate-3d')}</section></div>
 <div class="actions">${actions()}</div>`
}
function turn(){
 const s=session();s.back=!s.back;save();$('.stack').classList.toggle('flip',s.back);$('.front').inert=s.back;$('.back').inert=!s.back
 $('.actions').innerHTML=actions();$(s.back?'.back button':'.front').focus({preventScroll:true});scrollTo(0,0)
}
const undoBtn=()=>session()?.history.length&&session().history.at(-1).id===S.events.at(-1)?.id?b(undo,'Annuler la dernière réponse','undo-2'):''
function actions(){
 let s=session(),c=nowCard()
 return (s.back?`<small>${s.help?'Avec indice · à reprendre sans aide':'Balayer ← À revoir · Je savais →'}</small><div class="pair">${b(()=>record(false),'À revoir','x','answer')}${b(()=>record(true),s.help?'Avec aide':'Je savais','check','answer')}</div>`:
 `${c.hint?(s.help?'<p>'+e(c.hint)+'</p>':b(()=>change(()=>s.help=true),'Voir un indice','lightbulb')):'<p class="tip">Formule ta réponse de mémoire.</p>'}`)+undoBtn()
}
function correct(c,ids){return c.correctOptionIds.length===ids.length&&ids.every(id=>c.correctOptionIds.includes(id))}
function feedback(c,ids,order){if(noticeOf(c)&&c.type==='single')return guideFeedback(c,ids);return order.map(id=>{let o=c.options.find(x=>x.id===id),v=c.correctOptionIds.includes(id),u=ids.includes(id)
return `<div class="option ${v===u?'ok':'ko'}"><i>${ico(v===u?'check':'x')}</i><div><small>${v?(u?'Bonne sélection':'Réponse oubliée'):(u?'Choix incorrect':'Bien écartée')}</small><br>${e(o.text)}<p>${e(o.explanation||'')}</p></div></div>`}).join('')+extra(c)}
function quiz(c){
 const s=session(),multiple=c.type==='multiple',ok=correct(c,s.sel),exam=s.mode==='exam'
 function pick(id){if(s.judged)return;s.sel=multiple?s.sel.includes(id)?s.sel.filter(v=>v!==id):[...s.sel,id]:[id];save()
 document.querySelectorAll('.options .option').forEach((el,i)=>{const on=s.sel.includes(s.orders[c.id][i]);el.setAttribute('aria-pressed',String(on));el.querySelector('i').innerHTML=on?ico('check'):String.fromCharCode(65+i)})
 $('.grow + .cta').disabled=!s.sel.length}
 return `<div class="quizHead">${fox(c)}<div>${pill('list-checks',multiple?'Plusieurs réponses possibles':'Une seule réponse')}<p class="topic">${e(group(c))}</p></div></div><h1 class="question copy">${e(c.prompt)}</h1>${s.judged?'<b role="status">'+(ok?'Tout juste !':'À revoir · Lis les explications.')+'</b>':''}
 <div class="options">${s.judged?feedback(c,s.sel,s.orders[c.id]):s.orders[c.id].map((id,i)=>{let on=s.sel.includes(id);return b(()=>pick(id),`<i>${on?ico('check'):String.fromCharCode(65+i)}</i>${e(c.options.find(o=>o.id===id).text)}`,'','option','aria-pressed="'+on+'"')}).join('')}</div>
 <div class="grow"></div>${s.judged?(noticeOf(c)?guideDecision(ok):cta(()=>record(ok),'Continuer')):cta(()=>{if(locked)return;s.judged=true;if(exam)record(ok);else{save();render(true)}},exam?'Enregistrer':'Vérifier','check-check',!s.sel.length)}${undoBtn()}`
}
function end(){
 let s=session(),bad=s.history.filter(h=>!h.ok).map(h=>get(h.card)).filter(Boolean),n=s.history.length,hesitant=s.history.filter(h=>h.doubt).map(h=>get(h.card)).filter(Boolean)
 return `<header>${brand()}${pill('flag',modeNames[s.mode])}</header><h1>${s.mode==='retry'?'Reprise terminée':'Séance terminée'}</h1><div class="panel banner">${sprite(4,8+n%8)}<div><h2>${n-bad.length} sur ${n}</h2><p>${bad.length?'Reviens sur les erreurs sans aide.':'Bravo ! Teste à nouveau ta mémoire un autre jour.'}</p></div></div>${bad.length?cta(()=>start(bad,'retry'),'Revoir mes erreurs ('+bad.length+')','rotate-ccw'):''}${hesitant.length?b(()=>start(hesitant,'retry'),'Revoir mes hésitations · '+hesitant.length,'rotate-ccw','cta alt'):''}${undoBtn()}${b(()=>goto('home'),'Accueil','house')}
 <h2>Correction</h2>${s.history.map(h=>{let c=get(h.card);if(!c)return '';return `<details class="panel inspect"><summary><small>${h.doubt?'✓ Avec hésitation':h.ok?'✓ Réussie':'× À revoir'} · ${h.type==='recall'?'Autoévaluation':'QCM'}</small>${e(c.prompt)}</summary><div class="block">${c.type==='recall'?'<p class="copy">'+e(c.answer)+'</p>'+extra(c):feedback(c,h.sel,s.orders[c.id])}${s.mode==='plan'&&due(c)?'<small>Prochaine révision · '+human(due(c))+'</small>':''}</div></details>`}).join('')}`
}

function field(label,n,v='',kind='text',props=''){return `<label>${label}${kind==='area'?`<textarea id="${n}" ${props}>${e(v)}</textarea>`:`<input id="${n}" type="${kind}" value="${e(v)}" ${props}>`}</label>`}
function select(label,n,pairs,v){return `<label>${label}<select id="${n}">${pairs.map(([x,t])=>`<option value="${e(x)}" ${String(x)===String(v)?'selected':''}>${e(t)}</option>`).join('')}</select></label>`}
const val=n=>$('#'+n).value.trim(),pairGroups=()=>groups().map(g=>[g.id,g.name]),types=[['recall','Rappel libre'],['single','Choix unique'],['multiple','Choix multiple']]
function matches(c,f){return f==='any'||f==='all'||(f==='fav'?S.fav.includes(c.id):f==='due'?ready(c):f==='off'?S.off.includes(c.id):state(c)===f)}
const categories=['Histoire','Dates','Lois et repères','Textes transversaux','Sigles','Notions','Acteurs','Structures et dispositifs','Partenaires locaux','Financement et décisions','Posture ES','Mise en situation','Regards croisés','Évaluation','Synthèse','Approfondissement','Prévention','Autres']
const labels={'Posture ES':'Rôle de l’éducateur','Acteurs':'Acteurs institutionnels','Notions':'Notions et définitions'}
const labelFor=k=>labels[k]||k
const content=c=>categories.includes(c.contentType)?c.contentType:c.tags.find(t=>categories.includes(t))||'Autres'
const categoryRows=categories.map(t=>[t,labelFor(t)])
let contentFilter='',ordering='',exercise=''
function contentMenu(o){
 const chosen=Array.isArray(o.contents)?o.contents:[]
 const rows=active().filter(c=>!o.groups.length||c.groupIds.some(g=>o.groups.includes(g)))
 const counts=new Map()
 for(const c of rows){let k=content(c);counts.set(k,(counts.get(k)||0)+1)}
 return `<details class="panel inspect categories"><summary>Type de contenu · ${chosen.length?chosen.map(labelFor).map(e).join(', '):'Tous'}</summary>
 <small>Plusieurs choix possibles. Les nombres indiquent le total dans les groupes choisis, avant les autres filtres.</small>
 <div class="chips">${choice(()=>{o.contents=[];render()},!chosen.length,'Tous les contenus')}${categories.filter(t=>counts.has(t)||chosen.includes(t)).map(t=>choice(()=>{o.contents=toggled(chosen,t);render()},chosen.includes(t),labelFor(t)+' · '+(counts.get(t)||0))).join('')}</div></details>`
}
const scenes={'Dates':[1,0,2,15],'Histoire':[2,0,7,15],'Lois et repères':[6,2,7,5],'Sigles':[4,3,7,5],'Notions':[7,4,14,3],'Posture ES':[12,13,10,8],'Structures et dispositifs':[9,8,11,14],'Acteurs':[12,9,8,6],'Mise en situation':[11,12,14,13],'Partenaires locaux':[8,9,12,11]}
function fox(c){
 const s=session()
 let prev=-1
 // Rejouer les choix pour garder le même dessin après une pause ou une correction.
 for(let n=0;n<=s.history.length;n++){
  const card=get(s.queue[n])||c, pool=scenes[content(card)]||[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]
  let seed=0
  for(const ch of s.id+card.id)seed=(seed*31+ch.charCodeAt(0))>>>0
  let sheet=(seed>>>8)%4

  let k=seed%pool.length
  const pick=sheet?sheet*16+seed%16:pool[k]
  prev=pick===prev?(sheet?sheet*16+(seed+1)%16:pool[(k+1)%pool.length]):pick
 }
 if(prev>=16)return sprite(Math.floor(prev/16),prev%16,'fox'+(c.prompt.length>105?' mini':''))
 return `<span aria-hidden="true" class="fox${c.prompt.length>105?' mini':''}" style="background-position:${prev%4*100/3}% ${Math.floor(prev/4)*100/3}%"></span>`
}

function selected(){let rows=items().filter(c=>S.off.includes(c.id)===(filter==='off')&&matches(c,filter)&&(!contentFilter||content(c)===contentFilter)&&(!exercise||exercise===c.type)&&(!topic||c.groupIds.includes(topic))&&norm([c.prompt,c.answer,c.tags,c.explanation,c.tip,group(c),...(c.options||[]).map(o=>o.text)].join(' ')).includes(norm(query)))
 return ordering==='content'?rows.sort((a,b)=>labelFor(content(a)).localeCompare(labelFor(content(b)),'fr')):rows
}
function filters(){
 dialog('Filtrer mes cartes',()=>`
 ${select('Groupe','group',[['','Tous les groupes'],...pairGroups()],topic)}
 ${select('Type de contenu','contentFilter',[['','Tous les contenus'],...categoryRows],contentFilter)}
 ${select('Exercice','exercise',[['','Tous'],...types],exercise)}
 ${select('Trier par','ordering',[['','Ordre initial'],['content','Contenu A–Z']],ordering)}
 ${select('Suivi','tracking',['all','fav','weak','due','new','solid','off'].map(k=>[k,names[k]]),filter)}
 ${cta(()=>{showN=24;render(true)},'Afficher · '+selected().length+' cartes','check')}
 ${b(()=>{query='';goList()},'Tout effacer','rotate-ccw')}`)
}
import originals from './fiches.json'
let reading='',leaf=0,term='',scope='',favOnly=false,immersive=false,listView=false,attachmentURL='',localTerm='',onlyPins=false
const catalog=()=>[...S.shelf.docs,...originals],docBy=id=>catalog().find(d=>d.id===id)
const metadata=id=>S.shelf.meta[id]||{}
function writeShelf(files=[]){S.shelf={...S.shelf};store(files)}
function updateMeta(id,data){S.shelf.meta[id]={...metadata(id),...data};writeShelf()}
function stage(id){return docBy(id)?.pages||sections(docBy(id)?.body||'')}
function sections(text){
 return String(text).split(/^# +/m).filter(s=>s.trim()).map((part,i)=>{
 let [first,...rest]=part.trim().split('\n')
 return {title:rest.length?first:'Lecture',blocks:(rest.length?rest:[first]).filter(t=>t.trim()).map(t=>t.startsWith('## ')?[t.slice(3),'']:['',t]),links:[]}
 }).concat(text.replace(/[# ]/g,"").trim()?[]:[{title:'Document',blocks:[],links:[]}])
}
function contains(p,q){return norm([p.title,...p.blocks.flat()].join(' ')).includes(norm(q))}
function readDoc(id,n=metadata(id).page||0){
 reading=id;leaf=Math.max(0,Math.min(n,stage(id).length-1));localTerm=term
 S.shelf.last=id;updateMeta(id,{page:leaf,visited:Date.now()});goto('reader')
}
function goPage(n){leaf=n;updateMeta(reading,{page:n});render(true)}
function toggleStar(id){updateMeta(id,{star:!metadata(id).star});render()}
function sprite(set,n,cls=''){return '<span aria-hidden="true" class="pic set'+set+' '+cls+'" style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></span>'}
function cover(d){
 const m=metadata(d.id),pages=stage(d.id)
 let n=term?pages.findIndex((p,i)=>contains(p,term)||norm(m.notes?.[i]||'').includes(norm(term))):onlyPins?(m.pins?.[0]??-1):-1
 return b(()=>readDoc(d.id,n<0?m.page:n),sprite(0,d.art??0)+'<strong>'+e(d.title)+'</strong><small>'+(m.star?'★ · ':'')+(n>=0?e(pages[n].title):d.file?'Document joint':pages.length+' rubrique'+(pages.length>1?'s':''))+'</small>','','cover panel')
}
function results(){
 const docs=catalog().filter(d=>(!scope||d.folder===scope)&&(!favOnly||metadata(d.id).star)&&(!onlyPins||metadata(d.id).pins?.length)&&(!term||norm(d.title).includes(norm(term))||stage(d.id).some(p=>contains(p,term))||Object.values(metadata(d.id).notes||{}).some(v=>norm(v).includes(norm(term)))))
 return '<div class="row"><h3>'+docs.length+' fiche'+(docs.length===1?'':'s')+'</h3>'+round(()=>{listView=!listView;render()},listView?'layout-grid':'list-checks',listView?'Mosaïque':'Liste')+'</div><div class="books '+(listView?'linear':'')+'">'+docs.map(cover).join('')+'</div>'+(docs.length?'':sprite(6,8)+'<p>Aucun résultat. Essaie un autre terme ou retire un filtre.</p>')
}
function historyShelf(){
 const recent=catalog().filter(d=>metadata(d.id).visited).sort((a,b)=>metadata(b.id).visited-metadata(a.id).visited)
 dialog('Lectures récentes',()=>recent.map(d=>b(()=>readDoc(d.id),e(d.title),'book-open','statrow')).join('')||'Ouvre une première fiche pour la retrouver ici.')
}
function shelf(){
 const last=docBy(S.shelf.last),m=metadata(S.shelf.last),stars=catalog().filter(d=>metadata(d.id).star)
 return top('Mes fiches')+guideLink()+
 '<div class="row find"><input aria-label="Rechercher dans les fiches" id="bookSearch" type="search" placeholder="Titre, sigle, passage…" value="'+e(term)+'">'+round(docMenu,'plus','Ajouter une fiche')+'</div>'+
 '<section id="welcome" '+(term?'hidden':'')+'>'+
 (last?b(()=>readDoc(last.id),sprite(0,last.art||0)+'<div><small>Reprendre · '+(m.page+1)+' / '+stage(last.id).length+'</small><strong>'+e(last.title)+'</strong>'+bar(m.page+1,stage(last.id).length)+'</div>','','panel resume'):'<div class="panel resume">'+sprite(6,0)+'<div><h2>La bibliothèque</h2><p>16 politiques sociales et tes propres documents.</p></div></div>')+
 (stars.length?'<h3>Mes favoris</h3><div class="shortcuts stars">'+stars.map(cover).join('')+'</div>':'')+'</section>'+
 select('Dossier','folder',[['','Tous mes dossiers'],...uniq(catalog().map(d=>d.folder)).map(v=>[v,v])],scope)+
 '<div class="chips">'+choice(()=>{favOnly=!favOnly;render()},favOnly,'Favoris','star')+choice(()=>{onlyPins=!onlyPins;render()},onlyPins,'Marque-pages','bookmark')+b(historyShelf,'Historique','clock-3','chip')+b(docMenu,'Ajouter','plus','chip')+'</div><div class="block" id="books">'+results()+'</div>'
}
document.addEventListener('input',ev=>{if(ev.target.id==='bookSearch'){term=ev.target.value.trim();$('#welcome').hidden=!!term;$('#books').innerHTML=results()}})
document.addEventListener('change',ev=>{if(ev.target.id==='folder'){scope=val('folder');render()}})
function docMenu(){
 dialog('Ajouter une fiche',()=>cta(()=>editDoc(),'Écrire une fiche','pencil')+'<label>Importer un document<input id="attachment" type="file" accept=".pdf,.png,.jpeg,.jpg,.md,.txt,.json"></label><small>Le fichier reste sur cet appareil. Pour les images et PDF, ajoute un résumé pour la recherche.</small><p id="fileError" role="alert"></p>')
 $('#attachment').onchange=async ev=>{
 const f=ev.target.files[0];if(!f)return
 try{
 let d={title:f.name.replace(/\.[^.]+$/,''),body:'',folder:'Mes documents'}
 if(/\.(md|txt)$/i.test(f.name)){d.body=await f.text();editDoc(d)}
 else if(/\.json$/i.test(f.name)){let j=JSON.parse(await f.text());need(str(j.title)&&str(j.body),'Le JSON de fiche doit contenir title et body.');editDoc({...d,title:j.title,body:j.body,folder:str(j.folder)?j.folder:d.folder})}
 else{need(['application/pdf','image/png','image/jpeg'].includes(f.type),'Format non pris en charge.');editDoc(d,f)}
 }catch(err){$('#fileError').textContent=err.message}
 }
}
function editDoc(d={},file=null){
 dialog(d.id?'Modifier ma fiche':'Ma nouvelle fiche',()=>field('Titre','docTitle',d.title)+field('Dossier','docFolder',d.folder||'Mes documents')+select('Couverture','docArt',originals.map((o,i)=>[i,o.title]),d.art||0)+
 field('Contenu ou résumé','docBody',d.body||'','area','rows="10"')+'<small>Une ligne par paragraphe. Commence une rubrique par # et un sous-titre par ##. Utilise ! pour un encadré, | pour un tableau et une URL sur sa propre ligne pour une source.</small>'+
 '<div class="chips">'+['# Rubrique','## Titre','! À retenir','Date | Texte | Effet','https://'].map(t=>b(()=>{let a=$('#docBody');a.value+='\n'+t+' ';a.focus()},t,'plus','chip')).join('')+'</div><p id="docError" role="alert"></p>'+
 cta(()=>{
 if(!persist||fail||!val('docTitle')||(!val('docBody')&&!file&&!d.file)){$('#docError').textContent='Vérifie le titre, le contenu et la disponibilité du stockage.';return}
 const row={...d,id:d.id||'perso.'+uid(),body:val('docBody'),folder:val('docFolder')||'Mes documents',title:val('docTitle'),art:+val('docArt')}
 if(file)row.file=uid()
 if(d.id&&d.body!==row.body&&metadata(d.id).marks?.length){if(!confirm('La modification du texte retire ses surlignages. Continuer ?'))return;S.shelf.meta[d.id].marks=[]}
 S.shelf.docs=[row,...S.shelf.docs.filter(a=>a.id!==row.id)];scope=term='';favOnly=onlyPins=false
 writeShelf(file?[[row.file,file]]:[]);readDoc(row.id,0)
 },'Enregistrer la fiche','check'))
}
function toc(){
 dialog('Sommaire',()=>field('Rechercher dans cette fiche','inside',localTerm,'search')+'<div class="block" id="toc"></div>')
 const fill=()=>{$('#toc').innerHTML=stage(reading).map((p,i)=>contains(p,localTerm)||norm(metadata(reading).notes?.[i]||'').includes(norm(localTerm))?b(()=>goPage(i),e((i+1)+' · '+p.title),metadata(reading).pins?.includes(i)?'bookmark':'chevron-right','statrow'):'').join('')||'Aucune rubrique trouvée.'}
 $('#inside').oninput=()=>{localTerm=val('inside');fill()};fill()
}
function markText(t){
 if(!localTerm||localTerm.length>100)return e(t)
 let q=norm(localTerm),s=norm(t),i=0,k,r=''
 while((k=s.indexOf(q,i))>=0&&q){r+=e(t.slice(i,k))+'<mark>'+e(t.slice(k,k+q.length))+'</mark>';i=k+q.length}
 return r+e(t.slice(i))
}
function line(t){
 if(/^https?:\/\/\S+$/i.test(t))return '<a target="_blank" rel="noopener noreferrer" href="'+e(t)+'">'+e(t)+'</a>'
 if(t.includes('|'))return '<span class="cells">'+t.split('|').map(v=>'<span>'+markText(v)+'</span>').join('')+'</span>'
 return markText(t)
}
function reader(){
 const d=docBy(reading),m=metadata(reading),pages=stage(reading),p=pages[leaf],pins=m.pins||[],gloss=p.title.includes('mots à maîtriser')
 return '<header>'+round(()=>{immersive=false;if(readerOrigin){goto('guidePage');scrollTo(0,returnY)}else jump('shelf')},'arrow-left',readerOrigin?'Retour au recueil':'Retour aux fiches')+b(toc,(leaf+1)+' / '+pages.length,'list-checks','chip')+round(()=>toggleStar(reading),'star',m.star?'Retirer des favoris':'Favori',m.star?'on':'')+round(()=>{updateMeta(reading,{pins:toggled(pins,leaf)});render()},'bookmark','Marque-page',pins.includes(leaf)?'on':'')+round(readerMenu,'settings-2','Options de lecture')+'</header>'+
 bar(leaf+1,pages.length)+(!immersive?'<div class="resume">'+sprite(0,d.art??0)+'<div><small>'+(p.title===d.title?'Fiche · '+e(d.folder):e(d.title))+'</small><h2>'+e(p.title)+'</h2></div></div><div class="chips">'+b(toc,'Sommaire','list-checks','chip')+b(note,'Note','pencil','chip')+(policies.has(d.id)?b(()=>openGuide(d.id),'Recueil','layers','chip'):'')+(!d.id.startsWith('dees')&&!d.file?'':b(()=>original(d),'Original','book-open','chip'))+'</div><small>Utilise le crayon de chaque passage pour le surligner.</small>':'<h2>'+e(p.title)+'</h2>')+
 (d.file?'<div id="attached"></div>':'')+(m.notes?.[leaf]?'<div class="note copy">'+e(m.notes[leaf])+'</div>':'')+
 '<section style="font-size:'+S.shelf.size+'px" class="prose '+(p.title.includes('Chronologie')?'timeline':'')+'">'+p.blocks.map(([h,t],i)=>{
 const key=leaf+'-'+i,on=m.marks?.includes(key)
 let text=gloss&&h&&t?'<details><summary>'+markText(h)+'</summary>'+line(t)+'</details>':(h?'<h3>'+markText(h)+'</h3>':'')+line(t)
 return '<article class="'+(on||t.startsWith('!')?'marked':'')+'">'+(!immersive?round(()=>{updateMeta(reading,{marks:toggled(m.marks||[],key)});render()},'pencil',on?'Retirer le surlignage':'Surligner','pen'):'')+text+'</article>'
 }).join('')+'</section>'+
 (p.links.length?'<details class="panel inspect"><summary>Sources · '+p.links.length+'</summary><div class="block">'+p.links.map(([l,u])=>'<a target="_blank" rel="noopener noreferrer" href="'+e(u)+'">'+e(l)+'</a>').join('')+'</div></details>':'')+
 '<footer class="row">'+(leaf?b(()=>goPage(leaf-1),'Précédent','arrow-left','chip'):'<span></span>')+(leaf+1<pages.length?cta(()=>goPage(leaf+1),'Suite'):cta(()=>{immersive=false;if(readerOrigin){goto('guidePage');scrollTo(0,returnY)}else jump('shelf')},'Fiches','book-open'))+'</footer>'
}
function note(){
 const notes=metadata(reading).notes||{}
 dialog('Note de lecture',()=>field('Cette rubrique','notes',notes[leaf]||'','area')+cta(()=>{updateMeta(reading,{notes:{...notes,[leaf]:val('notes')}});render()},'Enregistrer','check'))
}
async function original(d){
 try{
 let file
 if(d.file)file=await asset(d.file)
 else{
 let r=await fetch('./originaux.bin');if(!r.ok)throw Error()
 let blob=await r.blob();file=new Blob(d.parts.map(([a,b])=>blob.slice(a,b)),{type:'application/pdf'})
 }
 if(!file)throw Error()
 const url=URL.createObjectURL(file),name=d.title+'.'+(file.type==='image/jpeg'?'jpg':file.type.split('/')[1]),f=new File([file],name,{type:file.type})
 dialog('Document original',()=>'<a class="cta" target="_blank" rel="noopener" href="'+url+'#page='+(leaf+1)+'">Ouvrir en pleine page</a><a class="chip" download="'+e(name)+'" href="'+url+'">Télécharger</a><small>Le lecteur du téléphone permet de zoomer et d’imprimer.</small>'+(navigator.canShare?.({files:[f]})?b(()=>navigator.share({files:[f]}).catch(()=>{}),'Partager','external-link'):''))
 setTimeout(()=>URL.revokeObjectURL(url),300000)
 }catch{toast('Original indisponible. Reconnecte-toi et réessaie.')}
}
async function afterRead(){
 if(attachmentURL){URL.revokeObjectURL(attachmentURL);attachmentURL=''}
 const node=$('#attached'),d=docBy(reading);if(!node)return
 const file=await asset(d.file);if(!node.isConnected||!file)return
 attachmentURL=URL.createObjectURL(file)
 node.innerHTML=file.type==='application/pdf'?'<iframe title="Document PDF" src="'+attachmentURL+'"></iframe>':'<img alt="Pièce jointe" src="'+attachmentURL+'">'
}
function readerMenu(){
 const d=docBy(reading)
 dialog('Options de lecture',()=>'<div class="row">'+[15,17,20,23].map(n=>choice(()=>{S.shelf.size=n;writeShelf();render()},S.shelf.size===n,'A · '+n)).join('')+'</div>'+
 b(()=>{immersive=!immersive;render()},immersive?'Quitter le mode immersif':'Lecture immersive','book-open')+b(note,'Note personnelle','pencil')+
 (d.pages||d.file?b(()=>original(d),'Ouvrir ou partager l’original','download'):'')+
 (!d.pages?b(()=>editDoc(d),'Modifier','pencil')+b(()=>editDoc({...d,id:null,title:d.title+' · copie'}),'Dupliquer','layers')+(d.body?b(()=>download({title:d.title,folder:d.folder,body:d.body},'fiche.json'),'Exporter le texte JSON','download'):'')+
 b(()=>{if(confirm('Supprimer cette fiche personnelle et ses annotations ?')){S.shelf.docs=S.shelf.docs.filter(x=>x.id!==reading);delete S.shelf.meta[reading];if(S.shelf.last===reading)delete S.shelf.last;scope='';writeShelf();jump('shelf')}},'Supprimer','trash-2'):''))
}

function library(){return top('Mes cartes','arrow-left',()=>jump('guidePage'))+`<div class="row find"><input aria-label="Recherche" id="search" type="search" value="${e(query)}" placeholder="Rechercher une carte…">${b(filters,'Filtrer','sliders-horizontal','chip')}</div>
 <div class="chips">${[[topic,gname(topic),()=>topic=''],[contentFilter,labelFor(contentFilter),()=>contentFilter=''],[exercise,types.find(x=>x[0]===exercise)?.[1],()=>exercise=''],[ordering,'A–Z',()=>ordering=''],[filter!=='all',names[filter],()=>filter='all']].filter(v=>v[0]).map(([,label,fn])=>b(()=>{fn();showN=24;render()},e(label),'x','chip selected')).join('')}</div>
 <div class="row">${b(groupEditor,'Groupes','layers')}${b(()=>goto('io'),'Importer','file-up','alt')}${b(()=>editor(),'Créer','plus','chip selected')}</div><div id="list" class="block">${list()}</div>`}
function list(){
 const a=selected()
 return `<div class="row"><h2>${a.length} carte${a.length!==1?'s':''}</h2>${a.length&&filter!=='off'?b(()=>start(a,'free'),'Réviser','play'):''}</div><details class="tools"><summary>Actions sur la sélection</summary>${a.length?b(()=>download(packOf(a),'Declic-selection.json'),'Exporter ces cartes en JSON','download'):'<p>Modifie les filtres pour élargir ta sélection.</p>'}
 ${a.length?b(()=>batchGroup(a),'Ajouter ces cartes à un groupe','layers'):''}
 </details>${!a.length?'<p>Aucune carte trouvée. Modifie les filtres.</p>':''}${a.slice(0,showN).map(c=>`<article class="panel inspect"><details><summary><small class="categoryName">${e(labelFor(content(c)))}</small><small>${e(group(c))} · ${names[state(c)]}</small>${e(c.prompt)}</summary><div class="block">${c.type==='recall'?'<p class="copy">'+e(c.answer)+'</p>'+extra(c):feedback(c,c.correctOptionIds,c.options.map(o=>o.id))}
 <small>${e((c.tags||[]).join(' · '))}${due(c)?' / '+human(due(c)):''}</small>${b(()=>editor(c,true),'Dupliquer','layers')}${b(()=>archive(c),filter==='off'?'Restaurer':'Archiver','book-open')}</div></details><div class="row">${fav(c)}${b(()=>editor(c),'Modifier','pencil')}${filter!=='off'?b(()=>start([c],'free'),'Réviser','play'):''}</div></article>`).join('')}
 ${a.length>showN?b(()=>{showN+=24;render()},'Afficher la suite','plus'):''}`
}
document.addEventListener('input',ev=>{let t=ev.target;if(t.id==='search'){query=t.value;showN=24;$('#list').innerHTML=list()}})
document.addEventListener('change',ev=>{let t=ev.target;if(['group','exercise','ordering','contentFilter','tracking'].includes(t.id)){topic=val('group');exercise=val('exercise');ordering=val('ordering');contentFilter=val('contentFilter');filter=val('tracking');showN=24;$('#modal .cta').innerHTML='Afficher · '+selected().length+' cartes'+ico('check')}if(t.id==='file'&&t.files[0])t.files[0].text().then(x=>preview(x)).catch(()=>problem('Fichier illisible.'))
if(t.closest('#conf')){readConfig();render()}})
function batchGroup(rows){
 dialog('Classer la sélection',()=>select('Groupe de destination','batch',pairGroups(),groups()[0]?.id)+cta(()=>{
   const id=val('batch')
   if(!id)return
   if(!confirm('Ajouter les '+rows.length+' cartes filtrées à ce groupe sans retirer les groupes actuels ?'))return
   storedBook=null;for(const c of rows)if(!c.groupIds.includes(id)){c.groupIds.push(id);c.revision++}
   save();goList('all',id)
 },'Ajouter '+rows.length+' cartes','layers'))
}
function groupEditor(){dialog('Mes groupes',()=>field('Nouveau groupe','newgroup')+cta(()=>{let name=val('newgroup');if(!name)return;let id=uid();storedBook=null;groups().push({id,name});save();goList('all',id)},'Créer','plus')+groups().map(g=>b(()=>{let n=prompt('Nom du groupe',g.name);if(n?.trim())change(()=>{storedBook=null;g.name=n.trim()})},e(g.name),'pencil','statrow')).join(''))}
function blockEdit(c){if(session()?.queue.includes(c.id)){if(!confirm('Cette carte appartient à la dernière séance. Fermer cette séance en conservant les résultats ?'))return true;S.session=null}return false}
function archive(c){if(blockEdit(c))return;change(()=>{S.off=S.off.includes(c.id)?S.off.filter(id=>id!==c.id):[...S.off,c.id]})}
function editor(c=null,clone=false){
 current=c&&!clone?c:null;draft=c?copy(c):{groupIds:topic?[topic]:[],type:'recall',tags:[],revision:1,sourceIds:[]}
 if(clone){delete draft.id;delete draft.conceptId;draft.revision=1}
 goto('edit')
}
function edit(){
 const c=draft,rows=c.options||[{}, {}, {}]
 return top(current?'Modifier la carte':'Nouvelle carte','arrow-left',()=>goto('library'))+`<div class="block">${select('Exercice','kind',types,c.type)}
 ${select('Type de contenu','cardContent',[['','Automatique selon les étiquettes'],...categoryRows],c.contentType||'')}
 ${field('Question','prompt',c.prompt,'area')}<div id="recall" class="block" ${c.type!=='recall'?'hidden':''}>${field('Réponse attendue','answer',c.answer,'area')}${field('Indice facultatif','hint',c.hint)}</div>
 <div id="quiz" class="block" ${c.type==='recall'?'hidden':''}><small>Coche les bonnes réponses. Les options vides seront ignorées.</small><div class="block" id="rows">${rows.map((o,i)=>opt(o,c.correctOptionIds?.includes(o.id))).join('')}</div>${b(()=>$('#rows').insertAdjacentHTML('beforeend',opt({},false)),'Ajouter une option','plus')}</div>
 ${field('Explication','why',c.explanation,'area')}${field('À retenir','tip',c.tip)}
 <label>Groupes</label><div class="checks">${groups().map(g=>`<label><input type="checkbox" class="gid" value="${e(g.id)}" ${c.groupIds.includes(g.id)?'checked':''}>${e(g.name)}</label>`).join('')}</div>
 ${field('Ou créer un groupe','newgroup')}${field('Étiquettes, séparées par une virgule','tags',(c.tags||[]).join(', '))}
 ${source(c)}${field('Ajouter une source officielle (URL https)','url','','url')}<p id="problem" role="alert"></p>${cta(commitCard,'Enregistrer','check')}${b(()=>goto('library'),'Annuler')}</div>`
}
function opt(o,on){return `<div class="optform"><input type="checkbox" aria-label="Bonne réponse" ${on?'checked':''}><input aria-label="Proposition" placeholder="Proposition" data-id="${e(o.id)}" value="${e(o.text)}"><input aria-label="Justification" placeholder="Justification" value="${e(o.explanation)}"></div>`}
document.addEventListener('change',ev=>{if(page==='edit'&&ev.target.id==='kind'){$('#recall').hidden=val('kind')!=='recall';$('#quiz').hidden=!$('#recall').hidden}})
function problem(s){if($('#problem'))$('#problem').textContent=s;else toast(s)}
function commitCard(){
 try{
 let c=copy(draft),t=val('kind'),newg=val('newgroup'),gid=uid(),url=val('url'),sid=uid()
 c.id=c.id||uid();c.revision=current?(current.revision||1)+1:1;c.type=t;c.prompt=val('prompt');c.tip=val('tip');c.explanation=val('why')
 c.groupIds=Array.from(document.querySelectorAll('.gid:checked'),x=>x.value)
 if(newg)c.groupIds.push(gid)
 if(val('cardContent'))c.contentType=val('cardContent');else delete c.contentType
 c.tags=uniq(val('tags').split(',').map(s=>s.trim()).filter(Boolean))
 if(t==='recall'){delete c.options;delete c.correctOptionIds;c.answer=val('answer');c.hint=val('hint')}else{
 delete c.answer;delete c.hint;c.options=[];c.correctOptionIds=[]
 document.querySelectorAll('.optform').forEach((r,i)=>{let [box,txt,why]=r.querySelectorAll('input');if(txt.value.trim()){let id=txt.dataset.id||uid();c.options.push({id,text:txt.value.trim(),explanation:why.value.trim()});if(box.checked)c.correctOptionIds.push(id)}})}
 let tmp={...S.book,groups:[...groups()],sources:[...S.book.sources],cards:[c]}
 if(newg)tmp.groups.push({id:gid,name:newg})
 if(url){tmp.sources.push({id:sid,title:new URL(url).hostname,url});c.sourceIds=[...c.sourceIds,sid]}
 validate(tmp);if(current&&blockEdit(current))return
 if(current&&S.marks[c.id]&&confirm('Le sens a changé ? OK remet cette carte à apprendre. Annuler conserve son calendrier.'))delete S.marks[c.id]
 tmp.cards=current?items().map(x=>x.id===c.id?c:x):[c,...items()]
 S.book=tmp;reindex();goList();toast('Carte enregistrée')
 }catch(ex){problem(ex.message)}
}
const toggled=(a,x)=>a.includes(x)?a.filter(y=>y!==x):[...a,x]
function pool(o){
 let a=active().filter(c=>(!o.contents?.length||o.contents.includes(content(c)))&&(!o.groups.length||c.groupIds.some(g=>o.groups.includes(g)))&&(!o.tags.length||o.tags[o.allTags?'every':'some'](t=>c.tags.includes(t)))&&matches(c,o.status)&&(o.kind==='any'||(o.kind==='quiz'?c.type!=='recall':c.type==='recall')))
 a=o.mode==='plan'?prioritize(a,o.shuffle,false,o.maxNew):o.shuffle?mix(a):a
 return a.slice(0,Math.min(o.size||10000,o.minutes?Math.max(1,Math.floor(o.minutes/.6)):10000))
}
function readConfig(){if(!$('#conf'))return;for(let k of ['mode','kind','status','size','minutes','maxNew'])options[k]=['size','minutes','maxNew'].includes(k)?Number(val(k)):val(k)}
function custom(){
 const o=options,a=pool(o),tags=uniq(active().flatMap(c=>c.tags)).filter(t=>!categories.includes(t)||o.tags.includes(t)||t==='Lois et repères').sort(),nums=arr=>arr.map(n=>[n,n||'Sans limite'])
 let chips=(k,rows)=>rows.map(([id,n])=>choice(()=>{o[k]=toggled(o[k],id);render()},o[k].includes(id),e(n))).join('')
 return top('Sur mesure')+`${S.presets.length?'<div class="chips">'+S.presets.map((p,i)=>b(()=>{options=copy(p.config);render()},e(p.name),'bookmark','chip')+b(()=>{if(confirm('Supprimer ce raccourci ?'))change(()=>S.presets.splice(i,1))},'','x','tiny','aria-label="Supprimer"')).join('')+'</div>':''}
 <div class="shortcuts">${[['timer','Express',{size:5}],['rotate-ccw','Erreurs',{status:'weak',mode:'free'}],['bookmark','Hésitations',{status:'unsure'}],['flag','Dates',{contents:['Dates']}],['book-open','Lois',{tags:['Lois et repères']}],['list-checks','Situations',{contents:['Mise en situation']}],['layers','Acteurs',{contents:['Acteurs']}],['brain','Sigles',{contents:['Sigles']}],['sparkles','Inédites',{status:'new'}],['leaf','Libre',{mode:'free'}],['target','Examen',{mode:'exam',size:20}]].map(([icon,n,v])=>b(()=>{options={groups:[],tags:[],kind:'any',status:'any',size:10,minutes:0,shuffle:true,mode:'plan',maxNew:10,allTags:false,...v};render()},n,icon,'chip')).join('')}</div>
 <div id="conf" class="block">
 <h3>1 · Quoi réviser ?</h3>
 <details class="panel inspect"><summary>Groupes · ${o.groups.length||'Tous'}</summary><div class="chips">${chips('groups',pairGroups())}</div></details>
 ${contentMenu(o)}
 ${select('État des cartes','status',Object.entries(names).filter(([x])=>!['off','all'].includes(x)),o.status)}
<h3>2 · Comment ?</h3>
 ${select('Mode','mode',Object.entries(modeNames).slice(0,3),o.mode)}
 <small>${o.mode==='plan'?'Adapte les prochaines échéances. Les cartes dues passent en premier.':o.mode==='exam'?'Correction des QCM au bilan. Les éventuelles cartes personnelles en rappel libre restent autoévaluées. Calendrier inchangé.':'Entraînement sans modification du calendrier.'}</small>
 ${select('Exercice','kind',[['any','Tous'],...(active().some(c=>c.type==='recall')?[['recall','Rappel libre personnel']]:[]),['quiz','QCM']],o.kind)}
<h3>3 · Combien de temps ?</h3>
 <div class="split">${select('Cartes max.','size',nums([3,5,10,15,20,30,50,100,0]),o.size)}${select('Durée cible (min)','minutes',nums([0,5,10,15,20,30,45,60]),o.minutes)}</div>
<details id="expert" class="panel inspect"><summary>Options avancées</summary>
 <details class="panel inspect"><summary>Étiquettes · ${o.tags.length===1?e(o.tags[0]):o.tags.length||'Toutes'}</summary><div class="chips">${chips('tags',tags.map(t=>[t,t]))}${choice(()=>{o.allTags=!o.allTags;render()},o.allTags,'Exiger toutes les étiquettes','check-check')}</div></details>
 ${o.mode==='plan'?select('Nouveautés max.','maxNew',[0,3,5,10,20,50,10000].map(n=>[n,n===10000?'Sans limite':n]),o.maxNew):'<input id="maxNew" type="hidden" value="10">'}
</details>
 </div><div class="row">${choice(()=>{o.shuffle=!o.shuffle;render()},o.shuffle,'Mélanger','repeat-2')}${b(()=>{let name=prompt('Nom de cette sélection');if(name?.trim())change(()=>S.presets.push({name:name.trim(),config:copy(o)}))},'Mémoriser','bookmark')}</div>
<div class="launch">
 <small>${a.length?'Environ '+Math.ceil(a.length*.6)+' min · '+a.filter(ready).length+' à échéance':'Aucune carte. Élargis les filtres ou augmente le plafond des nouveautés.'}</small>
 ${cta(()=>start(a,o.mode,o.minutes),'Commencer · '+a.length+' cartes','play',!a.length)}
</div>
 ${b(()=>{options={groups:[],tags:[],kind:'any',status:'any',size:10,minutes:0,shuffle:true,mode:'plan',maxNew:10,allTags:false};render()},'Effacer les filtres','rotate-ccw')}`
}

const need=(v,t)=>{if(!v)throw Error(t)},str=s=>typeof s==='string'&&s.trim(),validID=s=>str(s)&&/^[A-Za-z0-9._-]{1,140}$/.test(s)&&!(s in Object.prototype)
function validate(z){
 need(z?.schemaVersion===1,'Le fichier doit contenir schemaVersion égal à 1.')
 const ids=(a,k)=>{need(Array.isArray(a),k+' doit être une liste.');let s=new Set();a.forEach((v,i)=>{need(validID(v?.id)&&!s.has(v.id),k+'['+i+'] · identifiant manquant, invalide ou en double');s.add(v.id)});return s}
 z.groups??=[];z.sources??=[]
 let gs=ids(z.groups,'groups'),ss=ids(z.sources,'sources');ids(z.cards,'cards')
 need(z.cards.length,'Aucune carte à importer.')
 z.groups.forEach(g=>need(str(g.name),'Nom du groupe manquant'))
 z.sources.forEach(r=>need(str(r.title)&&str(r.url)&&/^https:\/\//i.test(r.url)&&new URL(r.url).protocol==='https:','Source invalide · un titre et une adresse HTTPS sont attendus.'))
 z.cards.forEach((c,i)=>{
 let err='Carte '+(i+1)+' · ';need(str(c.prompt),err+'question requise')
 c.groupIds??=[];c.tags??=[];c.sourceIds??=[];c.revision??=1
 need(Number.isInteger(c.revision)&&c.revision>0,err+'révision invalide')
 need(Array.isArray(c.groupIds)&&c.groupIds.every(id=>gs.has(id)),err+'groupe inconnu')
 need(Array.isArray(c.sourceIds)&&c.sourceIds.every(id=>ss.has(id)),err+'source inconnue')
 need(Array.isArray(c.tags)&&c.tags.every(str),err+'étiquettes invalides')
 for(let k of ['tip','hint','explanation'])need(c[k]==null||typeof c[k]==='string',err+'texte invalide')
 if(c.type==='recall'){need(str(c.answer),err+'réponse requise');need(!c.options,err+'retirer les options pour le rappel libre');return}
 need(['single','multiple'].includes(c.type),err+'type attendu : recall, single ou multiple')
 let o=ids(c.options,err+'options'),a=c.correctOptionIds
 need(o.size>=2&&c.options.every(x=>str(x.text)&&(x.explanation==null||typeof x.explanation==='string'))&&uniq(c.options.map(x=>norm(x.text.trim()))).length===o.size,err+'il faut au moins deux options distinctes')
 need(Array.isArray(a)&&a.length>=1&&a.length<o.size&&a.length===uniq(a).length&&a.every(id=>o.has(id))&&(c.type!=='single'||a.length===1),err+'vérifie les bonnes réponses et prévois un distracteur')
 })
 return z
}
function validateShelf(x){
 need(x&&Array.isArray(x.docs)&&x.meta&&typeof x.meta==='object'&&Number.isFinite(x.size),'Bibliothèque illisible')
 const ids=new Set()
 for(const m of Object.values(x.meta)){
 need(m&&Number.isInteger(m.page??0)&&(!m.marks||Array.isArray(m.marks))&&(!m.pins||Array.isArray(m.pins))&&(!m.notes||Object.values(m.notes).every(n=>typeof n==='string')),'Annotations invalides')
 }
 for(const d of x.docs){
 need(!d.pages&&str(d.folder)&&(!d.art||Number.isInteger(d.art)),'Fiche personnelle invalide')
 need(validID(d.id)&&!d.id.startsWith('dees')&&!ids.has(d.id)&&str(d.title)&&typeof d.body==='string'&&(!d.file||validID(d.file)),'Fiche invalide')
 ids.add(d.id)
 }
}
function validateStore(x){
 need(x?.version===1&&Array.isArray(x.events)&&Array.isArray(x.presets)&&Array.isArray(x.fav)&&Array.isArray(x.off)&&x.marks&&x.prefs&&[3,5,10,15,20,30,50].includes(x.prefs.goal),'Sauvegarde incomplète')
 validate(x.book)
 if(x.guidePins!=null)need(Array.isArray(x.guidePins)&&x.guidePins.every(validID),'Favoris du recueil illisibles')
 x.shelf??={docs:[],meta:{},size:17}
 validateShelf(x.shelf)
 let a=new Map(x.book.cards.map(c=>[c.id,c]))
 for(let m of Object.values(x.marks))need(m&&Array.isArray(m.days)&&Number.isFinite(Date.parse(m.fs?.due))&&Number.isFinite(Date.parse(m.fs?.last_review))&&Number.isFinite(m.fs.stability),'Calendrier illisible')
 for(let p of x.presets)need((p.config?.contents==null||Array.isArray(p.config.contents)&&p.config.contents.every(t=>categories.includes(t)))&&str(p.name)&&Array.isArray(p.config?.groups)&&Array.isArray(p.config.tags)&&Number.isFinite(p.config.size)&&['plan','exam','free'].includes(p.config.mode),'Sélection illisible')
 for(let v of x.events)need(a.has(v.card)&&Number.isFinite(v.t)&&Number.isFinite(v.ms),'Historique illisible')
 let s=x.session;if(!s)return
 need(Array.isArray(s.queue)&&s.queue.length&&s.queue.every(id=>a.has(id))&&Array.isArray(s.sel)&&Array.isArray(s.history)&&s.history.length<=s.queue.length&&s.history.every((h,i)=>h.card===s.queue[i]&&Array.isArray(h.sel))&&s.end===(s.history.length===s.queue.length)&&Object.hasOwn(modeNames,s.mode)&&Number.isFinite(s.minutes),'Séance illisible')
 for(let id of s.queue){let c=a.get(id);if(c.type!=='recall')need(Array.isArray(s.orders?.[id])&&s.orders[id].length===c.options.length&&c.options.every(o=>s.orders[id].includes(o.id)),'Ordre des options incomplet')}
}
function io(){return top('Imports et sauvegardes','arrow-left',()=>goList())+`<div class="panel inspect block"><h2>Mes données</h2><p>Le fichier de sauvegarde inclut les cartes, l’historique, les favoris et la séance en pause.</p>${cta(backup,'Sauvegarde complète','download')}<small>Dernier export demandé · ${e(S.saved||'aucun')}</small>${b(()=>download(S.book,'Declic-cartes.json'),'Exporter uniquement les cartes','layers')}</div>
 <div class="panel inspect block"><h2>Importer du JSON</h2><p>Choisis un paquet de cartes ou une sauvegarde Déclic.</p><input type="file" id="file" accept=".json,application/json">${field('Ou colle le texte JSON','paste','','area')}${cta(()=>preview(val('paste')),'Prévisualiser','file-up')}<p role="alert" id="problem"></p></div>
 ${undoImport?b(restoreUndo,'Annuler le dernier import','undo-2'):''}
 ${b(()=>download(({...packOf(base.cards.slice(0,3)),cards:base.cards.slice(0,3).map((c,i)=>({...c,id:'exemple.'+i}))}),'Declic-exemple.json'),'Télécharger un modèle','download')}<small>Pense à sauvegarder avant de changer de navigateur, d’adresse ou d’appareil. Les données restent sur ce navigateur.</small>`}
function restoreUndo(){if(undoImport&&confirm('Revenir à la version juste avant cet import ? Les changements intervenus depuis seront perdus.')){let rev=S.rev;S=undoImport;S.rev=rev;undoImport=null;reindex();goto('home')}}
function preview(raw){
 try{
 const x=JSON.parse(raw)
 if(x.format==='declic-backup'){
 need(x.version===1,'Version de sauvegarde non prise en charge');if(x.state&&!x.state.shelf)x.state.shelf=copy(S.shelf);validateStore(x.state)
 const files=x.state.shelf.docs.filter(d=>d.file).map(d=>{
 if(!x.files&&S.shelf.docs.some(a=>a.file===d.file))return null;const v=x.files?.[d.file];need(typeof v==='string'&&/^data:(application\/pdf|image\/(jpeg|png));base64,/.test(v),'Pièce jointe manquante ou invalide')
 const blob=new Blob([Uint8Array.from(atob(v.split(',')[1]),c=>c.charCodeAt(0))],{type:v.slice(5,v.indexOf(';'))})
 const id=uid();d.file=id;return [id,blob]}).filter(Boolean)

 dialog('Restaurer',()=>`<p>${x.state.book.cards.length} cartes · ${x.state.events.length} réponses · ${x.state.shelf.docs.length} fiches personnelles. Cette opération remplace les cartes, la progression, les fiches et les notes locales.</p>${b(backup,'Sauvegarder avant','download')}${cta(()=>{if(!confirm('Remplacer les données locales ?'))return;undoImport=copy(S);let rev=S.rev;S=x.state;S.rev=rev;upgradeCatalog(S,base);store(files);reindex();goto('home');toast('Sauvegarde restaurée')},'Restaurer ces données')}`);return}
 validate(x)
 let fresh=[],update=[],conflict=[],same=0,groups0=groups(),sources=S.book.sources
 for(let g of x.groups){let old=groups0.find(v=>v.id===g.id);need(!old||norm(g.name)===norm(old.name),'Un autre groupe porte déjà l’identifiant '+g.id+'. Renomme cet identifiant et ses références.')}
 for(let r of x.sources){let old=sources.find(v=>v.id===r.id);need(!old||r.url===old.url,'Conflit de source '+r.id+'. Choisis un identifiant différent.')}
 function stable(x){return !x||typeof x!=='object'?x:Array.isArray(x)?x.map(stable):Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])]))}
 for(let c of x.cards){let old=get(c.id)
 if(!old)fresh.push(c);else if(JSON.stringify(stable(old))===JSON.stringify(stable(c)))same++;else if(c.revision>old.revision)update.push(c);else conflict.push(c)}
 function apply(keep,asCopy){
 let changed=update.filter(c=>session()?.queue.includes(c.id))
 if(changed.length&&!confirm('Cette mise à jour clôturera la dernière séance. Continuer ?'))return
 undoImport=copy(S)
 if(changed.length)S.session=null
 groups0.push(...x.groups.filter(g=>!groups0.some(h=>g.id===h.id)))
 sources.push(...x.sources.filter(r=>!sources.some(t=>t.id===r.id)))
 for(let c of update){items()[items().findIndex(d=>d.id===c.id)]=c;if(!keep)delete S.marks[c.id]}
 if(asCopy)for(let c of conflict)fresh.push({...c,id:uid()})
 storedBook=null;S.book.cards=[...fresh,...items()];reindex();goto('io');toast('Import terminé · '+(fresh.length+update.length)+' cartes ajoutées ou modifiées')
 }
 dialog('Aperçu de l’import',()=>`<p>${e(x.title||'Paquet de cartes')}</p><p>${fresh.length} nouvelles · ${update.length} mises à jour · ${same} identiques · ${conflict.length} conflits</p>
 ${x.cards.slice(0,3).map(c=>'<small>'+e(c.prompt)+'</small>').join('')}
 ${update.length?'<label class="inline"><input type="checkbox" id="keep" checked>Conserver le calendrier des cartes modifiées</label>':''}
 ${conflict.length?'<label class="inline"><input type="checkbox" id="copies">Créer des copies des versions en conflit au lieu de les ignorer</label>':''}
 ${cta(()=>apply($('#keep')?.checked,$('#copies')?.checked),'Confirmer l’import','check',!fresh.length&&!update.length&&!conflict.length)}`)
 }catch(x){problem(x.message)}
}
function settings(){return top('Mes réglages','arrow-left',()=>goto('home'))+`<div class="panel inspect block">${select('Objectif quotidien et taille de séance','goal',[3,5,10,15,20,30,50].map(n=>[n,n+' cartes']),S.prefs.goal)}
 ${field('Date d’examen','exam',S.prefs.exam,'date')}<label class="inline"><input type="checkbox" id="dark" ${S.prefs.dark?'checked':''}>Clairière de nuit</label><label class="inline"><input type="checkbox" id="motion" ${S.prefs.motion?'checked':''}>Animations</label><label class="inline"><input id="sound" type="checkbox" ${S.prefs.sound?'checked':''}>Sons doux</label><label class="inline"><input id="buzz" type="checkbox" ${S.prefs.buzz?'checked':''}>Vibrations si disponibles</label>
 ${cta(()=>{S.prefs={sound:$('#sound').checked,buzz:$('#buzz').checked,goal:+val('goal'),dark:$('#dark').checked,motion:$('#motion').checked,exam:val('exam')};goto('home')},'Enregistrer','check')}</div>
 ${b(()=>goto('io'),'Importer et sauvegarder','download','cta alt')}<small>Déclic · Clairière 3.0 · Données locales. Exporte régulièrement ta sauvegarde. Recueil DEES du 25 décembre 2026. Les notices renvoient à la rubrique ou à la bibliographie de la page. Vérifie les évolutions du droit avant un devoir ou une intervention.</small>
 ${b(storageInfo,'Stockage et mises à jour','layers')}<p id="offline" class="note">${location.protocol==='file:'?'Fichier autonome. Utilise la version hébergée pour installer Déclic.':offline}</p>`}
function grove(){
 const rows=originals.map(d=>({...d,cards:active().filter(c=>c.groupIds.includes(d.id))}))
 const levels=['Graine','Germination','Premières feuilles','Pousse','Jeune plant','Arbuste','Arbre','Floraison']
 function progress(cs){
  const recalls=cs,solid=cs.filter(c=>state(c)==='solid').length
  const started=cs.some(c=>S.marks[c.id])
  let step=!started?0:!solid?1:Math.min(7,2+Math.floor(6*solid/(recalls.length||1)))
  return {step,solid,total:recalls.length}
 }
 function drill(g,t){
  options={groups:[g],contents:[t],tags:[],kind:'any',status:'any',size:10,minutes:0,shuffle:true,mode:'plan',maxNew:10,allTags:false};goto('custom')
 }
 const selected=rows.filter(d=>!statGroup||statGroup===d.id)
 if(!selected.length)return ''
 return '<section class="panel inspect grove"><h2>Ma clairière</h2><p>Choisis un arbre pour cibler un thème. Une première révision fait germer la graine. Les réussites consolidées dans la durée font grandir l’arbre.</p><div class="trees">'+rows.map((d,i)=>{
 let {step,solid,total}=progress(d.cards)
 return b(()=>{statGroup=statGroup===d.id?'':d.id;render()},sprite(4,step)+'<strong>'+String(i+1).padStart(2,'0')+'</strong><span>'+['Étrangers','Logement','Enfance','Justice','Majeurs','Insertion','Santé','Ville','Budget','Addictions','Inclusion','Handicap','Psychiatrie','Autonomie','Violences','Famille'][i]+'</span><small>'+solid+'/'+total+'</small>','',statGroup===d.id?'chosen':'','aria-label="'+e(d.title+' · '+levels[step]+' · '+solid+' consolidées sur '+total)+'"')
 }).join('')+'</div><small>Cartes consolidées / cartes actives. Les exercices du recueil comptent dans la pousse.</small></section>'+
 '<details class="panel inspect matrix" '+(statGroup?'open':'')+'><summary>Maîtrise par thème et contenu</summary><p>Choisis une case pour préparer une séance. Chaque case indique les cartes consolidées sur le total.</p><div class="tableScroll"><table><thead><tr><th>Thème</th>'+categories.slice(0,-1).map(t=>'<th>'+labelFor(t)+'</th>').join('')+'</tr></thead><tbody>'+selected.map(d=>'<tr><th>'+e(d.title)+'</th>'+categories.slice(0,-1).map(t=>{
 const cs=d.cards.filter(c=>content(c)===t)
 if(!cs.length)return '<td>—</td>'
 let {total,solid}=progress(cs),text=total?solid+'/'+total:'QCM '+cs.filter(c=>S.marks[c.id]?.ok).length+'/'+cs.length
 return '<td>'+b(()=>drill(d.id,t),text,'',cs.some(c=>state(c)==='weak')?'fragile':solid?'learned':'','aria-label="'+e(d.title+' · '+labelFor(t)+' · '+text)+'"')+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div><small>Les cases orange signalent au moins une erreur à reprendre.</small></details>'
}
function storageInfo(){
 const count=S.shelf.docs.length
 dialog('Stockage local',()=>'<p>'+count+' fiches personnelles · '+items().length+' cartes</p><p id="usage">Estimation en cours…</p><small>Les fichiers restent dans ce navigateur. Fais une sauvegarde avant de changer d’appareil ou de vider les données.</small>'+cta(backup,'Sauvegarde complète','download')+b(()=>{navigator.serviceWorker?.getRegistration().then(r=>r?.update()).then(()=>toast('Vérification lancée. Rouvre Déclic après le téléchargement.')).catch(()=>toast('Connexion requise.'))},'Vérifier les mises à jour','rotate-cw'))
 navigator.storage?.estimate?.().then(m=>{if($('#usage'))$('#usage').textContent=(m.usage/1048576).toFixed(1)+' Mo utilisés par ce site, cache compris.'}).catch(()=>{})
 if(!navigator.storage?.estimate)$('#usage').textContent='Estimation indisponible.'
}

function stats(){
 let a=active().filter(c=>!statGroup||c.groupIds.includes(statGroup)),ids=new Set(a.map(c=>c.id)),nb=k=>a.filter(c=>matches(c,k)).length
 let log=S.events.filter(x=>ids.has(x.card)&&(!period||x.t>=stamp()-period*86400000)),ev=log.filter(x=>x.mode==='plan'),re=log.filter(x=>x.mode==='retry'),done=a.length-nb('new'),days=uniq(ev.map(x=>x.day)).length
 const rate=(label,r)=>`<div class="row"><span>${label}</span><b>${r.length?r.filter(x=>x.ok).length+' / '+r.length:'—'}</b></div>`
 let d=S.prefs.exam?Math.round((Date.parse(S.prefs.exam)-Date.parse(day()))/86400000):-1
 let awards=[['sprout','Premiers pas',S.events.length>=1],['flower-2','10 cartes',Object.keys(S.marks).length>=10],['trophy','7 jours',uniq(S.events.map(x=>x.day)).length>=7]]
 return top('Mes progrès')+`${select('Groupe','statGroup',[['','Tous les groupes'],...pairGroups()],statGroup)}
 <div class="panel score">${meter(done,a.length,Math.round(done*100/(a.length||1))+'%')}<div><h3>${done} / ${a.length} étudiées</h3><p>${nb('due')} à échéance</p><p>${nb('new')} à découvrir</p></div></div>
 ${nb('weak')?cta(()=>start(a.filter(c=>state(c)==='weak'),'retry'),'Revoir mes difficultés ('+nb('weak')+')','rotate-ccw'):''}
 <div class="panel inspect">${['weak','unsure','solid','quiz','work','new','due'].map(k=>b(()=>goList(k,statGroup),`<span>${names[k]}</span><b>${nb(k)}</b>${ico('chevron-right')}`,'','statrow')).join('')}</div>
 <small>En révision espacée, une carte est consolidée après deux réussites sûres à des jours distincts après la découverte, dont une à au moins sept jours, sans erreur ni hésitation intermédiaire. Réussir un QCM ne garantit pas un rappel sans aide.</small>
 ${S.previousEdition?.length?'<details class="panel inspect"><summary>Ancienne édition · historique conservé</summary><p>'+S.events.filter(v=>S.previousEdition.includes(v.card)).length+' réponses conservées. Les anciennes cartes sont archivées. Les nouveaux exercices commencent avec leur propre calendrier.</p>'+b(()=>goList('off'),'Voir les archives','layers')+'</details>':''}
 ${grove()}<h2>Mes résultats</h2><div class="chips">${[7,30,0].map(n=>choice(()=>{period=n;render()},period===n,n?n+' jours':'Tout')).join('')}</div>
 <div class="panel inspect block">${rate('Sans hésitation',ev.map(v=>({...v,ok:v.ok&&!v.doubt})))}${ev.some(v=>v.type==='recall')?rate('Rappel libre',ev.filter(v=>v.type==='recall')):''}${rate('QCM',ev.filter(v=>v.type!=='recall'))}${rate('Réussite après 24 h',ev.filter(v=>v.prior&&v.t-v.prior>=86400000))}${rate('Reprises',re)}${rate('Examens blancs',log.filter(v=>v.mode==='exam'))}${rate('Séances libres',log.filter(v=>v.mode==='free'))}<small>Réussites / essais · ${days} jours en révision espacée · ${ev.filter(x=>x.aid).length} indices · ${Math.round(log.reduce((t,v)=>t+v.ms,0)/60000)} min estimées</small></div>
 <h2>La semaine à venir</h2><div class="panel inspect week">${Array.from({length:7},(_,i)=>{let t=new Date();t.setDate(t.getDate()+i);let n=a.filter(c=>due(c)&&(i?day(due(c))===day(t):day(due(c))<=day(t))).length;return `<div><b>${n}</b><i style="height:${Math.min(58,3+n*5)}px"></i><small>${t.toLocaleDateString('fr-FR',{weekday:'short'})}</small></div>`}).join('')}</div>
 ${d>=0?'<p class="note">'+(d?'J − '+d+' · Prévoir environ '+Math.ceil(nb('new')/d)+' nouvelles cartes par jour pour découvrir le reste, en plus des révisions.':'Examen aujourd’hui · privilégie une reprise courte.')+'</p>':''}
 <h2>Mon herbier</h2><div class="row badges">${awards.map(([k,t,u])=>`<div class="${u?'won':''}">${ico(k)}<small>${t}</small>${u?'✓':'·'}</div>`).join('')}</div>`
}
document.addEventListener('change',ev=>{if(ev.target.id==='statGroup'){statGroup=val('statGroup');render()}})
// Recueil. Only identifiers and preferences belong in the learner's state.
const entries=new Map(guide.entries.map(x=>[x.id,x]))
const policies=new Map(guide.themes.map(t=>[t.id,t]))
const guideCards=new Map(base.cards.map(c=>[c.id,c.conceptId]))
const noticeOf=c=>entries.get(guideCards.get(c.id))
const searchKey=t=>norm(t).replaceAll('œ','oe').replace(/[^a-z0-9]+/g,' ').trim()
const guideIndex=guide.entries.map(x=>searchKey([x.title,x.expanded,x.date,x.text,x.section,policies.get(x.theme).name].join(' ')))
let lookup='',policy='',section='',stars=false,visible=14,readerOrigin='',returnY=0
function openGuide(target=''){
 policy=target;section=lookup='';stars=false;visible=14;goto('guidePage')
}
function guideLink(){
 return b(()=>openGuide(),sprite(6,4)+'<div>Le recueil · v3.0.1<small>1 000 notices · 16 politiques</small></div>'+ico('chevron-right'),'','panel summary guideLink')
}
function guidePage(){
 return top('Le recueil','arrow-left',()=>goto('home'))+
 '<div class="row">'+b(()=>goList(),'Mes cartes','layers','chip')+b(()=>goto('shelf'),'Mes fiches','book-open','chip')+'</div>'+
 '<input id="lookup" type="search" aria-label="Rechercher une notice" placeholder="Loi, date, définition, sigle…" value="'+e(lookup)+'">'+
 select('Politique sociale','policy',[['','Les 16 politiques'],...guide.themes.map(t=>[t.id,t.name])],policy)+
 select('Type de notice','sectionKind',[['','Tous les types'],...guide.types.map((t,i)=>[String(i),t]),['sig','Sigles développés']],section)+
 '<div id="noticeList" class="block"></div>'
}
function guideResults(){
 const pins=S.guidePins||[], words=searchKey(lookup).split(' ')
 const rows=guide.entries.filter((x,i)=>(!policy||x.theme===policy)&&(!section||(section==='sig'?x.expanded:String(x.type)===section))&&(!stars||pins.includes(x.id))&&words.every(w=>guideIndex[i].includes(w)))
 if(lookup.trim()){
  const rank=x=>searchKey(x.title)===searchKey(lookup)?0:searchKey(x.title).startsWith(searchKey(lookup))?1:2
  rows.sort((a,b)=>rank(a)-rank(b))
 }else if(!policy&&!stars&&!section){
  // Keep the first view short and scannable.
  return '<div class="row">'+choice(togglePins,false,'Favoris · '+pins.length,'bookmark')+b(()=>launchGuide(),'Défi express','play','chip selected')+'</div>'+
  '<div class="guideGrid">'+guide.themes.map((v,i)=>b(()=>openGuide(v.id),sprite(0,i)+'<strong>'+e(v.name)+'</strong><small>'+guide.entries.filter(x=>x.theme===v.id).length+' notices</small>','','cover panel')).join('')+'</div>'
 }else rows.sort((a,b)=>a.type-b.type||a.theme.localeCompare(b.theme)||(a.type===0||a.type===5?0:a.title.localeCompare(b.title,'fr')))
 const p=policies.get(policy),ids=new Set(rows.map(x=>x.id))
 const cards=active().filter(c=>ids.has(guideCards.get(c.id)))
 const memo=p&&!lookup&&!stars?'<details class="panel inspect"><summary>À distinguer · '+e(p.name)+'</summary><p>'+e(p.memo)+'</p><h3>Exemple de terrain</h3><p>'+e(p.example)+'</p></details>':''
 return '<div class="row"><strong role="status">'+rows.length+' notice'+(rows.length===1?'':'s')+'</strong>'+choice(togglePins,stars,'Favoris · '+pins.length,'bookmark')+'</div>'+memo+
 (cards.length?cta(()=>launchGuide(cards),'Réviser la sélection · '+Math.min(cards.length,S.prefs.goal),'play'):rows.length?'<small>Lecture seule pour cette sélection. Aucun exercice associé disponible.</small>':'<p>Aucun résultat. Essaie un autre terme ou retire un filtre.</p>')+
 b(()=>openGuide(),'Réinitialiser les filtres','rotate-ccw')+
 rows.slice(0,visible).map(x=>notice(x,pins.includes(x.id))).join('')+
 (rows.length>visible?b(()=>{visible+=14;updateGuide()},'Afficher la suite','chevron-right','cta alt'):'')
}
function launchGuide(cards=active().filter(c=>noticeOf(c))){
 start(prioritize(cards,true).slice(0,S.prefs.goal))
}
function togglePins(){stars=!stars;visible=14;updateGuide()}
function updateGuide(){
 // Recycle result handlers during live search, without dropping keyboard focus.
 acts.length=guideActions
 $('#noticeList').innerHTML=guideResults()
}
let guideActions=0
function linksFor(x){
 const link=(u,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+e(u)+'">'+e(t)+ico('external-link')+'</a>'
 return '<details class="guideSources"><summary>Sources · fiche p. '+x.page+'</summary><div class="sources"><strong>'+e(x.section)+'</strong>'+
 x.extra.map(u=>link(u,new URL(u).hostname.replace(/^www\./,''))).join('')+
 '<small>'+(x.scope==='page'?'Bibliographie générale de la page. Ces liens ne sont pas attribués à une seule définition.':'Références de la rubrique')+'</small>'+
 x.urls.map((u,i)=>link(u,(i+1)+' · '+x.urlTitles[i])).join('')+'</div></details>'
}
function notice(x,pinned){
 return '<article class="panel inspect guideNotice"><div class="row"><small>'+e(guide.types[x.type])+'</small>'+
 round(()=>{S.guidePins=toggled(S.guidePins||[],x.id);save();updateGuide()},'bookmark',pinned?'Retirer la notice des favoris':'Ajouter la notice aux favoris',pinned?'on':'')+'</div>'+
 (!policy?'<small>'+e(policies.get(x.theme).name)+'</small>':'')+
 (x.date?pill('flag',e(x.date)+(x.kind?' · '+e(x.kind):'')):'')+'<h2>'+e(x.title)+'</h2>'+
 (x.expanded?'<strong>'+e(x.expanded)+'</strong>':'')+'<p>'+e(x.text)+'</p>'+linksFor(x)+
 b(()=>{returnY=scrollY;readerOrigin='guidePage';readDoc(x.theme,x.page-policies.get(x.theme).start)},'Lire la fiche · p. '+x.page,'book-open')+'</article>'
}
document.addEventListener('input',ev=>{
 if(ev.target.id==='lookup'){lookup=ev.target.value;visible=14;updateGuide()}
})
document.addEventListener('change',ev=>{
 if(ev.target.id==='policy'||ev.target.id==='sectionKind'){
  policy=val('policy');section=val('sectionKind');visible=14;updateGuide()
 }
})
function guideFeedback(c,ids){
 const correctId=c.correctOptionIds[0],x=noticeOf(c),wrong=ids.find(i=>i!==correctId)
 const right=c.options.find(o=>o.id===correctId),other=c.options.find(o=>o.id===wrong)
 return '<div class="panel inspect guideNotice">'+
 (other?'<small>Ton choix · '+e(other.text)+'</small>':'')+'<h2>'+e(right.text)+'</h2><p>'+e(right.explanation)+'</p>'+
 (other?'<details><summary>Pourquoi pas « '+e(other.text)+' » ?</summary><p>'+e(other.explanation)+'</p></details>':'')+
 linksFor(x)+'</div>'
}
function guideDecision(ok){
 if(!ok)return cta(()=>record(false),'Continuer · À revoir','arrow-right')
 return '<small>Bonne réponse. Avais-tu un doute ?</small><div class="pair">'+
 b(()=>record(true,true),'J’ai hésité','','cta alt')+b(()=>record(true),'Je savais','check','cta')+'</div>'
}

let offline='Le cache hors ligne nécessite une adresse HTTPS ou localhost.'
async function init(){
 let migrate=false;try{let x=await openDB();migrate=!!x&&!x.shelf;if(x){validateStore(x);S=x}
 try{
 const u=JSON.parse(localStorage.getItem('clairiere:pending'))
 if(u&&u.parent===S.rev&&u.rev===S.rev+1){const next={...S,session:u.session,events:u.events,marks:u.marks,fav:u.fav,page:u.page};validateStore(next);S=next;store();storedBook=undefined}
 }catch{}}catch{persist=false}
 if(persist&&(upgradeCatalog(S,base)||migrate))store()
 reindex();page=S.page==='review'&&session()&&!session().end?'review':S.page==='end'&&session()?.end?'end':'home'
 render()
 if('serviceWorker' in navigator&&location.protocol!=='file:'){
 try{await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;offline='Prêt hors connexion sur ce navigateur.'}catch{offline='Cache indisponible. Garde une sauvegarde.'}
 if($('#offline'))$('#offline').textContent=offline
 }
}
document.addEventListener('visibilitychange',tick)
init()

