import{loadModels,cutout,trimmed,mainColor,guessType,canvas,ctx,COLORS,NEUTRAL}from'./vision.js';
import{TYPES,web,typeOf,fromLink,colorOf}from'./link.js';
import{arrange,settle,pieceAt,place,W as BW,H as BH}from'./board.js';
import{boardImage,money}from'./picture.js';
import{canLook,lookup,changes}from'./price.js';
import{GROUPS,guessTags,tagsOf}from'./tags.js';
import{keyOf,shift,between,nice,ago,history}from'./days.js';

const $=i=>document.getElementById(i);
const NET=true,PLACES=[['closet','Closet'],['dresser','Dresser'],['wardrobe','Wardrobe']];
const STATES=[['','Ready to wear'],['laundry','In the laundry'],['cleaner','At the cleaner'],['lent','Lent out'],['leaving','Giving away']],stateName=i=>STATES.find(s=>s[0]==(i.state||''))?.[1]||STATES[0][1];
const S={items:[],subs:[],looks:[],days:[],settings:[]};let db=null,assets=null,dl=null,tab='today',ready=false;
const F={q:'',type:'',color:'',sort:'new',occ:'',sub:'',tags:{dress:[],weather:[],material:[],place:[],state:[]}};   // sub: the collection on show. Empty is everything
let sel=null,msgT;
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p))if(v!=null&&v!==false){if(a=='class')e.className=v;else if(a=='text')e.textContent=v;else if(a.startsWith('on'))e[a]=v;else if(a=='style')e.style.cssText=v;else e.setAttribute(a,v===true?'':v)}e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const say=t=>{$('msg').textContent=t;$('msg').hidden=false;clearTimeout(msgT);msgT=setTimeout(()=>$('msg').hidden=true,5000)};
const opts=(s,l,v)=>{s.replaceChildren(...l.map(o=>Array.isArray(o)?new Option(o[1],o[0]):new Option(o)));if(v!=null)s.value=v};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),n1=(n,w)=>`${n} ${n==1?w:w.endsWith('y')?w.slice(0,-1)+'ies':w+'s'}`;
const price=t=>{t=t.replace(/[$,\s]/g,'');if(!t)return null;const n=Number(t);return n>=0&&n<1e7?n:NaN};
const byId=(c,id)=>S[c].find(x=>x.id==id),item=id=>byId('items',id);

/* ---------- storage ---------- */
async function put(c,id,d){d=JSON.parse(JSON.stringify(d));delete d.id;delete d.local;if(db)await db.doc(c+'/'+id).set(d);else{const o=byId(c,id),n={...d,id,...(o?.local&&{local:o.local})};if(o)S[c][S[c].indexOf(o)]=n;else S[c].push(n);draw()}}
async function patch(c,id,d){if(db)await db.doc(c+'/'+id).update(d);else{Object.assign(byId(c,id),d);draw()}}
async function drop(c,id){if(db)await db.doc(c+'/'+id).delete();else{S[c]=S[c].filter(x=>x.id!=id);draw()}}
const saveFail=e=>'That did not save. '+(e?.code=='invalid_argument'||e?.message=='no uploads'?'This photo could not be stored.':'Check your connection and try again.');
(async()=>{
  const use=n=>window.claude?.use?Promise.resolve(window.claude.use(n)).catch(()=>null):null;
  use('downloads')?.then?.(d=>dl=d);[db,assets]=await Promise.all([use('db'),use('assets')]);
  if(!db){ready=true;draw();say('Storage is unavailable here, so changes last only until you close this page.');return}
  const slow=setTimeout(()=>{if(!ready)$('load').textContent='Still opening. Check your connection if this takes long.'},10000),got=new Set;
  for(const c of Object.keys(S))db.collection(c).onSnapshot(s=>{
    if(s.docs.length||!s.metadata?.fromCache)got.add(c);
    S[c]=s.docs.map(d=>({...d.data(),id:d.id}));if(c=='looks')S.looks=S.looks.map(l=>({...l,pieces:l.pieces.map(p=>({...p,r:0}))}));   // looks saved with a tilt open straight
    if(got.has('items')||got.size==Object.keys(S).length){ready=true;clearTimeout(slow)}
    if(c=='items')measure();draw()
  },()=>{clearTimeout(slow);if(!ready)$('load').textContent='Your closet could not be loaded. Reopen the app to try again.';else say('Live updates stopped. Reopen the page to refresh.')})
})();

/* ---------- pictures: loaded once, measured once ---------- */
const PIC=new Map;const src=it=>it.local||'/_blob/'+encodeURIComponent(it.photo);
const pic=id=>PIC.get(id)?.img;
function load(it){let p=PIC.get(it.id);if(p)return p.done;p={};PIC.set(it.id,p);const i=new Image;i.src=src(it);
  p.done=i.decode().then(()=>{p.img=i;Object.assign(p,mainColor(i))}).catch(()=>{PIC.delete(it.id)});return p.done}
let meT;function measure(){Promise.all(S.items.filter(i=>!PIC.has(i.id)).map(load)).then(a=>{if(a.length){clearTimeout(meT);meT=setTimeout(draw,30)}})}
const color=it=>it.color||PIC.get(it.id)?.color||'',hex=it=>PIC.get(it.id)?.hex||COLORS[color(it)]||'#ccc';
const ar=id=>{const i=pic(id);return i?i.naturalWidth/i.naturalHeight:1};

/* ---------- places, wear and laundry ---------- */
const places=()=>byId('settings','places')?.list||PLACES,placeOf=i=>places().find(p=>p[0]==i.place)?.[0]||'',placeName=i=>places().find(p=>p[0]==i.place)?.[1]||'No place yet';
let HIST=new Map,today=keyOf();
const worn=id=>HIST.get(id)||{n:0,last:'',on:[]},dayOf=k=>byId('days',k)||{id:k,worn:[],looks:[],plan:''},isWorn=(id,k=today)=>(dayOf(k).worn||[]).includes(id);

const times=n=>n==1?'once':n==2?'twice':n+' times';
const wearLine=i=>{const h=worn(i.id);return h.n?`Worn ${times(h.n)}, ${h.n>1?'last ':''}${ago(h.last,today)}`:'Not worn yet'};
const setDay=(k,d)=>{const n={...dayOf(k),...d};delete n.id;return n.worn?.length||n.looks?.length||n.plan?put('days',k,n):byId('days',k)?drop('days',k):null};
async function wear(ids,k=today,look=''){const d=dayOf(k);ids=ids.filter(item);
  await setDay(k,{worn:[...new Set([...(d.worn||[]),...ids])],looks:look?[...new Set([...(d.looks||[]),look])]:d.looks||[]});
  if(k==today)for(const id of ids)if(item(id).state)await patch('items',id,{state:''})}   // it is on you, so it is not in the laundry
const unwear=(ids,k=today)=>{const d=dayOf(k),w=(d.worn||[]).filter(i=>!ids.includes(i));return setDay(k,{worn:w,looks:(d.looks||[]).filter(l=>byId('looks',l)?.pieces.every(p=>w.includes(p.id)))})};
const cleaned=async ids=>{for(const id of ids)await patch('items',id,{state:''})};
const run=async(p,ok)=>{try{await p;if(ok)say(ok)}catch(e){console.error(e);say(saveFail(e))}};

/* ---------- shared pieces of the page ---------- */
const uses=id=>S.looks.filter(l=>l.pieces.some(p=>p.id==id));
function tile(it){
  const on=sel?.has(it.id);
  return el('div',{class:'tile'+(on?' on':'')+(it.state?' away':'')},
    el('button',{'aria-label':(sel?'Select ':'Open ')+it.name,'aria-pressed':sel?String(!!on):null,onclick:()=>{if(sel){sel.has(it.id)?sel.delete(it.id):sel.add(it.id);draw()}else piece(it)}},el('span',{class:'ph'},el('img',{src:src(it),alt:'',loading:'lazy'}),it.state?el('span',{class:'flag',text:stateName(it)}):null)),
    sel&&el('span',{class:'tick'}),
    el('div',{class:'cap'},el('b',{text:it.name}),el('span',{class:'sm',text:wearLine(it)})))}
