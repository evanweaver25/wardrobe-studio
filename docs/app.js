import{loadModels,cutout,trimmed,mainColor,guessType,canvas,ctx,COLORS,NEUTRAL}from'./vision.js';
import{TYPES,web,typeOf,fromLink,colorOf}from'./link.js';
import{arrange,settle,pieceAt,place,W as BW,H as BH}from'./board.js';
import{lookbook,boardImage,money}from'./lookbook.js';
import{matchSize,soldOut,stores}from'./cart.js';
import{canLook,lookup,changes}from'./price.js';
import{invoice,tally,usd,AREAS}from'./invoice.js';
import{GROUPS,guessTags,tagsOf}from'./tags.js';
import{ME,newClient}from'./clients.js';

const $=i=>document.getElementById(i),hot=window.claude?.hot;
const PACK=[[0,'No package'],[10,'Base, 8 to 10 looks'],[20,'Upgraded, 16 to 20 looks'],[25,'White Glove, up to 25 looks']];
const HAVE=['To buy','Owned','Ordered','Delivered','Returning'],LSTAT=['Draft','Sent to client','Approved','Needs changes'];
const NET=!!window.claude?.net;   // true only in the installed app: a page inside Claude cannot reach store websites
const S={items:[],subs:[],wardrobes:[],looks:[],cart:[],trips:[],settings:[]};let db=null,assets=null,dl=null,tab='wardrobe',open='',ready=false;
const F={q:'',type:'',color:'',sort:'new',lw:'',proj:'',cw:'*',sub:'',tags:{dress:[],weather:[],material:[]}};   // proj: the client's project on show. sub: the collection on show. Empty is the master wardrobe, which is where the app always opens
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
const saveFail=e=>'That did not save. '+(e?.code=='invalid_argument'||e?.message=='no uploads'?'Only the owner and Editors can change this studio.':'Check your connection and try again.');
(async()=>{
  const use=n=>window.claude?.use?Promise.resolve(window.claude.use(n)).catch(()=>null):null;
  use('downloads')?.then?.(d=>dl=d);[db,assets]=await Promise.all([use('db'),use('assets')]);
  if(!db){ready=true;draw();say('Storage is unavailable here, so work lasts only until you close this page.');return}
  const slow=setTimeout(()=>{if(!ready)$('load').textContent='Still opening. Check your connection if this takes long.'},10000),got=new Set;
  for(const c of Object.keys(S))db.collection(c).onSnapshot(s=>{
    if(s.docs.length||!s.metadata?.fromCache)got.add(c);
    S[c]=s.docs.map(d=>({...d.data(),id:d.id}));if(c=='looks')S.looks=S.looks.map(l=>({...l,pieces:l.pieces.map(p=>({...p,r:0}))}));   // looks saved with a tilt open straight
    if(got.has('items')||got.size==Object.keys(S).length){ready=true;clearTimeout(slow)}
    if(c=='items')measure();draw();resume()
  },()=>{clearTimeout(slow);if(!ready)$('load').textContent='The wardrobe could not be loaded. Reopen the page to try again.';else say('Live updates stopped. Reopen the page to refresh.')})
})();

/* ---------- pictures: loaded once, measured once ---------- */
const PIC=new Map;const src=it=>it.local||'/_blob/'+encodeURIComponent(it.photo);
const pic=id=>PIC.get(id)?.img;
function load(it){let p=PIC.get(it.id);if(p)return p.done;p={};PIC.set(it.id,p);const i=new Image;i.src=src(it);
  p.done=i.decode().then(()=>{p.img=i;Object.assign(p,mainColor(i))}).catch(()=>{PIC.delete(it.id)});return p.done}
let meT;function measure(){Promise.all(S.items.filter(i=>!PIC.has(i.id)).map(load)).then(a=>{if(a.length){clearTimeout(meT);meT=setTimeout(draw,30)}})}
const color=it=>it.color||PIC.get(it.id)?.color||'',hex=it=>PIC.get(it.id)?.hex||COLORS[color(it)]||'#ccc';
const ar=id=>{const i=pic(id);return i?i.naturalWidth/i.naturalHeight:1};

/* ---------- shared pieces of the page ---------- */
const uses=id=>S.looks.filter(l=>l.pieces.some(p=>p.id==id));
const wname=w=>w?w.client||w.projects?.[0]?.name||'Unnamed client':'';
const clients=()=>[...S.wardrobes].sort((a,b)=>!!b.self-!!a.self||wname(a).localeCompare(wname(b))),clientList=()=>clients().map(w=>[w.id,wname(w)]);
// Adds pieces to a client, and to one of the client's projects. Your own pieces and packed ones are owned; the rest still have to be bought
const giveTo=(w,ids,{project='',owned=!!w.self}={})=>{const add=ids.filter(i=>!w.pieces.some(p=>p.id==i)),pr=project&&w.projects.some(x=>x.id==project&&ids.some(i=>!x.pieces.includes(i)));
  return add.length||pr?patch('wardrobes',w.id,{pieces:[...w.pieces,...add.map(id=>({id,s:owned?'Owned':'To buy'}))],...(pr&&{projects:w.projects.map(x=>x.id==project?{...x,pieces:[...new Set([...x.pieces,...ids])]}:x)})}):Promise.resolve()};
const takeFrom=(w,id)=>patch('wardrobes',w.id,{pieces:w.pieces.filter(p=>p.id!=id),projects:w.projects.map(x=>({...x,pieces:x.pieces.filter(p=>p!=id)}))});
const link=it=>{const u=web(it.link);return u?el('a',{href:u,target:'_blank',rel:'noopener',title:'Open website',text:it.brand||new URL(u).hostname.replace(/^www\./,'')}):it.brand||''};
/* ---------- color groups: the same item in several colors. Each color stays a piece of its own, with its photo, price, link and sizes; they only share a group id ---------- */
const byColor=(a,b)=>Object.keys(COLORS).indexOf(color(a))-Object.keys(COLORS).indexOf(color(b))||a.added-b.added,kin=it=>it.group?S.items.filter(i=>i.group==it.group).sort(byColor):[it];
const plain=n=>{const a=n.replace(/ in .*$/i,''),b=a.split(' ').filter(w=>!Object.keys(COLORS).some(c=>c.toLowerCase()==w.toLowerCase())).join(' ');return b||a};   // "White Slub Classic Tee" and "Slub Classic Tee in Navy" are both a Slub Classic Tee
const lineName=l=>{const n=l.map(i=>plain(i.name)),c=x=>n.filter(y=>y==x).length;return[...n].sort((a,b)=>c(b)-c(a)||a.length-b.length)[0]};
const shown=new Map;   // the color last tapped in each group
const bundle=l=>{const out=[],at={};for(const i of l){if(!i.group)out.push([i]);else if(at[i.group])at[i.group].push(i);else out.push(at[i.group]=[i])}return out.map(g=>g.sort(byColor))};
function groupTile(l){
  if(l.length<2)return tile(l[0]);const at=l.find(i=>i.id==shown.get(l[0].group))||l[0],few=l.length>5?[...l.filter(i=>i!=at).slice(0,3),at].sort(byColor):l;
  const pick=i=>{shown.set(i.group,i.id);const n=groupTile(l);t.replaceWith(n);n.querySelector('.dots [aria-pressed=true]')?.focus({preventScroll:true})};
  const t=tile(at,null,{name:lineName(l),dots:el('div',{class:'dots pickc',role:'group','aria-label':'Colors'},few.map(i=>el('button',{'aria-label':color(i)||i.name,title:color(i)||i.name,'aria-pressed':String(i==at),onclick:()=>pick(i)},el('i',{style:'background:'+hex(i)}))),l.length>few.length?el('button',{class:'more','aria-label':`${l.length-few.length} more colors`,text:'+'+(l.length-few.length),onclick:()=>piece(at)}):null)});return t}
async function groupColors(ids){const l=ids.map(item).filter(Boolean);if(new Set(l.map(i=>i.type)).size>1){say('Choose pieces of the same type to group their colors.');return}
  const old=new Set(l.map(i=>i.group).filter(Boolean)),g=[...old][0]||newId(),all=S.items.filter(i=>ids.includes(i.id)||old.has(i.group));sel=null;
  try{for(const i of all)if(i.group!=g)await patch('items',i.id,{group:g});say(`${lineName(all)} now has ${n1(all.length,'color')}.`)}catch(e){say(saveFail(e))}draw()}
async function ungroup(ids){sel=null;try{for(const i of ids)await patch('items',i,{group:''});say('These pieces are separate again.')}catch(e){say(saveFail(e))}draw()}

function tile(it,extra,line){
  const on=sel?.has(it.id),n=uses(it.id).length;
  return el('div',{class:'tile'+(on?' on':'')},
    el('button',{'aria-label':(sel?'Select ':'Open ')+it.name,'aria-pressed':sel?String(!!on):null,onclick:()=>{if(sel){sel.has(it.id)?sel.delete(it.id):sel.add(it.id);draw()}else piece(it)}},el('span',{class:'ph'},el('img',{src:src(it),alt:'',loading:'lazy'}))),
    sel&&el('span',{class:'tick'}),line?.dots,
    el('div',{class:'cap'},el('b',{text:line?.name||it.name}),el('span',{class:'sm'},it.price!=null?money(it.price):'',(it.brand||it.link)&&it.price!=null?' · ':'',link(it)),n?el('span',{class:'sm',text:'In '+n1(n,'look')}):null,extra))}
function sections(list,extra){
  const out=[];   // short sections share a row on wide screens
  for(const t of TYPES){const l=list.filter(i=>i.type==t),g=extra||sel?l.map(i=>[i]):bundle(l);if(!l.length)continue;if(!out.length)out.push(el('div',{class:'wrap flow'}));
    out[0].append(el('div',{class:'sec '+t.toLowerCase(),style:'--n:'+Math.min(g.length,6)},el('h2',{},t,el('span',{text:l.length})),el('div',{class:'tiles'},g.map(c=>c.length>1?groupTile(c):tile(c[0],extra?.(c[0]))))))}
  return out}
