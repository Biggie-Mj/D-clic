import {fsrs,createEmptyCard,Rating} from 'ts-fsrs'
import {upgradeCatalog} from './catalog.cjs'
import base from './DEES.json'
import icons from './icons.json'
const e=x=>String(x??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]))
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2),$=s=>document.querySelector(s),root=$('main'),ico=i=>icons[i]||''
const day=(t=Date.now())=>{let d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const human=t=>new Date(t).toLocaleString('fr-FR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}),norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
const copy=x=>JSON.parse(JSON.stringify(x)),mix=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[j],b[i]]=[b[i],b[j]]}return b}
const fs=fsrs({enable_fuzz:false}),uniq=a=>[...new Set(a)], stamp=()=>Date.now()
const blank=()=>({version:1,catalogEdition:base.revision,book:copy(base),marks:{},fav:[],off:[],events:[],session:null,presets:[],prefs:{goal:10,exam:'',dark:false,motion:true},page:'home',saved:'',rev:0})
let db,S=blank(),page='home',persist=true,fail='',undoImport=null,modal=null,filter='all',query='',topic='',showN=24,current=null,draft=null,staged=null,period=0,statGroup='',clock=0,elapsed=0,locked=false
let options={groups:[],tags:[],kind:'any',status:'any',size:10,minutes:0,shuffle:true,mode:'plan',maxNew:10,allTags:false}
let index=new Map()
function reindex(){index=new Map(S.book.cards.map(c=>[c.id,c]))}
const get=id=>index.get(id),items=()=>S.book.cards,groups=()=>S.book.groups,active=()=>items().filter(c=>!S.off.includes(c.id)),gname=id=>groups().find(g=>g.id===id)?.name||'Sans groupe',group=c=>c.groupIds?.map(gname).join(' · ')||'Sans groupe'
function openDB(){return new Promise((ok,no)=>{const a=indexedDB.open('declic-clairiere',1);a.onupgradeneeded=()=>a.result.createObjectStore('journal');a.onsuccess=()=>{db=a.result;const t=db.transaction('journal').objectStore('journal').get('app');t.onsuccess=()=>ok(t.result);t.onerror=()=>no(t.error)};a.onerror=()=>no(a.error);a.onblocked=()=>no()})}
function store(){
 if(!persist||fail)return
 try{
 let last=S.rev;S.rev++;let snapshot=copy(S)
 if(page==='review'||page==='end'){
 try{localStorage.setItem('clairiere:pending',JSON.stringify({parent:last,rev:S.rev,session:S.session,events:S.events,marks:S.marks,fav:S.fav,page}))}catch{}
 }
 let t=db.transaction('journal','readwrite'),o=t.objectStore('journal'),r=o.get('app')
 r.onsuccess=()=>{if((r.result?.rev||0)!==last){fail='Modifications dans un autre onglet. Recharge cette page avant de continuer.';t.abort();return}o.put(snapshot,'app')}
 t.oncomplete=()=>{try{if((JSON.parse(localStorage.getItem('clairiere:pending'))?.rev||0)<=snapshot.rev)localStorage.removeItem('clairiere:pending')}catch{}}
 t.onabort=()=>{fail=fail||'Écriture impossible. Exporte ta sauvegarde avant de quitter.';warn()}
 }catch{fail='Stockage indisponible. Exporte tes données avant de quitter.';warn()}
}
function warn(){$('#warning').textContent=fail||(!persist?'Stockage indisponible ici. Pense à exporter tes données.':'')}
const save=()=>{S.page=page;store()}
function download(obj,name){let link=document.createElement('a');let u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));link.href=u;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}
const packOf=cs=>({...S.book,id:'selection.'+uid(),title:'Ma sélection',cards:cs,groups:groups().filter(g=>cs.some(c=>c.groupIds.includes(g.id))),sources:S.book.sources.filter(r=>cs.some(c=>c.sourceIds?.includes(r.id)))})
function backup(){S.saved=day();download({format:'declic-backup',version:1,state:S},'Declic-sauvegarde-'+day()+'.json');save();toast('Export demandé. Vérifie le fichier dans tes téléchargements.')}
const due=c=>S.marks[c.id]?.fs?.due,ready=c=>!!due(c)&&Date.parse(due(c))<=stamp()
function state(c){const m=S.marks[c.id];if(!m)return 'new';if(!m.ok)return 'weak';if(c.type!=='recall')return 'quiz';return m.acquired?'solid':'work'}
const names={new:'Nouvelle',weak:'À renforcer',quiz:'Reconnue en QCM',solid:'Acquise en rappel',work:'En consolidation',due:'À échéance',fav:'Favoris',off:'Archivées',all:'Toutes',any:'Toutes'}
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
function schedule(c,ok,t){
 const m=S.marks[c.id]||{},input=m.fs?{...m.fs,due:new Date(m.fs.due),last_review:new Date(m.fs.last_review)}:createEmptyCard(new Date(t))
 let next=fs.next(input,new Date(t),ok?Rating.Good:Rating.Again).card
 let days=ok?uniq([...(m.days||[]),day(t)]):[],first=m.first||t
 S.marks[c.id]={fs:copy(next),ok,first,days,acquired:ok&&c.type==='recall'&&days.filter(d=>d!==day(first)).length>=2&&t-first>=604800000,last:t}
}
function record(success){
 let s=session(),c=nowCard();if(page!=='review'||!s||s.end||!c||locked)return
 if(c.type==='recall'?!s.back:!s.judged)return
 locked=true;setTimeout(()=>locked=false,250);tick()
 let ok=!!success&&!s.help,t=stamp(),ms=Math.max(0,elapsed),ev={id:uid(),sid:s.id,card:c.id,rev:c.revision||1,type:c.type,ok,mode:s.mode,t,ms,day:day(t),aid:!!s.help,sel:s.sel.slice(),prior:S.marks[c.id]?.last||null}
 let prev=S.marks[c.id]||null
 if(s.mode==='plan')schedule(c,ok,t)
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
const top=(title,k='settings-2',fn=()=>goto('settings'))=>`<header>${brand()}${round(fn,k,k==='settings-2'?'Réglages et sauvegardes':'Retour')}</header><h1>${title}</h1>`
const nav=()=>'<nav aria-label="Navigation">'+['home','library','custom','stats'].map((p,i)=>b(()=>goto(p),'<i>'+ico(['house','layers','sliders-horizontal','chart-no-axes-column'][i])+'</i>'+['Accueil','Cartes','Séances','Progrès'][i],'',page===p?'on':'',page===p?'aria-current="page"':'')).join('')+'</nav>'
let timer
function toast(t){let n=$('#toast');n.textContent=t;clearTimeout(timer);timer=setTimeout(()=>n.textContent='',3600)}
function close(){modal=null;$('#modal').close();$('#modal').innerHTML=''}
function dialog(title,content){
 modal=true;dialogActs=[];let d=$('#modal');d.innerHTML=`<header><h2>${e(title)}</h2>${round(close,'x','Fermer')}</header><div class="block">${content()}</div>`
 if(!d.open)d.showModal()
}
document.addEventListener('click',ev=>{let x=ev.target.closest('[data-ev]');if(!x)return;const code=x.dataset.ev;(code[0]==='m'?dialogActs:acts)[+code.slice(1)]?.()})
$('#modal').oncancel=()=>{modal=null}
function goto(p){if(modal)close();if(page==='review')tick();page=p;clock=0;save();render(true)}
function render(top=false){
 const expanded=top?[]:Array.from(document.querySelectorAll('#conf details'),t=>[t.open,t.querySelector('.chips')?.scrollTop])
 if(modal)close();acts=[]
 document.body.classList.toggle('dark',S.prefs.dark);document.body.classList.toggle('calm',!S.prefs.motion);warn()
 let fn={home,library,custom,review,end,settings,stats,io,edit}[page]||home
 root.innerHTML=`<div class="inner ${page}">${fn()}</div>${['review','end','edit'].includes(page)?'':nav()}`
 document.querySelectorAll('#conf details').forEach((t,i)=>{t.open=!!expanded[i]?.[0];if(t.open)t.querySelector('.chips').scrollTop=expanded[i][1]||0})
 if(top)scrollTo(0,0)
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
 const original=[],added=[]
 for(const c of active())(c.tags.includes('Compléments')?added:original).push(c)
 const result=original.slice(0,3)
 for(let i=0;i<added.length||i+3<original.length;i++){
  if(added[i])result.push(added[i])
  if(original[i+3])result.push(original[i+3])
 }
 return result
}
function home(){
 let queue=prioritize(dailyPool(),false,true).slice(0,S.prefs.goal),s=session(),resume=s&&!s.end,n=resume?s.queue.length-s.history.length:queue.length,a=active(),weaks=a.filter(c=>state(c)==='weak'),count=a.filter(c=>S.marks[c.id]).length,trained=uniq(S.events.filter(ev=>ev.day===day()&&ev.mode==='plan').map(ev=>ev.card)).length
 let d=S.prefs.exam&&Math.round((Date.parse(S.prefs.exam)-Date.parse(day()))/86400000)
 let plus=a.filter(c=>c.tags.includes('Compléments')).length
 let h=resume?'Reprendre<br>ma séance':!n?'À jour !':!count?'Politiques<br>sociales':'Révision<br>du jour'
 return `<header>${brand()}<div class="inline">${pill('sprout',trained+' / '+S.prefs.goal)}${round(()=>goto('settings'),'settings-2','Réglages')}</div></header>
 <div class="row"><h1>Aujourd’hui</h1>${d!==''&&d>=0?pill('flag',d===0?'Jour J':'J − '+d):''}</div>
 <section class="panel hero">${pet}<div class="bodycopy">${pill('leaf',resume?'En pause':n?'Ta sélection':'Bravo')}<h2>${h}</h2><small>${ico('layers')}${n?n+' carte'+(n>1?'s':'')+' · ≈ '+Math.ceil(n*.6)+' min':'À ton rythme'}</small></div>
 ${cta(()=>resume?goto('review'):n?start(queue):goto('custom'),resume?'Continuer':n?'Commencer':'Séance libre')}</section>
 <div class="row caption"><small>${resume?modeNames[s.mode]:n?queue.filter(ready).length+' à échéance · '+queue.filter(c=>!due(c)).length+' inédites':'Aucune carte due'}</small>${b(why,'Pourquoi ?','circle-help')}</div>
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
 return (s.back?`<small>${s.help?'Avec indice · à reprendre sans aide':'Tous les points essentiels étaient présents ?'}</small><div class="pair">${b(()=>record(false),'À revoir','x','answer')}${b(()=>record(true),s.help?'Avec aide':'Je savais','check','answer')}</div>`:
 `${c.hint?(s.help?'<p>'+e(c.hint)+'</p>':b(()=>change(()=>s.help=true),'Voir un indice','lightbulb')):'<p class="tip">Formule ta réponse de mémoire.</p>'}`)+undoBtn()
}
function correct(c,ids){return c.correctOptionIds.length===ids.length&&ids.every(id=>c.correctOptionIds.includes(id))}
function feedback(c,ids,order){return order.map(id=>{let o=c.options.find(x=>x.id===id),v=c.correctOptionIds.includes(id),u=ids.includes(id)
return `<div class="option ${v===u?'ok':'ko'}"><i>${ico(v===u?'check':'x')}</i><div><small>${v?(u?'Bonne sélection':'Réponse oubliée'):(u?'Choix incorrect':'Bien écartée')}</small><br>${e(o.text)}<p>${e(o.explanation||'')}</p></div></div>`}).join('')+extra(c)}
function quiz(c){
 const s=session(),multiple=c.type==='multiple',ok=correct(c,s.sel),exam=s.mode==='exam'
 function pick(id){if(s.judged)return;s.sel=multiple?s.sel.includes(id)?s.sel.filter(v=>v!==id):[...s.sel,id]:[id];save();render()}
 return `<div class="quizHead">${fox(c)}<div>${pill('list-checks',multiple?'Plusieurs réponses possibles':'Une seule réponse')}<p class="topic">${e(group(c))}</p></div></div><h1 class="question copy">${e(c.prompt)}</h1>${s.judged?'<b role="status">'+(ok?'Tout juste !':'À revoir · Lis les explications.')+'</b>':''}
 <div class="options">${s.judged?feedback(c,s.sel,s.orders[c.id]):s.orders[c.id].map((id,i)=>{let on=s.sel.includes(id);return b(()=>pick(id),`<i>${on?ico('check'):String.fromCharCode(65+i)}</i>${e(c.options.find(o=>o.id===id).text)}`,'','option','aria-pressed="'+on+'"')}).join('')}</div>
 <div class="grow"></div>${s.judged?cta(()=>record(ok),'Continuer'):cta(()=>{if(locked)return;s.judged=true;if(exam)record(ok);else{save();render(true)}},exam?'Enregistrer':'Vérifier','check-check',!s.sel.length)}${undoBtn()}`
}
function end(){
 let s=session(),bad=s.history.filter(h=>!h.ok).map(h=>get(h.card)).filter(Boolean),n=s.history.length
 return `<header>${brand()}${pill('flag',modeNames[s.mode])}</header><h1>${s.mode==='retry'?'Reprise terminée':'Séance terminée'}</h1><div class="panel banner">${pet}<div><h2>${n-bad.length} sur ${n}</h2><p>${bad.length?'Reviens sur les erreurs sans aide.':'Bravo ! Teste à nouveau ta mémoire un autre jour.'}</p></div></div>${bad.length?cta(()=>start(bad,'retry'),'Revoir mes erreurs ('+bad.length+')','rotate-ccw'):''}${undoBtn()}${b(()=>goto('home'),'Accueil','house')}
 <h2>Correction</h2>${s.history.map(h=>{let c=get(h.card);if(!c)return '';return `<details class="panel inspect"><summary><small>${h.ok?'✓ Réussie':'× À revoir'} · ${h.type==='recall'?'Autoévaluation':'QCM'}</small>${e(c.prompt)}</summary><div class="block">${c.type==='recall'?'<p class="copy">'+e(c.answer)+'</p>'+extra(c):feedback(c,h.sel,s.orders[c.id])}${s.mode==='plan'&&due(c)?'<small>Prochaine révision · '+human(due(c))+'</small>':''}</div></details>`}).join('')}`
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
  let k=seed%pool.length
  prev=pool[k]===prev?pool[(k+1)%pool.length]:pool[k]
 }
 return `<span aria-hidden="true" class="fox${c.prompt.length>105?' mini':''}" style="background-position:${prev%4*100/3}% ${Math.floor(prev/4)*100/3}%"></span>`
}

function selected(){let rows=items().filter(c=>S.off.includes(c.id)===(filter==='off')&&matches(c,filter)&&(!contentFilter||content(c)===contentFilter)&&(!exercise||exercise===c.type)&&(!topic||c.groupIds.includes(topic))&&norm([c.prompt,c.answer,c.tags,c.explanation,c.tip,group(c),...(c.options||[]).map(o=>o.text)].join(' ')).includes(norm(query)))
 return ordering==='content'?rows.sort((a,b)=>labelFor(content(a)).localeCompare(labelFor(content(b)),'fr')):rows
}
function library(){return top('Mes cartes')+`<div class="pair">${cta(()=>editor(),'Créer','plus')}${b(()=>goto('io'),'Importer','file-up','cta alt')}</div>
 ${field('Rechercher','search',query,'search','placeholder="Un mot, un sigle, une étiquette…"')}
 ${select('Groupe','group',[['','Tous les groupes'],...pairGroups()],topic)}
 ${select('Type de contenu','contentFilter',[['','Tous les contenus'],...categoryRows],contentFilter)}
 <div class="split">${select('Exercice','exercise',[['','Tous'],...types],exercise)}${select('Trier par','ordering',[['','Ordre initial'],['content','Contenu A–Z']],ordering)}</div>
 <div class="chips">${['all','fav','weak','due','new','solid','off'].map(f=>choice(()=>{filter=f;showN=24;render()},f===filter,names[f])).join('')}</div>
 <div class="row">${b(groupEditor,'Groupes','layers')}${b(()=>goto('io'),'Import / export','download')}</div><div id="list" class="block">${list()}</div>`}
function list(){
 const a=selected()
 return `<div class="row"><h2>${a.length} carte${a.length!==1?'s':''}</h2>${a.length&&filter!=='off'?b(()=>start(a,'free'),'Réviser','play'):''}</div>${a.length?b(()=>download(packOf(a),'Declic-selection.json'),'Exporter ces cartes en JSON','download'):'<p>Modifie les filtres pour élargir ta sélection.</p>'}
 ${a.length?b(()=>batchGroup(a),'Ajouter ces cartes à un groupe','layers'):''}
 ${a.slice(0,showN).map(c=>`<article class="panel inspect"><details><summary><small class="categoryName">${e(labelFor(content(c)))}</small><small>${e(group(c))} · ${names[state(c)]}</small>${e(c.prompt)}</summary><div class="block">${c.type==='recall'?'<p class="copy">'+e(c.answer)+'</p>'+extra(c):feedback(c,c.correctOptionIds,c.options.map(o=>o.id))}
 <small>${e((c.tags||[]).join(' · '))}${due(c)?' / '+human(due(c)):''}</small>${b(()=>editor(c,true),'Dupliquer','layers')}${b(()=>archive(c),filter==='off'?'Restaurer':'Archiver','book-open')}</div></details><div class="row">${fav(c)}${b(()=>editor(c),'Modifier','pencil')}${filter!=='off'?b(()=>start([c],'free'),'Réviser','play'):''}</div></article>`).join('')}
 ${a.length>showN?b(()=>{showN+=24;render()},'Afficher la suite','plus'):''}`
}
document.addEventListener('input',ev=>{let t=ev.target;if(t.id==='search'){query=t.value;showN=24;$('#list').innerHTML=list()}})
document.addEventListener('change',ev=>{let t=ev.target;if(['group','exercise','ordering','contentFilter'].includes(t.id)){topic=val('group');exercise=val('exercise');ordering=val('ordering');contentFilter=val('contentFilter');showN=24;render()}if(t.id==='file'&&t.files[0])t.files[0].text().then(x=>preview(x)).catch(()=>problem('Fichier illisible.'))
if(t.closest('#conf')){readConfig();render()}})
function batchGroup(rows){
 dialog('Classer la sélection',()=>select('Groupe de destination','batch',pairGroups(),groups()[0]?.id)+cta(()=>{
   const id=val('batch')
   if(!id)return
   if(!confirm('Ajouter les '+rows.length+' cartes filtrées à ce groupe sans retirer les groupes actuels ?'))return
   for(const c of rows)if(!c.groupIds.includes(id)){c.groupIds.push(id);c.revision++}
   save();goList('all',id)
 },'Ajouter '+rows.length+' cartes','layers'))
}
function groupEditor(){dialog('Mes groupes',()=>field('Nouveau groupe','newgroup')+cta(()=>{let name=val('newgroup');if(!name)return;let id=uid();groups().push({id,name});save();goList('all',id)},'Créer','plus')+groups().map(g=>b(()=>{let n=prompt('Nom du groupe',g.name);if(n?.trim())change(()=>g.name=n.trim())},e(g.name),'pencil','statrow')).join(''))}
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
 const o=options,a=pool(o),tags=uniq(active().flatMap(c=>c.tags)).filter(t=>!categories.includes(t)||o.tags.includes(t)).sort(),nums=arr=>arr.map(n=>[n,n||'Sans limite'])
 let chips=(k,rows)=>rows.map(([id,n])=>choice(()=>{o[k]=toggled(o[k],id);render()},o[k].includes(id),e(n))).join('')
 return top('Sur mesure')+`${S.presets.length?'<div class="chips">'+S.presets.map((p,i)=>b(()=>{options=copy(p.config);render()},e(p.name),'bookmark','chip')+b(()=>{if(confirm('Supprimer ce raccourci ?'))change(()=>S.presets.splice(i,1))},'','x','tiny','aria-label="Supprimer"')).join('')+'</div>':''}
 <div id="conf" class="block">
 ${select('Mode','mode',Object.entries(modeNames).slice(0,3),o.mode)}
 <small>${o.mode==='plan'?'Adapte les prochaines échéances. Les cartes dues passent en premier.':o.mode==='exam'?'Correction des QCM au bilan. Les questions ouvertes restent autoévaluées. Calendrier inchangé.':'Entraînement sans modification du calendrier.'}</small>
 <details class="panel inspect"><summary>Groupes · ${o.groups.length||'Tous'}</summary><div class="chips">${chips('groups',pairGroups())}</div></details>
 ${contentMenu(o)}
 <details class="panel inspect"><summary>Étiquettes · ${o.tags.length===1?e(o.tags[0]):o.tags.length||'Toutes'}</summary><div class="chips">${chips('tags',tags.map(t=>[t,t]))}${choice(()=>{o.allTags=!o.allTags;render()},o.allTags,'Exiger toutes les étiquettes','check-check')}</div></details>
 ${select('État des cartes','status',Object.entries(names).filter(([x])=>!['off','all'].includes(x)),o.status)}
 ${select('Exercice','kind',[['any','Tous'],['recall','Rappel libre'],['quiz','QCM']],o.kind)}
 <div class="split">${select('Cartes max.','size',nums([3,5,10,15,20,30,50,100,0]),o.size)}${select('Durée cible (min)','minutes',nums([0,5,10,15,20,30,45,60]),o.minutes)}</div>
 ${o.mode==='plan'?select('Nouveautés max.','maxNew',[0,3,5,10,20,50,10000].map(n=>[n,n===10000?'Sans limite':n]),o.maxNew):'<input id="maxNew" type="hidden" value="10">'}
 </div><div class="row">${choice(()=>{o.shuffle=!o.shuffle;render()},o.shuffle,'Mélanger','repeat-2')}${b(()=>{let name=prompt('Nom de cette sélection');if(name?.trim())change(()=>S.presets.push({name:name.trim(),config:copy(o)}))},'Mémoriser','bookmark')}</div>
 <small>${a.length?'Environ '+Math.ceil(a.length*.6)+' min · '+a.filter(ready).length+' à échéance':'Aucune carte. Élargis les filtres ou augmente le plafond des nouveautés.'}</small>
 ${cta(()=>start(a,o.mode,o.minutes),'Commencer · '+a.length+' cartes','play',!a.length)}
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
function validateStore(x){
 need(x?.version===1&&Array.isArray(x.events)&&Array.isArray(x.presets)&&Array.isArray(x.fav)&&Array.isArray(x.off)&&x.marks&&x.prefs&&[3,5,10,15,20,30,50].includes(x.prefs.goal),'Sauvegarde incomplète')
 validate(x.book)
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
 need(x.version===1,'Version de sauvegarde non prise en charge');validateStore(x.state)
 dialog('Restaurer',()=>`<p>${x.state.book.cards.length} cartes · ${x.state.events.length} réponses. Cette opération remplace la bibliothèque et la progression actuelles.</p>${b(backup,'Sauvegarder avant','download')}${cta(()=>{if(!confirm('Remplacer les données locales ?'))return;undoImport=copy(S);let rev=S.rev;S=x.state;S.rev=rev;upgradeCatalog(S,base);reindex();goto('home');toast('Sauvegarde restaurée')},'Restaurer ces données')}`);return}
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
 S.book.cards=[...fresh,...items()];reindex();goto('io');toast('Import terminé · '+(fresh.length+update.length)+' cartes ajoutées ou modifiées')
 }
 dialog('Aperçu de l’import',()=>`<p>${e(x.title||'Paquet de cartes')}</p><p>${fresh.length} nouvelles · ${update.length} mises à jour · ${same} identiques · ${conflict.length} conflits</p>
 ${x.cards.slice(0,3).map(c=>'<small>'+e(c.prompt)+'</small>').join('')}
 ${update.length?'<label class="inline"><input type="checkbox" id="keep" checked>Conserver le calendrier des cartes modifiées</label>':''}
 ${conflict.length?'<label class="inline"><input type="checkbox" id="copies">Créer des copies des versions en conflit au lieu de les ignorer</label>':''}
 ${cta(()=>apply($('#keep')?.checked,$('#copies')?.checked),'Confirmer l’import','check',!fresh.length&&!update.length&&!conflict.length)}`)
 }catch(x){problem(x.message)}
}
function settings(){return top('Mes réglages','arrow-left',()=>goto('home'))+`<div class="panel inspect block">${select('Objectif quotidien et taille de séance','goal',[3,5,10,15,20,30,50].map(n=>[n,n+' cartes']),S.prefs.goal)}
 ${field('Date d’examen','exam',S.prefs.exam,'date')}<label class="inline"><input type="checkbox" id="dark" ${S.prefs.dark?'checked':''}>Clairière de nuit</label><label class="inline"><input type="checkbox" id="motion" ${S.prefs.motion?'checked':''}>Animation de retournement</label>
 ${cta(()=>{S.prefs={goal:+val('goal'),dark:$('#dark').checked,motion:$('#motion').checked,exam:val('exam')};goto('home')},'Enregistrer','check')}</div>
 ${b(()=>goto('io'),'Importer et sauvegarder','download','cta alt')}<small>Déclic · Clairière 1.0 · Données locales. Exporte régulièrement ta sauvegarde. Les cartes DEES reprennent les fiches du 23 décembre 2026. Vérifie les évolutions du droit avant un devoir ou une intervention.</small>
 <p id="offline" class="note">${location.protocol==='file:'?'Fichier autonome. Utilise la version hébergée pour installer Déclic.':offline}</p>`}