/* ---------- the two groupings, each as a grid or as swipeable rows ---------- */
const keep=(k,v)=>{try{if(v===undefined)return localStorage['myCloset.'+k];localStorage['myCloset.'+k]=v}catch{}};
let view=keep('view')=='side'?'side':'grid',by=keep('by')=='place'?'place':'type';
const typed=l=>F.sort=='new'?[...l].sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type)):l;
const groups=l=>(by=='type'?TYPES.map(t=>[t,t.toLowerCase(),l.filter(i=>i.type==t)]):[...places(),['','No place yet']].map(([id,n])=>[n,'place',typed(l.filter(i=>placeOf(i)==id))])).filter(g=>g[2].length);
const secHead=(t,l)=>el('h2',{},t,el('span',{text:l.length}));
const lane=l=>el('div',{class:'side'},l.map(tile));
const sections=l=>el('div',{class:'wrap'+(view=='grid'&&by=='type'?' flow':'')},groups(l).map(([t,c,k])=>el('div',{class:'sec '+(view=='side'?'lane ':'')+c,style:'--n:'+Math.min(k.length,6)},secHead(t,k),view=='side'?lane(k):el('div',{class:'tiles'},k.map(tile)))));
/* ---------- tags ---------- */
const words=i=>{const t=tagsOf(i);return[i.name,i.brand,i.type,color(i),placeName(i),stateName(i),i.notes,...t.dress,...t.weather,...t.material].join(' ').toLowerCase()};
const picked=()=>Object.values(F.tags).flat(),clearTags=()=>{for(const g in F.tags)F.tags[g]=[]};
const more=i=>({...tagsOf(i),place:[placeName(i)],state:[stateName(i)]}),ALL=()=>({place:['Place',[...places().map(p=>p[1]),'No place yet']],state:['Status',STATES.map(s=>s[1])],...GROUPS});
const tagged=i=>{const t=more(i);return Object.entries(F.tags).every(([g,w])=>!w.length||w.some(x=>t[g].includes(x)))};   // any of the choices in a group, but every group
// One group of chips for each kind of tag. state(g,v) is true, false or 'mixed'; tap(g,v) changes it
const tagChips=(box,state,tap,label=(g,v)=>v,from=GROUPS)=>{const paint=()=>box.replaceChildren(...Object.entries(from).map(([g,[name,vals]])=>{const l=vals.filter(v=>label(g,v));return l.length?el('div',{role:'group','aria-label':name},el('p',{class:'q sm',style:'margin-bottom:6px',text:name}),el('div',{class:'chips'},l.map(v=>el('button',{type:'button','aria-pressed':String(state(g,v)),onclick:e=>{tap(g,v);const at=[...box.querySelectorAll('button')].indexOf(e.currentTarget);paint();box.querySelectorAll('button')[at]?.focus()}},label(g,v))))):null}).filter(Boolean));paint()};
const flip=(l,v)=>l.includes(v)?l.filter(x=>x!=v):[...l,v];
function filterBy(){const here=()=>F.sub?inSub(byId('subs',F.sub)):S.items,n=(g,v)=>here().filter(i=>more(i)[g].includes(v)).length;
  const done=()=>{const c=sift(here()).length;$('tGo').textContent=c?`Show ${n1(c,'piece')}`:'No pieces match';$('tClear').disabled=!picked().length};
  const paint=()=>{tagChips($('tBox'),(g,v)=>F.tags[g].includes(v),(g,v)=>{F.tags[g]=flip(F.tags[g],v);draw();done()},(g,v)=>{const c=n(g,v);return c||F.tags[g].includes(v)?[v,' ',el('span',{text:c})]:null},ALL());done()};
  $('tT').textContent='Filters';$('tSay').textContent='';$('tSay').hidden=true;$('tClear').hidden=false;$('tClear').onclick=()=>{clearTags();draw();paint()};$('tGo').onclick=()=>$('dTags').close();$('tNo').hidden=true;paint();$('dTags').showModal()}
function tagPieces(ids){const l=ids.map(item).filter(Boolean),now=l.map(tagsOf),want={};   // only what is tapped changes
  const state=(g,v)=>{const w=want[g+v];if(w!=null)return w;if(g=='dress'&&Object.keys(want).some(k=>k.startsWith('dress')&&want[k]))return false;const c=now.filter(t=>t[g].includes(v)).length;return c==l.length?true:c?'mixed':false};
  $('tT').textContent=`Tag ${n1(l.length,'piece')}`;$('tSay').textContent='A dashed outline means only some of these pieces have it.';$('tSay').hidden=l.length<2;$('tClear').hidden=true;$('tNo').hidden=false;$('tGo').textContent='Save tags';
  tagChips($('tBox'),state,(g,v)=>{const on=state(g,v)!==true;if(g=='dress')for(const k in want)if(k.startsWith('dress'))delete want[k];want[g+v]=on});
  $('tGo').onclick=async()=>{$('tGo').disabled=true;try{for(const[k,it]of l.entries()){const d={};for(const[g,[,vals]]of Object.entries(GROUPS)){const hit=vals.filter(v=>want[g+v]!=null);if(!hit.length)continue;d[g]=g=='dress'?(hit.some(v=>want[g+v])?hit.filter(v=>want[g+v]):now[k][g].filter(v=>!hit.includes(v))):vals.filter(v=>want[g+v]??now[k][g].includes(v))}
      if(Object.keys(d).length)await patch('items',it.id,d)}$('dTags').close();if(Object.keys(want).length)say(`Tags saved on ${n1(l.length,'piece')}.`)}catch(e){say(saveFail(e))}finally{$('tGo').disabled=false}};
  $('dTags').showModal()}
function sift(l){const q=F.q.toLowerCase();
  return l.filter(i=>tagged(i)&&(!F.type||i.type==F.type)&&(!F.color||color(i)==F.color)&&(!q||words(i).includes(q)))
    .sort({new:(a,b)=>b.added-a.added,old:(a,b)=>worn(a.id).last<worn(b.id).last?-1:worn(a.id).last>worn(b.id).last?1:a.added-b.added,most:(a,b)=>worn(b.id).n-worn(a.id).n,az:(a,b)=>a.name.localeCompare(b.name)}[F.sort])}

function pickSel(label,list,val,go){const s=el('select',{'aria-label':label,onchange:e=>go(e.target.value)});opts(s,list,val);return s}

/* ---------- collections: named filters over the closet, such as Winter or a trip. A piece can be in several, and is never copied or moved ---------- */
const subs=()=>[...S.subs].sort((a,b)=>a.added-b.added),inSub=s=>S.items.filter(i=>s.pieces.includes(i.id));
const setSub=id=>{F.sub=id;sel=null;draw()};
const subBar=()=>{const chip=(id,t,n)=>el('button',{'aria-pressed':String(F.sub==id),onclick:()=>setSub(id)},t,' ',el('span',{text:n}));
  return el('div',{class:'bar subs',role:'group','aria-label':'Collections'},chip('','All',S.items.length),subs().map(s=>chip(s.id,s.name,inSub(s).length)),el('button',{'aria-label':'New collection',text:'+ New',onclick:()=>editSub(null)}))};

/* ---------- nothing here yet ---------- */
const welcome=()=>el('div',{class:'empty'},el('h1',{text:'Start with one piece'}),el('p',{text:'Lay something flat or hang it up and take a photo. The background comes off on your phone, and nothing is uploaded.'}),el('button',{class:'go',text:'Add my first piece',onclick:pickFile}),el('p',{class:'sm',text:'Want to look around first? The sample closet has 70 pieces and some made-up wear history. You can remove it in one tap.'}),el('button',{text:'Try the sample closet',onclick:e=>{e.target.disabled=true;e.target.textContent='Filling the closet…';run(sample(),'Sample closet added. Remove it any time in Settings.')}}));
let filling=false;
async function sample(){filling=true;try{await fillSample()}finally{filling=false;draw()}}
// Someone who took the sample earlier can add the pieces that came later, in one tap. The newest batch already here is written on its pieces
const batch=()=>S.items.reduce((m,i)=>i.sample?Math.max(m,i.batch||1):m,0),SAMPLE=2;
async function moreSample(){filling=true;try{const c=await window.claude.sample(batch());if(!c)return;for(const[id,d]of c.items)await put('items',id,d);const got=new Set(c.items.map(i=>i[0]));
  for(const[id,s]of c.subs){const m=byId('subs',id);if(m)await patch('subs',id,{pieces:[...new Set([...m.pieces,...s.pieces.filter(i=>got.has(i))])]})}
  for(const[id,d]of c.looks)if(!byId('looks',id)&&d.pieces.some(p=>got.has(p.id))&&d.pieces.every(p=>byId('items',p.id)))await put('looks',id,d)}finally{filling=false;draw()}}
async function fillSample(){const c=await window.claude.sample();for(const[id,d]of c.items)await put('items',id,d);for(const[id,d]of c.subs)await put('subs',id,d);for(const[id,d]of c.looks)await put('looks',id,d);
  for(const[back,look]of c.wears){const k=shift(today,-back),l=byId('looks',look);if(!byId('days',k))await put('days',k,{worn:l.pieces.map(p=>p.id),looks:[look],plan:'',sample:true})}
  const next=shift(today,2);if(!byId('days',next))await put('days',next,{worn:[],looks:[],plan:c.looks[1][0],sample:true})}
async function unsample(){filling=true;try{await emptySample()}finally{filling=false;draw()}}
async function emptySample(){const gone=new Set(S.items.filter(i=>i.sample).map(i=>i.id));
  for(const l of[...S.looks]){const p=l.pieces.filter(p=>!gone.has(p.id));if(l.sample||!p.length)await drop('looks',l.id);else if(p.length<l.pieces.length)await patch('looks',l.id,{pieces:p})}
  for(const d of[...S.days])if((d.worn||[]).some(i=>gone.has(i))||d.sample){const w=(d.worn||[]).filter(i=>!gone.has(i)),ok=l=>!!byId('looks',l);await setDay(d.id,{worn:w,looks:(d.looks||[]).filter(ok),plan:ok(d.plan)?d.plan:'',sample:undefined})}
  for(const s of[...S.subs]){const p=s.pieces.filter(i=>!gone.has(i));if(s.sample&&!p.length)await drop('subs',s.id);else if(p.length<s.pieces.length||s.sample)await patch('subs',s.id,{pieces:p,sample:false})}
  for(const i of S.items.filter(i=>i.sample)){await drop('items',i.id);assets?.delete(i.photo).catch(()=>{})}}

/* ---------- today ---------- */
const T={weather:keep('weather')||'',dress:keep('dress')||'',pieces:null,ids:[]};let strip0=false;
const flat=ids=>arrange(ids.map(item).filter(Boolean).map(i=>({id:i.id,type:i.type,ar:ar(i.id)})));
const boardOf=d=>{const l=byId('looks',(d.looks||[]).at(-1)),w=(d.worn||[]).filter(item);return l&&l.pieces.length==w.length&&l.pieces.every(p=>w.includes(p.id))?l:{pieces:flat(w)}};
// Everyday bottoms and shoes still work on a cold or wet day. Suede stays home in the rain
const suits=(i,w)=>{const t=tagsOf(i);if(!w||!t.weather.length)return true;if(w=='Rain'&&t.material.includes('Suede'))return false;return t.weather.includes(w)||t.weather.includes('Mild')&&(w=='Rain'||w=='Cold'&&(i.type=='Bottoms'||i.type=='Shoes'))};
// A day's outfit is never short of a top, bottoms and shoes. A dress stands in for the first two
const CORE=['Tops','Bottoms','Shoes'],whole=l=>{const t=new Set(l.map(i=>i.type));return t.has('Shoes')&&(t.has('Dresses')||t.has('Tops')&&t.has('Bottoms'))};
const missing=l=>{const t=new Set(l.map(i=>i.type));return CORE.filter(c=>!t.has(c)&&!(c!='Shoes'&&t.has('Dresses')))};
async function propose(){const ready=S.items.filter(i=>!i.state),fit=ready.filter(i=>suits(i,T.weather));
  // when nothing of a kind suits the weather, the rest of that kind steps in, so the outfit stays complete
  const from=[...fit,...CORE.filter(t=>missing(fit).includes(t)).flatMap(t=>ready.filter(i=>i.type==t))],was=[...T.ids].sort().join();let l=null;
  for(let n=0;n<8;n++){const c=compose(from,[],T.dress);if(c&&whole(c)){l=c;if(c.map(i=>i.id).sort().join()!=was)break}}
  if(!l){T.pieces=null;T.ids=[];T.none=true;T.lack=missing(ready);return draw()}await Promise.all(l.map(load));T.none=false;T.ids=l.map(i=>i.id);T.pieces=flat(T.ids);draw()}
