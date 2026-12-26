import{loadModels,cutout,trimmed,mainColor,canvas,ctx,COLORS}from'./vision.js';
import{web,fromLink,colorOf}from'./link.js';
import{pieceAt,W as BW,H as BH}from'./board.js';
import{canLook,lookup}from'./price.js';
import{keyOf,shift,between,nice,ago,history}from'./days.js';
import{TYPES,isBag,TONES,STONES,STYLES,OCCASIONS,MADE,WITH,SHOTS,CARE,kindOf,toneOf,madeOf,stonesOf,styleOf,toneSeen,goes}from'./kinds.js';
import{clearGaps,clearAt}from'./clear.js';
import{shareCard,setImage,report,money}from'./paper.js';

const $=i=>document.getElementById(i);
const PLACES=[['box','Jewelry box'],['safe','Safe'],['bags','Bag shelf'],['travel','Travel case']];
const STATES=[['','At home'],['lent','Lent out'],['repair','Out for repair'],['selling','Selling']],AWAY=['lent','repair'];
const S={items:[],sets:[],days:[],trips:[],settings:[]};let db=null,assets=null,dl=null,tab='today',ready=false,filling=false,sel=null,msgT;
const F={q:'',group:'',sort:'new',tags:{type:[],metal:[],stone:[],style:[],color:[],occasion:[],place:[],state:[],todo:[]}};
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p))if(v!=null&&v!==false){if(a=='class')e.className=v;else if(a=='text')e.textContent=v;else if(a.startsWith('on'))e[a]=v;else if(a=='style')e.style.cssText=v;else e.setAttribute(a,v===true?'':v)}e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const say=t=>{$('msg').textContent=t;$('msg').hidden=false;clearTimeout(msgT);msgT=setTimeout(()=>$('msg').hidden=true,5000)};
const opts=(s,l,v)=>{s.replaceChildren(...l.map(o=>Array.isArray(o)?new Option(o[1],o[0]):new Option(o)));if(v!=null)s.value=v};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),n1=(n,w)=>`${n} ${n==1?w:w+'s'}`;
const num=t=>{t=t.replace(/[$,\s]/g,'');if(!t)return null;const n=Number(t);return n>=0&&n<1e8?n:NaN};
const byId=(c,id)=>S[c].find(x=>x.id==id),item=id=>byId('items',id),err=(i,t)=>{$(i).textContent=t||'';$(i).hidden=!t};
const day=k=>nice(k,{month:'short',day:'numeric',year:'numeric'}),soon=k=>nice(k,{month:'short',day:'numeric'});
const flip=(l,v)=>l.includes(v)?l.filter(x=>x!=v):[...l,v],times=n=>n==1?'once':n==2?'twice':n+' times';
const sure=(b,t)=>{if(b.dataset.sure)return true;b.dataset.sure=1;b.dataset.was=b.textContent;b.textContent=t;return false},unsure=b=>{if(b.dataset.sure){b.textContent=b.dataset.was;delete b.dataset.sure}};
const keep=(k,v)=>{try{if(v===undefined)return localStorage['myCollection.'+k]||'';localStorage['myCollection.'+k]=v}catch{return''}};

/* ---------- storage ---------- */
const put=(c,id,d)=>{d=JSON.parse(JSON.stringify(d));delete d.id;delete d.local;return db.doc(c+'/'+id).set(d)};
const patch=(c,id,d)=>db.doc(c+'/'+id).update(JSON.parse(JSON.stringify(d))),drop=(c,id)=>db.doc(c+'/'+id).delete();
const saveFail=()=>'That did not save. This device may be low on space.';
const run=async(p,ok)=>{try{await p;if(ok)say(ok);return true}catch(e){if(e.message!='cancelled'){console.error(e);say(saveFail())}return false}};
(async()=>{const use=n=>window.claude.use(n);[db,assets,dl]=await Promise.all([use('db'),use('assets'),use('downloads')]);const got=new Set;
  for(const c of Object.keys(S))db.collection(c).onSnapshot(s=>{S[c]=s.docs.map(d=>({...d.data(),id:d.id}));got.add(c);if(got.size==Object.keys(S).length)ready=true;if(c=='items')measure();draw()},
    ()=>{$('load').textContent='Your collection could not be opened. Close the app fully and open it again.'})})();
const setting=(k,f)=>byId('settings',k)?.list||f;

/* ---------- photos. Each piece has a list, the main one first: {id, kind, cut} ---------- */
const url=id=>window.claude.photo(id)||'',main=i=>i.photos?.[0],src=i=>url(main(i)?.id),PIC=new Map;
const pic=id=>PIC.get(main(item(id)||{})?.id)?.img;
function load(i){const p=main(i);if(!p)return Promise.resolve();let o=PIC.get(p.id);if(o)return o.done;o={};PIC.set(p.id,o);const m=new Image;m.src=url(p.id);o.done=m.decode().then(()=>{o.img=m}).catch(()=>{PIC.delete(p.id)});return o.done}
let meT;const measure=()=>Promise.all(S.items.filter(i=>main(i)&&!PIC.has(main(i).id)).map(load)).then(a=>{if(a.length){clearTimeout(meT);meT=setTimeout(draw,30)}});
const ar=id=>{const i=pic(id);return i?i.naturalWidth/i.naturalHeight:1};
const ph=(i,...k)=>el('span',{class:'ph'+(main(i)?.cut?'':' full')},el('img',{src:src(i),alt:'',loading:'lazy'}),...k);

/* ---------- facts about a piece ---------- */
const places=()=>setting('places',PLACES),placeOf=i=>places().find(p=>p[0]==i.place)?.[0]||'',placeName=i=>places().find(p=>p[0]==i.place)?.[1]||'No place yet';
const groups=()=>setting('groups',[]),inGroup=(i,g)=>g=='jewelry'?!isBag(i.type):g=='bags'?isBag(i.type):(i.groups||[]).includes(g);
const stateName=i=>STATES.find(s=>s[0]==(i.state||''))?.[1]||STATES[0][1],hide=()=>keep('hide')=='1',worth=i=>i.value??i.price??null,usd=n=>n>=10?'$'+Math.round(n).toLocaleString('en-US'):money(+n.toFixed(2));
const tripOf=i=>S.trips.find(t=>!t.done&&(t.out||[]).includes(i.id)&&!(t.home||[]).includes(i.id));
const flagOf=i=>i.state=='lent'?'With '+(i.who||'someone'):i.state=='repair'?'At '+(i.who||'repair'):i.state=='selling'?'Selling':tripOf(i)?'On '+tripOf(i).name:'';
const ready4=i=>!i.state&&!tripOf(i),gone=i=>AWAY.includes(i.state);
let HIST=new Map,today=keyOf();
const worn=id=>HIST.get(id)||{n:0,last:'',on:[]},dayOf=k=>byId('days',k)||{id:k,worn:[]},isWorn=(id,k=today)=>(dayOf(k).worn||[]).includes(id);
const wearLine=i=>{const h=worn(i.id);return h.n?`Worn ${times(h.n)}, ${h.n>1?'last ':''}${ago(h.last,today)}`:'Not worn yet'};
const setDay=(k,w)=>w.length?put('days',k,{...dayOf(k),worn:w}):byId('days',k)?drop('days',k):null;
const wear=(ids,k=today)=>setDay(k,[...new Set([...(dayOf(k).worn||[]),...ids.filter(item)])]),unwear=(ids,k=today)=>setDay(k,(dayOf(k).worn||[]).filter(i=>!ids.includes(i)));
const PAPERS=['Receipt','Box and papers'],todo=i=>[worth(i)==null&&'No value yet',!(i.photos||[]).some(p=>PAPERS.includes(p.kind))&&'No receipt photo',(i.photos||[]).length<2&&'Only one photo',!i.serial&&(isBag(i.type)||i.type=='Watches')&&'No serial number'].filter(Boolean);
const words=i=>[i.name,i.brand,i.type,i.tone,i.made,i.style,i.color,i.serial,i.size,i.from,i.who,i.notes,placeName(i),stateName(i),...(i.stones||[]),...(i.occasions||[]),...groups().filter(g=>(i.groups||[]).includes(g[0])).map(g=>g[1])].join(' ').toLowerCase();

/* ---------- filters ---------- */
const more=i=>({type:[i.type],metal:i.tone?[i.tone]:[],stone:i.stones||[],style:i.style?[i.style]:[],color:i.color?[i.color]:[],occasion:i.occasions||[],place:[placeName(i)],state:[stateName(i)],todo:todo(i)});
const ALL=()=>({type:['Type',TYPES],metal:['Metal or hardware',TONES],stone:['Stones',STONES],style:['Bag style',STYLES],color:['Bag color',Object.keys(COLORS)],occasion:['Occasion',OCCASIONS],place:['Place',[...places().map(p=>p[1]),'No place yet']],state:['Right now',STATES.map(s=>s[1])],todo:['Still to add',['No value yet','No receipt photo','Only one photo','No serial number']]});
const picked=()=>Object.values(F.tags).flat(),clearTags=()=>{for(const g in F.tags)F.tags[g]=[]},tagged=i=>{const t=more(i);return Object.entries(F.tags).every(([g,w])=>!w.length||w.some(x=>t[g].includes(x)))};
const here=()=>F.group?S.items.filter(i=>inGroup(i,F.group)):S.items;
const chips=(box,vals,on,tap)=>{const paint=()=>box.replaceChildren(...vals.map(v=>{const[id,t]=Array.isArray(v)?v:[v,v];return el('button',{type:'button','aria-pressed':String(on(id)),text:t,onclick:e=>{const at=[...box.children].indexOf(e.currentTarget);tap(id);paint();box.children[at]?.focus()}})}));paint()};
function filterBy(){const paint=()=>{const box=$('tBox');box.replaceChildren(...Object.entries(ALL()).map(([g,[name,vals]])=>{const l=vals.map(v=>[v,here().filter(i=>more(i)[g].includes(v)).length]).filter(([v,n])=>n||F.tags[g].includes(v));return l.length>(g=='todo'?0:1)||l.some(x=>F.tags[g].includes(x[0]))?el('div',{role:'group','aria-label':name},el('p',{class:'q sm',style:'margin-bottom:6px',text:name}),el('div',{class:'chips'},l.map(([v,n])=>el('button',{type:'button','aria-pressed':String(F.tags[g].includes(v)),onclick:()=>{F.tags[g]=flip(F.tags[g],v);draw();paint()}},v,' ',el('span',{text:n}))))):null}).filter(Boolean));
    const c=sift(here()).length;$('tGo').textContent=c?`Show ${n1(c,'piece')}`:'No pieces match';$('tClear').disabled=!picked().length};
  $('tNo').hidden=true;$('tClear').onclick=()=>{clearTags();draw();paint()};$('tGo').onclick=()=>$('dTags').close();paint();$('dTags').showModal();$('dTags').scrollTop=0}
