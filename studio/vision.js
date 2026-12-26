// Everything that looks at a photo. It all runs on this device: no server, no tokens.
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.bundle.min.mjs';
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(h))});
export const ctx=c=>c.getContext('2d',{willReadFrequently:true});

let session;
async function bytes(url,tick){
  const r=await fetch(url);if(!r.ok)throw Error('download '+r.status);
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;tick(value.length)}
  const o=new Uint8Array(n);n=0;for(const p of parts){o.set(p,n);n+=p.length}return o}
export function loadModels(progress=()=>{}){
  return session??=(async()=>{
    let got=0;const tick=n=>{got+=n;progress(got/1e6,Math.min(1,got/19.6e6))};
    const[ort,wasm,cutM,typeM]=await Promise.all([import(ORT),bytes('ort.wasm',tick),bytes('cutout.onnx',tick),bytes('type.onnx',tick).catch(()=>null)]);
    ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm.buffer;
    const o={executionProviders:['wasm']},cut=await ort.InferenceSession.create(cutM,o);
    return{ort,cut,type:typeM&&await ort.InferenceSession.create(typeM,o).catch(()=>null)}
  })().catch(e=>{session=null;throw e})}

function morph(m,N,r,grow){
  for(const st of[1,N]){const o=new Uint8Array(m.length);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,p=st==1?x:y;let v=grow?0:1;
      for(let k=-r;k<=r;k++){const q=p+k,z=q<0||q>=N?(grow?0:1):m[i+k*st];if(grow?z:!z){v=grow?1:0;break}}o[i]=v}m=o}
  return m}
// Drop hairline streaks (floor seams) and specks, keep every sizeable part (both shoes)
function tidy(a,N){
  let m=Uint8Array.from(a,v=>v>.5?1:0);m=morph(m,N,1,false);
  const lab=new Int32Array(N*N),size=[0];
  for(let i=0;i<m.length;i++)if(m[i]&&!lab[i]){const id=size.length;let n=0;const q=[i];lab[i]=id;
    while(q.length){const j=q.pop(),x=j%N;n++;for(const k of[x?j-1:-1,x<N-1?j+1:-1,j-N,j+N])if(k>=0&&k<m.length&&m[k]&&!lab[k]){lab[k]=id;q.push(k)}}size.push(n)}
  const big=Math.max(...size),keep=morph(Uint8Array.from(lab,l=>l&&size[l]>big*.06?1:0),N,3,true);
  return{a:a.map((v,i)=>keep[i]?v:0),share:big/m.length}}