const daySay=(k,t)=>k==today?t+' today.':`${t} on ${nice(k,{month:'long',day:'numeric'})}.`;
function drawToday(){
  const p=$('p-today');if(!S.items.length)return p.replaceChildren(welcome());
  const d=dayOf(today),on=(d.worn||[]).filter(item),plan=byId('looks',d.plan),tub=S.items.filter(i=>i.state=='laundry'),X=p.querySelector('.week')?.scrollLeft,sx=[...p.querySelectorAll('.side')].map(e=>e.scrollLeft);
  if(T.ids.some(i=>!item(i)||item(i).state)){T.pieces=null;T.ids=[]}
  if(!on.length&&!plan&&!T.pieces&&!T.none&&S.items.length>1)queueMicrotask(propose);
  const pickOne=(name,key,vals)=>el('div',{class:'chips',role:'group','aria-label':name},vals.map(v=>el('button',{'aria-pressed':String(T[key]==v),text:v,onclick:()=>{T[key]=T[key]==v?'':v;keep(key,T[key]);T.pieces=null;T.ids=[];propose()}})));
  const hero=(l,title,sub,...btn)=>el('div',{class:'hero'},el('div',{class:'mini'},l),el('div',{class:'pad'},el('h2',{text:title}),sub,el('div',{class:'flex'},btn)));
  const names=ids=>el('ul',{class:'names'},ids.map(i=>el('li',{},el('button',{class:'bare',text:item(i).name,onclick:()=>piece(item(i))}),el('span',{class:'sm q',text:placeName(item(i))}))));
  const lookIds=plan?plan.pieces.map(q=>q.id).filter(item):[],stuck=lookIds.map(item).filter(i=>i.state);
  const old=S.items.filter(i=>!i.state&&between(worn(i.id).last||keyOf(new Date(i.added)),today)>=90).sort((a,b)=>(worn(a.id).last||'0')<(worn(b.id).last||'0')?-1:1);
  const past=S.days.filter(x=>x.id<=today&&x.worn?.length),recent=new Set(past.filter(x=>between(x.id,today)<30).flatMap(x=>x.worn).filter(item)),top=[...S.items].sort((a,b)=>worn(b.id).n-worn(a.id).n)[0],val=S.items.filter(i=>i.price&&worn(i.id).n>1).sort((a,b)=>a.price/worn(a.id).n-b.price/worn(b.id).n)[0];
  const cell=k=>{const x=dayOf(k),w=(x.worn||[]).filter(item),l=byId('looks',x.plan),b=w.length?boardOf(x):l;return el('button',{class:'day'+(k==today?' now':'')+(!w.length&&l?' plan':''),'aria-label':`${nice(k)}, ${w.length?'worn: '+n1(w.length,'piece'):l?'planned: '+l.name:k<today?'nothing logged':'nothing planned'}`,onclick:()=>openDay(k)},el('span',{class:'sm',text:k==today?'Today':nice(k,{weekday:'short'})}),el('b',{text:+k.slice(8)}),b?board(b):el('span',{class:'plus',text:'+'}))};
  p.replaceChildren(...[el('div',{class:'head'},el('div',{},el('h1',{text:nice(today,{weekday:'long'})}),el('p',{text:nice(today,{month:'long',day:'numeric'})}))),
    on.length?hero(board(boardOf(d)),'Wearing today',names(on),el('button',{text:'Add or change',onclick:()=>openDay(today)}),d.looks?.length?null:el('button',{text:'Save as an outfit',onclick:()=>editLook(null,{ids:on})}))
    :plan?hero(board(plan),plan.name,el('div',{},el('p',{class:'q',text:'Planned for today'}),names(lookIds),stuck.length?el('p',{class:'err',text:`${stuck.map(i=>i.name).join(' and ')}: ${stateName(stuck[0]).toLowerCase()}.`}):null),el('button',{class:'go',text:'Wear this',onclick:()=>run(wear(lookIds,today,plan.id),'Marked as worn today.')}),el('button',{text:'Something else',onclick:()=>run(setDay(today,{plan:''}))}))
    :el('div',{},el('div',{class:'ask'},pickOne('Weather','weather',GROUPS.weather[1]),pickOne('Dressiness','dress',GROUPS.dress[1].slice(0,3))),
      T.pieces?hero(board({pieces:T.pieces}),'How about this?',names(T.ids),el('button',{class:'go',text:'Wear this',onclick:()=>run(wear(T.ids),'Marked as worn today.')}),el('button',{text:'Another',onclick:propose}),el('button',{text:'Pick my own',onclick:()=>pickFor(today)}),el('button',{class:'bare',text:'Save for later',onclick:()=>editLook(null,{ids:T.ids})}))
      :el('div',{class:'empty'},el('p',{text:T.none?`An outfit needs a top, bottoms and shoes. Ready to wear right now, you have no ${(T.lack||[]).map(t=>({Tops:'tops',Bottoms:'bottoms',Shoes:'shoes'})[t]).join(' or ')||'match'}.`:'Finding an outfit…'}),el('button',{text:'Pick my own',onclick:()=>pickFor(today)}))),
    el('div',{class:'sec'},el('h2',{text:'Your days'}),el('div',{class:'week'},Array.from({length:22},(_,i)=>cell(shift(today,i-14))))),
    tub.length?el('div',{class:'sec'},el('h2',{text:'Laundry'}),
      el('div',{class:'note'},el('span',{text:`${n1(tub.length,'piece')} in the laundry`}),el('span',{class:'flex push'},el('button',{class:'bare',text:'See them',onclick:()=>showState('In the laundry')}),el('button',{class:'go',text:'All clean',onclick:()=>run(cleaned(tub.map(i=>i.id)),`${n1(tub.length,'piece')} clean and ready to wear.`)})))):null,
    old.length?el('div',{class:'sec'},el('h2',{},'Not worn in a while',el('span',{text:old.length})),el('p',{class:'q',style:'margin:-6px 0 14px',text:'Three months or more. Wear it, or open it and mark it as giving away.'}),lane(old.slice(0,12))):null,
    past.length>2?el('div',{class:'sec'},el('h2',{text:'How you use it'}),el('div',{class:'facts'},el('div',{},el('strong',{text:`${recent.size} of ${S.items.length}`}),el('span',{class:'sm q',text:'pieces worn in the last 30 days'})),top&&worn(top.id).n>1?el('div',{},el('strong',{text:times(worn(top.id).n)}),el('span',{class:'sm q',text:'Most worn: '+top.name})):null,val?el('div',{},el('strong',{text:usd(val.price/worn(val.id).n)}),el('span',{class:'sm q',text:'Lowest cost per wear: '+val.name})):null)):null].filter(Boolean));
  const w=p.querySelector('.week');if(X!=null&&strip0)w.scrollLeft=X;else{const n=w.querySelector('.now');w.scrollLeft=n.offsetLeft-w.offsetLeft-(w.clientWidth-n.offsetWidth)/2;strip0=w.clientWidth>0}p.querySelectorAll('.side').forEach((e,i)=>e.scrollLeft=sx[i]||0)}
const usd=n=>n>=10?'$'+Math.round(n):money(+n.toFixed(2));
const showState=s=>{clearTags();F.tags.state=[s];Object.assign(F,{q:'',type:'',color:'',sub:''});go('closet')};

/* ---------- one day: what was worn, or what is planned ---------- */
let dK='';
function openDay(k){dK=k;drawDay();if(!$('dDay').open)$('dDay').showModal();$('dDay').scrollTop=0}
function drawDay(){const k=dK,d=dayOf(k),w=(d.worn||[]).filter(item),plan=byId('looks',d.plan),soon=k>today;$('yT').textContent=k==today?'Today':nice(k);
  const mini=l=>el('button',{type:'button',class:d.plan==l.id&&soon||(d.looks||[]).includes(l.id)?'on':'',onclick:()=>soon?run(setDay(k,{plan:d.plan==l.id?'':l.id})):run(wear(l.pieces.map(p=>p.id),k,l.id),daySay(k,'Marked as worn'))},board(l),el('span',{class:'tick'}),el('span',{text:l.name}));
  $('yBox').replaceChildren(...[
    soon?el('p',{class:'q',text:plan?`Planned: ${plan.name}. Tap another outfit to change it.`:'Tap an outfit to plan it. It will be waiting on that morning.'}):w.length?el('div',{},el('p',{class:'q sm',style:'margin-bottom:8px',text:'Worn. Tap a piece to take it off this day.'}),el('div',{class:'pick'},w.map(i=>el('button',{type:'button',class:'on','aria-label':'Remove '+item(i).name,onclick:()=>run(unwear([i],k))},el('span',{class:'ph'},el('img',{src:src(item(i)),alt:''})),item(i).name)))):el('p',{class:'q',text:'Nothing logged. Add pieces, or tap an outfit you wore.'}),
    soon?null:el('div',{class:'flex'},el('button',{type:'button',class:w.length?'':'go',text:'Add pieces',onclick:()=>pickFor(k)}),w.length?el('button',{type:'button',class:'bare',text:'Clear the day',onclick:()=>run(setDay(k,{worn:[],looks:[]}))}):null),
    S.looks.length?el('div',{},el('h3',{style:'margin:6px 0 10px',text:'Your outfits'}),el('div',{class:'pick outs'},[...S.looks].sort((a,b)=>b.added-a.added).map(mini))):soon?el('p',{class:'q',text:'You have no saved outfits yet. Make one under Outfits first.'}):null].filter(Boolean))}