const sift=l=>{const q=F.q.toLowerCase();return l.filter(i=>tagged(i)&&(!q||q.split(/\s+/).every(w=>words(i).includes(w)))).sort({new:(a,b)=>b.added-a.added,old:(a,b)=>worn(a.id).last<worn(b.id).last?-1:worn(a.id).last>worn(b.id).last?1:a.added-b.added,most:(a,b)=>worn(b.id).n-worn(a.id).n,worth:(a,b)=>(worth(b)??-1)-(worth(a)??-1),az:(a,b)=>a.name.localeCompare(b.name)}[F.sort])};
const showOnly=(g,v)=>{clearTags();F.tags[g]=[v];Object.assign(F,{q:'',group:''});go('pieces')};

/* ---------- tiles and rows ---------- */
function tile(i){const on=sel?.has(i.id),fl=flagOf(i),n=(i.photos||[]).length;
  return el('div',{class:'tile'+(on?' on':'')+(fl?' away':'')},el('button',{'aria-label':(sel?'Select ':'Open ')+i.name,'aria-pressed':sel?String(!!on):null,onclick:()=>{if(sel){on?sel.delete(i.id):sel.add(i.id);draw()}else see(i.id)}},ph(i,n>1&&!sel?el('span',{class:'many','aria-label':n+' photos',text:n}):null,fl?el('span',{class:'flag',text:fl}):null)),
    sel&&el('span',{class:'tick'}),el('div',{class:'cap'},el('b',{text:i.name}),i.brand?el('span',{class:'sm',text:i.brand}):null,F.sort=='worth'&&worth(i)!=null&&!hide()?el('span',{class:'sm',text:usd(worth(i))}):F.sort=='old'||F.sort=='most'?el('span',{class:'sm',text:wearLine(i)}):null))}
const lane=l=>el('div',{class:'side'},l.map(tile)),secHead=(t,l)=>el('h2',{},t,el('span',{text:l.length}));
let view=keep('view')=='side'?'side':'grid',by=['place','brand','metal'].includes(keep('by'))?keep('by'):'type';
const typed=l=>F.sort=='new'?[...l].sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type)):l;
const split=l=>(by=='type'?TYPES.map(t=>[t,l.filter(i=>i.type==t)]):by=='place'?[...places(),['','No place yet']].map(([id,n])=>[n,typed(l.filter(i=>placeOf(i)==id))]):by=='metal'?[...TONES,''].map(t=>[t||'No metal set',typed(l.filter(i=>(i.tone||'')==t))]):[...new Set(l.map(i=>i.brand||''))].sort((a,b)=>!a-!b||a.localeCompare(b)).map(b=>[b||'No brand',typed(l.filter(i=>(i.brand||'')==b))])).filter(g=>g[1].length);
const pickSel=(label,list,val,go)=>{const s=el('select',{'aria-label':label,onchange:e=>go(e.target.value)});opts(s,list,val);return s};

/* ---------- welcome ---------- */
const welcome=()=>el('div',{class:'empty'},el('h1',{text:'Start with one piece'}),el('p',{text:'Lay it on something plain, near a window. Take as many photos as you like: front, back, clasp, inside, receipt. They stay on your phone.'}),el('button',{class:'go',text:'Add my first piece',onclick:()=>pickFile()}),el('p',{class:'sm',text:'Want to look around first? The sample has 12 pieces with made-up dates and history. You can remove it in one tap.'}),el('button',{text:'Try the sample collection',onclick:e=>{e.target.disabled=true;e.target.textContent='Filling it up…';run(sample(),'Sample added. Remove it any time in Settings.')}}));
async function sample(){filling=true;try{const c=await window.claude.sample();
    if(!byId('settings','groups'))await put('settings','groups',{list:c.groups});else await put('settings','groups',{list:[...groups(),...c.groups.filter(g=>!groups().some(x=>x[0]==g[0]))]});
    for(const[id,d]of c.items){const{due,done,...x}=d;await put('items',id,{...x,sample:true,...(due&&{due:shift(today,due)}),log:(d.log||[]).map(l=>({...l,d:shift(today,-l.back),back:undefined})),...(d.next&&{next:shift(today,d.next)})})}
    for(const[id,d]of c.sets)await put('sets',id,{...d,sample:true});for(const[id,d]of c.trips)await put('trips',id,{...d,from:shift(today,d.from),to:shift(today,d.to),sample:true});
    for(const[back,ids]of c.wears){const k=shift(today,-back);if(!byId('days',k))await put('days',k,{worn:ids})}}finally{filling=false;draw()}}
async function unsample(){filling=true;try{const ids=new Set(S.items.filter(i=>i.sample).map(i=>i.id)),left=l=>(l||[]).filter(x=>!ids.has(x));
    for(const s of[...S.sets]){const p=s.pieces.filter(q=>!ids.has(q.id));if(s.sample||!p.length)await drop('sets',s.id);else if(p.length<s.pieces.length)await patch('sets',s.id,{pieces:p})}
    for(const t of[...S.trips])if(t.sample&&!left(t.pieces).length)await drop('trips',t.id);else await patch('trips',t.id,{pieces:left(t.pieces),out:left(t.out),home:left(t.home),sample:false});
    for(const d of[...S.days])if(d.worn.some(i=>ids.has(i)))await setDay(d.id,left(d.worn));
    for(const i of S.items.filter(i=>i.sample))await erase(i);
    await put('settings','groups',{list:groups().filter(g=>!g[0].startsWith('s-')||S.items.some(i=>!i.sample&&(i.groups||[]).includes(g[0])))})}finally{filling=false;draw()}}
const erase=async i=>{await drop('items',i.id);for(const p of i.photos||[])await assets.delete(p.id).catch(()=>{})};

/* ---------- a flat layout: jewelry above, bags below. Nothing overlaps or tilts ---------- */
const SIZE={Rings:.6,Earrings:.66,Necklaces:1,Bracelets:.86,Watches:.9,Brooches:.6,Bags:1,Wallets:.75};
function flat(ids){const l=ids.map(item).filter(Boolean),b=l.filter(i=>isBag(i.type)),j=l.filter(i=>!isBag(i.type)).sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type)),out=[];
  const lay=(l,y0,y1)=>{if(!l.length)return;const cols=l.length<=3?l.length:Math.ceil(l.length/(l.length>6?3:2)),rows=Math.ceil(l.length/cols),ch=(y1-y0)/rows;l.forEach((i,k)=>{const r=k/cols|0,inRow=Math.min(cols,l.length-r*cols),cw=92/inRow,s=SIZE[i.type]||.8,a=ar(i.id),w=Math.min((cw-6)*s,(ch-6)*s*a,l.length==1?74:99);out.push({id:i.id,x:4+cw*(k%cols+.5),y:y0+ch*(r+.5),w,r:0})})};
  const cutAt=b.length&&j.length?(j.length>3?72:58):b.length?4:121;lay(j,4,cutAt);lay(b,j.length?cutAt:4,121);return out}
const pos=q=>`left:${q.x}%;top:${q.y/BH*100}%;width:${q.w}%`,board=l=>el('div',{class:'board'},l.pieces.filter(p=>item(p.id)).map(p=>el('img',{src:src(item(p.id)),alt:item(p.id).name,style:pos(p),draggable:'false'})));

/* ---------- today ---------- */
const T={occ:keep('occ'),tone:keep('tone'),ids:[],none:false};
/* One metal through the whole pick, and whatever has rested the longest */
async function propose(){const was=[...T.ids].sort().join(),rest=i=>{const h=worn(i.id);return h.last?Math.min(60,between(h.last,today)):45},ok=S.items.filter(i=>ready4(i)&&(!T.occ||!(i.occasions||[]).length||i.occasions.includes(T.occ))),one=l=>[...l].map(i=>[rest(i)+Math.random()*50+(T.occ&&(i.occasions||[]).includes(T.occ)?20:0),i]).sort((a,b)=>b[0]-a[0])[0]?.[1];
  let best=[];for(let n=0;n<12;n++){const bags=ok.filter(i=>i.type=='Bags'),bag=one(bags.filter(i=>!T.tone||goes(i.tone,T.tone)))||one(bags),lead=one(ok.filter(i=>!isBag(i.type)&&(!T.tone||i.tone==T.tone||i.tone=='Mixed'))),tone=T.tone||(bag?.tone&&bag.tone!='Mixed'?bag.tone:lead?.tone&&lead.tone!='Mixed'?lead.tone:'');
    const of=t=>one(ok.filter(i=>t.includes(i.type)&&goes(i.tone,tone))),l=[bag,of(['Earrings']),Math.random()<.65&&of(['Necklaces']),Math.random()<.75&&of(Math.random()<.5?['Bracelets']:['Watches','Bracelets']),Math.random()<.6&&of(['Rings'])].filter(Boolean);if(l.length>best.length||l.length==best.length&&best.map(i=>i.id).sort().join()==was)best=l;if(best.length>2&&best.map(i=>i.id).sort().join()!=was&&n>3)break}
  await Promise.all(best.map(load));T.ids=best.map(i=>i.id);T.none=best.length<2;const m=[...new Set(best.map(i=>i.tone).filter(t=>t&&t!='Mixed'))];T.why=m.length==1&&best.length>1?`${m[0]} throughout${best.some(i=>i.type=='Bags'&&i.tone)?', down to the bag’s hardware':''}.`:'';draw()}