// Store photos sit on a plain backdrop. There the garment's own edge is sharper than the model's
// small mask, so near the outline we trust color distance from the backdrop instead.
function sharpen(photo,mask){
  const w=photo.width,h=photo.height,P=ctx(photo).getImageData(0,0,w,h).data,g=ctx(mask).getImageData(0,0,w,h),A=g.data;
  const s=[[],[],[]];const add=(x,y)=>{const i=(y*w+x)*4;if(A[i+3]<20)for(let c=0;c<3;c++)s[c].push(P[i+c])};
  for(let x=0;x<w;x+=3){add(x,1);add(x,h-2)}for(let y=0;y<h;y+=3){add(1,y);add(w-2,y)}
  if(s[0].length<60)return;
  const bg=s.map(v=>v.sort((a,b)=>a-b)[v.length>>1]);
  const dev=s.map((v,c)=>v.map(q=>Math.abs(q-bg[c])).sort((a,b)=>a-b)[v.length*.85|0]);
  if(Math.max(...dev)>9)return;                       // busy backdrop: keep the model's edge
  // a shadow is the backdrop made darker: same tint, less light
  const sm=canvas(w/5,h/5),big5=canvas(w,h);{const a=ctx(sm);a.imageSmoothingQuality='high';a.drawImage(photo,0,0,sm.width,sm.height);const b=ctx(big5);b.imageSmoothingQuality='high';b.drawImage(sm,0,0,w,h)}
  const B=ctx(big5).getImageData(0,0,w,h).data;   // judged on softened color, so dark creases don't count
  const D=new Float32Array(w*h),shade=new Uint8Array(w*h),lb=bg[0]+bg[1]+bg[2];
  for(let i=0;i<w*h;i++){const r=B[i*4],q=B[i*4+1],b=B[i*4+2],k=(r+q+b)/lb;D[i]=Math.hypot(P[i*4]-bg[0],P[i*4+1]-bg[1],P[i*4+2]-bg[2]);shade[i]=k>.5&&k<1.02&&Math.hypot(r-k*bg[0],q-k*bg[1],b-k*bg[2])<13?1:0}
  let sn=0,sc=0;for(let i=0;i<w*h;i++)if(A[i*4+3]>235){sc++;sn+=shade[i]}const grey=sn/sc>.04;   // a neutral garment looks like shadow: leave it alone
  // how different is the garment from the backdrop around each spot? (coarse grid)
  const R=Math.max(6,Math.round(Math.max(w,h)/70)),gw=Math.ceil(w/R),gh=Math.ceil(h/R),sum=new Float32Array(gw*gh),cnt=new Float32Array(gw*gh),out=new Float32Array(gw*gh);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=(y/R|0)*gw+(x/R|0);if(A[i*4+3]>235){sum[k]+=D[i];cnt[k]++}if(A[i*4+3]<16)out[k]++}
  const near=(a,x,y)=>{let t=0;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const X=x+k,Y=y+j;if(X>=0&&Y>=0&&X<gw&&Y<gh)t+=a[Y*gw+X]}return t};
  const N2=new Uint8ClampedArray(w*h);for(let i=0;i<w*h;i++)N2[i]=A[i*4+3];
  for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){
    const inN=near(cnt,gx,gy),outN=near(out,gx,gy);if(!inN||!outN)continue;   // not on an outline
    const con=near(sum,gx,gy)/inN;if(con<70)continue;                          // white on white: keep the model
    const lo=Math.min(26,con*.16),hi=con*.5;
    for(let y=gy*R;y<Math.min(h,(gy+1)*R);y++)for(let x=gx*R;x<Math.min(w,(gx+1)*R);x++){
      const i=y*w+x,v=!grey&&shade[i]?0:Math.min(1,Math.max(0,(D[i]-lo)/(hi-lo)));N2[i]=v*v*(3-2*v)*255}}
  // never eat deeper than a thin band inside the model's outline (a cream check on a white backdrop is still cloth)
  const depth=new Uint8Array(w*h).fill(255);{let ring=[];for(let i=0;i<w*h;i++)if(A[i*4+3]<128){depth[i]=0;ring.push(i)}
    const max=Math.max(5,Math.round(Math.max(w,h)/110));for(let d=1;d<=max;d++){const nx=[];for(const i of ring){const x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&depth[j]==255){depth[j]=d;nx.push(j)}}ring=nx}}
  for(let i=0;i<w*h;i++)if(depth[i]==255)N2[i]=A[i*4+3];
  // only eat inward from the outside, so highlights inside the piece stay
  const seen=new Uint8Array(w*h),q=[];for(let i=0;i<w*h;i++)if(A[i*4+3]<16&&N2[i]<128){seen[i]=1;q.push(i)}
  while(q.length){const i=q.pop(),x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&!seen[j]){seen[j]=1;if(N2[j]<200)q.push(j)}}
  for(let i=0;i<w*h;i++)A[i*4+3]=seen[i]?N2[i]:Math.max(N2[i],A[i*4+3]);
  // sweep up crumbs the cleanup left behind
  const lab=new Int32Array(w*h),n=[0];for(let i=0;i<w*h;i++)if(A[i*4+3]>40&&!lab[i]){const id=n.length;let c=0;lab[i]=id;q.push(i);
    while(q.length){const j=q.pop(),x=j%w;c++;for(const k of[x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(k>=0&&k<w*h&&!lab[k]&&A[k*4+3]>40){lab[k]=id;q.push(k)}}n.push(c)}
  const big=Math.max(...n);for(let i=0;i<w*h;i++)if(lab[i]&&n[lab[i]]<big*.03)A[i*4+3]=0;
  ctx(mask).putImageData(g,0,0)}

export async function cutout(photo){
  const{ort,cut:s}=await loadModels(),N=320,t=canvas(N,N),x=ctx(t);x.imageSmoothingQuality='high';x.drawImage(photo,0,0,N,N);
  const d=x.getImageData(0,0,N,N),f=new Float32Array(3*N*N),M=[.485,.456,.406],S=[.229,.224,.225];
  let mx=1;for(let i=0;i<d.data.length;i++)if(i%4<3&&d.data[i]>mx)mx=d.data[i];
  for(let i=0;i<N*N;i++)for(let c=0;c<3;c++)f[c*N*N+i]=(d.data[i*4+c]/mx-M[c])/S[c];
  const out=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',f,[1,3,N,N])});
  const r=out[s.outputNames[0]].data.slice(0,N*N);let lo=1/0,hi=-1/0;for(const v of r){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  const{a,share}=tidy(r.map(v=>(v-lo)/(hi-lo||1)),N);
  for(let i=0;i<N*N;i++)d.data[i*4+3]=a[i]*255;x.putImageData(d,0,0);
  const m=canvas(photo.width,photo.height),y=ctx(m);y.imageSmoothingQuality='high';y.drawImage(t,0,0,m.width,m.height);
  const g=y.getImageData(0,0,m.width,m.height),p=g.data;
  for(let i=3;i<p.length;i+=4){const v=Math.min(1,Math.max(0,(p[i]/255-.45)/.4));p[i]=v*v*(3-2*v)*255}
  y.putImageData(g,0,0);sharpen(photo,m);return{mask:m,share}}

// Crop to the garment, long side at most 1000 px
export function trimmed(photo,mask){
  const c=canvas(photo.width,photo.height),x=ctx(c);x.drawImage(photo,0,0);x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);
  const{data:p,width:w,height:h}=x.getImageData(0,0,c.width,c.height);let l=w,t=h,r=-1,b=-1;
  for(let y=0;y<h;y++)for(let q=0;q<w;q++)if(p[(y*w+q)*4+3]>40){if(q<l)l=q;if(q>r)r=q;if(y<t)t=y;b=y}
  if(r<0)return null;const W=r-l+1,H=b-t+1,k=Math.min(1,1000/Math.max(W,H)),o=canvas(W*k,H*k),z=ctx(o);
  z.imageSmoothingQuality='high';z.drawImage(c,l,t,W,H,0,0,o.width,o.height);return o}

/* ---- color ---- */
function lab(r,g,b){
  const f=v=>(v/=255)>.04045?((v+.055)/1.055)**2.4:v/12.92,t=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;r=f(r);g=f(g);b=f(b);
  const X=t((.4124*r+.3576*g+.1805*b)/.95047),Y=t(.2126*r+.7152*g+.0722*b),Z=t((.0193*r+.1192*g+.9505*b)/1.08883);return[116*Y-16,500*(X-Y),200*(Y-Z)]}
export const COLORS={Black:'#1b1b1d',Charcoal:'#45474b',Grey:'#94969a',White:'#ffffff',Cream:'#f1e9d6',Beige:'#d8c7a6',Tan:'#b98f5f',Brown:'#6a4630',Navy:'#1d2a4d',Blue:'#3f6db3','Light blue':'#a9c6e6',Green:'#2f6b48',Olive:'#6a6a3c',Red:'#b92b32',Burgundy:'#6b1f2e',Pink:'#e5a3b3',Orange:'#d8742f',Yellow:'#e5c040',Purple:'#6e4a8e'};
export const NEUTRAL=new Set(['Black','Charcoal','Grey','White','Cream','Beige','Tan','Brown','Navy']);
function nameOf([L,a,b]){
  const C=Math.hypot(a,b),h=(Math.atan2(b,a)*180/Math.PI+360)%360;
  if(h>205&&h<318&&L<34&&C>(L<18?3.2:6))return'Navy';
  if(L<30&&C>3.4&&(h<95||h>340)&&!(L<9&&C<5))return h>340||(h<28&&C>14)?'Burgundy':'Brown';
  if(L<34&&C>5&&h>=128&&h<205)return'Green';
  if(L<21&&C<14)return'Black';
  if(C<7||(L<45&&C<9))return L<19?'Black':L<46?'Charcoal':L<84?'Grey':'White';
  if(h>=55&&h<115&&C<30){if(L>86)return'Cream';if(L>68)return'Beige'}
  if(h>=40&&h<92&&C<48&&L<=68)return L<47?'Brown':'Tan';
  if(h>=92&&h<128&&C<45)return L>75?'Beige':'Olive';
  if(h>=128&&h<200)return'Green';
  if(h>=200&&h<312)return L>66?'Light blue':'Blue';
  if(h>=312&&h<338)return L>70?'Pink':'Purple';
  if(h>=338||h<40)return L>66?'Pink':L<33?'Burgundy':'Red';
  return h<72?'Orange':'Yellow'}
// The garment's main color: the biggest cluster of its pixels
export function mainColor(img){
  const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height,k=72/Math.max(W,H),c=canvas(W*k,H*k),x=ctx(c);x.drawImage(img,0,0,c.width,c.height);
  const p=x.getImageData(0,0,c.width,c.height).data,px=[];for(let i=0;i<p.length;i+=4)if(p[i+3]>230)px.push([...lab(p[i],p[i+1],p[i+2]),p[i],p[i+1],p[i+2]]);
  if(!px.length)return{color:'',hex:'#cccccc'};
  px.sort((a,b)=>a[0]-b[0]);let cs=[.1,.35,.65,.9].map(q=>px[px.length*q|0].slice(0,3)),own;
  for(let n=0;n<8;n++){own=cs.map(()=>[]);for(const q of px){let b=0,m=1/0;cs.forEach((c,i)=>{const d=(c[0]-q[0])**2*.5+(c[1]-q[1])**2+(c[2]-q[2])**2;if(d<m){m=d;b=i}});own[b].push(q)}
    cs=cs.map((c,i)=>own[i].length?[0,1,2].map(j=>own[i].reduce((s,q)=>s+q[j],0)/own[i].length):c)}
  // light and dark folds of one cloth count together
  const by={};own.forEach((o,i)=>{if(!o.length)return;const n=nameOf(cs[i]);(by[n]??=[]).push(...o)});
  const[name,o]=Object.entries(by).sort((a,b)=>b[1].length-a[1].length)[0],mid=j=>o.map(q=>q[j]).sort((a,b)=>a-b)[o.length>>1];
  return{color:name,hex:'#'+[3,4,5].map(j=>mid(j).toString(16).padStart(2,'0')).join('')}}

/* ---- type ---- */
const KINDS=[['Tops','T-shirt'],['Tops','shirt'],['Tops','long-sleeve top'],['Bottoms','pants'],['Bottoms','shorts'],['Bottoms','skirt'],['Dresses','dress'],['Outerwear','jacket'],['Shoes','shoes'],['Hats','hat']];
export async function guessType(cut){
  const{ort,type:s}=await loadModels();if(!s)return null;
  const N=208,c=canvas(N,N),x=ctx(c),k=N/Math.max(cut.width,cut.height);x.fillStyle='#fff';x.fillRect(0,0,N,N);x.imageSmoothingQuality='high';
  x.drawImage(cut,(N-cut.width*k)/2,(N-cut.height*k)/2,cut.width*k,cut.height*k);
  const d=x.getImageData(0,0,N,N).data,f=new Float32Array(3*N*N);for(let i=0;i<N*N;i++)for(let j=0;j<3;j++)f[j*N*N+i]=d[i*4+j];
  const y=[...(await s.run({x:new ort.Tensor('float32',f,[1,3,N,N])})).y.data],m=Math.max(...y),e=y.map(v=>Math.exp(v-m)),z=e.reduce((a,b)=>a+b),g={};
  e.forEach((v,i)=>g[KINDS[i][0]]=(g[KINDS[i][0]]||0)+v/z);
  const[type,p]=Object.entries(g).sort((a,b)=>b[1]-a[1])[0],i=e.reduce((b,v,i)=>KINDS[i][0]==type&&(b<0||v>e[b])?i:b,-1);
  return{type,p,noun:KINDS[i][1]}}