const pickFor=k=>choose({title:k==today?'What are you wearing?':'What did you wear?',skip:dayOf(k).worn||[],go:n=>`Wore ${n1(n,'piece')}`,done:ids=>wear(ids,k)});

/* ---------- closet ---------- */
function drawCloset(){
  if(F.sub&&!byId('subs',F.sub))F.sub='';const p=$('p-closet'),sub=byId('subs',F.sub),all=sub?inSub(sub):S.items;if(F.color&&!all.some(i=>color(i)==F.color))F.color='';if(F.type&&!all.some(i=>i.type==F.type))F.type='';const l=sift(all);
  if(!S.items.length)return p.replaceChildren(el('div',{class:'wrap'},welcome()));
  const colors=[...new Set(all.map(color).filter(Boolean))].sort((a,b)=>Object.keys(COLORS).indexOf(a)-Object.keys(COLORS).indexOf(b)),none=S.items.filter(i=>!placeOf(i)).length;
  const BARS='.bar,.side',slid=[...p.querySelectorAll(BARS)].map(b=>b.scrollLeft),focus=document.activeElement?.id=='q'?$('q').selectionStart:null;
  p.replaceChildren(el('div',{class:'wrap'},subBar(),
    el('div',{class:'head'},el('div',{},el('h1',{},sub?sub.name:['My ',el('em',{text:'closet'})]),el('p',{text:(l.length<all.length?l.length+' of ':'')+n1(all.length,'piece')})),
      el('span',{class:'flex push'},sub?el('button',{text:'Edit collection',onclick:()=>editSub(sub)}):null,sel&&l.length?el('button',{text:'Select all '+l.length,onclick:()=>{l.forEach(i=>sel.add(i.id));draw()}}):null,el('button',{text:sel?'Done selecting':'Select pieces',disabled:!all.length,onclick:()=>{sel=sel?null:new Set;draw()}}))),
    !all.length?null:[el('div',{class:'find'},el('input',{id:'q',type:'search',placeholder:'Search','aria-label':'Search the closet',value:F.q,oninput:e=>{F.q=e.target.value;draw()}}),el('button',{class:'fb'+(picked().length?' on':''),onclick:filterBy},'Filters',picked().length?el('span',{text:' '+picked().length}):null)),
    el('div',{class:'bar'},el('span',{class:'seg',role:'group','aria-label':'View'},[['grid','Grid view','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['side','Side scroll view','M4 5h9v14H4zM21 5h-4v14h4']].map(([v,t,d])=>{const b=el('button',{'aria-label':t,title:t,'aria-pressed':String(view==v),onclick:()=>{view=v;keep('view',v);draw()}});b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return b})),
      pickSel('Group by',[['type','By type'],['place','By place']],by,v=>{by=v;keep('by',v);draw()}),
      pickSel('Sort',[['new','Newest first'],['old','Longest since worn'],['most','Most worn'],['az','Name, A to Z']],F.sort,v=>{F.sort=v;draw()}),
      pickSel('Type',[['','All types'],...TYPES.filter(t=>all.some(i=>i.type==t))],F.type,v=>{F.type=v;draw()}),pickSel('Color',[['','All colors'],...colors],F.color,v=>{F.color=v;draw()}))],
    picked().length?el('div',{class:'chips',style:'margin:2px 0 10px'},Object.entries(F.tags).flatMap(([g,w])=>w.map(v=>el('button',{'aria-label':'Remove filter '+v,onclick:()=>{F.tags[g]=flip(w,v);draw()}},v+' ×'))),picked().length>1?el('button',{class:'bare',text:'Clear all',onclick:()=>{clearTags();draw()}}):null):null,
    by=='place'?el('div',{class:'note'},el('span',{text:none?`${n1(none,'piece')} with no place yet. Use Select pieces to file them together.`:'Rename these or add your own, such as Under the bed.'}),el('button',{class:'push',text:'Edit places',onclick:editPlaces})):null),
    !all.length?el('div',{class:'wrap'},el('div',{class:'empty'},el('h2',{text:'Nothing in here yet'}),el('p',{text:'Choose pieces from your closet. They stay in the closet too.'}),el('button',{class:'go',text:'Choose pieces',onclick:()=>editSub(sub)}))):l.length?sections(l):el('div',{class:'wrap'},el('p',{class:'q',style:'padding:40px 0',text:'No pieces match. Clear the search or filters to see everything.'})));
  const was=view+by+F.sub+l.length;if(p.dataset.was==was)p.querySelectorAll(BARS).forEach((b,i)=>b.scrollLeft=slid[i]||0);p.dataset.was=was;
  {const b=p.querySelector('.subs'),c=b.querySelector('[aria-pressed=true]');if(c.offsetLeft-b.offsetLeft+c.offsetWidth>b.scrollLeft+b.clientWidth||c.offsetLeft-b.offsetLeft<b.scrollLeft)b.scrollLeft=c.offsetLeft-b.offsetLeft-60}
  if(focus!=null&&$('q')){$('q').focus();$('q').setSelectionRange(focus,focus)}}

/* ---------- places ---------- */
let pl=[];
function editPlaces(){pl=places().map(p=>[...p]);err('gErr');placeRows();$('dPlace').showModal()}
function placeRows(){$('gBox').replaceChildren(...pl.map((p,i)=>el('div',{class:'row'},el('input',{'aria-label':'Place '+(i+1),value:p[1],maxlength:30,placeholder:'Under the bed',oninput:e=>p[1]=e.target.value}),el('span',{class:'sm q',text:S.items.filter(x=>x.place==p[0]).length||''}),el('button',{type:'button',class:'bare','aria-label':'Remove '+(p[1]||'this place'),text:'Remove',onclick:()=>{pl.splice(i,1);placeRows()}}))))}
$('gAdd').onclick=()=>{pl.push([newId(),'']);placeRows();$('gBox').lastElementChild.querySelector('input').focus()};
$('gForm').onsubmit=async e=>{e.preventDefault();const l=pl.map(([i,n])=>[i,n.trim()]).filter(p=>p[1]);if(new Set(l.map(p=>p[1].toLowerCase())).size<l.length)return err('gErr','Two places have the same name.');try{await put('settings','places',{list:l});$('dPlace').close()}catch(x){err('gErr',saveFail(x))}};
/* ---------- outfits ---------- */
function board(look){const b=el('div',{class:'board'});for(const q of look.pieces){const it=item(q.id);if(it)b.append(el('img',{src:src(it),alt:it.name,'data-id':q.id,draggable:'false',style:pos(q)}))}return b}
const pos=q=>`left:${q.x}%;top:${q.y/BH*100}%;width:${q.w}%;rotate:${q.r}deg`;
const lookDays=l=>S.days.filter(d=>d.id<=today&&(d.looks||[]).includes(l.id)).map(d=>d.id).sort(),nextPlan=l=>S.days.filter(d=>d.id>=today&&d.plan==l.id&&!(d.id==today&&d.worn?.length)).map(d=>d.id).sort()[0];
const lookCard=l=>{const w=lookDays(l),n=nextPlan(l),out=l.pieces.map(p=>item(p.id)).filter(i=>i?.state);return el('div',{class:'look'},el('button',{'aria-label':'Open outfit '+l.name,onclick:()=>editLook(l)},board(l)),el('div',{class:'cap'},el('b',{text:l.name}),l.occasion?el('span',{class:'sm',text:l.occasion}):null,el('span',{class:'sm',text:n?'Planned for '+(n==today?'today':nice(n,{weekday:'short',month:'short',day:'numeric'})):w.length?`Worn ${times(w.length)}, ${w.length>1?'last ':''}${ago(w.at(-1),today)}`:'Not worn yet'}),out.length?el('span',{class:'sm err',text:`${n1(out.length,'piece')} not ready`}):null))};
function drawLooks(){
  const occ=[...new Set(S.looks.map(l=>l.occasion).filter(Boolean))].sort();if(!occ.includes(F.occ))F.occ='';const l=S.looks.filter(k=>!F.occ||k.occasion==F.occ).sort((a,b)=>b.added-a.added);
  $('p-outfits').replaceChildren(el('div',{class:'head'},el('div',{},el('h1',{text:'Outfits'}),el('p',{text:S.looks.length?n1(S.looks.length,'outfit')+' saved':'Combinations worth repeating'})),
      el('span',{class:'flex push'},occ.length?pickSel('Occasion',[['','Every occasion'],...occ],F.occ,v=>{F.occ=v;draw()}):null,el('button',{class:'go',text:'New outfit',disabled:!S.items.length,onclick:()=>editLook(null)}))),
    l.length?el('div',{class:'looks'},l.map(lookCard)):el('div',{class:'empty'},el('h2',{text:'No outfits here yet'}),el('p',{text:'Pick a top, bottoms and shoes, or let the app suggest a combination. Then plan it for a day or mark it as worn.'}),S.items.length?el('button',{class:'go',text:'Suggest an outfit',onclick:()=>{editLook(null);suggest()}}):null))}

/* ---------- stats, in Settings: what gets worn most, type by type ---------- */
const KIND={Outerwear:'Jackets and coats',Tops:'Shirts and tops',Dresses:'Dresses',Bottoms:'Pants and shorts',Shoes:'Shoes',Bags:'Bags',Hats:'Hats',Accessories:'Accessories'},SPAN=[['all','All time'],['year','This year'],['month','Last 30 days']];let span='all',wide=new Set;
function drawStats(){const h=history(S.days.filter(d=>span=='all'||(span=='year'?d.id.slice(0,4)==today.slice(0,4):between(d.id,today)<30)),today),n=i=>h.get(i.id)?.n||0,box=$('stats');
  if(!S.days.some(d=>d.id<=today&&d.worn?.some(item)))return box.replaceChildren(el('p',{class:'q',text:'Nothing logged yet. Mark what you wear on Today, and your most worn pieces show up here.'}));
  const at=document.activeElement?.dataset?.st,rows=TYPES.map(t=>[t,S.items.filter(i=>i.type==t)]).filter(x=>x[1].length).map(([t,all])=>{
    const l=all.filter(n).sort((a,b)=>n(b)-n(a)||(h.get(a.id).last<h.get(b.id).last?1:-1)),top=l[0]?n(l[0]):1,open=wide.has(t);
    return el('div',{class:'most'},el('h3',{text:KIND[t]||t}),el('p',{class:'q sm',text:l.length?`${l.length} of ${all.length} worn`:`None of ${all.length} worn`}),
      l.length?el('ol',{},l.slice(0,open?99:3).map(i=>el('li',{},el('button',{type:'button','aria-label':`${i.name}, worn ${times(n(i))}`,onclick:()=>piece(i)},el('span',{class:'ph'},el('img',{src:src(i),alt:'',loading:'lazy'})),el('span',{class:'t'},el('b',{text:i.name}),el('span',{class:'sm q',text:`Worn ${times(n(i))}, ${n(i)>1?'last ':''}${ago(h.get(i.id).last,today)}`}),el('span',{class:'meter'},el('i',{style:`width:${n(i)/top*100}%`}))))))):null,
      l.length>3?el('button',{type:'button',class:'bare','data-st':t,text:open?'Show top 3':'Show all '+l.length,onclick:()=>{open?wide.delete(t):wide.add(t);drawStats()}}):null)});
  box.replaceChildren(el('div',{class:'chips',role:'group','aria-label':'Period'},SPAN.map(([k,t])=>el('button',{type:'button','data-st':k,'aria-pressed':String(span==k),text:t,onclick:()=>{span=k;drawStats()}}))),...rows);
  if(at)box.querySelector(`[data-st=${at}]`)?.focus()}

/* ---------- drawing the current tab ---------- */
const TABS=['today','closet','outfits','settings'];
function draw(){
  if(!ready||filling)return;today=keyOf();HIST=history(S.days,today);$('p-load').hidden=true;for(const t of TABS){$('p-'+t).hidden=t!=tab;const b=document.querySelector(`[data-tab=${t}]`);t==tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')}
  ({today:drawToday,closet:drawCloset,outfits:drawLooks,settings:drawStats})[tab]();if($('dDay').open)drawDay();$('sampleSet').hidden=!S.items.some(i=>i.sample);$('moresample').hidden=!batch()||batch()>=SAMPLE;
  const a=$('act');a.hidden=!(sel&&sel.size&&tab=='closet');if(a.hidden)return;
  const ids=[...sel],end=(p,t)=>{sel=null;run(p,t).then(draw)},from=byId('subs',F.sub),each=async d=>{for(const i of ids)await patch('items',i,d)};
  const s=el('select',{'aria-label':'Move or add',style:'width:auto;max-width:170px;color:var(--navy);border-radius:23px',onchange:e=>{const v=e.target.value;if(v=='+s'){e.target.value='';return editSub(null,ids)}
    if(v[0]=='p')return end(each({place:v.slice(1)}),`${n1(ids.length,'piece')} moved to ${places().find(p=>p[0]==v.slice(1))[1]}.`);
    if(v[0]=='t')return end(v=='t'?cleaned(ids):each({state:v.slice(1)}),`${n1(ids.length,'piece')}: ${STATES.find(x=>x[0]==v.slice(1))[1].toLowerCase()}.`);
    const c=byId('subs',v.slice(1));if(c)end(patch('subs',c.id,{pieces:[...new Set([...c.pieces,...ids])]}),`Added to ${c.name}.`)}});
  s.append(new Option('Move or add','x'),el('optgroup',{label:'Move to'},places().map(p=>new Option(p[1],'p'+p[0]))),el('optgroup',{label:'Mark as'},STATES.map(x=>new Option(x[1],'t'+x[0]))),el('optgroup',{label:'Add to a collection'},subs().filter(x=>x.id!=F.sub).map(x=>new Option(x.name,'c'+x.id)),new Option('New collection…','+s')));
  a.replaceChildren(el('div',{class:'flex'},el('span',{text:sel.size+' selected'}),el('span',{class:'flex push'},s,el('button',{text:'Wore today',onclick:()=>end(wear(ids),`${n1(ids.length,'piece')} marked as worn today.`)}),el('button',{text:'Tags',onclick:()=>tagPieces(ids)}),from?el('button',{text:'Take out of '+from.name,onclick:()=>end(patch('subs',from.id,{pieces:from.pieces.filter(i=>!ids.includes(i))}),`Taken out of ${from.name}. Still in your closet.`)}):null,el('button',{class:'go',text:'Make an outfit',onclick:()=>{sel=null;draw();editLook(null,{ids})}}))))}
const go=t=>{if(t==tab&&t=='closet')F.sub='';tab=t;sel=null;if(location.hash!='#'+t)history_('#'+t);draw();scrollTo(0,0)},history_=h=>window.history.replaceState(null,'',h);
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
const fromHash=()=>{const t=location.hash.slice(1);if(TABS.includes(t)&&t!=tab){tab=t;draw()}};fromHash();addEventListener('hashchange',fromHash);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&keyOf()!=today&&!document.querySelector('dialog[open]')){T.pieces=null;T.none=false;strip0=false;draw()}});   // left open overnight
$('moresample').onclick=()=>{$('moresample').disabled=true;run(moreSample().finally(()=>{$('moresample').disabled=false}),'New sample pieces added.')};
$('unsample').onclick=()=>{if(sure($('unsample'),'Tap again to remove every sample piece')){unsure($('unsample'));T.pieces=null;run(unsample(),'The sample closet is gone. Anything you added is still here.')}};
document.querySelectorAll('dialog [data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const sure=(b,t)=>{if(b.dataset.sure)return true;b.dataset.sure=1;b.dataset.was=b.textContent;b.textContent=t;return false},unsure=b=>{if(b.dataset.sure){b.textContent=b.dataset.was;delete b.dataset.sure}};
const err=(i,t)=>{$(i).textContent=t||'';$(i).hidden=!t};

/* ---------- piece editor ---------- */
const busy=(t,f)=>{$('busy').hidden=!t;$('busy').firstElementChild.textContent=t||'';$('busy').lastElementChild.style.width=(f||0)*100+'%'};
let cur=null,photo,mask,undo=[],tool='',orig=false,job=0,queue=[],touched=new Set,hintBase='';
opts($('fColor'),[['','Choose'],...Object.keys(COLORS)]);opts($('fType'),[['','Choose'],...TYPES]);
function paint(){const c=$('cv'),x=ctx(c);x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(photo,0,0);if(mask&&!orig){x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0)}$('undo').disabled=!undo.length}
const marks=()=>{$('erase').ariaPressed=tool=='erase';$('restore').ariaPressed=tool=='restore';$('orig').ariaPressed=orig;$('cv').style.touchAction=tool?'none':'auto'};
const setTool=t=>{tool=tool==t?'':t;if(tool)orig=false;marks();paint()};
$('erase').onclick=()=>setTool('erase');$('restore').onclick=()=>setTool('restore');$('orig').onclick=()=>{orig=!orig;tool='';marks();paint()};$('undo').onclick=()=>{if(undo.length){mask=undo.pop();paint()}};
let last=null;const at=e=>{const c=$('cv'),r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
function dab(e){const q=at(e),x=ctx(mask);x.globalCompositeOperation=tool=='erase'?'destination-out':'source-over';x.strokeStyle='#000';x.lineCap=x.lineJoin='round';x.lineWidth=$('size').value/100*Math.max(mask.width,mask.height);x.beginPath();x.moveTo(...last);x.lineTo(q[0]+.01,q[1]);x.stroke();last=q;paint()}
$('cv').onpointerdown=e=>{if(!tool||!mask)return;e.preventDefault();$('cv').setPointerCapture(e.pointerId);const c=canvas(mask.width,mask.height);ctx(c).drawImage(mask,0,0);undo.push(c);if(undo.length>8)undo.shift();last=at(e);dab(e)};
$('cv').onpointermove=e=>{if(last)dab(e)};$('cv').onpointerup=$('cv').onpointercancel=()=>last=null;
const hint=t=>{$('pHint').textContent=t||'';$('pHint').hidden=!t};
const guess=(id,v)=>{if(v&&!touched.has(id)){$(id).value=v;return true}return false};
for(const id of['fName','fType','fColor','fBrand','fPrice','fSize'])$(id).addEventListener('input',()=>touched.add(id));
const visit=()=>{const u=web($('fLink').value);$('visit').hidden=!u;$('pCheck').hidden=!(NET&&canLook(u));if(u)$('visit').href=u};
$('fLink').oninput=()=>{visit();const g=fromLink($('fLink').value);if(!g)return;
  const a=[guess('fName',g.name)&&'name',guess('fBrand',g.brand)&&'brand',guess('fType',g.type)&&'type',guess('fColor',colorOf(g.name))&&'color'].filter(Boolean);if(a.length)hint(`Read the ${new Intl.ListFormat('en').format(a)} from the link. Check before saving.`);
  clearTimeout(lookT);if(NET&&canLook($('fLink').value))lookT=setTimeout(()=>ask(false),500)};
let lookT,found=null,pSubs=new Set,pTags={};   // pTags holds only the groups set by hand

// The store's own answer beats a guess, but never what was typed by hand
async function ask(force){const l=web($('fLink').value);if(!canLook(l))return;const my=job;$('pCheck').disabled=true;hint('Asking the store for the price…');
  try{const r=await lookup(l);if(my!=job||web($('fLink').value)!=l)return;found={link:l,...r};const usdOk=r.cur=='USD',own=cur?.link==l?changes(cur,r).price:r.price,a=[];
    if(usdOk&&(force||!touched.has('fPrice'))){$('fPrice').value=own;a.push('price')}if(!cur){if(!touched.has('fName')){$('fName').value=r.name;a.push('name')}if(!touched.has('fBrand')&&r.brand){$('fBrand').value=r.brand;a.push('brand')}guess('fType',typeOf(r.name));guess('fColor',colorOf(r.name))}
    hint(!usdOk?`The store lists this in ${r.cur}, so type the dollar price yourself.`:a.length?`Got the ${new Intl.ListFormat('en').format([...a,'sizes'])} from the store: ${money(own)}.`:`The store price is ${money(own)}. Your own price was kept.`)}
  catch{if(my==job)hint('This store does not share its price with apps. Open the website and type it in.')}finally{if(my==job)$('pCheck').disabled=false}}
$('pCheck').onclick=()=>ask(true);
$('fName').addEventListener('change',()=>{guess('fType',typeOf($('fName').value))});
const nowTags=()=>({...guessTags($('fType').value,$('fName').value.trim()),...pTags});
function showTags(){const t=nowTags(),l=Object.values(t).flat();$('pTagS').textContent=l.length?l.join(', '):'None yet';tagChips($('pTagB'),(g,v)=>nowTags()[g].includes(v),(g,v)=>{const c=nowTags()[g];pTags[g]=g=='dress'?(c.includes(v)?[]:[v]):GROUPS[g][1].filter(x=>flip(c,v).includes(x));$('pTagS').textContent=Object.values(nowTags()).flat().join(', ')||'None yet'})}
$('pTagD').ontoggle=()=>{if($('pTagD').open)showTags()};$('fName').addEventListener('change',showTags);$('fType').addEventListener('change',showTags);
function piece(it){
  cur=it;job++;found=null;clearTimeout(lookT);$('pCheck').disabled=false;err('pErr');busy();hint();undo=[];tool='';orig=false;mask=null;touched=new Set(it?['fName','fType','fColor','fBrand']:[]);marks();unsure($('pDel'));const old=!!it;
  $('pT').textContent=old?'Edit piece':queue.length?`New piece, ${queue.length} more after this`:'New piece';$('pCancel').textContent=!old&&queue.length?'Skip':'Cancel';$('pSave').disabled=!old;
  $('cv').hidden=$('pTools').hidden=old;$('shot').hidden=!old;$('pDel').hidden=!old;if(old)$('shot').src=src(it);
  $('brands').replaceChildren(...[...new Set(S.items.map(i=>i.brand).filter(Boolean))].sort().map(b=>new Option(b)));
  $('fName').value=it?.name||'';$('fType').value=it?.type||'';$('fColor').value=it?color(it):'';$('fBrand').value=it?.brand||'';$('fPrice').value=it?.price??'';$('fSize').value=it?.size||'';$('fLink').value=it?.link||'';visit();
  opts($('fPlace'),[...places(),['','No place yet']],old?placeOf(it):keep('place')&&places().some(p=>p[0]==keep('place'))?keep('place'):places()[0]?.[0]||'');opts($('fState'),STATES,it?.state||'');$('fNotes').value=it?.notes||'';$('pMore').open=false;$('pMoreS').textContent=old?[it.brand,it.price!=null?money(it.price):'',it.size].filter(Boolean).join(', ')||'Brand, price, size, link':'Brand, price, size, link';showWear();
  pTags=Object.fromEntries(Object.keys(GROUPS).filter(g=>it?.[g]).map(g=>[g,it[g]]));$('pTagD').open=false;showTags();
  pSubs=new Set(old?S.subs.filter(s=>s.pieces.includes(it.id)).map(s=>s.id):tab=='closet'&&F.sub?[F.sub]:[]);$('pSubL').hidden=!S.subs.length;$('pSub').replaceChildren(...subs().map(s=>el('button',{type:'button','aria-pressed':String(pSubs.has(s.id)),text:s.name,onclick:e=>{pSubs.has(s.id)?pSubs.delete(s.id):pSubs.add(s.id);e.currentTarget.ariaPressed=pSubs.has(s.id)}})));
  
  if(!$('dPiece').open)$('dPiece').showModal();$('dPiece').scrollTop=0}
const NOUN=(g,c)=>g.noun=='pants'&&(c=='Navy'||c=='Blue'||c=='Light blue')?'jeans':g.noun;
async function start(file){
  piece(null);const my=job;busy('Opening the photo',.1);
  try{
    const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode()}catch{throw Error('photo')}
    const k=Math.min(1,1200/Math.max(i.naturalWidth,i.naturalHeight)),c=canvas(i.naturalWidth*k,i.naturalHeight*k);ctx(c).drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
    if(my!=job)return;photo=c;$('cv').width=c.width;$('cv').height=c.height;paint();
    await loadModels((mb,f)=>my==job&&busy(`Getting the photo tools ready, ${mb.toFixed(0)} of 20 MB (first time only)`,f));if(my!=job)return;
    busy('Removing the background',1);await new Promise(r=>setTimeout(r,50));const r=await cutout(photo);if(my!=job)return;
    mask=r.mask;paint();$('pSave').disabled=false;
    if(r.share<.01){err('pErr','No clear piece found. Try a plainer background, or paint it in with Restore.');return}
    const o=trimmed(photo,mask);if(!o)return;const col=mainColor(o),g=await guessType(o).catch(()=>null);if(my!=job)return;
    const a=[!$('fColor').value&&guess('fColor',col.color)&&'color'];if(g&&g.p>.55){a.push(!$('fType').value&&guess('fType',g.type)&&'type',!$('fName').value&&guess('fName',(col.color+' '+NOUN(g,col.color)).trim())&&'name')}
    const l=a.filter(Boolean);if(l.length)hint(`Guessed the ${new Intl.ListFormat('en').format(l)} from the photo. Check before saving.`)
  }catch(e){if(my!=job)return;console.error(e);err('pErr',e.message=='photo'?'This photo format could not be opened. Try a JPEG or PNG.':'The photo tools did not load. Check your connection, then add the photo again.')}
  finally{if(my==job)busy()}}
const next=()=>{const f=queue.shift();if(f)start(f);else $('dPiece').close()};
function files(l){l=[...l].filter(f=>f.type.startsWith('image/')||/\.(heic|jpe?g|png|webp)$/i.test(f.name));if(l.length){queue=l;next()}}
const pickFile=()=>{$('file').value='';$('file').click()};
$('add').onclick=pickFile;$('file').onchange=()=>files($('file').files);
addEventListener('paste',e=>{if(e.clipboardData?.files.length&&!document.querySelector('dialog[open]')){e.preventDefault();files(e.clipboardData.files)}});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(!document.querySelector('dialog[open]'))files(e.dataTransfer.files)});
/* the wear part of an existing piece: it saves straight away, without Save */
function showWear(){const it=cur;$('pWear').hidden=!it;if(!it)return;const h=worn(it.id),now=isWorn(it.id),n=uses(it.id).length;
  $('wLine').textContent=wearLine(it)+(h.n&&it.price?`. ${usd(it.price/h.n)} a wear`:'')+'.';$('wMore').textContent=[n?`In ${n1(n,'outfit')}.`:'',h.n>1?'Worn on '+h.on.slice(-5).reverse().map(k=>nice(k,{month:'short',day:'numeric'})).join(', ')+'.':''].filter(Boolean).join(' ');
  $('wToday').textContent=now?'Worn today. Undo':'Wore it today';$('wToday').className=now?'':'go';$('wDay').max=today;$('wDay').value=''}