/* ---------- side scroll view: the same tiles, one swipeable row for each type ---------- */
let view='grid';try{if(['side','rack'].includes(localStorage.wardrobeView))view='side'}catch{}   // 'rack' was saved by 1.4.0
const setView=v=>{view=v;try{localStorage.wardrobeView=v}catch{}draw()};
const lanes=list=>[el('div',{class:'wrap'},TYPES.map(t=>[t,list.filter(i=>i.type==t)]).filter(([,l])=>l.length).map(([t,l])=>el('div',{class:'sec lane '+t.toLowerCase()},el('h2',{},t,el('span',{text:l.length})),el('div',{class:'side',role:'group','aria-label':t},(sel?l.map(i=>[i]):bundle(l)).map(groupTile)))))];
/* ---------- tags ---------- */
const words=i=>{const t=tagsOf(i);return[i.name,i.brand,i.type,color(i),...t.dress,...t.weather,...t.material].join(' ').toLowerCase()};
const picked=()=>Object.values(F.tags).flat(),clearTags=()=>{for(const g in F.tags)F.tags[g]=[]};
const tagged=i=>{const t=tagsOf(i);return Object.entries(F.tags).every(([g,w])=>!w.length||w.some(x=>t[g].includes(x)))};   // any of the choices in a group, but every group
// One group of chips for each kind of tag. state(g,v) is true, false or 'mixed'; tap(g,v) changes it
const tagChips=(box,state,tap,label=(g,v)=>v)=>{const paint=()=>box.replaceChildren(...Object.entries(GROUPS).map(([g,[name,vals]])=>{const l=vals.filter(v=>label(g,v));return l.length?el('div',{role:'group','aria-label':name},el('p',{class:'q sm',style:'margin-bottom:6px',text:name}),el('div',{class:'chips'},l.map(v=>el('button',{type:'button','aria-pressed':String(state(g,v)),onclick:e=>{tap(g,v);const at=[...box.querySelectorAll('button')].indexOf(e.currentTarget);paint();box.querySelectorAll('button')[at]?.focus()}},label(g,v))))):null}).filter(Boolean));paint()};
const flip=(l,v)=>l.includes(v)?l.filter(x=>x!=v):[...l,v];
function filterBy(){const here=()=>F.sub?inSub(byId('subs',F.sub)):S.items,n=(g,v)=>here().filter(i=>tagsOf(i)[g].includes(v)).length;
  const done=()=>{const c=sift(here()).length;$('tGo').textContent=c?`Show ${n1(c,'piece')}`:'No pieces match';$('tClear').disabled=!picked().length};
  const paint=()=>{tagChips($('tBox'),(g,v)=>F.tags[g].includes(v),(g,v)=>{F.tags[g]=flip(F.tags[g],v);draw();done()},(g,v)=>{const c=n(g,v);return c||F.tags[g].includes(v)?[v,' ',el('span',{text:c})]:null});done()};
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
    .sort({new:(a,b)=>b.added-a.added,hi:(a,b)=>(b.price??-1)-(a.price??-1),lo:(a,b)=>(a.price??1e9)-(b.price??1e9),az:(a,b)=>a.name.localeCompare(b.name),un:(a,b)=>uses(a.id).length-uses(b.id).length||b.added-a.added}[F.sort])}
function pickSel(label,list,val,go){const s=el('select',{'aria-label':label,onchange:e=>go(e.target.value)});opts(s,list,val);return s}

/* ---------- collections: named filters over the master wardrobe. A piece can be in several, and is never copied or moved ---------- */
const subs=()=>[...S.subs].sort((a,b)=>a.added-b.added),inSub=s=>S.items.filter(i=>s.pieces.includes(i.id)),within=(l,id)=>{const s=byId('subs',id);return s?l.filter(i=>s.pieces.includes(i.id)):l};
const setSub=id=>{F.sub=id;sel=null;draw()};
const subBar=()=>{const chip=(id,t,n)=>el('button',{'aria-pressed':String(F.sub==id),onclick:()=>setSub(id)},t,' ',el('span',{text:n}));
  return el('div',{class:'bar subs',role:'group','aria-label':'Collections'},chip('','Master',S.items.length),subs().map(s=>chip(s.id,s.name,inSub(s).length)),el('button',{'aria-label':'New collection',text:'+ New collection',onclick:()=>editSub(null)}))};

