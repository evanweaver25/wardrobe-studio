/* Jewelry has gaps a clothing cut-out never sees: inside a hoop, a chain or a ring. These two clear them. */
import{canvas,ctx}from'./vision.js';
function region(P,A,w,h,start,near,seen){const q=[start],out=[];seen[start]=1;while(q.length){const i=q.pop(),x=i%w;out.push(i);for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&!seen[j]&&A[j*4+3]>20&&near(j)){seen[j]=1;q.push(j)}}return out}
function wipe(mask,G,px,w,h){for(const i of px){const x=i%w;for(const j of[i,x?i-1:i,x<w-1?i+1:i,i-w,i+w])if(j>=0&&j<w*h)G.data[j*4+3]=0}ctx(mask).putImageData(G,0,0)}
const read=(photo,mask)=>{const w=mask.width,h=mask.height;return{w,h,P:ctx(photo).getImageData(0,0,w,h).data,G:ctx(mask).getImageData(0,0,w,h)}};
/* The backdrop seen through the piece: a large, even patch in the backdrop's own color */
export function clearGaps(photo,mask){const{w,h,P,G}=read(photo,mask),A=G.data,s=[[],[],[]];
  for(let i=0;i<w*h;i+=37)if(A[i*4+3]<10)for(let c=0;c<3;c++)s[c].push(P[i*4+c]);if(s[0].length<200)return 0;
  const bg=s.map(v=>v.sort((a,b)=>a-b)[v.length>>1]),dist=i=>Math.hypot(P[i*4]-bg[0],P[i*4+1]-bg[1],P[i*4+2]-bg[2]),seen=new Uint8Array(w*h);let all=0;for(let i=0;i<w*h;i++)if(A[i*4+3]>128)all++;
  let n=0;for(let i=0;i<w*h;i+=3)if(!seen[i]&&A[i*4+3]>128&&dist(i)<9){const r=region(P,A,w,h,i,j=>dist(j)<9,seen);if(r.length<all*.012)continue;let m=0;for(const j of r)m+=dist(j);if(m/r.length<3.2){wipe(mask,G,r,w,h);n+=r.length}}return n}
/* One tap clears everything of that color that touches the spot */
export function clearAt(photo,mask,x,y){const{w,h,P,G}=read(photo,mask),A=G.data,i=(y|0)*w+(x|0);if(!(i>=0&&i<w*h)||A[i*4+3]<20)return 0;const c=[0,1,2].map(k=>P[i*4+k]),r=region(P,A,w,h,i,j=>Math.hypot(P[j*4]-c[0],P[j*4+1]-c[1],P[j*4+2]-c[2])<20,new Uint8Array(w*h));wipe(mask,G,r,w,h);return r.length}