const names=ids=>el('ul',{class:'names'},ids.map(i=>el('li',{},el('button',{class:'bare',text:item(i).name,onclick:()=>see(i)}),el('span',{class:'sm q',text:placeName(item(i))}))));
const hero=(l,title,sub,...btn)=>el('div',{class:'hero'},el('div',{class:'mini'},board(l)),el('div',{class:'pad'},el('h2',{text:title}),sub,el('div',{class:'flex'},btn)));
function drawToday(){const p=$('p-today');if(!S.items.length)return p.replaceChildren(welcome());
  const on=(dayOf(today).worn||[]).filter(item),sx=[...p.querySelectorAll('.side')].map(e=>e.scrollLeft);if(T.ids.some(i=>!item(i)||!ready4(item(i))))T.ids=[];if(!on.length&&!T.ids.length&&!T.none)queueMicrotask(propose);
  const ask=(name,key,vals)=>el('div',{class:'chips',role:'group','aria-label':name},vals.map(v=>el('button',{'aria-pressed':String(T[key]==v),text:v,onclick:()=>{T[key]=T[key]==v?'':v;keep(key,T[key]);propose()}})));
  const away=S.items.filter(gone).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1),trips=S.trips.filter(t=>!t.done&&(!t.from||between(today,t.from)<=14)),care=S.items.filter(i=>i.next&&between(today,i.next)<=21).sort((a,b)=>a.next<b.next?-1:1),old=S.items.filter(i=>ready4(i)&&between(worn(i.id).last||keyOf(new Date(i.added)),today)>=90).sort((a,b)=>(worn(a.id).last||'0')<(worn(b.id).last||'0')?-1:1);
  const late=k=>k<today,row=(i,t,bad,...b)=>el('div',{class:'note'},el('span',{},el('b',{style:'font-weight:500',text:i.name}),el('br'),el('span',{class:'sm '+(bad?'err':'q'),text:t})),el('span',{class:'flex push'},...b));
  p.replaceChildren(...[el('div',{class:'head'},el('div',{},el('h1',{text:nice(today,{weekday:'long'})}),el('p',{text:nice(today,{month:'long',day:'numeric'})}))),
    on.length?hero({pieces:flat(on)},'Wearing today',names(on),el('button',{text:'Add or change',onclick:()=>pickWorn(today)}),el('button',{text:'Save as a set',onclick:()=>editSet(null,on)}))
    :el('div',{},el('div',{class:'ask'},ask('Occasion','occ',OCCASIONS),ask('Metal','tone',TONES.slice(0,3))),T.ids.length>1?hero({pieces:flat(T.ids)},'How about these?',el('div',{},T.why?el('p',{class:'q',style:'margin-bottom:6px',text:T.why}):null,names(T.ids)),el('button',{class:'go',text:'Wear these',onclick:()=>run(wear(T.ids),'Marked as worn today.')}),el('button',{text:'Another',onclick:propose}),el('button',{text:'Pick my own',onclick:()=>pickWorn(today)}),el('button',{class:'bare',text:'Save for later',onclick:()=>editSet(null,T.ids)}))
      :el('div',{class:'empty'},el('p',{text:T.none?'Not enough at home matches that. Try another metal or occasion.':'Finding a match…'}),el('button',{text:'Pick my own',onclick:()=>pickWorn(today)}))),
    trips.length?el('div',{class:'sec'},el('h2',{text:'Trips'}),trips.map(t=>el('div',{class:'note'},el('span',{},el('b',{style:'font-weight:500',text:t.name}),el('br'),el('span',{class:'sm q',text:tripLine(t)})),el('button',{class:'push',text:(t.out||[]).length?'Check pieces':'Pack',onclick:()=>editTrip(t)})))):null,
    away.length?el('div',{class:'sec'},el('h2',{},'Not at home',el('span',{text:away.length})),away.map(i=>row(i,`${flagOf(i)}${i.due?late(i.due)?', was due '+soon(i.due):', due '+soon(i.due):''}`,i.due&&late(i.due),el('button',{class:'bare',text:'Open',onclick:()=>see(i.id)}),el('button',{text:'It’s back',onclick:()=>run(patch('items',i.id,{state:'',who:'',due:''}),`${i.name} is back in ${placeName(i)}.`)})))):null,
    care.length?el('div',{class:'sec'},el('h2',{text:'Care you planned'}),care.map(i=>row(i,`${i.nextWhat||'Check'}: ${late(i.next)?'was due ':''}${day(i.next)}`,false,el('button',{class:'bare',text:'Drop it',onclick:()=>run(patch('items',i.id,{next:'',nextWhat:''}))}),el('button',{text:'Done',onclick:()=>logCare(i)})))):null,
    old.length?el('div',{class:'sec'},el('h2',{},'Not worn in a while',el('span',{text:old.length})),el('p',{class:'q',style:'margin:-6px 0 14px',text:'Three months or more.'}),lane(old.slice(0,12))):null].filter(Boolean));
  p.querySelectorAll('.side').forEach((e,i)=>e.scrollLeft=sx[i]||0)}
const pickWorn=k=>choose({title:k==today?'What are you wearing?':'What did you wear?',set:dayOf(k).worn||[],go:n=>n?`Wearing ${n1(n,'piece')}`:'Nothing',zero:true,done:ids=>setDay(k,ids)});

