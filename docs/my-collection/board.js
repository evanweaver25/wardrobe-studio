// The outfit board: a 100 x 125 white sheet. A piece is {id,x,y,w,r}: center, width. r (tilt) stays 0: pieces are never angled.
export const W=100,H=125;
// How big a piece reads next to the others (ar = width / height)
function size(type,ar){
  const byH=h=>[h*ar,h];let s;
  if(type=='Bottoms')s=byH(ar>.72?32:66);else if(type=='Dresses')s=byH(74);else if(type=='Outerwear')s=byH(ar<.72?60:50);else if(type=='Tops')s=byH(44);
  else if(type=='Shoes')s=ar>1.35?[34,34/ar]:[29,29/ar];else if(type=='Bags')s=byH(30);else if(type=='Hats')s=[22,22/ar];else if(ar<.36)s=byH(36);else{const k=17/Math.max(ar,1);s=[k*ar,k]}   // a tie reads long, a watch small
  
  const cap=type=='Outerwear'?54:type=='Tops'?50:46;if(s[0]>cap)s=[cap,cap/ar];return s}
/* Lay an outfit out the way stylists' boards do. Two layouts, each also mirrored:
   "worn": the top sits right above the trousers, as on a body, with the jacket beside the shirt, the shoes at the hem and small things between;
   "spread": trousers, then top over accessories over shoes, then jacket, each in a column of its own.
   Nothing touches: pieces sit in rows, rows in columns, with a gap around each. */
const BIG=new Set(['Outerwear','Tops','Bottoms','Dresses']),TIGHT=2.2,GAP=4.5,M=6;
export function arrange(list){
  if(!list.length)return[];
  const R=Math.random,of=t=>list.filter(p=>p.type==t).sort(()=>R()-.5);
  const tops=of('Tops'),outer=of('Outerwear'),low=[...of('Dresses'),...of('Bottoms')],shoes=of('Shoes'),bags=of('Bags'),hats=of('Hats'),small=list.filter(p=>!['Tops','Outerwear','Dresses','Bottoms','Shoes','Bags','Hats'].includes(p.type)).sort(()=>R()-.5);
  if(!low.length||list.length<2)return scatter(list);
  const pairs=(l,n)=>l.reduce((o,p,i)=>(i%n?o.at(-1).push(p):o.push([p]),o),[]);
  // hats and bags share a row, small things go two or three to a row, shoes always end the column
  const extras=n=>[...pairs([...small].sort((a,b)=>a.ar-b.ar),n),...pairs([...hats,...bags],2)];
  const alone=low[0].type=='Dresses',first=tops[0]||(!alone&&outer[0]),rest=[...outer,...tops.slice(1)].filter(p=>p!=first);
  const worn=[{tight:true,rows:[...(first?[[first]]:[]),[low[0]]]},{rows:[...rest.map(p=>[p]),...low.slice(1).map(p=>[p]),...extras(small.length>4?3:2),...pairs(shoes,2)]}];
  const spread=[{rows:low.map(p=>[p])},{rows:[...(first?[[first]]:[]),...pairs([...small].sort((a,b)=>a.ar-b.ar),small.length>4?3:2),...pairs(shoes,1)]},{rows:[...rest.map(p=>[p]),...pairs([...hats,...bags],rest.length?2:1)]}];
  // a crowded side column gives its hats and bags a column of their own
  const wide=[worn[0],{rows:[...rest.map(p=>[p]),...pairs(small,2),...pairs(shoes,2)]},{rows:[...low.slice(1).map(p=>[p]),...pairs([...hats,...bags],1)]}];
  let best=null,top=-1/0;
  for(const[k,cols]of[worn,spread,wide].entries()){const o=lay(cols.filter(c=>c.rows.length),R()<.5);if(!o)continue;const s=o.fill+(k==0?.08:0)+R()*.16;if(s>top){top=s;best=o.out}}
  return best||grid(list)}
function lay(cols,flip){
  if(flip)cols=[...cols].reverse();
  const C=cols.map(c=>{const rows=c.rows.map(r=>{const q=r.map(p=>{const[w,h]=size(p.type,p.ar);return{p,w,h}});return{q,w:q.reduce((a,x)=>a+x.w,0),h:Math.max(...q.map(x=>x.h)),g:GAP*(q.length-1)}});return{...c,rows,gap:c.tight?TIGHT:GAP}});
  // a row wider than the clothes above it shrinks to their width, so columns keep clean edges
  for(const c of C){const big=Math.max(...c.rows.filter(r=>r.q.length==1).map(r=>r.w),30);for(const r of c.rows)if(r.w+r.g>big){const k=(big-r.g)/r.w;r.w*=k;r.h*=k;for(const x of r.q){x.w*=k;x.h*=k}}c.w=Math.max(...c.rows.map(r=>r.w+r.g));c.h=c.rows.reduce((a,r)=>a+r.h,0)}
  const n=C.length,s=Math.min(1.3,(W-2*M-GAP*(n-1)*1.4)/C.reduce((a,c)=>a+c.w,0),...C.map(c=>(H-2*M-c.gap*(c.rows.length-1))/c.h));if(!(s>.35))return null;
  const wide=C.reduce((a,c)=>a+c.w*s,0),air=Math.min(12,(W-2*M-wide)/(n+1)),block=Math.max(...C.map(c=>c.h*s+c.gap*(c.rows.length-1))),y0=(H-block)/2,out=[];let x=(W-wide-air*(n-1))/2,area=0;
  for(const c of C){const w=c.w*s,spare=block-c.h*s-c.gap*(c.rows.length-1),m=c.rows.length-1,light=!c.tight&&!BIG.has(c.rows[0].q[0].p.type),lead=c.tight?spare/2:!m?(c.rows[0].q[0].p.type=='Shoes'?spare:light?spare*.5:0):light?spare*.55:0,open=c.tight||!m?0:(spare-lead)/m;let y=y0+lead;   // without a jacket to start with, small things begin near the waist
    for(const r of c.rows){let u=x+(w-r.w*s-r.g)/2;for(const q of r.q){out.push({id:q.p.id,x:u+q.w*s/2,y:y+r.h*s/2,w:q.w*s,r:0});u+=q.w*s+GAP;area+=q.w*q.h*s*s}y+=r.h*s+c.gap+open}x+=w+air}
  return{out,fill:area/(W*H)}}