const fresh=()=>{cur=item(cur.id);showWear();$('fState').value=cur.state||''};
$('wToday').onclick=()=>run(isWorn(cur.id)?unwear([cur.id]):wear([cur.id])).then(fresh);
$('wDay').onchange=()=>{const k=$('wDay').value;if(k&&k<=today)run(wear([cur.id],k),'Added '+nice(k,{month:'long',day:'numeric'})+'.').then(fresh)};
$('pCancel').onclick=()=>cur?$('dPiece').close():next();$('dPiece').onclose=()=>{job++;last=null;queue=[]};
$('pForm').onsubmit=async e=>{
  e.preventDefault();err('pErr');const pr=price($('fPrice').value),lk=web($('fLink').value),bad=(t,i)=>{err('pErr',t);if($('pMore').contains($(i)))$('pMore').open=true;$(i).focus()};
  if(!$('fType').value)return bad('Choose a type so the piece lands in the right section.','fType');if(Number.isNaN(pr))return bad('Enter the price as a number, such as 49.99.','fPrice');if($('fLink').value.trim()&&!lk)return bad('That link does not look like a website. Paste the full address from your browser.','fLink');
  const f={link:lk,name:$('fName').value.trim()||$('fType').value,type:$('fType').value,color:$('fColor').value,brand:$('fBrand').value.trim(),price:pr,size:$('fSize').value.trim(),place:$('fPlace').value,state:$('fState').value,notes:$('fNotes').value.trim(),...pTags},it=cur,my=job,want=new Set(pSubs),file=async id=>{for(const s of S.subs)if(want.has(s.id)!=s.pieces.includes(id))await patch('subs',s.id,{pieces:want.has(s.id)?[...s.pieces,id]:s.pieces.filter(p=>p!=id)})};
  if(found?.link==lk&&found.cur=='USD')Object.assign(f,{...changes(it?.link==lk?it:{},found),price:pr});else if(it&&it.link!=lk)f.variants=[];$('pSave').disabled=true;if(!it)keep('place',f.place);
  try{
    if(it){await patch('items',it.id,{...f,typeOk:it.typeOk||f.type==it.type&&!!typeOf(f.name)&&typeOf(f.name)!=f.type});await file(it.id)}
    else{const o=trimmed(photo,mask);if(!o){err('pErr','Nothing is left of the piece. Use Undo or Restore first.');return}
      const blob=await new Promise(r=>o.toBlob(r,'image/webp',.9)),id=newId(),row={...f,added:Date.now(),typeOk:true};busy('Saving',1);
      if(db&&assets){const up=await assets.upload(blob);await put('items',id,{...row,photo:up.id})}else if(db)throw Error('no uploads');else{S.items.push({...row,id,local:URL.createObjectURL(blob)});measure();draw()}
      await file(id)}
    if(my==job)it?$('dPiece').close():next()
  }catch(x){console.error(x);if(my==job)err('pErr',saveFail(x))}finally{if(my==job){busy();$('pSave').disabled=false}}};