/* ---------- pieces ---------- */
function drawPieces(){const p=$('p-pieces');if(!S.items.length)return p.replaceChildren(el('div',{class:'wrap'},welcome()));
  const own=groups().find(g=>g[0]==F.group);if(F.group&&!own&&!['jewelry','bags'].includes(F.group))F.group='';const all=here(),l=sift(all),val=l.reduce((s,i)=>s+(worth(i)||0),0);
  const BARS='.bar,.side',slid=[...p.querySelectorAll(BARS)].map(b=>b.scrollLeft),focus=document.activeElement?.id=='q'?$('q').selectionStart:null,chip=(id,t)=>el('button',{'aria-pressed':String(F.group==id),onclick:()=>{F.group=id;sel=null;draw()}},t,' ',el('span',{text:id?S.items.filter(i=>inGroup(i,id)).length:S.items.length}));
  const both=S.items.some(i=>isBag(i.type))&&S.items.some(i=>!isBag(i.type));
  p.replaceChildren(el('div',{class:'wrap'},el('div',{class:'bar subs',role:'group','aria-label':'Groups'},chip('','All'),both?[chip('jewelry','Jewelry'),chip('bags','Bags')]:null,groups().map(g=>chip(g[0],g[1])),el('button',{'aria-label':'New group',text:'+ New',onclick:()=>editGroup(null)})),
    el('div',{class:'head'},el('div',{},el('h1',{},own?own[1]:F.group=='bags'?'Bags':F.group=='jewelry'?'Jewelry':['My ',el('em',{text:'collection'})]),el('p',{text:(l.length<all.length?l.length+' of ':'')+n1(all.length,'piece')+(val&&!hide()?', '+usd(val):'')})),
      el('span',{class:'flex push'},own?el('button',{text:'Edit group',onclick:()=>editGroup(own)}):null,sel&&l.length?el('button',{text:'Select all '+l.length,onclick:()=>{l.forEach(i=>sel.add(i.id));draw()}}):null,el('button',{text:sel?'Done selecting':'Select pieces',disabled:!all.length,onclick:()=>{sel=sel?null:new Set;draw()}}))),
    el('div',{class:'find'},el('input',{id:'q',type:'search',placeholder:'Search','aria-label':'Search the collection',value:F.q,oninput:e=>{F.q=e.target.value;draw()}}),el('button',{class:'fb'+(picked().length?' on':''),onclick:filterBy},'Filters',picked().length?' '+picked().length:null)),
    el('div',{class:'bar'},el('span',{class:'seg',role:'group','aria-label':'View'},[['grid','Grid view','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['side','Side scroll view','M4 5h9v14H4zM21 5h-4v14h4']].map(([v,t,d])=>{const b=el('button',{'aria-label':t,title:t,'aria-pressed':String(view==v),onclick:()=>{view=v;keep('view',v);draw()}});b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return b})),
      pickSel('Group by',[['type','By type'],['place','By place'],['metal','By metal'],['brand','By brand']],by,v=>{by=v;keep('by',v);draw()}),pickSel('Sort',[['new','Newest first'],['old','Longest since worn'],['most','Most worn'],...(hide()?[]:[['worth','Highest value']]),['az','Name, A to Z']],F.sort,v=>{F.sort=v;draw()}),by=='place'?el('button',{text:'Edit places',onclick:editPlaces}):null),
    picked().length?el('div',{class:'chips',style:'margin:2px 0 10px'},Object.entries(F.tags).flatMap(([g,w])=>w.map(v=>el('button',{'aria-label':'Remove filter '+v,onclick:()=>{F.tags[g]=flip(w,v);draw()}},v+' ×'))),picked().length>1?el('button',{class:'bare',text:'Clear all',onclick:()=>{clearTags();draw()}}):null):null),
    !all.length?el('div',{class:'wrap'},el('div',{class:'empty'},el('h2',{text:'Nothing in here yet'}),own?el('button',{class:'go',text:'Choose pieces',onclick:()=>fillGroup(own[0],own[1])}):null)):l.length?el('div',{class:'wrap'+(view=='grid'&&by!='place'?' flow':'')},split(l).map(([t,k])=>el('div',{class:'sec '+(view=='side'?'lane':''),style:'--n:'+Math.min(k.length,6)},secHead(t,k),view=='side'?lane(k):el('div',{class:'tiles'},k.map(tile))))):el('div',{class:'wrap'},el('p',{class:'q',style:'padding:40px 0',text:'No pieces match. Clear the search or filters to see everything.'})));
  const was=view+by+F.group+l.length;if(p.dataset.was==was)p.querySelectorAll(BARS).forEach((b,i)=>b.scrollLeft=slid[i]||0);p.dataset.was=was;if(focus!=null){$('q').focus();$('q').setSelectionRange(focus,focus)}}

/* groups: named filters. A piece can be in several, and is never copied */
let gE=null;function editGroup(g){gE=g;err('sErr');unsure($('sDel'));$('sT').textContent=g?'Edit group':'New group';$('sName').value=g?.[1]||'';$('sDel').hidden=!g;$('sGo').textContent='Choose pieces';$('dGroup').showModal()}
const fillGroup=(id,name)=>choose({title:name,set:S.items.filter(i=>(i.groups||[]).includes(id)).map(i=>i.id),zero:true,go:n=>n?`Keep ${n1(n,'piece')}`:'Leave it empty',done:async ids=>{for(const i of S.items){const has=(i.groups||[]).includes(id);if(has!=ids.includes(i.id))await patch('items',i.id,{groups:flip(i.groups||[],id)})}F.group=id;tab='pieces';draw()}});
let gAfter=null;$('sForm').onsubmit=async e=>{e.preventDefault();const name=$('sName').value.trim();if(!name||['all','jewelry','bags'].includes(name.toLowerCase())||groups().some(g=>g[0]!=gE?.[0]&&g[1].toLowerCase()==name.toLowerCase()))return err('sErr',name?'There is already a group with that name.':'Give it a name.');
  const id=gE?.[0]||newId();if(await run(put('settings','groups',{list:gE?groups().map(g=>g[0]==id?[id,name]:g):[...groups(),[id,name]]}))){$('dGroup').close();const a=gAfter;gAfter=null;a?a(id,name):fillGroup(id,name)}};
$('sDel').onclick=async()=>{if(!sure($('sDel'),'The pieces are kept. Tap again to delete'))return;const id=gE[0];for(const i of S.items)if((i.groups||[]).includes(id))await patch('items',i.id,{groups:i.groups.filter(g=>g!=id)});await run(put('settings','groups',{list:groups().filter(g=>g[0]!=id)}));$('dGroup').close();F.group='';draw()};
let pl=[];function editPlaces(){pl=places().map(p=>[...p]);err('gErr');placeRows();$('dPlace').showModal()}
function placeRows(){$('gBox').replaceChildren(...pl.map((p,i)=>el('div',{class:'row'},el('input',{'aria-label':'Place '+(i+1),value:p[1],maxlength:30,placeholder:'Bank box',oninput:e=>p[1]=e.target.value}),el('span',{class:'sm q',text:S.items.filter(x=>x.place==p[0]).length||''}),el('button',{type:'button',class:'bare','aria-label':'Remove '+(p[1]||'this place'),text:'Remove',onclick:()=>{pl.splice(i,1);placeRows()}}))))}
$('gAdd').onclick=()=>{pl.push([newId(),'']);placeRows();$('gBox').lastElementChild.querySelector('input').focus()};
$('gForm').onsubmit=async e=>{e.preventDefault();const l=pl.map(([i,n])=>[i,n.trim()]).filter(p=>p[1]);if(new Set(l.map(p=>p[1].toLowerCase())).size<l.length)return err('gErr','Two places have the same name.');if(await run(put('settings','places',{list:l})))$('dPlace').close()};

/* ---------- one piece ---------- */
let eId='',eAt=0;
function see(id,at=0){eId=id;eAt=at;drawSee(true);if(!$('dSee').open)$('dSee').showModal();$('dSee').scrollTop=0;const g=$('see').querySelector('.gal');g.scrollLeft=at*g.clientWidth}
function drawSee(fresh){const i=item(eId);if(!i)return $('dSee').close();const P=i.photos||[],top=$('dSee').scrollTop,h=worn(i.id),now=isWorn(i.id),V=!hide(),inSets=S.sets.filter(s=>s.pieces.some(p=>p.id==i.id)),trip=tripOf(i);eAt=Math.min(eAt,Math.max(0,P.length-1));
  const cap=el('span',{class:'sm q'}),thumbs=el('div',{class:'thumbs',hidden:P.length<2||null}),mark=()=>{cap.textContent=P.length?`${P[eAt]?.kind||'Photo'}${P.length>1?`, ${eAt+1} of ${P.length}`:''}`:'';[...thumbs.children].forEach((b,k)=>b.setAttribute('aria-current',k==eAt));thumbs.children[eAt]?.scrollIntoView?.({block:'nearest',inline:'nearest'})};
  const gal=el('div',{class:'gal',tabindex:'0','aria-label':'Photos',onscroll:()=>{const k=Math.round(gal.scrollLeft/gal.clientWidth);if(k!=eAt&&P[k]){eAt=k;mark()}}},P.map((p,k)=>el('button',{type:'button',class:p.cut?'cut':'','aria-label':`${p.kind||'Photo'}, open full screen`,onclick:()=>zoom(p)},el('img',{src:url(p.id),alt:`${i.name}: ${p.kind||'photo'}`}))));
  thumbs.append(...P.map((p,k)=>el('button',{type:'button',class:p.cut?'cut':'','aria-label':p.kind||'Photo '+(k+1),onclick:()=>gal.scrollTo({left:k*gal.clientWidth,behavior:'smooth'})},el('img',{src:url(p.id),alt:''}))));
  const facts=[['Metal',[i.made,i.tone&&!(i.made||'').toLowerCase().includes(i.tone.toLowerCase())&&(isBag(i.type)?'':i.tone)].filter(Boolean).join(', '),!isBag(i.type)],['Material',i.made,isBag(i.type)],['Hardware',i.tone,isBag(i.type)],['Stones',(i.stones||[]).join(', '),1],['Style',[i.style,i.color].filter(Boolean).join(', '),isBag(i.type)],['Size',i.size,1],['Where',flagOf(i)?`${flagOf(i)}${i.due?', due '+soon(i.due):''}`:placeName(i),1],['Occasions',(i.occasions||[]).join(', '),1],['Groups',groups().filter(g=>(i.groups||[]).includes(g[0])).map(g=>g[1]).join(', '),1],['Paid',i.price!=null&&money(i.price),V],['Worth now',i.value!=null&&money(i.value)+(i.valued?', '+day(i.valued):''),V],['Bought',[i.bought&&day(i.bought),i.from].filter(Boolean).join(', '),1],['Serial or date code',i.serial,1],['Came with',(i.with||[]).join(', '),1],['In sets',inSets.map(s=>s.name).join(', '),1],['Story and notes',i.notes,1]].filter(f=>f[1]&&f[2]);
  const missing=todo(i);
  $('see').replaceChildren(gal,thumbs,el('div',{class:'shotline'},cap,el('span',{class:'flex'},el('button',{type:'button',class:'bare',text:'Add photos',onclick:()=>pickFile(i.id)}),P.length?el('button',{type:'button',class:'bare',text:'Edit photos',onclick:shots}):null)),
    el('div',{class:'pad'},el('div',{},el('h2',{id:'eT',text:i.name}),el('p',{class:'q',text:[i.brand,i.type].filter(Boolean).join(', ')})),
      el('div',{class:'worn'},el('p',{},wearLine(i)+(V&&h.n&&i.price?`. ${usd(i.price/h.n)} a wear`:'')+'.'),el('div',{class:'flex'},el('button',{type:'button',class:now?'':'go',text:now?'Worn today. Undo':'Wore it today',onclick:()=>run(now?unwear([i.id]):wear([i.id]))}),el('label',{},'Another day',el('input',{type:'date',max:today,onchange:e=>{const k=e.target.value;if(k&&k<=today)run(wear([i.id],k),'Added '+soon(k)+'.')}})))),
      facts.length?el('dl',{class:'know'},facts.flatMap(([t,v])=>[el('dt',{text:t}),el('dd',{text:v})])):null,
      missing.length?el('p',{class:'q sm',text:'For your records, still to add: '+missing.map(m=>({'No value yet':'a value','No receipt photo':'a receipt photo','Only one photo':'more photos','No serial number':'a serial number'})[m]).join(', ')+'.'}):null,
      el('div',{},el('h3',{style:'margin-bottom:8px',text:'Care history'}),(i.log||[]).length?el('ul',{class:'log'},[...i.log].sort((a,b)=>a.d<b.d?1:-1).map(l=>el('li',{},el('span',{},l.what,el('br'),el('span',{class:'sm q',text:[day(l.d),l.by,V&&l.cost!=null?money(l.cost):''].filter(Boolean).join(', ')})),el('button',{type:'button',class:'bare','aria-label':`Remove ${l.what}, ${day(l.d)}`,text:'Remove',onclick:e=>{if(sure(e.target,'Remove?'))run(patch('items',i.id,{log:i.log.filter(x=>x!=l)}))}})))):null,i.next?el('p',{class:'q sm',style:'margin:4px 0 8px',text:`Next: ${i.nextWhat||'check'}, ${day(i.next)}`}):null,el('button',{type:'button',text:'Add to care history',onclick:()=>logCare(i)})),
      el('div',{class:'flex'},el('button',{type:'button',text:'Share picture',onclick:()=>shareOne(i)}),i.link?el('a',{class:'btn',href:i.link,target:'_blank',rel:'noopener',text:'Store page'}):null),
      el('div',{class:'foot'},el('button',{type:'button',text:'Close',onclick:()=>$('dSee').close()}),el('button',{type:'button',class:'go',text:'Edit',onclick:()=>form(i)}))));
  gal.scrollLeft=eAt*gal.clientWidth;mark();if(!fresh)$('dSee').scrollTop=top}
function zoom(p){$('zImg').src=url(p.id);$('zSay').textContent=p.kind||'';$('zBox').classList.remove('in');$('dZoom').showModal()}
$('zImg').onclick=e=>{const b=$('zBox'),r=$('zImg').getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;b.classList.toggle('in');if(b.classList.contains('in')){b.scrollLeft=x*b.scrollWidth-b.clientWidth/2;b.scrollTop=y*b.scrollHeight-b.clientHeight/2}};
const file=(name,data)=>dl.save({filename:name.replace(/[^\p{L}\p{N} ._-]+/gu,'').trim(),data});
const PRIVATE=['Receipt','Box and papers','Serial or date code'];
const shareOne=i=>run((async()=>{const l=(i.photos||[]).filter(p=>!PRIVATE.includes(p.kind)).slice(0,4).map(p=>({...p,url:url(p.id)}));await file(i.name+'.jpg',await shareCard(i,l))})());

/* the photos of a piece: what each one shows, which comes first */
function shots(){drawShots();$('dShots').showModal();$('dShots').scrollTop=0}
function drawShots(){const i=item(eId);if(!i)return;const P=i.photos||[],save=l=>patch('items',i.id,{photos:l});
  $('hBox').replaceChildren(...P.map((p,k)=>el('li',{},el('img',{class:p.cut?'cut':'',src:url(p.id),alt:''}),el('div',{},pickSel(`What photo ${k+1} shows`,SHOTS,p.kind||'Other',v=>run(save(P.map((q,j)=>j==k?{...q,kind:v}:q)))),
    el('div',{class:'flex'},k?el('button',{type:'button',class:'bare',text:'Make it the main photo',onclick:()=>run(save([p,...P.filter(q=>q!=p)]))}):null,el('button',{type:'button',class:'bare',text:p.cut?'Touch up':'Remove background',onclick:()=>recut(i,p)}),P.length>1?el('button',{type:'button',class:'bare del',text:'Delete',onclick:async e=>{if(sure(e.target,'Tap again to delete')&&await run(save(P.filter(q=>q!=p))))assets.delete(p.id).catch(()=>{})}}):null)))))}
$('hAdd').onclick=()=>pickFile(eId);

/* care history. Reminders exist only when someone asks for one here */
let oI=null;function logCare(i){oI=i;err('oErr');opts($('oWhat'),CARE[isBag(i.type)?'bag':'jewel'],CARE.jewel.includes(i.nextWhat)||CARE.bag.includes(i.nextWhat)?i.nextWhat:null);$('oDay').value=$('oDay').max=today;$('oCost').value=$('oBy').value=$('oNext').value='';$('oNext').min=today;costL();$('dLog').showModal()}
const costL=()=>$('oCostL').textContent=$('oWhat').value=='Appraised'?'Appraised at ($)':'Cost ($)';$('oWhat').onchange=costL;
$('oForm').onsubmit=async e=>{e.preventDefault();const c=num($('oCost').value),d=$('oDay').value||today,what=$('oWhat').value,app=what=='Appraised';if(Number.isNaN(c))return err('oErr','Enter the amount as a number, such as 45.');
  if(await run(patch('items',oI.id,{log:[...(item(oI.id).log||[]),{d,what:app&&c!=null?`Appraised at ${money(c)}`:what,by:$('oBy').value.trim(),...(c!=null&&!app&&{cost:c})}],next:$('oNext').value,nextWhat:$('oNext').value?what:'',...(app&&c!=null&&{value:c,valued:d})}),'Added.'))$('dLog').close()};

/* ---------- photos coming in ---------- */
let into='',queue=[];const pickFile=(id='')=>{into=id;$('file').value='';$('file').click()};$('add').onclick=()=>pickFile();
const isPic=f=>f.type.startsWith('image/')||/\.(heic|jpe?g|png|webp)$/i.test(f.name);
async function open_(f){const u=URL.createObjectURL(f),i=new Image;i.src=u;try{await i.decode()}catch{throw Error('photo')}finally{setTimeout(()=>URL.revokeObjectURL(u),2000)}const k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=canvas(i.naturalWidth*k,i.naturalHeight*k),x=ctx(c);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c}
const blob=(c,t,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('photo')),t,q)),storeFull=async c=>(await assets.upload(await blob(c,'image/jpeg',.84))).id,storeCut=async c=>(await assets.upload(await blob(c,'image/webp',.9))).id;
async function openAll(l){const out=[];for(const f of l)try{out.push(await open_(f))}catch{}if(out.length<l.length)say(out.length?`${n1(l.length-out.length,'photo')} could not be opened.`:'That photo format could not be opened. Try a JPEG or PNG.');return out}
async function take(l){l=[...l].filter(isPic);if(!l.length)return;
  if(into){const id=into;into='';say(l.length>1?`Adding ${l.length} photos…`:'Adding the photo…');const cs=await openAll(l),add=[];if(!cs.length)return;if(await run((async()=>{for(const c of cs)add.push({id:await storeFull(c),kind:'Other'});const i=item(id),had=i.photos||[];if(!had.length)add[0].kind='Main';await patch('items',id,{photos:[...had,...add]})})(),n1(cs.length,'photo')+' added. Say what each one shows under Edit photos.')){eAt=(item(id).photos||[]).length-add.length;if($('dSee').open){drawSee();if($('dShots').open)drawShots()}}return}
  if(l.length==1)return begin([l]);$('aT').textContent=l.length+' photos';$('aOne').onclick=()=>{$('dAsk').close();begin([l])};$('aMany').onclick=()=>{$('dAsk').close();begin(l.map(f=>[f]))};$('dAsk').showModal()}
$('file').onchange=()=>take($('file').files);
addEventListener('paste',e=>{if(e.clipboardData?.files.length&&!document.querySelector('dialog[open]')){e.preventDefault();into='';take(e.clipboardData.files)}});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(!document.querySelector('dialog[open]')){into='';take(e.dataTransfer.files)}});
function begin(l){queue=l;next()}
async function next(){const l=queue.shift();if(!l)return;const cs=await openAll(l);if(!cs.length)return next();
  cutUp(cs,{title:queue.length?`Main photo, ${queue.length} more after this`:'Main photo',go:'Next',done:(out,cut,at,col)=>{$('dCut').close();form(null,{shots:[{c:out,cut,kind:'Main'},...cs.filter((_,k)=>k!=at).map(c=>({c,kind:'Other'})),...(cut?[{c:cs[at],kind:'Original'}]:[])],col})},no:()=>next()})}