// Without trousers or a dress there is no figure to build around: balanced columns instead
function scatter(list){
  const n=list.length,c=n<2?1:n<5?2:3,cols=Array.from({length:c},()=>({rows:[],h:0}));
  for(const p of[...list].sort((a,b)=>size(b.type,b.ar)[1]-size(a.type,a.ar)[1])){const t=cols.reduce((a,b)=>b.h<a.h?b:a);t.rows.push([p]);t.h+=size(p.type,p.ar)[1]+GAP}
  return(lay(cols.filter(x=>x.rows.length),Math.random()<.5)||{out:grid(list)}).out}
function grid(list){const c=Math.ceil(Math.sqrt(list.length)),r=Math.ceil(list.length/c),cw=(W-8)/c,ch=(H-8)/r;
  return list.map((p,i)=>({id:p.id,x:4+cw*(i%c+.5),y:4+ch*((i/c|0)+.5),w:Math.min(cw-4,(ch-4)*p.ar),r:0}))}

/* ---- pieces moved by hand may overlap. A piece that is added later looks for a free spot, by real silhouettes, not boxes ---- */
const G=1.6,gw=W*G,gh=H*G;
export function drawPiece(x,img,p,k){const w=p.w*k,h=w*img.naturalHeight/img.naturalWidth;x.save();x.translate(p.x*k,p.y*k);x.rotate(p.r*Math.PI/180);x.drawImage(img,-w/2,-h/2,w,h);x.restore()}
const sheet=()=>{const c=document.createElement('canvas');c.width=gw;c.height=gh;return c.getContext('2d',{willReadFrequently:true})};
function spots(ps,i,img){
  const a=sheet();ps.forEach((p,j)=>j!=i&&img(p.id)&&drawPiece(a,img(p.id),p,G));const A=a.getImageData(0,0,gw,gh).data,occ=new Uint8Array(gw*gh);
  for(let k=0;k<occ.length;k++)if(A[k*4+3]>60)for(const d of[0,1,-1,gw,-gw])occ[k+d]=1;
  // draw the moved piece at the middle so none of it is cut off, then test shifted copies
  const b=sheet(),me=ps[i];drawPiece(b,img(me.id),{...me,x:W/2,y:H/2},G);const B=b.getImageData(0,0,gw,gh).data,pts=[];let l=gw,r=0,t=gh,m=0;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if(B[(y*gw+x)*4+3]>60){pts.push(x,y);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);m=Math.max(m,y)}
  const ox=Math.round((me.x-W/2)*G),oy=Math.round((me.y-H/2)*G);
  return{hit(dx,dy){dx+=ox;dy+=oy;if(l+dx<1||r+dx>gw-2||t+dy<1||m+dy>gh-2)return true;for(let k=0;k<pts.length;k+=2)if(occ[(pts[k+1]+dy)*gw+pts[k]+dx])return true;return false}}}
// Which piece is under a finger: the topmost one that has cloth there, not just an empty corner of its picture
export function pieceAt(ps,img,x,y){const c=document.createElement('canvas');c.width=c.height=5;const g=c.getContext('2d',{willReadFrequently:true}),K=3;
  for(let i=ps.length-1;i>=0;i--){const im=img(ps[i].id);if(!im)continue;g.clearRect(0,0,5,5);g.save();g.translate(2.5-x*K,2.5-y*K);drawPiece(g,im,ps[i],K);g.restore();const d=g.getImageData(0,0,5,5).data;for(let k=3;k<d.length;k+=4)if(d[k]>50)return i}
  return-1}
// First size for a piece dropped onto a board that is already laid out
export const place=(id,type,ar)=>({id,x:W/2,y:H/2,w:size(type,ar)[0]*.85,r:0});
// Nudge piece i to the nearest free spot. If the sheet is too full, make it a little smaller.
export function settle(ps,i,img){
  const me={...ps[i]};
  for(let n=0;n<12;n++){const all=ps.map((p,j)=>j==i?me:p),s=spots(all,i,img);if(!s.hit(0,0))return me;
    for(let d=2;d<150;d+=2){const steps=Math.max(8,d*1.6|0);for(let k=0;k<steps;k++){const a=k/steps*2*Math.PI,dx=Math.round(Math.cos(a)*d),dy=Math.round(Math.sin(a)*d);
      if(!s.hit(dx,dy))return{...me,x:me.x+dx/G,y:me.y+dy/G}}}
    me.w*=.9}
  return null}