/* ---------- master wardrobe ---------- */
function drawWardrobe(){
  if(F.sub&&!byId('subs',F.sub))F.sub='';const p=$('p-wardrobe'),sub=byId('subs',F.sub),all=sub?inSub(sub):S.items;if(F.color&&!all.some(i=>color(i)==F.color))F.color='';if(F.type&&!all.some(i=>i.type==F.type))F.type='';const l=sift(all),tot=l.reduce((s,i)=>s+(i.price||0),0);
  if(!S.items.length){p.replaceChildren(el('div',{class:'wrap'},el('div',{class:'empty'},el('h1',{text:'Start the master wardrobe'}),el('p',{text:'Photograph a piece laid flat or on a hanger, or use a saved product photo. The background comes off on your device.'}),el('button',{class:'go',text:'Add the first piece',onclick:pickFile}))));return}
  const colors=[...new Set(all.map(color).filter(Boolean))].sort((a,b)=>Object.keys(COLORS).indexOf(a)-Object.keys(COLORS).indexOf(b));
  // names that say one thing while the type says another
  const odd=all.filter(i=>{const t=typeOf(i.name);return t&&t!=i.type&&!i.typeOk});
  const BARS='.bar,.side',slid=[...p.querySelectorAll(BARS)].map(b=>b.scrollLeft),focus=document.activeElement?.id=='q'?$('q').selectionStart:null;
  p.replaceChildren(el('div',{class:'wrap'},subBar(),
    el('div',{class:'head'},el('div',{},sub?el('h1',{text:sub.name}):el('h1',{},'Master ',el('em',{text:'wardrobe'})),el('p',{text:`${l.length<all.length?l.length+' of ':''}${n1(all.length,'piece')}${tot?', '+money(tot)+' in total':''}`})),
      el('span',{class:'flex push'},sub?el('button',{text:'Edit collection',onclick:()=>editSub(sub)}):null,sel&&l.length?el('button',{text:'Select all '+l.length,onclick:()=>{l.forEach(i=>sel.add(i.id));draw()}}):null,el('button',{text:sel?'Done selecting':'Select pieces',disabled:!all.length,onclick:()=>{sel=sel?null:new Set;draw()}}))),
    !all.length?null:el('div',{class:'bar'},el('span',{class:'seg',role:'group','aria-label':'View'},[['grid','Grid view','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['side','Side scroll view','M4 5h9v14H4zM21 5h-4v14h4']].map(([v,t,d])=>{const b=el('button',{'aria-label':t,title:t,'aria-pressed':String(view==v),onclick:()=>setView(v)});b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return b})),el('button',{class:'fb'+(picked().length?' on':''),onclick:filterBy},'Filters',picked().length?el('span',{text:' '+picked().length}):null),el('input',{id:'q',type:'search',placeholder:'Search','aria-label':'Search the wardrobe',value:F.q,oninput:e=>{F.q=e.target.value;draw()}}),
      pickSel('Type',[['','All types'],...TYPES.filter(t=>all.some(i=>i.type==t))],F.type,v=>{F.type=v;draw()}),pickSel('Color',[['','All colors'],...colors],F.color,v=>{F.color=v;draw()}),
      pickSel('Sort',[['new','Newest first'],['un','Least used in looks'],['hi','Price, high to low'],['lo','Price, low to high'],['az','Name, A to Z']],F.sort,v=>{F.sort=v;draw()})),
    picked().length?el('div',{class:'chips',style:'margin:2px 0 10px'},Object.entries(F.tags).flatMap(([g,w])=>w.map(v=>el('button',{'aria-label':'Remove filter '+v,onclick:()=>{F.tags[g]=flip(w,v);draw()}},v+' ×'))),picked().length>1?el('button',{class:'bare',text:'Clear all',onclick:()=>{clearTags();draw()}}):null):null,
    odd.slice(0,1).map(i=>{const t=typeOf(i.name);return el('div',{class:'note'},el('span',{text:`“${i.name}” is filed under ${i.type}. Move it to ${t}?`}),el('span',{class:'flex push'},el('button',{class:'go',text:'Move to '+t,onclick:()=>patch('items',i.id,{type:t}).catch(e=>say(saveFail(e)))}),el('button',{text:'Keep',onclick:()=>patch('items',i.id,{typeOk:true}).catch(e=>say(saveFail(e)))})))})),
    ...(!all.length?[el('div',{class:'wrap'},el('div',{class:'empty'},el('h2',{text:'Nothing in here yet'}),el('p',{text:'Choose pieces from the master wardrobe. They stay in the master too.'}),el('button',{class:'go',text:'Choose pieces',onclick:()=>editSub(sub)})))]:l.length?view=='side'?lanes(l):sections(l):[el('div',{class:'wrap'},el('p',{class:'q',style:'padding:40px 0',text:'No pieces match. Clear the search or filters to see everything.'}))]));
  if(p.dataset.was==view+F.sub+l.length)p.querySelectorAll(BARS).forEach((b,i)=>b.scrollLeft=slid[i]||0);p.dataset.was=view+F.sub+l.length;
  {const b=p.querySelector('.subs'),c=b.querySelector('[aria-pressed=true]');if(c.offsetLeft-b.offsetLeft+c.offsetWidth>b.scrollLeft+b.clientWidth||c.offsetLeft-b.offsetLeft<b.scrollLeft)b.scrollLeft=c.offsetLeft-b.offsetLeft-60}
  if(focus!=null&&$('q')){$('q').focus();$('q').setSelectionRange(focus,focus)}}

/* ---------- looks ---------- */
function board(look){const b=el('div',{class:'board'});for(const q of look.pieces){const it=item(q.id);if(it)b.append(el('img',{src:src(it),alt:it.name,'data-id':q.id,draggable:'false',style:pos(q)}))}return b}
const pos=q=>`left:${q.x}%;top:${q.y/BH*100}%;width:${q.w}%;rotate:${q.r}deg`;
const lookCard=(l,w,list)=>el('div',{class:'look'},el('button',{'aria-label':'Open look '+l.name,onclick:()=>editLook(l)},board(l)),el('div',{class:'cap'},el('b',{text:l.name}),el('span',{class:'sm',text:[l.occasion,l.status].filter(Boolean).join(' · ')}),w&&l.wardrobe&&byId('wardrobes',l.wardrobe)?el('span',{class:'sm',text:wname(byId('wardrobes',l.wardrobe))}):null,(w||list)&&byId('trips',l.trip)?el('span',{class:'sm',text:'Packing: '+byId('trips',l.trip).name}):null));
function drawLooks(){
  const l=S.looks.filter(k=>!F.lw||k.wardrobe==F.lw).sort((a,b)=>b.added-a.added);
  $('p-looks').replaceChildren(el('div',{class:'head'},el('div',{},el('h1',{text:'Looks'}),el('p',{text:S.looks.length?n1(S.looks.length,'outfit board'):'Outfits laid out flat on white'})),
      el('span',{class:'flex push'},S.wardrobes.length?pickSel('Client',[['','All clients'],...clientList()],F.lw,v=>{F.lw=v;draw()}):null,l.length?el('button',{text:'Lookbook PDF',onclick:()=>book(byId('wardrobes',F.lw),l)}):null,el('button',{class:'go',text:'New look',disabled:!S.items.length,onclick:()=>editLook(null,{wardrobe:F.lw})}))),
    l.length?el('div',{class:'looks'},l.map(k=>lookCard(k,!F.lw))):el('div',{class:'empty'},el('h2',{text:'No looks here yet'}),el('p',{text:'Pick a top, pants and shoes, or let the studio suggest a combination, and it lays them out for you.'}),S.items.length?el('button',{class:'go',text:'Suggest a look',onclick:()=>{editLook(null,{wardrobe:F.lw});suggest()}}):null))}

/* ---------- packing lists: rows that are planned first, filled with a piece from the master wardrobe, then ticked off ---------- */
let trip='',slot='',pane='items',pSet=new Set;
const tripsOf=w=>trips().filter(t=>t.client==w.id||w.self&&!byId('wardrobes',t.client)),tripClient=t=>byId('wardrobes',t.client)||byId('wardrobes',ME);
const onList=t=>[...new Set(t.rows.map(r=>r.piece))].map(item).filter(Boolean),tripLooks=id=>S.looks.filter(l=>l.trip==id).sort((a,b)=>a.added-b.added);
const trips=()=>[...S.trips].sort((a,b)=>b.added-a.added),packed=t=>t.rows.filter(r=>r.packed).length;
const saveRows=(id,f)=>{const t=byId('trips',id);return t&&patch('trips',id,{rows:f(t.rows)}).catch(e=>say(saveFail(e)))};
const one=t=>/(shoes|sneakers|pants|jeans|shorts|socks|toiletries)$/i.test(t)?t:t.replace(/(ss|ch|sh)es$/i,'$1').replace(/([^s])s$/i,'$1');
const tripCards=w=>{const l=tripsOf(w);return l.length?[el('div',{class:'flex',style:'margin-bottom:18px'},el('button',{class:'go',text:'New list',onclick:()=>editTrip(null)})),el('div',{class:'cards'},l.map(x=>el('button',{class:'card trip',onclick:()=>{trip=x.id;pane='items';draw();scrollTo(0,0)}},el('span',{},el('h3',{text:x.name}),el('span',{class:'sm q',text:x.rows.length?`${packed(x)} of ${x.rows.length} packed`:'Empty'}),el('span',{class:'meter'},el('i',{style:`width:${x.rows.length?packed(x)/x.rows.length*100:0}%`}))))))]
  :[el('div',{class:'empty'},el('h2',{text:'No packing lists yet'}),el('button',{class:'go',text:'New list',onclick:()=>editTrip(null)}))]};
function drawTrip(p,w,t){
  const groups=new Map;for(const r of t.rows){const c=catOfRow(r);if(!groups.has(c))groups.set(c,[]);groups.get(c).push(r)}
  const row=(r,n,c)=>{const it=item(r.piece),own=nameOf(r),name=it?it.name:own||`Choose ${single(c)}`,say=it?it.name:`${own||single(c)} ${n}`;
    return el('li',{class:r.packed?'done':''},el('label',{class:'tk'},el('input',{type:'checkbox',checked:r.packed,'data-r':r.id,'aria-label':`Packed: ${say}`,onchange:e=>{const on=e.target.checked;saveRows(t.id,l=>l.map(x=>x.id==r.id?{...x,packed:on}:x))}})),
      el('button',{class:'fill',onclick:()=>pickFor(r)},el('span',{class:'th'+(it?'':' none')},it?el('img',{src:src(it),alt:''}):'+'),el('span',{},it&&own?el('span',{class:'sm q own',text:own}):null,el('span',{class:it||own?'':'q',text:name}))),
      el('button',{class:'x','aria-label':'Remove row '+say,text:'×',onclick:()=>saveRows(t.id,l=>l.filter(x=>x.id!=r.id))}))};
  const had=document.activeElement?.dataset?.r;
  p.replaceChildren(el('div',{class:'wrap'},el('button',{class:'bare',text:'Back to '+wname(w),onclick:()=>{trip='';part='packing';draw()}}),
    el('div',{class:'head',style:'margin-top:8px'},el('div',{},el('h1',{text:t.name}),el('p',{text:t.rows.length?`${packed(t)} of ${t.rows.length} packed`:'Nothing on it yet'})),el('span',{class:'push'},el('button',{text:'Edit',onclick:()=>editTrip(t)}))),
    el('div',{class:'panes',role:'group','aria-label':'Packing list'},[['items','Items',t.rows.length],['looks','Looks',tripLooks(t.id).length]].map(([v,n,c])=>el('button',{'data-r':v,'aria-pressed':String(pane==v),onclick:()=>{pane=v;draw()}},n,' ',el('span',{text:c})))),
    ...(pane=='looks'?tripLookList(t):[el('div',{class:'flex'},el('button',{class:'go',text:'Plan items',onclick:planRows}),el('button',{text:'Add pieces',disabled:!S.items.length,onclick:()=>pickFor(null)})),
    el('div',{class:'packs'},TYPES.filter(c=>groups.has(c)).map(c=>{const l=groups.get(c);return el('section',{class:'pack'},el('h2',{},c,el('span',{text:`${l.filter(r=>r.packed).length}/${l.length}`})),el('ul',{},l.map((r,i)=>row(r,i+1,c))))}))])));
  if(had)p.querySelector(`[data-r="${had}"]`)?.focus({preventScroll:true})}

// Looks made only from the pieces already chosen on this list
function tripLookList(t){const have=onList(t).length,l=tripLooks(t.id);
  return[el('div',{class:'flex',style:'margin-bottom:18px'},el('button',{class:'go',text:'New look',disabled:!have,onclick:()=>editLook(null,{trip:t.id})}),el('button',{text:'Suggest a look',disabled:have<2,onclick:()=>{editLook(null,{trip:t.id});suggest()}})),
    !have?el('p',{class:'q',text:'Choose pieces on the Items tab first.'}):l.length?el('div',{class:'looks'},l.map(k=>lookCard(k))):null]}

let curT=null;
function editTrip(t){curT=t;err('rErr');unsure($('rDel'));$('rT').textContent=t?'Edit list':'New packing list';$('rName').value=t?.name||'';$('rWhoL').hidden=!t;opts($('rWho'),clientList(),t?tripClient(t)?.id:open);$('rDel').hidden=!t;$('rClear').hidden=!t||!packed(t);$('dTrip').showModal()}
$('rForm').onsubmit=async e=>{e.preventDefault();const name=$('rName').value.trim();if(!name){err('rErr','Give it a name, such as Miami weekend.');$('rName').focus();return}
  try{const client=$('rWho').value||open;if(curT){const moved=tripClient(curT)?.id!=client;await patch('trips',curT.id,{name,client});if(moved){for(const l of tripLooks(curT.id))await patch('looks',l.id,{wardrobe:client,project:''});open=client;draw()}}else{const id=newId();await put('trips',id,{name,client,rows:[],added:Date.now()});trip=id;pane='items';draw()}$('dTrip').close()}catch(x){err('rErr',saveFail(x))}};
$('rClear').onclick=()=>{saveRows(curT.id,l=>l.map(r=>({...r,packed:false})));$('dTrip').close()};
$('rDel').onclick=async()=>{if(!sure($('rDel'),'Looks are kept. Tap again to delete'))return;try{for(const l of tripLooks(curT.id))await patch('looks',l.id,{trip:''});await drop('trips',curT.id);trip='';$('dTrip').close();draw()}catch(x){err('rErr',saveFail(x))}};

// What a name or a piece says it is
const SAYS=[['Socks',/\bsocks?\b/],['Underwear',/underwear|boxers?\b|\bbriefs\b|\bbras?\b/],['Swimwear',/swim|bikini|\btrunks\b/],['T-shirts',/\b(t-?shirts?|tees?|tanks?)\b/],['Shorts',/\bshorts\b/],['Pants',/pants?\b|jeans?\b|trousers?\b|chinos?\b|slacks|leggings|joggers/],
  ['Shoes',/shoes?\b|sneakers?\b|loafers?\b|boots?\b|heels?\b|sandals?\b|slippers?\b|trainers?\b|\bflats\b/],['Sweaters',/sweaters?\b|sweatshirts?\b|hoodies?\b|cardigans?\b|pullovers?\b|crewneck/],['Jackets',/jackets?\b|blazers?\b|sport ?coats?\b|overshirts?\b|\bvests?\b|puffer/],['Coats',/coats?\b|parkas?\b/],['Shirts',/shirts?\b|blouses?\b|\bpolos?\b|oxford|button.?downs?/],['Dresses',/\bdress(es)?\b|gowns?\b/],
  ['Belts',/\bbelts?\b/],['Ties',/\b(bow )?ties?\b/],['Watches',/\bwatch(es)?\b/],['Hats',/\bhats?\b|\bcaps?\b|ballcap|beanie/],['Bags',/\bbags?\b|backpack|duff?el|briefcase|\btote\b|purse|clutch|suitcase/],['Accessories',/sunglasses|glasses|scarf|scarves|gloves?\b|bracelet|necklace|earrings?|jewelry|\brings?\b|\bcuffs?\b|accessor/],['Toiletries',/toiletr|tooth|shampoo|razor|deodorant|makeup|sunscreen/]];
const catOfText=t=>{const v=String(t).toLowerCase();return SAYS.find(([,r])=>r.test(v))?.[0]||''};
function catOfPiece(i){const c=catOfText(i.name),first=(...ok)=>ok.includes(c)?c:'';
  if(['Socks','Underwear','Swimwear'].includes(c))return c;
  return{Tops:first('T-shirts','Sweaters')||(/\bcrew\b/i.test(i.name)?'Sweaters':'Shirts'),Bottoms:first('Shorts')||'Pants',Outerwear:/\b(pea|top|over)?coat\b|parka/i.test(i.name)?'Coats':'Jackets',Accessories:first('Belts','Ties','Watches')||'Accessories'}[i.type]||i.type}
// Rows group under the wardrobe's own sections; the words above only suggest one and put the closest pieces first
const SECTION={'T-shirts':'Tops',Shirts:'Tops',Sweaters:'Tops',Pants:'Bottoms',Shorts:'Bottoms',Dresses:'Dresses',Jackets:'Outerwear',Coats:'Outerwear',Shoes:'Shoes',Socks:'Accessories',Belts:'Accessories',Ties:'Accessories',Watches:'Accessories',Accessories:'Accessories',Hats:'Hats',Bags:'Bags'};
const typeFor=t=>SECTION[catOfText(t)]||'';
const catOfRow=r=>TYPES.includes(r.label)?r.label:item(r.piece)?.type||SECTION[r.label]||typeFor(r.label)||'Accessories';
const nameOf=r=>r.name||(TYPES.includes(r.label)||r.piece?'':one(r.label));
const single=t=>t=='Accessories'?'accessory':one(t).toLowerCase();

const count=n=>{$('nQty').textContent=n;$('nLess').disabled=n<2;$('nMore').disabled=n>29};
let chose=false,nCat='';
const marked=()=>{for(const b of $('nChips').children)b.ariaPressed=String(b.textContent==nCat)};
$('nChips').replaceChildren(...TYPES.map(t=>el('button',{type:'button',text:t,'aria-pressed':'false',onclick:()=>{nCat=t;chose=true;err('nErr');marked()}})));
function planRows(){err('nErr');$('nWhat').value='';nCat='';chose=false;marked();count(1);$('dPlan').showModal();$('nT').focus()}
$('nWhat').oninput=()=>{if(!chose){nCat=typeFor($('nWhat').value);marked()}};
$('nLess').onclick=()=>count(+$('nQty').textContent-1);$('nMore').onclick=()=>count(+$('nQty').textContent+1);
$('nForm').onsubmit=async e=>{e.preventDefault();let what=$('nWhat').value.trim();if(!nCat){err('nErr','Choose a category.');return}
  if([nCat,single(nCat)].some(k=>k.toLowerCase()==what.toLowerCase()))what='';
  await saveRows(trip,l=>[...l,...Array.from({length:+$('nQty').textContent},()=>({id:newId(),label:nCat,name:what,piece:'',packed:false}))]);$('dPlan').close()};

// One piece for a planned row, or several added straight onto the list
// Pieces that answer to more of the row's name come first: "blue pants" leads with the blue ones
const fits=(i,name)=>{const w=words(i),k=catOfText(name);return (k&&catOfPiece(i)==k?2:0)+name.toLowerCase().split(/\s+/).filter(x=>x.length>2).reduce((n,x)=>n+(/^(dressy|formal|smart|nice)$/.test(x)?+tagsOf(i).dress.some(d=>d!='Casual'):+w.includes(x.replace(/s$/,''))),0)};
function pickFor(r){slot=r?r.id:'';pSet=new Set;const types=TYPES.filter(x=>S.items.some(i=>i.type==x)),cat=r?catOfRow(r):'';
  // a planned row opens on just its own category, with everything else one choice away
  $('gFind').value='';opts($('gType'),[['','All types'],...new Set([...(cat?[cat]:[]),...types])],cat);
  $('gT').textContent=r?`Choose ${(nameOf(r)||single(cat)).toLowerCase()}`:'Add pieces';$('gGo').hidden=!!r;$('gOff').hidden=!(r&&item(r.piece));packGrid();$('dPack').showModal();$('dPack').scrollTop=0;
  if(!S.items.length)$('gGrid').replaceChildren(el('p',{class:'q',text:'The master wardrobe is empty.'}))}
function packGrid(){const t=byId('trips',trip),r=t.rows.find(x=>x.id==slot),q=$('gFind').value.toLowerCase(),type=$('gType').value,used=new Set(t.rows.map(x=>x.piece));
  const cat=r?catOfRow(r):'',own=r?nameOf(r):'',theirs=new Set(tripClient(t)?.pieces.map(p=>p.id)),l=S.items.filter(i=>(!used.has(i.id)||i.id==r?.piece)&&(!type||i.type==type)&&(!q||words(i).includes(q))).sort((a,b)=>theirs.has(b.id)-theirs.has(a.id)||(r?fits(b,own)-fits(a,own):0)||TYPES.indexOf(a.type)-TYPES.indexOf(b.type)),n=l.filter(i=>theirs.has(i.id)).length;
  const head=t=>el('h3',{class:'gh',text:t});   // the client's own pieces first, then the rest of the master wardrobe
  $('gGrid').replaceChildren(...l.length?l.flatMap((i,k)=>{const h=!n?[]:k==0?[head(tripClient(t).self?'Your pieces':wname(tripClient(t)))]:k==n?[head('Master wardrobe')]:[];return[...h,(i=>{const on=r?r.piece==i.id:pSet.has(i.id);return el('button',{type:'button',class:on?'on':'','aria-pressed':String(on),onclick:async()=>{
      if(r){await saveRows(trip,rows=>rows.map(x=>x.id==r.id?{...x,piece:i.id,packed:x.piece==i.id&&x.packed}:x));$('dPack').close();return}
      pSet.has(i.id)?pSet.delete(i.id):pSet.add(i.id);const at=$('gGrid').scrollTop;packGrid();$('gGrid').scrollTop=at}},el('span',{class:'ph'},el('img',{src:src(i),alt:'',loading:'lazy'})),r?null:el('span',{class:'tick'}),i.name)})(i)]}):[el('p',{class:'q',style:'grid-column:1/-1',text:type&&!q?`No ${type.toLowerCase()} to choose. Pick All types to see everything.`:'No pieces match.'})]);
  $('gGo').textContent=pSet.size?`Add ${n1(pSet.size,'piece')}`:'Add';$('gGo').disabled=!pSet.size}
$('gFind').oninput=$('gType').onchange=packGrid;$('gFind').onkeydown=e=>{if(e.key=='Enter')e.preventDefault()};
$('gGo').onclick=async()=>{await saveRows(trip,l=>[...l,...[...pSet].map(item).filter(Boolean).map(i=>({id:newId(),label:i.type,piece:i.id,packed:false}))]);$('dPack').close()};
$('gOff').onclick=async()=>{await saveRows(trip,l=>l.map(x=>x.id==slot?{...x,piece:'',packed:false}:x));$('dPack').close()};

/* ---------- clients: one page each, with their pieces, looks and packing lists ---------- */
const inW=w=>w.pieces.map(p=>({...p,it:item(p.id)})).filter(p=>p.it),looksOf=w=>S.looks.filter(l=>l.wardrobe==w.id).sort((a,b)=>a.added-b.added);
function gaps(ps){const c=t=>ps.filter(p=>p.it.type==t).length,g=[];if(ps.length<2)return g;if(!c('Tops')&&!c('Dresses'))g.push('a top');if(!c('Bottoms')&&!c('Dresses'))g.push('bottoms');if(!c('Shoes'))g.push('shoes');if(!c('Outerwear'))g.push('outerwear');if(!c('Accessories'))g.push('an accessory');return g}
let part='pieces';const showClient=id=>{open=id;trip='';part='pieces';F.proj='';sel=null;draw();scrollTo(0,0)};
function drawClients(){
  const p=$('p-clients'),w=byId('wardrobes',open);if(w){const t=byId('trips',trip);if(t&&tripsOf(w).includes(t))return drawTrip(p,w,t);trip='';return drawOne(p,w)}
  open=trip='';const l=clients(),n=l.filter(w=>!w.self).length;
  p.replaceChildren(el('div',{class:'wrap'},el('div',{class:'head'},el('div',{},el('h1',{text:'Clients'}),el('p',{text:n?n1(n,'client'):'Each with their own pieces, looks and packing lists'})),el('span',{class:'push'},el('button',{class:'go',text:'New client',onclick:()=>ward(null)}))),
    el('div',{class:'cards'},l.map(x=>{const ps=inW(x),k=looksOf(x).length,t=tripsOf(x).length;
      return el('button',{class:'card',onclick:()=>showClient(x.id)},!ps.length?null:el('span',{class:'mos'},ps.slice(0,4).map(q=>el('img',{src:src(q.it),alt:''}))),el('span',{},el('h3',{text:wname(x)}),el('span',{class:'sm q',text:[n1(ps.length,'piece'),n1(k,'look'),t?n1(t,'packing list'):''].filter(Boolean).join(' · ')})))}))))}
const sizeFor=(w,it)=>it.size||{Tops:w.sizes?.top,Outerwear:w.sizes?.top,Dresses:w.sizes?.top,Bottoms:w.sizes?.bottom,Shoes:w.sizes?.shoe}[it.type]||'';
const toBuy=w=>inW(w).filter(p=>p.s=='To buy').map(p=>({it:p.it,size:wantSize(p.it,w)}));
function drawOne(p,w){
  const pr=w.projects.find(x=>x.id==F.proj);if(!pr)F.proj='';
  const v=pr?{...w,pieces:w.pieces.filter(q=>pr.pieces.includes(q.id)),title:pr.name}:w,ps=inW(v),every=looksOf(w),ls=pr?every.filter(l=>l.project==pr.id):every;   // v: the client, or just the project on show
  const bar=(a,b)=>el('div',{class:'meter'},el('i',{style:`width:${Math.min(100,b?a/b*100:0)}%`})),fail=e=>say(saveFail(e));
  const chip=(id,t,n)=>el('button',{'aria-pressed':String(F.proj==id),onclick:()=>{F.proj=id;draw()}},t,' ',el('span',{text:n}));
  const chips=n=>w.pieces.length?el('div',{class:'bar subs',role:'group','aria-label':'Projects'},chip('','All',n(null)),w.projects.map(x=>chip(x.id,x.name,n(x))),el('button',{text:'+ New project',onclick:()=>editSub(null,null,w)})):null;
  const edit=pr?el('button',{text:'Edit project',onclick:()=>editSub(pr,null,w)}):null,slid=p.querySelector('.subs')?.scrollLeft||0;
  let body,more=[];
  if(part=='looks')body=[chips(x=>x?every.filter(l=>l.project==x.id).length:every.length),
    el('div',{class:'flex',style:'margin-bottom:16px'},el('button',{class:'go',text:'New look',disabled:!ps.length&&!w.self,onclick:()=>editLook(null,{wardrobe:w.id,project:F.proj})}),el('button',{text:'Suggest a look',disabled:ps.length<2,onclick:()=>{editLook(null,{wardrobe:w.id,project:F.proj});suggest()}}),ls.length?el('button',{text:'Lookbook PDF',onclick:()=>book(v,ls)}):null,edit),
    w.target&&!pr?el('div',{class:'goal'},el('span',{class:'sm q',text:`${every.length} of ${w.target} looks, ${every.filter(l=>l.status=='Approved').length} approved`}),bar(every.length,w.target)):null,
    ls.length?el('div',{class:'looks'},ls.map(l=>lookCard(l,false,true))):el('p',{class:'q',text:ps.length||w.self?'No looks yet.':'Add pieces first, then build looks from them.'})];
  else if(part=='packing')body=tripCards(w);
  else{
    const buy=ps.filter(q=>q.s!='Owned'&&q.s!='Returning'),spend=buy.reduce((s,q)=>s+(q.it.price||0),0),g=w.self?[]:gaps(ps),un=ps.filter(q=>!ls.some(l=>l.pieces.some(x=>x.id==q.id))).length,over=!pr&&w.budget&&spend>w.budget;
    const hx=[...new Map(ps.map(q=>[color(q.it),hex(q.it)])).entries()].filter(e=>e[0]),sz=Object.entries({Top:w.sizes?.top,Bottom:w.sizes?.bottom,Shoe:w.sizes?.shoe}).filter(e=>e[1]).map(e=>e.join(' ')).join(', '),shop=toBuy(v);
    const facts=[!w.self&&ps.length?el('div',{},el('strong',{text:money(spend)+(w.budget&&!pr?' of '+money(w.budget):'')}),el('span',{class:'sm'+(over?' err':' q'),text:over?`${money(spend-w.budget)} over budget`:'New pieces, not counting owned'}),w.budget&&!pr?bar(spend,w.budget):null):null,
      sz?el('div',{},el('span',{class:'sm q',text:'Sizes'}),el('div',{text:sz})):null,hx.length?el('div',{class:'pal'},el('span',{class:'sm q',text:'Palette'}),el('div',{class:'dots'},hx.slice(0,10).map(([n,h])=>el('i',{style:'background:'+h,title:n,role:'img','aria-label':n})))):null].filter(Boolean);
    body=[w.brief&&!pr?el('p',{style:'max-width:62ch;white-space:pre-line',text:w.brief}):null,facts.length?el('div',{class:'facts',style:'margin-bottom:18px'},facts):null,chips(x=>x?x.pieces.filter(i=>item(i)).length:inW(w).length),
      el('div',{class:'flex'},el('button',{class:'go',text:'Add pieces',disabled:!S.items.length,onclick:()=>choose(w)}),edit,shop.length?el('button',{text:'Add to-buy to cart',onclick:()=>addCart(shop.map(r=>r.it.id),w.id)}):null,shop.length?el('button',{text:'Copy shopping list',onclick:()=>copyList(v)}):null),
      g.length||(ls.length&&un)?el('div',{class:'note'},el('span',{text:[g.length?`Still missing ${new Intl.ListFormat('en').format(g)}.`:'',ls.length&&un?`${n1(un,'piece')} not used in a look yet.`:''].filter(Boolean).join(' ')})):null,
      ps.length?null:el('p',{class:'q',style:'padding-top:18px',text:pr?'Nothing in this project yet.':'Add pieces from the master wardrobe to get started.'})];
    more=sections(ps.map(q=>q.it),it=>{const q=ps.find(q=>q.id==it.id);return pickSel('Status of '+it.name,[...HAVE,['x','Remove from '+(w.self?'my pieces':'client')]],q.s,s=>(s=='x'?takeFrom(w,it.id):patch('wardrobes',w.id,{pieces:w.pieces.map(z=>z.id==it.id?{...z,s}:z)})).catch(fail))})}
  p.replaceChildren(el('div',{class:'wrap'},el('button',{class:'bare',text:'All clients',onclick:()=>{open='';sel=null;draw()}}),
    el('div',{class:'head',style:'margin-top:8px'},el('div',{},el('h1',{text:wname(w)})),el('span',{class:'push'},el('button',{text:'Edit',onclick:()=>ward(w)}))),
    el('div',{class:'panes',role:'group','aria-label':wname(w)},[['pieces','Pieces',inW(w).length],['looks','Looks',every.length],['packing','Packing',tripsOf(w).length]].map(([k,n,c])=>el('button',{'aria-pressed':String(part==k),onclick:()=>{part=k;draw()}},n,' ',el('span',{text:c})))),...body.filter(Boolean)),...more);
  const b=p.querySelector('.subs'),c=b?.querySelector('[aria-pressed=true]');if(b){b.scrollLeft=slid;if(c.offsetLeft-b.offsetLeft+c.offsetWidth>b.scrollLeft+b.clientWidth||c.offsetLeft-b.offsetLeft<b.scrollLeft)b.scrollLeft=c.offsetLeft-b.offsetLeft-60}}
async function copyList(w){const l=toBuy(w),t=[`Shopping list for ${wname(w)}`,...l.map(({it,size})=>`${it.name}${it.brand?', '+it.brand:''}${size?', size '+size:''}${it.price!=null?', '+money(it.price):''}${web(it.link)?'\n'+web(it.link):''}`),`Total ${money(l.reduce((s,r)=>s+(r.it.price||0),0))}`,...stores(l.map(r=>({...r,size:matchSize(r.it.variants,r.size)}))).filter(s=>s.url).map(s=>`${s.name} cart, sizes filled in:\n${s.url}`)].join('\n\n');
  try{await navigator.clipboard.writeText(t);say('Shopping list copied. Paste it into a text or email.')}catch{say('Copying was blocked here. The lookbook PDF includes the same list.')}}

/* ---------- cart ---------- */
const wantSize=(it,w)=>it.size||(w&&(sizeFor(w,it)||(it.type=='Accessories'&&/belt/i.test(it.name)&&(w.sizes?.bottom||'').split(/[x×\/ ]/i)[0])||(it.type=='Accessories'&&/sock/i.test(it.name)&&w.sizes?.shoe?(parseFloat(w.sizes.shoe)>9?'L':'M'):'')))||'';
async function addCart(ids,wid=''){
  const w=byId('wardrobes',wid),add=[...new Set(ids)].map(item).filter(i=>i&&!S.cart.some(c=>c.item==i.id&&(c.wardrobe||'')==wid));
  if(!add.length){say('Already in the cart.');return}
  try{for(const it of add){const want=wantSize(it,w);await put('cart',it.id+'~'+(wid||'me'),{item:it.id,wardrobe:wid,size:it.variants?.length?matchSize(it.variants,want):want,qty:1,added:Date.now()})}say(`${n1(add.length,'piece')} added to the cart.`)}catch(e){say(saveFail(e))}}
const cartLines=()=>S.cart.map(c=>({...c,it:item(c.item)})).filter(c=>c.it);
function drawCart(){
  const all=cartLines(),ws=[...new Set(all.map(c=>c.wardrobe||''))];if(F.cw!='*'&&!ws.includes(F.cw))F.cw='*';
  const l=all.filter(c=>F.cw=='*'||(c.wardrobe||'')==F.cw).sort((a,b)=>a.added-b.added),g=stores(l),p=$('p-cart'),upd=(c,d)=>patch('cart',c.id,d).catch(e=>say(saveFail(e))),pcs=l.reduce((s,c)=>s+c.qty,0);
  const row=c=>{const v=c.it.variants,out=soldOut(c.it,c.size),w=byId('wardrobes',c.wardrobe);
    return el('li',{},el('button',{class:'cth','aria-label':'Open '+c.it.name,onclick:()=>piece(c.it)},el('img',{src:src(c.it),alt:''})),
      el('div',{class:'cin'},el('b',{text:c.it.name}),el('span',{class:'sm q',text:[c.it.price!=null?money(c.it.price):'',w?wname(w):''].filter(Boolean).join(' · ')}),
        el('div',{class:'flex'},v?.length==1?el('span',{class:'sm',text:'One size'}):v?.length?pickSel('Size of '+c.it.name,[['','Choose size'],...v.map(x=>[x.l,x.l+(x.a===0?' (sold out when checked)':'')])],c.size,x=>upd(c,{size:x})):el('input',{'aria-label':'Size of '+c.it.name,placeholder:'Size',value:c.size,onchange:e=>upd(c,{size:e.target.value.trim()})}),
          el('span',{class:'qty'},el('button',{'aria-label':'One less '+c.it.name,text:'−',disabled:c.qty<2,onclick:()=>upd(c,{qty:c.qty-1})}),el('span',{text:c.qty}),el('button',{'aria-label':'One more '+c.it.name,text:'+',onclick:()=>upd(c,{qty:c.qty+1})})),
          el('button',{class:'bare',text:'Remove',onclick:()=>drop('cart',c.id).catch(e=>say(saveFail(e)))})),
        out?el('span',{class:'sm err',text:'Sold out in this size when last checked. The store may have restocked.'}):null,
        !c.code&&web(c.it.link)?el('a',{class:'sm',href:web(c.it.link),target:'_blank',rel:'noopener',text:v?.length?'Choose a size above, or open the store page':'Add this one on the store page'}):null))};
  p.replaceChildren(el('div',{class:'head'},el('div',{},el('h1',{text:'Cart'}),el('p',{text:l.length?`${n1(pcs,'piece')} from ${n1(g.length,'store')}, ${money(g.reduce((s,x)=>s+x.total,0))} before shipping and tax`:'One list across every store'})),ws.length>1?el('span',{class:'push'},pickSel('Cart for',[['*','Everyone'],...ws.map(w=>[w,w?wname(byId('wardrobes',w)):'No client'])],F.cw,v=>{F.cw=v;draw()})):null),
    ...(l.length?[el('div',{class:'flex',style:'margin-bottom:14px'},el('button',{class:'go',text:'Create invoice',onclick:()=>bill()}),NET?el('button',{text:'Refresh prices',onclick:e=>refresh(l,e.target)}):null,seen(l)?el('span',{class:'sm q',text:'Prices checked '+new Date(seen(l)).toLocaleDateString('en-US',{month:'short',day:'numeric'})}):null),el('p',{class:'q',style:'max-width:64ch',text:'Each store opens with the pieces and sizes already in its cart. You review and pay there. Nothing is bought or charged in this app.'}),
      ...g.map(s=>el('section',{class:'store'},el('div',{class:'flex'},el('h2',{text:s.name}),el('span',{class:'push',text:money(s.total)})),el('ul',{},s.lines.map(row)),
        el('div',{class:'flex'},s.url?el('a',{class:'btn go',href:s.url,target:'_blank',rel:'noopener',text:`Open filled cart (${s.ready})`}):null,s.host?el('button',{text:'Mark as ordered',onclick:e=>sure(e.target,'Tap again once you have paid')&&ordered(s)}):null,
          s.url&&s.ready<s.lines.length?el('span',{class:'sm q',text:`${n1(s.lines.length-s.ready,'piece')} still to add by hand`}):null)))]
      :[el('div',{class:'empty'},el('h2',{text:'The cart is empty'}),el('p',{text:'Add a whole look, everything a client still needs to buy, or single pieces from the wardrobe.'}),el('button',{class:'go',text:'Choose pieces',onclick:()=>{go('wardrobe');sel=new Set;draw()}}))]))}
const seen=l=>{const c=l.map(x=>x.it.checked).filter(Boolean);return c.length==l.length?Math.min(...c):0};
async function refresh(l,b){const its=[...new Set(l.map(x=>x.it.id))].map(item).filter(Boolean);b.disabled=true;let up=[],miss=[];
  for(const[i,it]of its.entries()){b.textContent=`Checking ${i+1} of ${its.length}`;try{if(!canLook(it.link))throw 0;const d=changes(it,await lookup(it.link));if(d.price!=null&&d.price!=it.price)up.push(`${it.name} is now ${money(d.price)}`);await patch('items',it.id,d)}catch{miss.push(it.name)}}
  say([up.length?up.slice(0,2).join('. ')+(up.length>2?`, and ${up.length-2} more changed`:''):miss.length<its.length?'Prices are up to date':'',miss.length?`${n1(miss.length,'piece')} could not be checked`:''].filter(Boolean).join('. ')+'.');draw()}
async function ordered(s){try{for(const w of new Set(s.lines.map(l=>l.wardrobe).filter(Boolean))){const d=byId('wardrobes',w),ids=s.lines.filter(l=>l.wardrobe==w).map(l=>l.item);if(d)await patch('wardrobes',w,{pieces:d.pieces.map(p=>ids.includes(p.id)&&p.s!='Owned'?{...p,s:'Ordered'}:p)})}
  for(const l of s.lines)await drop('cart',l.id);say(`${s.name} marked as ordered.`)}catch(e){say(saveFail(e))}}

/* ---------- drawing the current tab ---------- */
const TABS=[...document.querySelectorAll('[data-tab]')].map(b=>b.dataset.tab);   // the installed app adds Settings
function draw(){
  if(!ready)return;$('p-load').hidden=true;const nc=cartLines().reduce((s,c)=>s+c.qty,0);$('cn').textContent=nc||'';$('cn').hidden=!nc;for(const t of TABS){$('p-'+t).hidden=t!=tab;document.querySelector(`[data-tab=${t}]`).toggleAttribute('aria-current',false);if(t==tab)document.querySelector(`[data-tab=${t}]`).setAttribute('aria-current','page')}
  ({wardrobe:drawWardrobe,looks:drawLooks,clients:drawClients,cart:drawCart})[tab]?.();
  const a=$('act');a.hidden=!(sel&&sel.size&&tab=='wardrobe');if(!a.hidden){const s=el('select',{'aria-label':'Add to a collection or client',style:'width:auto;max-width:190px;color:var(--navy);border-radius:23px',onchange:async e=>{const v=e.target.value,ids=[...sel];if(v=='+s'){e.target.value='';return editSub(null,ids)}if(v=='+w'){sel=null;return ward(null,ids)}
    const s=byId('subs',v);if(s){const add=ids.filter(i=>!s.pieces.includes(i));sel=null;await patch('subs',s.id,{pieces:[...s.pieces,...add]}).then(()=>say(add.length?`${n1(add.length,'piece')} added to ${s.name}.`:`Already in ${s.name}.`),e=>say(saveFail(e)));return draw()}
    const w=byId('wardrobes',v);if(!w)return;const add=[...sel].filter(i=>!w.pieces.some(p=>p.id==i));sel=null;await giveTo(w,add).then(()=>say(add.length?`${n1(add.length,'piece')} added to ${wname(w)}.`:`Already with ${wname(w)}.`),e=>say(saveFail(e)));draw()}});s.append(new Option('Add to…',''),el('optgroup',{label:'Collections'},subs().filter(x=>x.id!=F.sub).map(x=>new Option(x.name,x.id)),new Option('New collection…','+s')),el('optgroup',{label:'Clients'},clients().map(w=>new Option(wname(w),w.id)),new Option('New client…','+w')));const from=byId('subs',F.sub);
    a.replaceChildren(el('div',{class:'flex'},el('span',{text:sel.size+' selected'}),el('span',{class:'flex push'},s,from?el('button',{text:'Remove from '+from.name,onclick:()=>{const ids=[...sel];sel=null;patch('subs',from.id,{pieces:from.pieces.filter(i=>!ids.includes(i))}).then(()=>say(`${n1(ids.length,'piece')} removed from ${from.name}. Still in the master wardrobe.`),e=>say(saveFail(e))).then(draw)}}):null,el('button',{text:'Tags',onclick:()=>tagPieces([...sel])}),sel.size>1?(g=>g&&[...sel].every(i=>item(i)?.group==g)?el('button',{text:'Ungroup colors',onclick:()=>ungroup([...sel])}):el('button',{text:'Group colors',onclick:()=>groupColors([...sel])}))(item([...sel][0])?.group):null,el('button',{text:'Add to cart',onclick:()=>{const ids=[...sel];sel=null;addCart(ids).then(draw)}}),el('button',{class:'go',text:'Make a look',onclick:()=>{const ids=[...sel];sel=null;draw();editLook(null,{ids})}}))))}}
const go=t=>{if(t==tab&&t=='clients')open=trip='';if(t==tab&&t=='wardrobe')F.sub='';tab=t;sel=null;if(location.hash!='#'+t)history.replaceState(null,'','#'+t);draw();scrollTo(0,0)};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
const fromHash=()=>{const t=location.hash.slice(1);if(TABS.includes(t)&&t!=tab){tab=t;draw()}};fromHash();addEventListener('hashchange',fromHash);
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
let addTo=null,dirty=false;   // addTo: the piece a new color is being added to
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
  dirty=false;const from=!old&&addTo?item(addTo):null;if(from){$('pT').textContent=`New color of ${lineName(kin(from))}`;$('fName').value=lineName(kin(from));$('fType').value=from.type;$('fBrand').value=from.brand||'';$('fPrice').value=from.price??'';$('fSize').value=from.size||'';touched=new Set(['fName','fType','fBrand'])}
  $('pColL').hidden=!old;if(old){const l=kin(it);$('pOut').hidden=l.length<2;$('pCol').replaceChildren(...l.map(i=>el('button',{type:'button','aria-label':color(i)||i.name,title:color(i)||i.name,'aria-pressed':String(i.id==it.id),onclick:()=>{if(i.id==it.id)return;if(dirty)return err('pErr','Save or cancel your changes first.');shown.set(i.group,i.id);piece(i)}},el('img',{src:src(i),alt:''}))),el('button',{type:'button',class:'plus','aria-label':'Add a color',title:'Add a color',text:'+',onclick:()=>{if(dirty)return err('pErr','Save or cancel your changes first.');addTo=it.id;$('file').value='';$('file').click()}}))}
  $('pCart').hidden=!old;$('pInL').hidden=old||!S.wardrobes.length;opts($('fIn'),[['','Master wardrobe only'],...clientList()],tab=='clients'?open:'');
  pTags=Object.fromEntries(Object.keys(GROUPS).filter(g=>it?.[g]).map(g=>[g,it[g]]));$('pTagD').open=false;showTags();
  pSubs=new Set(old?S.subs.filter(s=>s.pieces.includes(it.id)).map(s=>s.id):from?S.subs.filter(s=>s.pieces.includes(from.id)).map(s=>s.id):tab=='wardrobe'&&F.sub?[F.sub]:[]);$('pSubL').hidden=!S.subs.length;$('pSub').replaceChildren(...subs().map(s=>el('button',{type:'button','aria-pressed':String(pSubs.has(s.id)),text:s.name,onclick:e=>{pSubs.has(s.id)?pSubs.delete(s.id):pSubs.add(s.id);e.currentTarget.ariaPressed=pSubs.has(s.id)}})));
  const u=old?uses(it.id):[],ws=old?S.wardrobes.filter(w=>w.pieces.some(p=>p.id==it.id)):[];$('pUse').hidden=!old;$('pUse').textContent=old?[u.length?`In ${n1(u.length,'look')}`:'Not in a look yet',ws.length?`with ${ws.map(wname).join('; ')}`:''].filter(Boolean).join(', ')+(u.length&&it.price?`. ${money(Math.round(it.price/u.length))} per look.`:'.'):'';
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
$('pCart').onclick=()=>{const id=cur.id,w=tab=='clients'?open:'';$('dPiece').close();addCart([id],w)};
$('pCancel').onclick=()=>cur?$('dPiece').close():next();$('dPiece').onclose=()=>{job++;last=null;queue=[];addTo=null;if(tab=='wardrobe')draw()};
$('pForm').addEventListener('input',()=>dirty=true);for(const b of['pTagB','pSub'])$(b).addEventListener('click',()=>dirty=true);
$('pOut').onclick=async()=>{const it=cur;try{await patch('items',it.id,{group:''});$('dPiece').close();say(`${it.name} is on its own again.`)}catch(x){err('pErr',saveFail(x))}};
$('pForm').onsubmit=async e=>{
  e.preventDefault();err('pErr');const pr=price($('fPrice').value),lk=web($('fLink').value),bad=(t,i)=>{err('pErr',t);$(i).focus()};
  if(!$('fType').value)return bad('Choose a type so the piece lands in the right section.','fType');if(Number.isNaN(pr))return bad('Enter the price as a number, such as 49.99.','fPrice');if($('fLink').value.trim()&&!lk)return bad('That link does not look like a website. Paste the full address from your browser.','fLink');
  const f={link:lk,name:$('fName').value.trim()||$('fType').value,type:$('fType').value,color:$('fColor').value,brand:$('fBrand').value.trim(),price:pr,size:$('fSize').value.trim(),...pTags},it=cur,my=job,want=new Set(pSubs),file=async id=>{for(const s of S.subs)if(want.has(s.id)!=s.pieces.includes(id))await patch('subs',s.id,{pieces:want.has(s.id)?[...s.pieces,id]:s.pieces.filter(p=>p!=id)})};
  if(found?.link==lk&&found.cur=='USD')Object.assign(f,{...changes(it?.link==lk?it:{},found),price:pr});else if(it&&it.link!=lk)f.variants=[];$('pSave').disabled=true;
  try{
    if(it){await patch('items',it.id,{...f,typeOk:it.typeOk||f.type==it.type&&!!typeOf(f.name)&&typeOf(f.name)!=f.type});await file(it.id)}
    else{const o=trimmed(photo,mask);if(!o){err('pErr','Nothing is left of the piece. Use Undo or Restore first.');return}
      const blob=await new Promise(r=>o.toBlob(r,'image/webp',.9)),id=newId(),row={...f,added:Date.now(),typeOk:true},from=addTo&&item(addTo);busy('Saving',1);
      if(from){const base=lineName(kin(from));row.group=from.group||newId();if(row.name==base&&row.color)row.name=`${base} in ${row.color}`;if(!from.group)await patch('items',from.id,{group:row.group});shown.set(row.group,id)}
      if(db&&assets){const up=await assets.upload(blob);await put('items',id,{...row,photo:up.id})}else if(db)throw Error('no uploads');else{S.items.push({...row,id,local:URL.createObjectURL(blob)});measure();draw()}
      await file(id);const w=byId('wardrobes',$('fIn').value);if(w)await giveTo(w,[id],{project:w.id==open?F.proj:''})}
    if(my==job)it?$('dPiece').close():next()
  }catch(x){console.error(x);if(my==job)err('pErr',saveFail(x))}finally{if(my==job){busy();$('pSave').disabled=false}}};
$('pDel').onclick=async()=>{const it=cur,n=uses(it.id).length;if(!sure($('pDel'),n?`It leaves ${n1(n,'look')} too. Tap again to delete`:'Tap again to delete for good'))return;
  try{for(const l of uses(it.id))await patch('looks',l.id,{pieces:l.pieces.filter(p=>p.id!=it.id)});for(const w of S.wardrobes)if(w.pieces.some(p=>p.id==it.id))await takeFrom(w,it.id);
    for(const s of S.subs)if(s.pieces.includes(it.id))await patch('subs',s.id,{pieces:s.pieces.filter(p=>p!=it.id)});
    for(const c of S.cart.filter(c=>c.item==it.id))await drop('cart',c.id);for(const t of S.trips)if(t.rows.some(r=>r.piece==it.id))await patch('trips',t.id,{rows:t.rows.map(r=>r.piece==it.id?{...r,piece:'',packed:false}:r)});await drop('items',it.id);if(it.photo)assets?.delete(it.photo).catch(()=>{});$('dPiece').close()}catch{err('pErr','That did not get deleted. Try again.')}};

/* ---------- client form and piece picker ---------- */
let curW=null,withIds=[];
function ward(w,ids=[]){curW=w;withIds=ids;err('wErr');unsure($('wDel'));$('wT').textContent=w?.self?'Your details':w?'Edit client':'New client';const t=w?.target||0;opts($('wTarget'),PACK.some(p=>p[0]==t)?PACK:[...PACK,[t,`${t} looks`]],t);$('wPackL').hidden=$('wBudL').hidden=!!w?.self;
  $('wClient').value=w?.client||'';$('wBrief').value=w?.brief||'';$('wTop').value=w?.sizes?.top||'';$('wBot').value=w?.sizes?.bottom||'';$('wShoe').value=w?.sizes?.shoe||'';$('wBudget').value=w?.budget??'';$('wDel').hidden=!w||!!w.self;$('dWard').showModal()}
$('wForm').onsubmit=async e=>{e.preventDefault();const b=price($('wBudget').value),v=i=>$(i).value.trim();if(Number.isNaN(b))return err('wErr','Enter the budget as a number, such as 1500.');if(!v('wClient')&&!(curW&&!curW.client)){$('wClient').focus();return err('wErr','Add a name.')}
  if(v('wClient')&&S.wardrobes.some(w=>w.id!=curW?.id&&(w.client||'').toLowerCase()==v('wClient').toLowerCase()))return err('wErr','There is already a client with that name.');
  const d={client:v('wClient'),target:+$('wTarget').value,brief:v('wBrief'),sizes:{top:v('wTop'),bottom:v('wBot'),shoe:v('wShoe')},budget:b};
  try{if(curW)await patch('wardrobes',curW.id,d);else{const id=newId();await put('wardrobes',id,newClient({...d,pieces:withIds.map(i=>({id:i,s:'To buy'})),added:Date.now()}));if(tab!='clients')go('clients');showClient(id)}$('dWard').close()}catch(x){err('wErr',saveFail(x))}};
$('wDel').onclick=async()=>{const w=curW;if(!sure($('wDel'),'Looks and lists move to Me. Tap again'))return;try{for(const l of looksOf(w))await patch('looks',l.id,{wardrobe:ME,project:''});for(const t of S.trips.filter(t=>t.client==w.id))await patch('trips',t.id,{client:ME});await drop('wardrobes',w.id);open='';$('dWard').close();draw()}catch(x){err('wErr',saveFail(x))}};
let kW,kSet;function choose(w){kW=w;kSet=new Set;$('kFind').value='';opts($('kType'),[['','All types'],...TYPES]);const pr=w.projects.find(x=>x.id==F.proj);$('kT').textContent=pr?'Add to '+pr.name:w.self?'Add your pieces':'Add pieces for '+wname(w);pickGrid();$('dPick').showModal()}
function pickGrid(){const pr=kW.projects.find(x=>x.id==F.proj),q=$('kFind').value.toLowerCase(),t=$('kType').value,l=S.items.filter(i=>!(pr?pr.pieces.includes(i.id):kW.pieces.some(p=>p.id==i.id))&&(!t||i.type==t)&&(!q||words(i).includes(q))).sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type));
  $('kGrid').replaceChildren(...l.length?l.map(i=>el('button',{type:'button',class:kSet.has(i.id)?'on':'','aria-pressed':String(kSet.has(i.id)),onclick:()=>{kSet.has(i.id)?kSet.delete(i.id):kSet.add(i.id);pickGrid()}},el('span',{class:'ph'},el('img',{src:src(i),alt:''})),el('span',{class:'tick'}),i.name)):[el('p',{class:'q',text:'Every matching piece is already here.'})]);$('kGo').textContent=kSet.size?`Add ${n1(kSet.size,'piece')}`:'Add';$('kGo').disabled=!kSet.size}
$('kFind').oninput=$('kType').onchange=pickGrid;$('kGo').onclick=async()=>{const w=byId('wardrobes',kW.id);try{await giveTo(w,[...kSet],{project:F.proj});$('dPick').close()}catch(x){say(saveFail(x))}};

/* ---------- form for a collection, or for a client's project: a name, and taps to say what is in it ---------- */
let sW=null,sC=null,sSet=new Set,sFirst=new Set;   // sC: the client, when it is a project
const sFrom=()=>sC?S.items.filter(i=>sC.pieces.some(p=>p.id==i.id)):S.items;
function editSub(s,ids,c=null){sW=s;sC=c;const kind=c?'project':'collection';$('sName').placeholder=c?'Fall capsule, Paris, Photoshoot':'Winter, Beach, Date night';$('sSave').textContent='Save '+kind;sSet=new Set(ids||(s?inSub(s).map(i=>i.id):[]));sFirst=new Set(sSet);err('sErr');unsure($('sDel'));$('sT').textContent=(s?'Edit ':'New ')+kind;$('sName').value=s?.name||'';$('sFind').value='';opts($('sType'),[['','All types'],...TYPES.filter(t=>sFrom().some(i=>i.type==t))]);$('sDel').hidden=!s;$('sDel').textContent=`Delete this ${kind}`;subGrid();$('dSub').showModal();$('dSub').scrollTop=0}
const subCount=()=>{$('sN').textContent=sSet.size?n1(sSet.size,'piece')+' chosen':'Tap the pieces that belong in it'};
function subGrid(){const q=$('sFind').value.toLowerCase(),t=$('sType').value,l=sFrom().filter(i=>(!t||i.type==t)&&(!q||words(i).includes(q))).sort((a,b)=>sFirst.has(b.id)-sFirst.has(a.id)||TYPES.indexOf(a.type)-TYPES.indexOf(b.type));subCount();
  $('sGrid').replaceChildren(...l.length?l.map(i=>el('button',{type:'button',class:sSet.has(i.id)?'on':'','aria-pressed':String(sSet.has(i.id)),onclick:e=>{const on=!sSet.has(i.id),b=e.currentTarget;on?sSet.add(i.id):sSet.delete(i.id);b.classList.toggle('on',on);b.ariaPressed=on;subCount()}},el('span',{class:'ph'},el('img',{src:src(i),alt:''})),el('span',{class:'tick'}),i.name)):[el('p',{class:'q',text:'No pieces match.'})])}
$('sFind').oninput=$('sType').onchange=subGrid;$('sFind').onkeydown=e=>{if(e.key=='Enter')e.preventDefault()};
$('sForm').onsubmit=async e=>{e.preventDefault();const name=$('sName').value.trim(),same=(sC?.projects||S.subs).some(s=>s.id!=sW?.id&&s.name.toLowerCase()==name.toLowerCase());if(!name||same||name.toLowerCase()==(sC?'all':'master')){err('sErr',!name?'Give it a name.':'That name is taken.');$('sName').focus();return}
  const d={name,pieces:[...sSet]},id=sW?.id||newId();if(sC){const w=byId('wardrobes',sC.id);try{await patch('wardrobes',w.id,{projects:sW?w.projects.map(x=>x.id==id?{...x,...d}:x):[...w.projects,{id,...d}]});F.proj=id;$('dSub').close();draw()}catch(x){err('sErr',saveFail(x))}return}
  try{await(sW?patch('subs',id,d):put('subs',id,{...d,added:Date.now()}));$('dSub').close();tab='wardrobe';if(!sW){Object.assign(F,{q:'',type:'',color:''});clearTags()}setSub(id);scrollTo(0,0)}catch(x){err('sErr',saveFail(x))}};
$('sDel').onclick=async()=>{const s=sW;if(!sure($('sDel'),'The pieces are kept. Tap again to delete'))return;
  if(sC){const w=byId('wardrobes',sC.id);try{for(const l of S.looks.filter(l=>l.project==s.id))await patch('looks',l.id,{project:''});F.proj='';await patch('wardrobes',w.id,{projects:w.projects.filter(x=>x.id!=s.id)});$('dSub').close();draw()}catch(x){err('sErr',saveFail(x))}return}
  try{await drop('subs',s.id);$('dSub').close();setSub('')}catch(x){err('sErr',saveFail(x))}};

/* ---------- outfit board ---------- */
let L=null,on=-1,hist=[];opts($('lStat'),LSTAT);
const pool=()=>{const w=byId('wardrobes',$('lWard').value);if(L?.trip){const t=byId('trips',L.trip);if(t)return onList(t)}return within(w?inW(w).filter(p=>p.s!='Returning').map(p=>p.it):S.items,$('bSub').value)};
function editLook(l,o={}){
  L=l?JSON.parse(JSON.stringify(l)):{id:'',pieces:[],...o.draft};L.pieces=L.pieces.filter(p=>item(p.id));L.hand=!!L.pieces.length;on=-1;hist=[];err('lErr');unsure($('lDel'));
  $('lT').textContent=L.id?'Edit look':'New look';opts($('lWard'),[['','No client'],...clientList()],byId('trips',L.trip||o.trip)?tripClient(byId('trips',L.trip||o.trip))?.id:L.wardrobe||o.wardrobe||'');if(!$('lWard').value)$('lWard').value='';opts($('bSub'),[['','All collections'],...subs().map(s=>[s.id,s.name])],!l&&!o.trip&&tab=='wardrobe'?F.sub:'');if(o.trip)L.trip=o.trip;const listed=!!byId('trips',L.trip);$('lWard').closest('label').hidden=listed;$('bSub').hidden=listed||!S.subs.length;projects(L.project||o.project||'');
  $('lName').value=L.name||'';$('lOcc').value=L.occasion||'';$('lStat').value=L.status||LSTAT[0];$('lNote').value=L.note||'';$('lDel').hidden=$('lDup').hidden=!L.id;
  if(!$('dLook').open)$('dLook').showModal();$('dLook').scrollTop=0;if(o.ids){L.pieces=o.ids.map(id=>({id}));relay()}strip();show()}
const projects=v=>{const l=byId('wardrobes',$('lWard').value)?.projects||[];opts($('lProj'),[['','None'],...l.map(x=>[x.id,x.name])],l.some(x=>x.id==v)?v:'');$('lProjL').hidden=!l.length};
const relay=()=>{L.pieces=arrange(L.pieces.map(p=>({id:p.id,type:item(p.id).type,ar:ar(p.id)})));L.hand=false;on=-1};
const snap=()=>{hist.push(JSON.stringify(L.pieces));if(hist.length>40)hist.shift()};
function show(){
  const b=$('bd');b.replaceChildren(...board(L).children);if(!L.pieces.length)b.append(el('p',{text:'Tap pieces to add them, or use Suggest pieces for a full outfit.'}));
  [...b.querySelectorAll('img')].forEach((im,i)=>{im.tabIndex=0;im.classList.toggle('sel',i==on);im.onfocus=()=>pickOn(i)});
  $('bSel').hidden=on<0;$('bUndo').disabled=!hist.length;$('bMix').disabled=L.pieces.length<2;const c=L.pieces.reduce((s,p)=>s+(item(p.id)?.price||0),0);
  $('bInfo').textContent=L.pieces.length?`${n1(L.pieces.length,'piece')}${c?', '+money(c):''}. Drag to move, pinch to resize. Pieces can overlap, and the one you move goes on top.`:'Looks lay flat on white, like a stylist’s board.'}
const pickOn=i=>{on=i;[...$('bd').querySelectorAll('img')].forEach((m,j)=>m.classList.toggle('sel',i==j));$('bSel').hidden=i<0};
function strip(){const p=pool(),ts=TYPES.filter(t=>p.some(i=>i.type==t)),v=$('bType').value;opts($('bType'),[['','All pieces'],...ts],ts.includes(v)?v:'');stripRow()}
function stripRow(){const t=$('bType').value,l=pool().filter(i=>!t||i.type==t).sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type));
  $('bStrip').replaceChildren(...l.length?l.map(i=>{const has=L.pieces.some(p=>p.id==i.id);return el('button',{type:'button',class:has?'on':'','aria-label':(has?'Remove ':'Add ')+i.name,title:i.name,onclick:()=>toggle(i.id)},el('span',{class:'ph'},el('img',{src:src(i),alt:''})),el('span',{class:'tick'}))}):[el('p',{class:'q sm',text:byId('trips',L.trip)?'Choose pieces on the packing list first.':$('bSub').value?'No pieces here from '+byId('subs',$('bSub').value).name+'.':'No pieces here yet.'})])}