/* taking the background off, and clearing the gaps jewelry has */
let C=null,photo,mask,undo=[],tool='',job=0,last=null;
const busy=(t,f)=>{$('busy').hidden=!t;$('busy').firstElementChild.textContent=t||'';$('busy').lastElementChild.style.width=(f||0)*100+'%'};
function paint(){const c=$('cv'),x=ctx(c);x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(photo,0,0);if(mask&&!$('cKeep').checked){x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0)}$('undo').disabled=!undo.length;for(const t of['gap','erase','restore'])$(t).ariaPressed=String(tool==t);$('cTools').hidden=$('cKeep').checked;c.style.touchAction=tool?'none':'auto'}
const snapMask=()=>{const c=canvas(mask.width,mask.height);ctx(c).drawImage(mask,0,0);undo.push(c);if(undo.length>8)undo.shift()};
for(const t of['gap','erase','restore'])$(t).onclick=()=>{tool=tool==t?'':t;paint();$('cSay').textContent=tool=='gap'?'Tap backdrop still showing through the piece, such as inside a hoop or chain.':C.say};
$('undo').onclick=()=>{if(undo.length){mask=undo.pop();paint()}};$('cKeep').onchange=()=>{tool='';paint();$('cGo').disabled=false;err('cErr')};
const at=e=>{const c=$('cv'),r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
function dab(e){const q=at(e),x=ctx(mask);x.globalCompositeOperation=tool=='erase'?'destination-out':'source-over';x.strokeStyle='#000';x.lineCap=x.lineJoin='round';x.lineWidth=$('size').value/100*Math.max(mask.width,mask.height);x.beginPath();x.moveTo(...last);x.lineTo(q[0]+.01,q[1]);x.stroke();x.globalCompositeOperation='source-over';last=q;paint()}
$('cv').onpointerdown=e=>{if(!tool||!mask)return;e.preventDefault();snapMask();if(tool=='gap'){if(!clearAt(photo,mask,...at(e)))undo.pop();paint();return}$('cv').setPointerCapture(e.pointerId);last=at(e);dab(e)};
$('cv').onpointermove=e=>{if(last)dab(e)};$('cv').onpointerup=$('cv').onpointercancel=()=>last=null;
function cutUp(list,o){C={list,at:0,say:'',...o};$('cT').textContent=o.title;$('cGo').textContent=o.go;$('cNo').textContent=queue.length?'Skip':'Cancel';if(!$('dCut').open)$('dCut').showModal();$('dCut').scrollTop=0;
  $('cPick').hidden=list.length<2;$('cPick').replaceChildren(...list.map((c,k)=>{const t=canvas(120,120),s=Math.max(120/c.width,120/c.height),x=ctx(t);x.drawImage(c,60-c.width*s/2,60-c.height*s/2,c.width*s,c.height*s);return el('button',{type:'button','aria-label':'Use photo '+(k+1),onclick:()=>{C.at=k;work()}},el('span',{class:'ph full'},el('img',{src:t.toDataURL('image/jpeg'),alt:''})))}));work()}
async function work(){const my=++job;photo=C.list[C.at];mask=null;undo=[];tool='';err('cErr');$('cKeep').checked=false;$('cGo').disabled=true;[...$('cPick').children].forEach((b,k)=>b.classList.toggle('on',k==C.at));$('cv').width=photo.width;$('cv').height=photo.height;paint();$('cTools').hidden=true;
  C.say=C.list.length>1?'Tap the photo to use first. The others are kept as they are.':'Clean, or keep it as you took it.';$('cSay').textContent=C.say;
  try{busy('Getting ready',.05);await loadModels((mb,f)=>my==job&&busy(`Getting the photo tools ready, ${mb.toFixed(0)} of 20 MB (first time only)`,f));if(my!=job)return;busy('Removing the background',1);await new Promise(r=>setTimeout(r,50));const r=await cutout(photo);if(my!=job)return;mask=r.mask;clearGaps(photo,mask);
    if(r.share<.006){$('cKeep').checked=true;err('cErr','The piece was hard to tell from the background, so the photo is kept as it is. A plainer, darker or lighter surface helps.')}paint();$('cGo').disabled=false}
  catch(e){if(my!=job)return;console.error(e);mask=canvas(photo.width,photo.height);$('cKeep').checked=true;paint();$('cGo').disabled=false;err('cErr','The photo tools did not load, so the photo is kept as it is.')}finally{if(my==job)busy()}}
$('cGo').onclick=()=>{const k=$('cKeep').checked,o=k?photo:trimmed(photo,mask);if(!o)return err('cErr','Nothing is left of the piece. Use Undo, or keep the background.');const t=k?null:mainColor(o);C.done(o,!k,C.at,t?.color||'')};
$('cNo').onclick=()=>{$('dCut').close();C.no?.()};$('dCut').onclose=()=>{job++;last=null};$('dCut').oncancel=()=>{queue=[]};
async function recut(i,p){const m=new Image;m.src=url(p.id);await m.decode();const c=canvas(m.naturalWidth,m.naturalHeight),x=ctx(c);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0);
  cutUp([c],{title:p.cut?'Touch up':'Remove background',go:'Save',done:(o,cut)=>run((async()=>{if(!cut)return $('dCut').close();const id=await storeCut(o);await patch('items',i.id,{photos:item(i.id).photos.map(q=>q.id==p.id?{...q,id,cut:true}:q)});await assets.delete(p.id).catch(()=>{});$('dCut').close()})())});
  if(p.cut){job++;busy();mask=canvas(c.width,c.height);ctx(mask).drawImage(m,0,0);paint();$('cGo').disabled=false;C.say='Erase what should not be there, or tap a gap to clear it.';$('cSay').textContent=C.say}}

/* ---------- the form ---------- */
let cur=null,fresh=[],touched=new Set,found=null,lookT,G={},fjob=0;
opts($('fType'),[['','Choose'],...TYPES]);opts($('fColor'),[['','Choose'],...Object.keys(COLORS)]);opts($('fStyle'),[['','Choose'],...STYLES]);opts($('fTone'),[['','Choose'],...TONES]);
const FIELDS=['fName','fType','fBrand','fColor','fStyle','fTone','fMade','fPrice'];for(const id of FIELDS)$(id).addEventListener('input',()=>touched.add(id));
const guess=(id,v)=>{if(v&&!touched.has(id)&&!$(id).value){$(id).value=v;return true}return false},hint=t=>{$('pHint').textContent=t||'';$('pHint').hidden=!t};
function shape(){const t=$('fType').value,b=isBag(t);$('kBag').hidden=!b;$('kGem').hidden=b||!t;$('toneL').textContent=b?'Hardware':'Metal color';$('mades').replaceChildren(...MADE[b?'bag':'jewel'].map(m=>new Option(m)));$('kAway').hidden=!AWAY.includes($('fState').value);
  chips($('fStones'),STONES,v=>G.stones.includes(v),v=>G.stones=flip(G.stones,v));chips($('fOcc'),OCCASIONS,v=>G.occasions.includes(v),v=>{G.occasions=flip(G.occasions,v);sums()});chips($('fWith'),WITH[b?'bag':'jewel'],v=>G.with.includes(v),v=>{G.with=flip(G.with,v);sums()});
  chips($('fGroups'),[...groups(),['+','+ New group']],v=>G.groups.includes(v),v=>{if(v=='+'){gAfter=id=>{G.groups.push(id);shape()};return editGroup(null)}G.groups=flip(G.groups,v);sums()});sums()}