$('pDel').onclick=async()=>{const it=cur,n=uses(it.id).length;if(!sure($('pDel'),n?`It leaves ${n1(n,'outfit')} too. Tap again to delete`:'Tap again to delete for good'))return;
  try{for(const l of uses(it.id))await patch('looks',l.id,{pieces:l.pieces.filter(p=>p.id!=it.id)});
    for(const s of S.subs)if(s.pieces.includes(it.id))await patch('subs',s.id,{pieces:s.pieces.filter(p=>p!=it.id)});
    await drop('items',it.id);if(it.photo)assets?.delete(it.photo).catch(()=>{});$('dPiece').close()}catch{err('pErr','That did not get deleted. Try again.')}};

/* ---------- choosing pieces, for a day ---------- */
let kO,kSet=new Set;
function choose(o){kO=o;kSet=new Set;$('kFind').value='';opts($('kType'),[['','All types'],...TYPES.filter(t=>S.items.some(i=>i.type==t))]);$('kT').textContent=o.title;pickGrid();$('dPick').showModal();$('dPick').scrollTop=0}
const kGo=()=>{$('kGo').textContent=kSet.size?kO.go(kSet.size):'Tap what you wore';$('kGo').disabled=!kSet.size};
function pickGrid(){const q=$('kFind').value.toLowerCase(),t=$('kType').value,l=S.items.filter(i=>!kO.skip.includes(i.id)&&(!t||i.type==t)&&(!q||words(i).includes(q))).sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type)||worn(b.id).n-worn(a.id).n);kGo();
  $('kGrid').replaceChildren(...l.length?l.map(i=>el('button',{type:'button',class:kSet.has(i.id)?'on':'','aria-pressed':String(kSet.has(i.id)),onclick:e=>{const b=e.currentTarget,on=!kSet.has(i.id);on?kSet.add(i.id):kSet.delete(i.id);b.classList.toggle('on',on);b.ariaPressed=on;kGo()}},el('span',{class:'ph'},el('img',{src:src(i),alt:''})),el('span',{class:'tick'}),i.name)):[el('p',{class:'q',text:'No pieces match.'})])}