$('bType').onchange=stripRow;$('bSub').onchange=strip;$('lWard').onchange=()=>{projects('');strip()};
function toggle(id){snap();const x=$('bStrip').scrollLeft;const had=L.pieces.some(p=>p.id==id);L.pieces=L.pieces.filter(p=>p.id!=id);
  if(!L.hand){if(!had)L.pieces.push({id});relay()}else if(!had){const p=place(id,item(id).type,ar(id));L.pieces.push(p);L.pieces[L.pieces.length-1]=settle(L.pieces,L.pieces.length-1,pic)||p;on=-1}else on=-1;
  stripRow();$('bStrip').scrollLeft=x;show()}
// Colors that sit well together: neutrals go with everything, at most one strong color, some contrast
function harmony(l){let s=0;const c=l.map(color),bold=new Set(c.filter(x=>x&&!NEUTRAL.has(x)));s-=Math.max(0,bold.size-1)*3;
  const t=l.find(i=>i.type=='Tops'),b=l.find(i=>i.type=='Bottoms'),o=l.find(i=>i.type=='Outerwear');if(t&&b)s+=color(t)==color(b)?-1.5:1;if(o&&t)s+=color(o)==color(t)?-1.5:.8;if(o&&b&&color(o)==color(b)&&color(o)!='Navy')s-=.6;
  const dark=x=>['Black','Charcoal','Navy','Brown','Burgundy'].includes(x);if(t&&b&&dark(color(t))!=dark(color(b)))s+=.8;if(c.includes('Brown')&&c.includes('Black'))s-=.8;for(const i of l)s-=uses(i.id).length*.25;
  const g=l.map(tagsOf),lv=g.flatMap(x=>x.dress.map(d=>GROUPS.dress[1].indexOf(d))),wx=g.map(x=>x.weather).filter(x=>x.length);   // keep to one level of dress, and pieces that suit the same day
  if(lv.length)s-=Math.max(0,Math.max(...lv)-Math.min(...lv)-1)*3;if(wx.length>1&&!GROUPS.weather[1].some(w=>wx.every(x=>x.includes(w))))s-=2;return s}