function sums(){$('d1S').textContent=[...new Set([...G.occasions,...groups().filter(g=>G.groups.includes(g[0])).map(g=>g[1])])].join(', ');$('d2S').textContent=hide()?'':[$('fValue').value||$('fPrice').value].filter(Boolean).map(v=>Number.isNaN(num(v))?'':money(num(v))).join('');$('d3S').textContent=[$('fSize').value,$('fSerial').value,...G.with].filter(Boolean).join(', ')}
$('dGroup').onclose=()=>{gAfter=null};
for(const id of['fType','fState'])$(id).addEventListener('change',shape);for(const id of['fPrice','fValue','fSize','fSerial'])$(id).addEventListener('input',sums);
const read=n=>{const a=[guess('fType',kindOf(n))&&'type'].filter(Boolean),b=isBag($('fType').value);if(!b&&guess('fTone',toneOf(n)))a.push('metal');guess('fMade',madeOf(n));if(b){guess('fColor',colorOf(n));guess('fStyle',styleOf(n))}else if(!G.stones.length)G.stones=stonesOf(n);shape();return a};
$('fName').addEventListener('change',()=>read($('fName').value));
const visit=()=>{const u=web($('fLink').value);$('visit').hidden=!u;$('pCheck').hidden=!canLook(u);if(u)$('visit').href=u};
$('fLink').oninput=()=>{visit();const g=fromLink($('fLink').value);if(!g)return;const a=[guess('fName',g.name)&&'name',guess('fBrand',g.brand)&&'brand'].filter(Boolean);read(g.name);if(a.length)hint(`Read the ${a.join(' and ')} from the link. Check before saving.`);clearTimeout(lookT);if(canLook($('fLink').value))lookT=setTimeout(ask,500)};
async function ask(){const l=web($('fLink').value),my=fjob;if(!canLook(l))return;$('pCheck').disabled=true;hint('Asking the store for the price…');
  try{const r=await lookup(l);if(my!=fjob||web($('fLink').value)!=l)return;if(!touched.has('fName')&&!cur)$('fName').value=r.name;if(!touched.has('fBrand')&&!cur&&r.brand)$('fBrand').value=r.brand;read(r.name);
    if(r.cur!='USD')hint(`The store lists this in ${r.cur}, so type the dollar price yourself.`);else if(!$('fPrice').value){$('fPrice').value=r.price;hint(`The store price is ${money(r.price)}. Change it if you paid something else.`)}else hint(`The store price is ${money(r.price)}. Your own number was kept.`);sums()}
  catch{if(my==fjob)hint('This store does not share its price with apps. Open the website and type it in.')}finally{if(my==fjob)$('pCheck').disabled=false}}
$('pCheck').onclick=ask;
function form(i,n){cur=i;fjob++;fresh=n?.shots||[];touched=new Set;clearTimeout(lookT);$('pCheck').disabled=$('pSave').disabled=false;err('pErr');hint();unsure($('pDel'));$('pT').textContent=i?'Edit piece':'New piece';$('pDel').hidden=!i;$('pCancel').textContent=!i&&queue.length?'Skip':'Cancel';
  $('brands').replaceChildren(...[...new Set(S.items.map(x=>x.brand).filter(Boolean))].sort().map(b=>new Option(b)));
  const v=(id,x)=>$(id).value=x??'';v('fName',i?.name);v('fType',i?.type);v('fBrand',i?.brand);v('fColor',i?.color);v('fStyle',i?.style);v('fTone',i?.tone);v('fMade',i?.made);v('fWho',i?.who);v('fDue',i?.due);v('fLink',i?.link);v('fPrice',i?.price);v('fBought',i?.bought);v('fValue',i?.value);v('fValued',i?.valued);v('fFrom',i?.from);v('fSize',i?.size);v('fSerial',i?.serial);v('fNotes',i?.notes);$('fBought').max=$('fValued').max=today;
  opts($('fPlace'),[...places(),['','No place yet']],i?placeOf(i):places().some(p=>p[0]==keep('place'))?keep('place'):places()[0]?.[0]||'');opts($('fState'),STATES,i?.state||'');
  G={stones:[...(i?.stones||[])],occasions:[...(i?.occasions||[])],with:[...(i?.with||[])],groups:[...(i?.groups||[]),...(!i&&groups().some(g=>g[0]==F.group)?[F.group]:[])]};for(const d of['d1','d2','d3'])$(d).open=false;visit();shape();
  const labels=()=>{$('pPics').hidden=!fresh.length;$('pPics').replaceChildren(...fresh.map(p=>{const s=Math.min(1,160/Math.max(p.c.width,p.c.height)),t=canvas(p.c.width*s,p.c.height*s);ctx(t).drawImage(p.c,0,0,t.width,t.height);return el('button',{type:'button',disabled:true,style:'opacity:1',class:p.cut?'cut':''},el('img',{src:t.toDataURL(),alt:p.kind}))}))};labels();
  if(!i){if(!isBag($('fType').value))$('fTone').value=toneSeen(n.col);$('fColor').value=n.col in COLORS?n.col:'';hint((fresh.length>1?`${n1(fresh.length,'photo')}, with the main one first. `:'')+'Add more photos any time.')}
  $('dPiece').showModal();$('dPiece').scrollTop=0}
$('pCancel').onclick=()=>{$('dPiece').close();if(!cur)next()};$('dPiece').oncancel=()=>{queue=[]};$('dPiece').onclose=()=>{fjob++};
$('pForm').onsubmit=async e=>{e.preventDefault();err('pErr');const pr=num($('fPrice').value),va=num($('fValue').value),lk=web($('fLink').value),bad=(t,id)=>{err('pErr',t);const d=$(id).closest('details');if(d)d.open=true;$(id).focus()},T=id=>$(id).value.trim(),b=isBag($('fType').value),st=$('fState').value;
  if(!$('fType').value)return bad('Choose a type.','fType');if(Number.isNaN(pr))return bad('Enter the price as a number, such as 250.','fPrice');if(Number.isNaN(va))return bad('Enter the value as a number, such as 250.','fValue');if(T('fLink')&&!lk)return bad('That link does not look like a website. Paste the full address from your browser.','fLink');
  const f={name:T('fName')||$('fType').value,type:$('fType').value,brand:T('fBrand'),tone:$('fTone').value,made:T('fMade'),stones:b?[]:G.stones,color:b?$('fColor').value:'',style:b?$('fStyle').value:'',place:$('fPlace').value,state:st,who:AWAY.includes(st)?T('fWho'):'',due:AWAY.includes(st)?$('fDue').value:'',occasions:G.occasions,groups:G.groups,link:lk,price:pr,bought:$('fBought').value,value:va,valued:va==null?'':$('fValued').value||(va!=cur?.value?today:''),from:T('fFrom'),size:T('fSize'),serial:T('fSerial'),with:G.with,notes:T('fNotes')};
  $('pSave').disabled=true;const old=cur,id=old?.id||newId();
  try{if(old)await patch('items',id,f);else{keep('place',f.place);const photos=[];for(const p of fresh)photos.push({id:await(p.cut?storeCut:storeFull)(p.c),kind:p.kind,...(p.cut&&{cut:true})});await put('items',id,{...f,photos,added:Date.now()});navigator.storage?.persist?.()}
    $('dPiece').close();if(old)return;if(queue.length)next();else{say('Saved.');see(id)}}catch(x){console.error(x);err('pErr',saveFail())}finally{$('pSave').disabled=false}};
$('pDel').onclick=async()=>{const i=cur,l=S.sets.filter(s=>s.pieces.some(p=>p.id==i.id));if(!sure($('pDel'),l.length?`It leaves ${n1(l.length,'set')} too. Tap again to delete`:'Tap again to delete it and its photos'))return;
  if(await run((async()=>{for(const s of l){const p=s.pieces.filter(q=>q.id!=i.id);p.length?await patch('sets',s.id,{pieces:p}):await drop('sets',s.id)}for(const t of S.trips)if(t.pieces.includes(i.id))await patch('trips',t.id,{pieces:t.pieces.filter(x=>x!=i.id)});await erase(i)})())){$('dPiece').close();$('dSee').close()}};

/* ---------- choosing pieces ---------- */
let kO,kSet=new Set,kFirst;function choose(o){kO=o;kSet=new Set((o.set||[]).filter(item));kFirst=new Set(kSet);$('kFind').value='';opts($('kType'),[['','All types'],...TYPES.filter(t=>S.items.some(i=>i.type==t))]);$('kT').textContent=o.title;pickGrid();$('dPick').showModal();$('dPick').scrollTop=0}
const kGo=()=>{$('kGo').textContent=kSet.size||kO.zero?kO.go(kSet.size):'Tap the pieces';$('kGo').disabled=!kSet.size&&!kO.zero};
function pickGrid(){const q=$('kFind').value.toLowerCase(),t=$('kType').value,l=S.items.filter(i=>(!t||i.type==t)&&(!q||words(i).includes(q))).sort((a,b)=>kFirst.has(b.id)-kFirst.has(a.id)||TYPES.indexOf(a.type)-TYPES.indexOf(b.type)||worn(b.id).n-worn(a.id).n);kGo();
  $('kGrid').replaceChildren(...l.length?l.map(i=>el('button',{type:'button',class:kSet.has(i.id)?'on':'','aria-pressed':String(kSet.has(i.id)),onclick:e=>{const b=e.currentTarget,on=!kSet.has(i.id);on?kSet.add(i.id):kSet.delete(i.id);b.classList.toggle('on',on);b.ariaPressed=String(on);kGo()}},ph(i),el('span',{class:'tick'}),i.name)):[el('p',{class:'q',text:'No pieces match.'})])}
$('kFind').oninput=$('kType').onchange=pickGrid;$('kGo').onclick=()=>run(Promise.resolve(kO.done([...kSet]))).then(k=>k&&$('dPick').close());

