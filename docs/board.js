// The outfit board: a 100 x 125 white sheet. A piece is {id,x,y,w,r}: center, width. r (tilt) stays 0: pieces are never angled.
export const W=100,H=125;
const LONG=new Set(['Bottoms','Dresses']);
// How big a piece reads next to the others (ar = width / height)
function size(type,ar){
  const byH=h=>[h*ar,h];let s;
  if(type=='Bottoms')s=byH(ar>.72?38:66);else if(type=='Dresses')s=byH(74);else if(type=='Outerwear')s=byH(50);else if(type=='Tops')s=byH(44);
  else if(type=='Shoes')s=ar>1.35?[34,34/ar]:[29,29/ar];else if(type=='Bags')s=byH(30);else if(type=='Hats')s=[22,22/ar];else{const k=17/Math.max(ar,1);s=[k*ar,k]}
  const cap=type=='Outerwear'?54:type=='Tops'?50:46;if(s[0]>cap)s=[cap,cap/ar];return s}
const box=(w,h,r)=>{const a=Math.abs(r)*Math.PI/180;return[w*Math.cos(a)+h*Math.sin(a),w*Math.sin(a)+h*Math.cos(a)]};
const body=t=>t=='Tops'||t=='Outerwear'||t=='Dresses';

// Lay pieces out like an editorial flat lay. Columns of unequal weight, staggered, never a top over
// its pants over its shoes. Boxes in a column stack with a gap, so nothing can touch.
export function arrange(list){
  const n=list.length;if(!n)return[];
  const R=Math.random;let best=null,top=-1/0;
  for(let t=0;t<900;t++){
    const c=n==1?1:n<4?2:R()<.6?2:3,cols=Array.from({length:c},()=>[]);
    [...list].sort(()=>R()-.5).forEach((p,i)=>cols[i<c?i:R()*c|0].push(p));
    let bad=0;for(const col of cols)for(let i=0;i<col.length;i++)for(let j=i+1;j<col.length;j++){
      const a=col[i].type,b=col[j].type;if(body(a)&&LONG.has(b)&&!LONG.has(a))bad++;if(LONG.has(a)&&b=='Shoes')bad++;if((a=='Hats')&&body(b)&&c<3)bad+=.3}
    if(bad>=1)continue;
    const P=cols.map(col=>col.map(p=>{const[w,h]=size(p.type,p.ar),r=0;   // every piece lies straight
      return{p,w,h,r,b:box(w,h,r)}}));
    const m=5.5,gx=4,gy=4.5,cw=P.map(c=>Math.max(...c.map(q=>q.b[0]))),ch=P.map(c=>c.reduce((s,q)=>s+q.b[1],0));
    const s=Math.min(1.45,(W-2*m-gx*(c-1))/cw.reduce((a,b)=>a+b),...P.map((c,i)=>(H-2*m-gy*(c.length-1))/ch[i]));
    let area=0;for(const c of P)for(const q of c)area+=q.w*q.h*s*s;
    const hs=P.map((c,i)=>ch[i]*s+gy*(c.length-1)),slackX=W-2*m-gx*(c-1)-cw.reduce((a,b)=>a+b)*s;
    const score=area/(W*H)-bad*.12-.0016*(Math.max(...hs)-Math.min(...hs))-(H-Math.max(...hs))*.0012-slackX*.002+R()*.07;
    if(score<=top)continue;top=score;
    const out=[];let x=m+slackX*(c>1?.25:.5);const up=R()<.5;
    P.forEach((col,i)=>{const w=cw[i]*s,free=H-2*m-hs[i];
      // spare height: opened up between pieces, and columns start at different heights
      const inner=col.length>1?Math.min(free*.6,9*(col.length-1)):0;let y=m+(free-inner)*(c==1?.5:(i%2==0)==up?.22:.72);
      col.forEach((q,j)=>{const slack=w-q.b[0]*s;out.push({id:q.p.id,x:x+q.b[0]*s/2+slack*((j+i)%2?.85:.15),y:y+q.b[1]*s/2,w:q.w*s,r:Math.round(q.r*10)/10});
        y+=q.b[1]*s+gy+(col.length>1?inner/(col.length-1):0)});x+=w+gx+(c>1?slackX*.5/(c-1):0)});
    best=out}
  return best||grid(list)}
function grid(list){const c=Math.ceil(Math.sqrt(list.length)),r=Math.ceil(list.length/c),cw=(W-8)/c,ch=(H-8)/r;
  return list.map((p,i)=>({id:p.id,x:4+cw*(i%c+.5),y:4+ch*((i/c|0)+.5),w:Math.min(cw-4,(ch-4)*p.ar),r:0}))}

/* ---- keeping pieces apart after a move: compares real silhouettes, not boxes ---- */
const G=1.6,gw=W*G,gh=H*G;
export function drawPiece(x,img,p,k){const w=p.w*k,h=w*img.naturalHeight/img.naturalWidth;x.save();x.translate(p.x*k,p.y*k);x.rotate(p.r*Math.PI/180);x.drawImage(img,-w/2,-h/2,w,h);x.restore()}
const sheet=()=>{const c=document.createElement('canvas');c.width=gw;c.height=gh;return c.getContext('2d',{willReadFrequently:true})};
export function overlaps(ps,img){for(let i=0;i<ps.length;i++){const s=spots(ps,i,img);if(s.hit(0,0))return true}return false}
function spots(ps,i,img){
  const a=sheet();ps.forEach((p,j)=>j!=i&&img(p.id)&&drawPiece(a,img(p.id),p,G));const A=a.getImageData(0,0,gw,gh).data,occ=new Uint8Array(gw*gh);
  for(let k=0;k<occ.length;k++)if(A[k*4+3]>60)for(const d of[0,1,-1,gw,-gw])occ[k+d]=1;
  // draw the moved piece at the middle so none of it is cut off, then test shifted copies
  const b=sheet(),me=ps[i];drawPiece(b,img(me.id),{...me,x:W/2,y:H/2},G);const B=b.getImageData(0,0,gw,gh).data,pts=[];let l=gw,r=0,t=gh,m=0;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if(B[(y*gw+x)*4+3]>60){pts.push(x,y);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);m=Math.max(m,y)}
  const ox=Math.round((me.x-W/2)*G),oy=Math.round((me.y-H/2)*G);
  return{hit(dx,dy){dx+=ox;dy+=oy;if(l+dx<1||r+dx>gw-2||t+dy<1||m+dy>gh-2)return true;for(let k=0;k<pts.length;k+=2)if(occ[(pts[k+1]+dy)*gw+pts[k]+dx])return true;return false}}}
// Nudge piece i to the nearest free spot. If the sheet is too full, make it a little smaller.
export function settle(ps,i,img){
  const me={...ps[i]};
  for(let n=0;n<12;n++){const all=ps.map((p,j)=>j==i?me:p),s=spots(all,i,img);if(!s.hit(0,0))return me;
    for(let d=2;d<150;d+=2){const steps=Math.max(8,d*1.6|0);for(let k=0;k<steps;k++){const a=k/steps*2*Math.PI,dx=Math.round(Math.cos(a)*d),dy=Math.round(Math.sin(a)*d);
      if(!s.hit(dx,dy))return{...me,x:me.x+dx/G,y:me.y+dy/G}}}
    me.w*=.9}
  return null}