function suggest(){
  const p=pool(),of=t=>p.filter(i=>i.type==t),R=Math.random,auto=L.auto,base=auto?[]:L.pieces.map(q=>item(q.id));
  const need=t=>!base.some(i=>i.type==t)&&of(t).length,one=t=>of(t)[R()*of(t).length|0];let best=null,top=-1/0;
  for(let n=0;n<260;n++){const l=[...base],dress=l.some(i=>i.type=='Dresses')||(need('Dresses')&&!l.some(i=>i.type=='Tops'||i.type=='Bottoms')&&R()<.4);
    if(dress){if(!l.some(i=>i.type=='Dresses'))l.push(one('Dresses'))}else{if(need('Tops'))l.push(one('Tops'));if(need('Bottoms'))l.push(one('Bottoms'))}
    if(need('Shoes'))l.push(one('Shoes'));if(need('Outerwear')&&R()<.6)l.push(one('Outerwear'));for(const t of['Accessories','Bags','Hats'])if(need(t)&&R()<.45)l.push(one(t));
    const s=harmony(l)+R()*1.6+l.length*.12;if(s>top){top=s;best=l}}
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
const readLook=()=>({trip:L.trip||'',name:$('lName').value.trim(),occasion:$('lOcc').value.trim(),wardrobe:$('lWard').value,project:$('lProj').value,status:$('lStat').value,note:$('lNote').value.trim(),pieces:L.pieces.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),w:+p.w.toFixed(2),r:+p.r.toFixed(1)}))});
$('lSave').onclick=async()=>{const d=readLook();if(!d.pieces.length)return err('lErr','Add at least one piece to the board.');d.name||=d.occasion||`Look ${S.looks.length+1}`;d.added=L.added||Date.now();$('lSave').disabled=true;
  try{await put('looks',L.id||newId(),d);const w=byId('wardrobes',d.wardrobe);if(w)await giveTo(w,d.pieces.map(p=>p.id),{project:d.project,...(d.trip&&{owned:true})});$('dLook').close()}catch(x){err('lErr',saveFail(x))}finally{$('lSave').disabled=false}};