/* ---------- sets and trips ---------- */
const setDays=s=>{const ids=s.pieces.map(p=>p.id);return S.days.filter(d=>d.id<=today&&ids.length&&ids.every(i=>d.worn.includes(i))).map(d=>d.id).sort()};
const tripLine=t=>{const n=t.pieces.length,o=(t.out||[]).filter(i=>t.pieces.includes(i)).length,h=(t.home||[]).filter(i=>(t.out||[]).includes(i)).length;return[t.from?soon(t.from)+(t.to?' to '+soon(t.to):''):'',t.done?`All ${o} home`:h?`${h} of ${o} back home`:o?`${o} of ${n} packed`:n1(n,'piece')].filter(Boolean).join('. ')};
function drawSets(){const l=[...S.sets].sort((a,b)=>b.added-a.added),t=[...S.trips].sort((a,b)=>!!a.done-!!b.done||((a.from||'9')<(b.from||'9')?-1:1));
  $('p-sets').replaceChildren(el('div',{class:'head'},el('div',{},el('h1',{text:'Sets'}),el('p',{text:'Pieces you like together'})),el('span',{class:'flex push'},el('button',{class:'go',text:'New set',disabled:!S.items.length,onclick:()=>editSet(null)}))),
    l.length?el('div',{class:'looks'},l.map(s=>{const w=setDays(s),out=s.pieces.map(p=>item(p.id)).filter(i=>i&&!ready4(i));return el('div',{class:'look'},el('button',{'aria-label':'Open set '+s.name,onclick:()=>editSet(s)},board(s)),el('div',{class:'cap'},el('b',{text:s.name}),s.occasion?el('span',{class:'sm',text:s.occasion}):null,el('span',{class:'sm',text:w.length?`Worn ${times(w.length)}, ${w.length>1?'last ':''}${ago(w.at(-1),today)}`:'Not worn yet'}),out.length?el('span',{class:'sm err',text:n1(out.length,'piece')+' not at home'}):null))})):el('div',{class:'empty'},el('h2',{text:'No sets yet'}),el('p',{text:'Put earrings, a necklace and a bag together once, and find them again in a tap.'})),
    el('div',{class:'sec',style:'padding-top:44px'},el('div',{class:'head'},el('div',{},el('h2',{text:'Trips'}),el('p',{text:'Tick pieces off when you pack, and again when you are home.'})),el('span',{class:'flex push'},el('button',{text:'New trip',disabled:!S.items.length,onclick:()=>editTrip(null)}))),
      t.map(x=>el('div',{class:'note'},el('span',{},el('b',{style:'font-weight:500',text:x.name}),el('br'),el('span',{class:'sm q',text:tripLine(x)})),el('button',{class:'push',text:x.done?'Open':'Check pieces',onclick:()=>editTrip(x)})))))}
let R=null;const rSave=d=>{Object.assign(R,d);return R.id&&byId('trips',R.id)?patch('trips',R.id,d):null};
function editTrip(t){R=t?JSON.parse(JSON.stringify(t)):{name:'',from:'',to:'',pieces:[],out:[],home:[]};R.out||=[];R.home||=[];err('rErr');unsure($('rDel'));$('rDel').hidden=!t;$('rT').textContent=t?t.name:'New trip';$('rName').value=R.name;$('rFrom').value=R.from||'';$('rTo').value=R.to||'';R.phase=R.home.length||t&&R.out.length&&R.to&&today>=R.to?'home':'out';drawTrip();$('dTrip').showModal();$('dTrip').scrollTop=0}
function drawTrip(){const home=R.phase=='home',l=(home?R.out:R.pieces).map(item).filter(Boolean),k=home?'home':'out',n=l.filter(i=>R[k].includes(i.id)).length,left=l.filter(i=>!R[k].includes(i.id));
  $('rBox').replaceChildren(...[R.pieces.length?el('div',{class:'chips',role:'group','aria-label':'Packing or home'},[['out','Packing'],['home','Back home']].map(([v,t])=>el('button',{type:'button','aria-pressed':String(R.phase==v),disabled:v=='home'&&!R.out.length||null,text:t,onclick:()=>{R.phase=v;drawTrip()}}))):null,
    l.length?el('p',{class:left.length?'q':'',text:home?left.length?`${n} of ${l.length} home. Still to find: ${left.slice(0,3).map(i=>i.name).join(', ')}${left.length>3?` and ${left.length-3} more`:''}.`:'Everything is home.':left.length?`${n} of ${l.length} packed.`:`All ${l.length} packed.`}):null,
    l.length?el('ul',{class:'pack'},l.map(i=>el('li',{},el('button',{type:'button','aria-pressed':String(R[k].includes(i.id)),onclick:()=>{const v=flip(R[k],i.id);run(Promise.resolve(rSave({[k]:v,...(home&&{done:R.out.every(x=>v.includes(x)||!item(x))})})));drawTrip()}},el('i'),ph(i),el('span',{},el('b',{text:i.name}),el('span',{class:'sm q',text:home?'Goes in '+placeName(i):placeName(i)})))))):null,
    home?null:el('button',{type:'button',class:R.pieces.length?'':'go',style:'justify-self:start',text:R.pieces.length?'Add or remove pieces':'Choose pieces',onclick:()=>choose({title:'What is coming with you?',set:R.pieces,zero:true,go:n=>n?`Take ${n1(n,'piece')}`:'Take nothing',done:async ids=>{await rSave({pieces:ids,out:R.out.filter(i=>ids.includes(i))});drawTrip()}})})].filter(Boolean))}
$('rGo').onclick=async()=>{const d={name:$('rName').value.trim(),from:$('rFrom').value,to:$('rTo').value};if(!d.name)return err('rErr','Give the trip a name.');if(d.from&&d.to&&d.to<d.from)return err('rErr','The day back is before the day you leave.');
  const id=R.id||newId(),{phase,...x}=R;if(await run(put('trips',id,{...x,...d,added:R.added||Date.now()})))$('dTrip').close()};
$('rDel').onclick=()=>{if(sure($('rDel'),'Tap again to delete'))run(drop('trips',R.id)).then(k=>k&&$('dTrip').close())};

/* ---------- set board ---------- */
let L=null,on=-1,hist=[];opts($('lOcc'),[['','Any'],...OCCASIONS]);
function editSet(s,ids){L=s?JSON.parse(JSON.stringify(s)):{id:'',pieces:[]};L.pieces=L.pieces.filter(p=>item(p.id)).map(p=>({...p,r:0}));L.hand=!!s;on=-1;hist=[];err('lErr');unsure($('lDel'));$('lT').textContent=s?'Edit set':'New set';$('lName').value=L.name||'';$('lOcc').value=L.occasion||'';$('lNote').value=L.note||'';$('lDel').hidden=!s;opts($('bType'),[['','All pieces'],...TYPES.filter(t=>S.items.some(i=>i.type==t))]);
  if(ids)L.pieces=flat(ids);strip();show();if(!$('dLook').open)$('dLook').showModal();$('dLook').scrollTop=0}
const snap=()=>{hist.push(JSON.stringify(L.pieces));if(hist.length>40)hist.shift()},relay=()=>{L.pieces=flat(L.pieces.map(p=>p.id));L.hand=false;on=-1};
function show(){const b=$('bd');b.replaceChildren(...board(L).children);if(!L.pieces.length)b.append(el('p',{text:'Tap pieces below to add them, or use Suggest.'}));[...b.querySelectorAll('img')].forEach((m,i)=>{m.tabIndex=0;m.classList.toggle('sel',i==on);m.onfocus=()=>pickOn(i)});$('bSel').hidden=on<0;$('bUndo').disabled=!hist.length;$('bMix').disabled=L.pieces.length<2;$('lWore').disabled=$('lImg').disabled=!L.pieces.length;
  const w=L.pieces.length&&L.pieces.every(p=>isWorn(p.id));$('lWore').textContent=w?'Worn today. Undo':'Wore it today';const l=L.pieces.map(p=>item(p.id)),m=[...new Set(l.map(i=>i.tone).filter(t=>t&&t!='Mixed'))],out=l.filter(i=>!ready4(i));$('bInfo').textContent=[l.length?n1(l.length,'piece')+(m.length==1?', all '+m[0].toLowerCase():m.length>1?', mixing '+m.join(' and ').toLowerCase():''):'',out.length?out.map(i=>i.name).join(' and ')+' not at home':'','Drag to move. Pieces can overlap'].filter(Boolean).join('. ')+'.'}
const pickOn=i=>{on=i;[...$('bd').querySelectorAll('img')].forEach((m,j)=>m.classList.toggle('sel',i==j));$('bSel').hidden=i<0};
function strip(){const t=$('bType').value,x=$('bStrip').scrollLeft;$('bStrip').replaceChildren(...S.items.filter(i=>!t||i.type==t).sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type)).map(i=>{const has=L.pieces.some(p=>p.id==i.id);return el('button',{type:'button',class:has?'on':'','aria-label':(has?'Remove ':'Add ')+i.name,title:i.name,onclick:()=>{snap();if(has)L.pieces=L.pieces.filter(p=>p.id!=i.id);else L.pieces.push({id:i.id,x:50,y:62,w:26*(SIZE[i.type]||.8)*Math.min(1.4,Math.max(.7,ar(i.id))),r:0});if(!L.hand)relay();else on=has?-1:L.pieces.length-1;strip();show()}},ph(i),el('span',{class:'tick'}))}));$('bStrip').scrollLeft=x}
$('bType').onchange=strip;$('bMix').onclick=()=>{snap();relay();show()};$('bUndo').onclick=()=>{const h=hist.pop();if(h){L.pieces=JSON.parse(h);on=-1;strip();show()}};
$('bSug').onclick=async()=>{const k=[...T.ids],o=T.occ;T.occ=$('lOcc').value||o;await propose();T.occ=o;if(T.ids.length<2)return say('Add a few more pieces first, such as earrings, a necklace and a bag.');snap();L.pieces=flat(T.ids);L.hand=false;on=-1;strip();show()};
const tweak=f=>()=>{if(on<0)return;snap();f();L.hand=true;strip();show()};
$('bLess').onclick=tweak(()=>L.pieces[on].w=Math.max(5,L.pieces[on].w*.9));$('bMore').onclick=tweak(()=>L.pieces[on].w=Math.min(90,L.pieces[on].w*1.1));$('bBack').onclick=tweak(()=>{L.pieces.unshift(L.pieces.splice(on,1)[0]);on=0});$('bOut').onclick=tweak(()=>{L.pieces.splice(on,1);on=-1});
{const b=$('bd');let g=null;const px=e=>{const r=b.getBoundingClientRect();return[(e.clientX-r.left)/r.width*BW,(e.clientY-r.top)/r.height*BH]};
  b.onpointerdown=e=>{if(g)return;const q=px(e),near=()=>{let k=-1,d=9;L.pieces.forEach((p,i)=>{const w=p.w/2,h=p.w/ar(p.id)/2,x=Math.max(0,Math.abs(q[0]-p.x)-w),y=Math.max(0,Math.abs(q[1]-p.y)-h),m=Math.hypot(x,y);if(m<=2&&m<d){d=m;k=i}});return k};let i=pieceAt(L.pieces,pic,...q);if(i<0)i=near();   // a thin chain is easy to miss, so its box counts too
    pickOn(i);if(i<0)return;e.preventDefault();b.setPointerCapture(e.pointerId);g={id:e.pointerId,q,p:{...L.pieces[i]}}};
  b.onpointermove=e=>{if(!g||g.id!=e.pointerId)return;const q=px(e);if(!g.moved){if(Math.hypot(q[0]-g.q[0],q[1]-g.q[1])<1)return;snap();L.pieces.push(L.pieces.splice(on,1)[0]);on=L.pieces.length-1;show();g.moved=true}const p=L.pieces[on];p.x=Math.min(BW,Math.max(0,g.p.x+q[0]-g.q[0]));p.y=Math.min(BH,Math.max(0,g.p.y+q[1]-g.q[1]));b.querySelectorAll('img')[on].style.cssText=pos(p)};
  b.onpointerup=b.onpointercancel=()=>{if(g?.moved)L.hand=true;g=null};
  b.onkeydown=e=>{const d={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];if(!d||on<0)return;e.preventDefault();const i=on,p=L.pieces[i];snap();p.x+=d[0];p.y+=d[1];L.hand=true;show();b.querySelectorAll('img')[i].focus()}}