$('kFind').oninput=$('kType').onchange=pickGrid;$('kGo').onclick=()=>run(kO.done([...kSet])).then(()=>$('dPick').close());

/* ---------- collection form: a name, and taps to say what is in it ---------- */
let sW=null,sSet=new Set,sFirst=new Set;
function editSub(s,ids){sW=s;sSet=new Set(ids||(s?inSub(s).map(i=>i.id):[]));sFirst=new Set(sSet);err('sErr');unsure($('sDel'));$('sT').textContent=s?'Edit collection':'New collection';$('sName').value=s?.name||'';$('sFind').value='';opts($('sType'),[['','All types'],...TYPES.filter(t=>S.items.some(i=>i.type==t))]);$('sDel').hidden=!s;subGrid();$('dSub').showModal();$('dSub').scrollTop=0}
const subCount=()=>{$('sN').textContent=sSet.size?n1(sSet.size,'piece')+' chosen':'Tap the pieces that belong in it'};
function subGrid(){const q=$('sFind').value.toLowerCase(),t=$('sType').value,l=S.items.filter(i=>(!t||i.type==t)&&(!q||words(i).includes(q))).sort((a,b)=>sFirst.has(b.id)-sFirst.has(a.id)||TYPES.indexOf(a.type)-TYPES.indexOf(b.type));subCount();
  $('sGrid').replaceChildren(...l.length?l.map(i=>el('button',{type:'button',class:sSet.has(i.id)?'on':'','aria-pressed':String(sSet.has(i.id)),onclick:e=>{const on=!sSet.has(i.id),b=e.currentTarget;on?sSet.add(i.id):sSet.delete(i.id);b.classList.toggle('on',on);b.ariaPressed=on;subCount()}},el('span',{class:'ph'},el('img',{src:src(i),alt:''})),el('span',{class:'tick'}),i.name)):[el('p',{class:'q',text:'No pieces match.'})])}
$('sFind').oninput=$('sType').onchange=subGrid;$('sFind').onkeydown=e=>{if(e.key=='Enter')e.preventDefault()};
$('sForm').onsubmit=async e=>{e.preventDefault();const name=$('sName').value.trim(),same=S.subs.some(s=>s.id!=sW?.id&&s.name.toLowerCase()==name.toLowerCase());if(!name||same||name.toLowerCase()=='all'){err('sErr',!name?'Give it a name, such as Winter or Beach.':'There is already a collection with that name.');$('sName').focus();return}
  const d={name,pieces:[...sSet]},id=sW?.id||newId();try{await(sW?patch('subs',id,d):put('subs',id,{...d,added:Date.now()}));$('dSub').close();tab='closet';if(!sW){Object.assign(F,{q:'',type:'',color:''});clearTags()}setSub(id);scrollTo(0,0)}catch(x){err('sErr',saveFail(x))}};
$('sDel').onclick=async()=>{const s=sW;if(!sure($('sDel'),'The pieces are kept. Tap again to delete'))return;try{await drop('subs',s.id);$('dSub').close();setSub('')}catch(x){err('sErr',saveFail(x))}};

/* ---------- outfit board ---------- */
let L=null,on=-1,hist=[],planWas='';
const pool=()=>{const s=byId('subs',$('bSub').value);return s?inSub(s):S.items};
function editLook(l,o={}){
  L=l?JSON.parse(JSON.stringify(l)):{id:'',pieces:[],...o.draft};L.pieces=L.pieces.filter(p=>item(p.id));L.hand=!!L.pieces.length;on=-1;hist=[];err('lErr');unsure($('lDel'));
  $('lT').textContent=L.id?'Edit outfit':'New outfit';opts($('bSub'),[['','Whole closet'],...subs().map(s=>[s.id,s.name])],!l&&tab=='closet'?F.sub:'');$('bSub').hidden=!S.subs.length;
  $('lName').value=L.name||'';$('lOcc').value=L.occasion||'';$('lPlan').min=today;$('lPlan').value=L.id&&nextPlan(L)||'';planWas=$('lPlan').value;$('lWore').hidden=!L.id;$('lWore').textContent=L.id&&(dayOf(today).looks||[]).includes(L.id)?'Worn today. Undo':'Wore it today';$('lNote').value=L.note||'';$('lDel').hidden=$('lDup').hidden=!L.id;
  if(!$('dLook').open)$('dLook').showModal();$('dLook').scrollTop=0;if(o.ids){L.pieces=o.ids.map(id=>({id}));relay()}strip();show()}
const relay=()=>{L.pieces=arrange(L.pieces.map(p=>({id:p.id,type:item(p.id).type,ar:ar(p.id)})));L.hand=false;on=-1};
const snap=()=>{hist.push(JSON.stringify(L.pieces));if(hist.length>40)hist.shift()};
function show(){
  const b=$('bd');b.replaceChildren(...board(L).children);if(!L.pieces.length)b.append(el('p',{text:'Tap pieces to add them, or use Suggest pieces for a full outfit.'}));
  [...b.querySelectorAll('img')].forEach((im,i)=>{im.tabIndex=0;im.classList.toggle('sel',i==on);im.onfocus=()=>pickOn(i)});
  $('bSel').hidden=on<0;$('bUndo').disabled=!hist.length;$('bMix').disabled=L.pieces.length<2;const out=L.pieces.map(p=>item(p.id)).filter(i=>i?.state);
  $('bInfo').textContent=L.pieces.length?`${n1(L.pieces.length,'piece')}${out.length?`. ${out.map(i=>i.name).join(' and ')} not ready to wear`:''}. Drag to move, pinch to resize. Pieces can overlap.`:'Outfits lay flat on white, like a stylist’s board.'}
const pickOn=i=>{on=i;[...$('bd').querySelectorAll('img')].forEach((m,j)=>m.classList.toggle('sel',i==j));$('bSel').hidden=i<0};
function strip(){const p=pool(),ts=TYPES.filter(t=>p.some(i=>i.type==t)),v=$('bType').value;opts($('bType'),[['','All pieces'],...ts],ts.includes(v)?v:'');stripRow()}
function stripRow(){const t=$('bType').value,l=pool().filter(i=>!t||i.type==t).sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type));
  $('bStrip').replaceChildren(...l.length?l.map(i=>{const has=L.pieces.some(p=>p.id==i.id);return el('button',{type:'button',class:has?'on':'','aria-label':(has?'Remove ':'Add ')+i.name,title:i.name,onclick:()=>toggle(i.id)},el('span',{class:'ph'},el('img',{src:src(i),alt:''})),el('span',{class:'tick'}))}):[el('p',{class:'q sm',text:$('bSub').value?'No pieces here from '+byId('subs',$('bSub').value).name+'.':'Your closet has no pieces yet.'})])}
$('bType').onchange=stripRow;$('bSub').onchange=strip;
function toggle(id){snap();const x=$('bStrip').scrollLeft;const had=L.pieces.some(p=>p.id==id);L.pieces=L.pieces.filter(p=>p.id!=id);
  if(!L.hand){if(!had)L.pieces.push({id});relay()}else if(!had){const p=place(id,item(id).type,ar(id));L.pieces.push(p);L.pieces[L.pieces.length-1]=settle(L.pieces,L.pieces.length-1,pic)||p;on=-1}else on=-1;
  stripRow();$('bStrip').scrollLeft=x;show()}