$('lDup').onclick=()=>{const d=readLook();editLook(null,{draft:{...d,name:d.name+' copy',status:LSTAT[0]}});say('This is a copy. Save it to keep both.')};
$('lDel').onclick=async()=>{if(!sure($('lDel'),'Tap again to delete'))return;try{await drop('looks',L.id);$('dLook').close()}catch(x){err('lErr',saveFail(x))}};
const fname=t=>t.replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim()||'Look';
async function save(filename,blob,e){if(!dl){err(e,'Downloads are not available in this view. Open the studio in the Claude app or on claude.ai to save files.');return false}try{await dl.save({filename,data:blob});return true}catch(x){if(!/cancel|declin|abort/i.test((x?.code||'')+(x?.message||'')))err(e,'The file did not save. Try again.');return false}}
$('lImg').onclick=async()=>{err('lErr');if(!L.pieces.length)return err('lErr','Add at least one piece to the board.');save(fname($('lName').value||'Look')+'.jpg',await boardImage(L,pic),'lErr')};
$('lCart').onclick=()=>{if(!L.pieces.length)return err('lErr','Add at least one piece to the board.');const w=byId('wardrobes',$('lWard').value);addCart(L.pieces.map(p=>p.id).filter(id=>!['Owned','Ordered','Delivered'].includes(w?.pieces.find(q=>q.id==id)?.s)),w?.id||'')};
$('dLook').onclose=()=>{L=null};