function stats(){
 let a=active().filter(c=>!statGroup||c.groupIds.includes(statGroup)),ids=new Set(a.map(c=>c.id)),nb=k=>a.filter(c=>matches(c,k)).length
 let log=S.events.filter(x=>ids.has(x.card)&&(!period||x.t>=stamp()-period*86400000)),ev=log.filter(x=>x.mode==='plan'),re=log.filter(x=>x.mode==='retry'),done=a.length-nb('new'),days=uniq(ev.map(x=>x.day)).length
 const rate=(label,r)=>`<div class="row"><span>${label}</span><b>${r.length?r.filter(x=>x.ok).length+' / '+r.length:'—'}</b></div>`
 let d=S.prefs.exam?Math.round((Date.parse(S.prefs.exam)-Date.parse(day()))/86400000):-1
 let awards=[['sprout','Premiers pas',S.events.length>=1],['flower-2','10 cartes',Object.keys(S.marks).length>=10],['trophy','7 jours',uniq(S.events.map(x=>x.day)).length>=7]]
 return top('Mes progrès')+`${select('Groupe','statGroup',[['','Tous les groupes'],...pairGroups()],statGroup)}
 <div class="panel score">${meter(done,a.length,Math.round(done*100/(a.length||1))+'%')}<div><h3>${done} / ${a.length} étudiées</h3><p>${nb('due')} à échéance</p><p>${nb('new')} à découvrir</p></div></div>
 ${nb('weak')?cta(()=>start(a.filter(c=>state(c)==='weak'),'retry'),'Revoir mes difficultés ('+nb('weak')+')','rotate-ccw'):''}
 <div class="panel inspect">${['weak','work','solid','quiz','new','due'].map(k=>b(()=>goList(k,statGroup),`<span>${names[k]}</span><b>${nb(k)}</b>${ico('chevron-right')}`,'','statrow')).join('')}</div>
 <small>Un rappel est acquis après deux réussites autonomes à des dates distinctes après la découverte, dont une à au moins sept jours, sans erreur intermédiaire. Les QCM restent séparés.</small>
 <h2>Mes résultats</h2><div class="chips">${[7,30,0].map(n=>choice(()=>{period=n;render()},period===n,n?n+' jours':'Tout')).join('')}</div>
 <div class="panel inspect block">${rate('Rappel libre',ev.filter(v=>v.type==='recall'))}${rate('QCM',ev.filter(v=>v.type!=='recall'))}${rate('Rappel après 24 h',ev.filter(v=>v.type==='recall'&&v.prior&&v.t-v.prior>=86400000))}${rate('Reprises',re)}${rate('Examens blancs',log.filter(v=>v.mode==='exam'))}${rate('Séances libres',log.filter(v=>v.mode==='free'))}<small>Réussites / essais · ${days} jours en révision espacée · ${ev.filter(x=>x.aid).length} indices · ${Math.round(log.reduce((t,v)=>t+v.ms,0)/60000)} min estimées</small></div>
 <h2>La semaine à venir</h2><div class="panel inspect week">${Array.from({length:7},(_,i)=>{let t=new Date();t.setDate(t.getDate()+i);let n=a.filter(c=>due(c)&&(i?day(due(c))===day(t):day(due(c))<=day(t))).length;return `<div><b>${n}</b><i style="height:${Math.min(58,3+n*5)}px"></i><small>${t.toLocaleDateString('fr-FR',{weekday:'short'})}</small></div>`}).join('')}</div>
 ${d>=0?'<p class="note">'+(d?'J − '+d+' · Prévoir environ '+Math.ceil(nb('new')/d)+' nouvelles cartes par jour pour découvrir le reste, en plus des révisions.':'Examen aujourd’hui · privilégie une reprise courte.')+'</p>':''}
 <h2>Mon herbier</h2><div class="row badges">${awards.map(([k,t,u])=>`<div class="${u?'won':''}">${ico(k)}<small>${t}</small>${u?'✓':'·'}</div>`).join('')}</div>`
}
document.addEventListener('change',ev=>{if(ev.target.id==='statGroup'){statGroup=val('statGroup');render()}})
let offline='Le cache hors ligne nécessite une adresse HTTPS ou localhost.'
async function init(){
 try{let x=await openDB();if(x){validateStore(x);S=x}
 try{
 const u=JSON.parse(localStorage.getItem('clairiere:pending'))
 if(u&&u.parent===S.rev&&u.rev===S.rev+1){const next={...S,session:u.session,events:u.events,marks:u.marks,fav:u.fav,page:u.page};validateStore(next);S=next;store()}
 }catch{}}catch{persist=false}
 if(persist&&upgradeCatalog(S,base))store()
 reindex();page=S.page==='review'&&session()&&!session().end?'review':S.page==='end'&&session()?.end?'end':'home'
 render()
 if('serviceWorker' in navigator&&location.protocol!=='file:'){
 try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;offline='Prêt hors connexion sur ce navigateur.'}catch{offline='Cache indisponible. Garde une sauvegarde.'}
 if($('#offline'))$('#offline').textContent=offline
 }
}
document.addEventListener('visibilitychange',tick)
init()

