/* Dates and wear history. A day is one record, named by its date: {worn:[piece ids], looks:[outfit ids], plan:outfit id}. */
const pad=n=>String(n).padStart(2,'0');
export const keyOf=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const dateOf=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12)};
export const shift=(k,n)=>{const d=dateOf(k);d.setDate(d.getDate()+n);return keyOf(d)};
export const between=(a,b)=>Math.round((dateOf(b)-dateOf(a))/864e5);
export const nice=(k,o={weekday:'long',month:'long',day:'numeric'})=>dateOf(k).toLocaleDateString('en-US',o);
export function ago(k,now=keyOf()){const n=between(k,now);if(n<=0)return'today';if(n==1)return'yesterday';if(n<14)return n+' days ago';if(n<60)return Math.round(n/7)+' weeks ago';if(n<730)return Math.round(n/30.4)+' months ago';return Math.round(n/365)+' years ago'}
/* How often each piece was worn and when. Days still to come never count. */
export function history(days,now=keyOf()){const m=new Map;for(const d of[...days].sort((a,b)=>a.id<b.id?-1:1))if(d.id<=now)for(const id of d.worn||[]){const h=m.get(id)||{n:0,last:'',on:[]};h.n++;h.last=d.id;h.on.push(d.id);m.set(id,h)}return m}
/* Wears before a wash is due. 0 means it is not washed after wearing. */
export const washEvery=(it,tags)=>it.wash??(/sock|underwear|boxer|brief\b/i.test(it.name)?1:/sweater|cardigan|rib crew/i.test(it.name)||tags.material.includes('Wool')&&it.type=='Tops'?4:{Tops:1,Dresses:1,Bottoms:5}[it.type]||0);