/* ---------- lookbook ---------- */
let bw=null;function book(w,ls){bw=w;err('oErr');$('oTitle').value=w?.title||(w?'Lookbook':'Selected looks');$('oNote').value='';$('oShop').checked=!!w&&toBuy(w).length>0;$('oShop').closest('label').hidden=!w||!toBuy(w).length;
  $('oLooks').replaceChildren(...ls.map(l=>el('label',{class:'chk'},el('input',{type:'checkbox',value:l.id,checked:l.status!='Needs changes'}),el('span',{text:l.name+(l.status&&l.status!='Draft'?`, ${l.status.toLowerCase()}`:'')}))));$('dBook').showModal()}
$('oForm').onsubmit=async e=>{e.preventDefault();err('oErr');const looks=[...$('oLooks').querySelectorAll('input:checked')].map(i=>byId('looks',i.value)).filter(Boolean);if(!looks.length)return err('oErr','Choose at least one look.');
  const b=$('oGo');b.disabled=true;b.textContent='Creating…';try{await Promise.all(S.items.map(load));const clean=i=>({...i,link:web(i.link)}),title=$('oTitle').value.trim()||'Lookbook',file=[bw?.client,/lookbook/i.test(title)?title:title+' lookbook'].filter(Boolean).join(' ');
    const f=await lookbook({title,client:bw?.client,note:$('oNote').value.trim(),looks,items:S.items.map(clean),img:pic,prices:$('oPrice').checked,shop:bw&&$('oShop').checked?toBuy(bw).map(r=>({...r,it:clean(r.it)})):[],carts:bw&&$('oShop').checked?stores(toBuy(bw).map(r=>({...r,size:matchSize(r.it.variants,wantSize(r.it,bw))}))).filter(s=>s.url):[]});
    if(await save(fname(file)+'.pdf',f,'oErr'))$('dBook').close()}catch(x){console.error(x);err('oErr','The PDF could not be created. Try again.')}finally{b.disabled=false;b.textContent='Create PDF'}};