const readSet=()=>({name:$('lName').value.trim(),occasion:$('lOcc').value,note:$('lNote').value.trim(),pieces:L.pieces.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),w:+p.w.toFixed(2),r:0}))});
$('lSave').onclick=async()=>{const d=readSet();if(!d.pieces.length)return err('lErr','Add at least one piece.');d.name||=`Set ${S.sets.length+1}`;if(await run(put('sets',L.id||newId(),{...d,added:L.added||Date.now(),...(L.sample&&{sample:true})})))$('dLook').close()};
$('lWore').onclick=()=>{const ids=L.pieces.map(p=>p.id);run(ids.every(i=>isWorn(i))?unwear(ids):wear(ids)).then(show)};
$('lImg').onclick=()=>run((async()=>file((readSet().name||'My set')+'.jpg',await setImage(L,pic)))());
$('lDel').onclick=()=>{if(sure($('lDel'),'Tap again to delete'))run(drop('sets',L.id)).then(k=>k&&$('dLook').close())};

/* ---------- settings: insurance list and stats ---------- */
let over=0,span='all';const wide=new Set;
function drawInsure(){const V=!hide(),val=S.items.filter(i=>worth(i)!=null),no=S.items.length-val.length,l=val.filter(i=>worth(i)>=over),box=$('insure'),old=val.filter(i=>i.valued&&between(i.valued,today)>1095).length,paper=S.items.filter(i=>todo(i).includes('No receipt photo')).length;if(!S.items.length)return box.replaceChildren(el('p',{class:'q',text:'Add a few pieces first.'}));
  const gap=(n,t,v)=>n?el('p',{},el('button',{type:'button',class:'bare',text:t,onclick:()=>showOnly('todo',v)})):null;
  box.replaceChildren(...[V?el('div',{class:'facts'},el('div',{},el('strong',{text:usd(val.reduce((s,i)=>s+worth(i),0))}),el('span',{class:'sm q',text:`Total for ${n1(val.length,'piece')}`})),['Jewelry','Bags'].map((t,k)=>{const x=val.filter(i=>isBag(i.type)==!!k);return x.length?el('div',{},el('strong',{text:usd(x.reduce((s,i)=>s+worth(i),0))}),el('span',{class:'sm q',text:`${t}, ${n1(x.length,'piece')}`})):null})):null,
    gap(no,`${n1(no,'piece')} without a value`,'No value yet'),gap(paper,`${n1(paper,'piece')} without a receipt photo`,'No receipt photo'),old?el('p',{class:'q',text:`${n1(old,'piece')} valued more than three years ago. Prices of gold and bags move, so a fresh value helps.`}):null,
    el('div',{class:'pair',style:'max-width:460px;margin-top:12px'},el('label',{class:'sm q'},'Name on the list',el('input',{id:'iName',value:keep('owner'),autocomplete:'name',onchange:e=>keep('owner',e.target.value.trim())})),el('label',{class:'sm q'},'Include',pickSel('Include',[[0,'Everything with a value'],[250,'$250 and up'],[500,'$500 and up'],[1000,'$1,000 and up'],[5000,'$5,000 and up']],over,v=>{over=+v;drawInsure()}))),
    el('div',{class:'flex',style:'margin-top:14px'},el('button',{type:'button',class:'go',disabled:!l.length,text:l.length?`Make a PDF of ${n1(l.length,'piece')}`:'Nothing at that value',onclick:async e=>{const b=e.target;b.disabled=true;b.textContent='Making the PDF…';await run((async()=>file('Insurance list.pdf',await report({owner:$('iName').value.trim(),today,items:l.sort((a,b)=>worth(b)-worth(a)).map(i=>({...i,worth:worth(i),pics:(i.photos||[]).map(p=>({...p,url:url(p.id)}))}))})))());drawInsure()}}))].filter(Boolean))}
function drawStats(){const h=history(S.days.filter(d=>span=='all'||(span=='year'?d.id.slice(0,4)==today.slice(0,4):between(d.id,today)<30)),today),n=i=>h.get(i.id)?.n||0,box=$('stats');if(!S.days.some(d=>d.worn?.some(item)))return box.replaceChildren(el('p',{class:'q',text:'Nothing logged yet. Mark what you wear on Today, and your most worn pieces show up here.'}));
  box.replaceChildren(el('div',{class:'chips',role:'group','aria-label':'Period'},[['all','All time'],['year','This year'],['month','Last 30 days']].map(([k,t])=>el('button',{type:'button','aria-pressed':String(span==k),text:t,onclick:()=>{span=k;drawStats()}}))),...TYPES.map(t=>[t,S.items.filter(i=>i.type==t)]).filter(x=>x[1].length).map(([t,all])=>{const l=all.filter(n).sort((a,b)=>n(b)-n(a)),top=l[0]?n(l[0]):1,o=wide.has(t);
    return el('div',{class:'most'},el('h3',{text:t}),el('p',{class:'q sm',text:l.length?`${l.length} of ${all.length} worn`:`None of ${all.length} worn`}),l.length?el('ol',{},l.slice(0,o?99:3).map(i=>el('li',{},el('button',{type:'button',onclick:()=>see(i.id)},ph(i),el('span',{class:'t'},el('b',{text:i.name}),el('span',{class:'sm q',text:`Worn ${times(n(i))}${i.price&&!hide()?', '+usd(i.price/n(i))+' a wear':''}`}),el('span',{class:'meter'},el('i',{style:`width:${n(i)/top*100}%`}))))))):null,l.length>3?el('button',{type:'button',class:'bare',text:o?'Show top 3':'Show all '+l.length,onclick:()=>{o?wide.delete(t):wide.add(t);drawStats()}}):null)}))}
$('hide').checked=hide();$('hide').onchange=()=>{keep('hide',$('hide').checked?'1':'');if(F.sort=='worth')F.sort='new';draw()};
$('unsample').onclick=()=>{if(sure($('unsample'),'Tap again to remove every sample piece')){unsure($('unsample'));run(unsample(),'The sample is gone. Anything you added is still here.')}};

/* ---------- drawing the current tab ---------- */
const TABS=['today','pieces','sets','settings'];
function draw(){if(!ready||filling)return;today=keyOf();HIST=history(S.days,today);$('p-load').hidden=true;for(const t of TABS){$('p-'+t).hidden=t!=tab;const b=document.querySelector(`[data-tab=${t}]`);t==tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')}
  ({today:drawToday,pieces:drawPieces,sets:drawSets,settings:()=>{drawInsure();drawStats()}})[tab]();if($('dSee').open)drawSee();if($('dShots').open)drawShots();$('sampleSet').hidden=!S.items.some(i=>i.sample);
  const a=$('act');a.hidden=!(sel?.size&&tab=='pieces');if(a.hidden)return;const ids=[...sel],end=(p,t)=>{sel=null;run(p,t).then(draw)},each=async f=>{for(const i of ids)await patch('items',i,f(item(i)))};
  const s=el('select',{'aria-label':'Move or add',style:'width:auto;max-width:170px;color:var(--navy);border-radius:23px',onchange:e=>{const v=e.target.value,k=v.slice(1);
    if(v[0]=='p')end(each(()=>({place:k})),`${n1(ids.length,'piece')} moved to ${places().find(p=>p[0]==k)[1]}.`);if(v[0]=='g')end(each(i=>({groups:[...new Set([...(i.groups||[]),k])]})),`Added to ${groups().find(g=>g[0]==k)[1]}.`);if(v[0]=='o')end(each(i=>({occasions:[...new Set([...(i.occasions||[]),k])]})),`Marked for ${k.toLowerCase()}.`);if(v[0]=='s')end(each(()=>({state:k,who:'',due:''})),`${n1(ids.length,'piece')}: ${STATES.find(x=>x[0]==k)[1].toLowerCase()}.`)}});
  s.append(new Option('Move or add','x'),el('optgroup',{label:'Move to'},places().map(p=>new Option(p[1],'p'+p[0]))),el('optgroup',{label:'Good for'},OCCASIONS.map(o=>new Option(o,'o'+o))),groups().length?el('optgroup',{label:'Add to a group'},groups().map(g=>new Option(g[1],'g'+g[0]))):'',el('optgroup',{label:'Right now'},STATES.map(x=>new Option(x[1],'s'+x[0]))));
  a.replaceChildren(el('div',{class:'flex'},el('span',{text:sel.size+' selected'}),el('span',{class:'flex push'},s,el('button',{text:'Wore today',onclick:()=>end(wear(ids),`${n1(ids.length,'piece')} marked as worn today.`)}),el('button',{class:'go',text:'Make a set',onclick:()=>{sel=null;draw();editSet(null,ids)}}))))}
const go=t=>{if(t==tab&&t=='pieces')F.group='';tab=t;sel=null;window.history.replaceState(null,'','#'+t);draw();scrollTo(0,0)};document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));{const t=location.hash.slice(1);if(TABS.includes(t))tab=t}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&keyOf()!=today&&!document.querySelector('dialog[open]')){T.ids=[];T.none=false;draw()}});
document.querySelectorAll('dialog [data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