// Colors that sit well together: neutrals go with everything, at most one strong color, some contrast
function harmony(l){let s=0;const c=l.map(color),bold=new Set(c.filter(x=>x&&!NEUTRAL.has(x)));s-=Math.max(0,bold.size-1)*3;
  const t=l.find(i=>i.type=='Tops'),b=l.find(i=>i.type=='Bottoms'),o=l.find(i=>i.type=='Outerwear');if(t&&b)s+=color(t)==color(b)?-1.5:1;if(o&&t)s+=color(o)==color(t)?-1.5:.8;if(o&&b&&color(o)==color(b)&&color(o)!='Navy')s-=.6;
  const dark=x=>['Black','Charcoal','Navy','Brown','Burgundy'].includes(x);if(t&&b&&dark(color(t))!=dark(color(b)))s+=.8;if(c.includes('Brown')&&c.includes('Black'))s-=.8;for(const i of l){const h=worn(i.id),n=h.last?between(h.last,today):60;s-=n<3?4:n<8?1.5:n<15?.4:0;s-=h.n*.02}   // rest what was just worn
  const g=l.map(tagsOf),lv=g.flatMap(x=>x.dress.map(d=>GROUPS.dress[1].indexOf(d))),wx=g.map(x=>x.weather).filter(x=>x.length);   // keep to one level of dress, and pieces that suit the same day
  if(lv.length)s-=Math.max(0,Math.max(...lv)-Math.min(...lv)-1)*3;if(wx.length>1&&!GROUPS.weather[1].some(w=>wx.every(x=>x.includes(w))))s-=2;return s}
function compose(p,start,want=''){
  const of=t=>p.filter(i=>i.type==t),R=Math.random,base=start,lv=want?GROUPS.dress[1].indexOf(want):-1;
  const need=t=>!base.some(i=>i.type==t)&&of(t).length,one=t=>of(t)[R()*of(t).length|0];let best=null,top=-1/0;
  for(let n=0;n<260;n++){const l=[...base],dress=l.some(i=>i.type=='Dresses')||(need('Dresses')&&!l.some(i=>i.type=='Tops'||i.type=='Bottoms')&&R()<.4);
    if(dress){if(!l.some(i=>i.type=='Dresses'))l.push(one('Dresses'))}else{if(need('Tops'))l.push(one('Tops'));if(need('Bottoms'))l.push(one('Bottoms'))}
    if(need('Shoes'))l.push(one('Shoes'));if(need('Outerwear')&&R()<.6)l.push(one('Outerwear'));for(const t of['Accessories','Bags','Hats'])if(need(t)&&R()<.45)l.push(one(t));
    let s=harmony(l)+R()*1.6+l.length*.12;if(lv>=0)for(const i of l)s-=Math.abs(GROUPS.dress[1].indexOf(tagsOf(i).dress[0])-lv)*1.6;if(s>top){top=s;best=l}}
  return best}
function suggest(){const auto=L.auto,base=auto?[]:L.pieces.map(q=>item(q.id)),best=compose(pool().filter(i=>!i.state),base);
  if(!best||best.length<2){say('Add a few more types of pieces first, such as a top, bottoms and shoes.');return}
  Promise.all(best.map(load)).then(()=>{snap();L.pieces=best.map(i=>({id:i.id}));L.auto=!base.length||auto;relay();stripRow();show()})}
$('bSug').onclick=suggest;$('bMix').onclick=()=>{snap();relay();show()};$('bUndo').onclick=()=>{const h=hist.pop();if(h){L.pieces=JSON.parse(h);on=-1;stripRow();show()}};
const front=()=>{L.pieces.push(L.pieces.splice(on,1)[0]);on=L.pieces.length-1};   // the piece being moved lies on top
const tweak=f=>()=>{if(on<0)return;snap();f(L.pieces[on]);L.auto=false;L.hand=true;show()};
$('bBack').onclick=()=>{if(on<0)return;snap();L.pieces.unshift(L.pieces.splice(on,1)[0]);on=0;L.auto=false;L.hand=true;show()};
$('bLess').onclick=tweak(p=>p.w=Math.max(6,p.w*.9));$('bMore').onclick=tweak(p=>p.w=Math.min(80,p.w*1.1));
$('bOut').onclick=()=>{if(on<0)return;snap();L.pieces.splice(on,1);on=-1;L.auto=false;L.hand=true;stripRow();show()};
$('bSwap').onclick=async()=>{if(on<0)return;const p=L.pieces[on],it=item(p.id),l=pool().filter(i=>i.type==it.type&&(i.id==it.id||!L.pieces.some(q=>q.id==i.id)));if(l.length<2){say('No other '+it.type.toLowerCase()+' here to swap in.');return}
  const to=l[(l.findIndex(i=>i.id==it.id)+1)%l.length],h=p.w/ar(p.id);await load(to);snap();const k=Math.sqrt(p.w*h*ar(to.id));L.pieces[on]={...p,id:to.id,w:Math.min(k,60)};L.auto=false;L.hand=true;stripRow();show()};
{const b=$('bd'),pt=new Map;let g=null;
  const px=e=>{const r=b.getBoundingClientRect();return[(e.clientX-r.left)/r.width*BW,(e.clientY-r.top)/r.height*BH]};
  const base=()=>{const v=[...pt.values()],p=L.pieces[on];g={p:{...p},c:[v.reduce((s,q)=>s+q[0],0)/v.length,v.reduce((s,q)=>s+q[1],0)/v.length],d:v[1]&&Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]),moved:g?.moved}};
  b.onpointerdown=e=>{if(!pt.size){const i=pieceAt(L.pieces,pic,...px(e));if(i<0){pickOn(-1);return}pickOn(i);g=null}if(on<0)return;e.preventDefault();b.setPointerCapture(e.pointerId);pt.set(e.pointerId,px(e));base()};
  b.onpointermove=e=>{if(!pt.has(e.pointerId)||!g)return;pt.set(e.pointerId,px(e));const v=[...pt.values()],c=[v.reduce((s,q)=>s+q[0],0)/v.length,v.reduce((s,q)=>s+q[1],0)/v.length];
    if(!g.moved&&v.length==1&&Math.hypot(c[0]-g.c[0],c[1]-g.c[1])<1)return;if(!g.moved){snap();front();show();g.moved=true}
    const p=L.pieces[on];p.x=Math.min(BW,Math.max(0,g.p.x+c[0]-g.c[0]));p.y=Math.min(BH,Math.max(0,g.p.y+c[1]-g.c[1]));if(v[1]){p.w=Math.min(80,Math.max(6,g.p.w*Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])/(g.d||1)))}
    b.querySelectorAll('img')[on].style.cssText=pos(p)};
  b.onpointerup=b.onpointercancel=e=>{if(!pt.delete(e.pointerId))return;if(pt.size){base();return}if(g?.moved){L.auto=false;L.hand=true;show()}g=null};
  b.onkeydown=e=>{const d={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];if(!d||on<0)return;e.preventDefault();const i=on;snap();const p=L.pieces[i];p.x=Math.min(BW,Math.max(0,p.x+d[0]));p.y=Math.min(BH,Math.max(0,p.y+d[1]));L.auto=false;L.hand=true;show();b.querySelectorAll('img')[i].focus()}}
const readLook=()=>({name:$('lName').value.trim(),occasion:$('lOcc').value.trim(),note:$('lNote').value.trim(),pieces:L.pieces.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),w:+p.w.toFixed(2),r:+p.r.toFixed(1)}))});
$('lSave').onclick=async()=>{const d=readLook();if(!d.pieces.length)return err('lErr','Add at least one piece to the board.');d.name||=d.occasion||`Outfit ${S.looks.length+1}`;d.added=L.added||Date.now();$('lSave').disabled=true;
  try{const id=L.id||newId(),k=$('lPlan').value;await put('looks',id,{...d,...(L.sample&&{sample:true})});if(planWas&&planWas!=k)await setDay(planWas,{plan:''});if(k&&k>=today&&k!=planWas){await setDay(k,{plan:id});say('Planned for '+(k==today?'today':nice(k))+'.')}$('dLook').close()}catch(x){err('lErr',saveFail(x))}finally{$('lSave').disabled=false}};
$('lDup').onclick=()=>{const d=readLook();editLook(null,{draft:{...d,name:d.name+' copy'}});say('This is a copy. Save it to keep both.')};
$('lDel').onclick=async()=>{if(!sure($('lDel'),'Tap again to delete'))return;try{for(const x of S.days.filter(x=>x.plan==L.id||(x.looks||[]).includes(L.id)))await setDay(x.id,{plan:x.plan==L.id?'':x.plan,looks:(x.looks||[]).filter(i=>i!=L.id)});await drop('looks',L.id);$('dLook').close()}catch(x){err('lErr',saveFail(x))}};
const fname=t=>t.replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim()||'Outfit';
async function save(filename,blob,e){if(!dl){err(e,'Files cannot be saved from this view.');return false}try{await dl.save({filename,data:blob});return true}catch(x){if(!/cancel|declin|abort/i.test((x?.code||'')+(x?.message||'')))err(e,'The file did not save. Try again.');return false}}
$('lImg').onclick=async()=>{err('lErr');if(!L.pieces.length)return err('lErr','Add at least one piece to the board.');save(fname($('lName').value||'Outfit')+'.jpg',await boardImage(L,pic),'lErr')};
$('lWore').onclick=()=>{const l=byId('looks',L.id),ids=l.pieces.map(p=>p.id),w=(dayOf(today).looks||[]).includes(l.id);run(w?unwear(ids):wear(ids,today,l.id),w?'Taken off today.':'Marked as worn today.').then(()=>$('dLook').close())};
$('dLook').onclose=()=>{L=null};