/* ---------- invoice ---------- */
opts($('iArea'),Object.entries(AREAS).map(([k,v])=>[k,k=='custom'||k=='none'?v[0]:`${v[0]}, ${v[1]}%`]));
const num=i=>price($(i).value)||0,iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),conf=()=>byId('settings','invoice')||{};
const lines=()=>cartLines().filter(c=>$('iWho').value=='*'||(c.wardrobe||'')==$('iWho').value).sort((a,b)=>a.added-b.added);
const reckon=()=>{const a=AREAS[$('iArea').value],own=$('iArea').value=='custom';return tally({lines:lines(),full:own?num('iFull'):a[1],small:own?($('iSmall').value.trim()?num('iSmall'):num('iFull')):a[2],shipping:num('iShip'),shipTax:$('iShipT').checked,fee:num('iFee'),feeTax:$('iFeeT').checked})};
function bill(){const s=conf(),ws=[...new Set(cartLines().map(c=>c.wardrobe||''))],y=new Date().getFullYear();err('iErr');
  opts($('iWho'),[...(ws.length>1?[['*','Everything in the cart']]:[]),...ws.map(w=>[w,w?wname(byId('wardrobes',w)):'No client'])],F.cw!='*'?F.cw:ws.find(Boolean)??ws[0]);who();
  $('iNum').value=`${y}-${String((s.year==y?s.last||0:0)+1).padStart(3,'0')}`;$('iDate').value=iso(new Date());$('iDue').value=iso(new Date(Date.now()+14*864e5));$('iPaid').value='';$('iFee').value=$('iShip').value=$('iNote').value='';
  $('iArea').value=AREAS[s.area]?s.area:'nyc';$('iFull').value=s.full??'';$('iSmall').value=s.small??'';$('iShipT').checked=s.shipTax??true;$('iFeeT').checked=!!s.feeTax;$('iPay').value=s.pay||'';$('iFrom').value=s.from||'The High Profile';$('iCon').value=s.contact||'';sumUp();$('dInv').showModal();$('dInv').scrollTop=0}
function who(){const w=byId('wardrobes',$('iWho').value);$('iClient').value=(w?.client||'').replace(/ \(example\)$/,'');$('iAddr').value=conf().addresses?.[w?.client]||''}
function sumUp(){$('iRates').hidden=$('iArea').value!='custom';$('iDueL').hidden=!!$('iPaid').value;const t=reckon();$('iSum').textContent=`${n1(t.rows.reduce((s,r)=>s+r.qty,0),'piece')} ${usd(t.goods)}, sales tax ${usd(t.tax)}, total ${usd(t.total)}`}
$('iForm').oninput=e=>{if(e.target.id=='iWho')who();sumUp()};
$('iForm').onsubmit=async e=>{e.preventDefault();err('iErr');const v=i=>$(i).value.trim(),l=lines(),bare=l.filter(c=>c.it.price==null),bad=['iFee','iShip',...($('iArea').value=='custom'?['iFull','iSmall']:[])].find(i=>Number.isNaN(price($(i).value)));
  if(!l.length)return err('iErr','The cart has no pieces for this client.');if(bare.length)return err('iErr',`Add a price first: ${bare.map(c=>c.it.name).slice(0,3).join(', ')}.`);if(bad){$(bad).focus();return err('iErr','Enter amounts and rates as numbers, such as 8.875.')}
  if($('iArea').value=='custom'&&!v('iFull'))return err('iErr','Enter the tax rate, or choose No sales tax.');if(!v('iNum'))return err('iErr','Add an invoice number.');
  const b=$('iGo'),paid=!!v('iPaid'),y=new Date().getFullYear(),w=byId('wardrobes',$('iWho').value),area=$('iArea').value;b.disabled=true;b.textContent='Creating…';
  try{await Promise.all(l.map(c=>load(c.it)));const f=await invoice({t:reckon(),from:v('iFrom')||'The High Profile',contact:v('iCon'),client:v('iClient'),address:v('iAddr'),number:v('iNum'),date:v('iDate'),due:v('iDue'),paid,area:area=='custom'?'':AREAS[area][0],note:v('iNote'),pay:v('iPay'),img:pic});
    if(await save(fname([v('iClient'),paid?'receipt':'invoice',v('iNum')].filter(Boolean).join(' '))+'.pdf',f,'iErr')){const n=+v('iNum').match(new RegExp('^'+y+'-(\\d+)$'))?.[1]||0,s=conf();
      await put('settings','invoice',{year:y,last:Math.max(n,s.year==y?s.last||0:0),area,full:v('iFull'),small:v('iSmall'),shipTax:$('iShipT').checked,feeTax:$('iFeeT').checked,pay:v('iPay'),from:v('iFrom'),contact:v('iCon'),addresses:{...s.addresses,...(w?.client?{[w.client]:v('iAddr')}:{})}}).catch(()=>{});$('dInv').close();say((paid?'Receipt ':'Invoice ')+v('iNum')+' is ready to send.')}}
  catch(x){console.error(x);err('iErr','The PDF could not be created. Try again.')}finally{b.disabled=false;b.textContent='Create PDF'}};

/* ---------- an unsaved look survives an app update ---------- */
let back=null;function resume(){if(back&&S.items.length&&!$('dLook').open){const d=back;back=null;Promise.all(d.pieces.map(p=>item(p.id)).filter(Boolean).map(load)).then(()=>{editLook(d.id?byId('looks',d.id):null,{draft:d});L.pieces=d.pieces.filter(p=>item(p.id));$('lName').value=d.name;$('lNote').value=d.note;$('lOcc').value=d.occasion;show()})}}
hot?.snapshot?.(()=>({tab,open,look:L&&$('dLook').open?{...readLook(),id:L.id,added:L.added}:null}));
const boot=d=>{if(d?.tab){tab=d.tab;open=d.open||'';back=d.look;draw();resume()}};hot?.ready?hot.ready(boot):boot(hot?.data);
