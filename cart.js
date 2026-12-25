// The cart: one list across stores, split into one ready-to-pay cart per store.
// Shopify stores accept links like store.com/cart/CODE:1,CODE:1 where CODE is one size of one product.
import{web}from'./link.js';
const toks=t=>String(t||'').toUpperCase().replace(/[X×]/g,' $& ').replace(/(\d)\s+[X×]\s+(\d)/g,'$1 $2').replace(/\bX (?=[SL]\b)/g,'X').replace(/X X /g,'XX').split(/[\s\-\/()]+/).filter(Boolean);
// Which of the store's sizes fits this client's size? "M" finds "M - 40", "32x32" finds "32 / 32"
export function matchSize(variants,want){
  if(!variants?.length)return'';if(variants.length==1)return variants[0].l;const w=toks(want);if(!w.length)return'';
  const all=variants.find(v=>{const t=toks(v.l);return w.every((x,i)=>t.filter(y=>y==x).length>=w.slice(0,i+1).filter(y=>y==x).length)});if(all)return all.l;
  return variants.find(v=>{const t=toks(v.l);return t.length==1&&t[0]==w[0]})?.l||''}
export function code(it,size){
  if(it.variants?.length)return it.variants.find(v=>v.l==size)?.id||'';
  try{const u=new URL(web(it.link)),v=u.searchParams.get('variant');return u.pathname.includes('/products/')&&/^\d{6,}$/.test(v||'')?v:''}catch{return''}}
export const soldOut=(it,size)=>it.variants?.find(v=>v.l==size)?.a===0;
export function stores(lines){   // lines: [{it,size,qty,...}]
  const m=new Map;for(const l of lines){let h='';try{h=new URL(web(l.it.link)).host}catch{}if(!m.has(h))m.set(h,{host:h,name:'',lines:[]});m.get(h).lines.push(l)}
  return[...m.values()].map(s=>{
    s.name=s.host?(s.lines.find(l=>l.it.brand)?.it.brand||s.host.replace(/^www\./,'')):'No store link';
    if(new Set(s.lines.map(l=>l.it.brand).filter(Boolean)).size>1)s.name=s.host.replace(/^www\./,'');
    const q=new Map;for(const l of s.lines){l.code=code(l.it,l.size);if(l.code)q.set(l.code,(q.get(l.code)||0)+(l.qty||1))}
    s.ready=s.lines.filter(l=>l.code).length;s.total=s.lines.reduce((t,l)=>t+(l.it.price||0)*(l.qty||1),0);
    s.url=s.host&&q.size?`https://${s.host}/cart/${[...q].map(([c,n])=>c+':'+n).join(',')}?storefront=true`:'';return s}).sort((a,b)=>!a.host-!b.host||a.name.localeCompare(b.name))}
