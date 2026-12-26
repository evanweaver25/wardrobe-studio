// Reads a piece's current price, sizes and stock from its store page.
// Shopify stores answer this directly, with no account, key or paid service. Other stores do not, so the price is typed in.
import{web}from'./link.js';
const Q='query($h:String!){product(handle:$h){title vendor options{name values} variants(first:100){nodes{id title availableForSale price{amount currencyCode} selectedOptions{name value}}}}}';
export const canLook=link=>/\/products\/[^/?#]+/.test(web(link));
export function shape(p,want){   // the store's answer, in the app's own form
  const solo=new Set(p.options.filter(o=>o.values.length<2).map(o=>o.name)),all=p.variants.nodes.map(v=>{const l=v.selectedOptions.filter(o=>!solo.has(o.name)).map(o=>o.value).join(' / ');
    return{l:l&&l!='Default Title'?l:'One size',id:v.id.split('/').pop(),price:+v.price.amount,cur:v.price.currencyCode,...(v.availableForSale?{}:{a:0})}});
  const pick=all.find(v=>v.id==want);return{name:p.title,brand:p.vendor,cur:all[0]?.cur||'USD',price:pick?pick.price:Math.min(...all.map(v=>v.price)),all}}
export async function lookup(link){
  const u=new URL(web(link)),handle=decodeURIComponent(u.pathname.match(/\/products\/([^/]+)/)[1]),go=(url,o)=>fetch(url,{credentials:'omit',signal:AbortSignal.timeout(9000),...o});let p=null;
  try{const r=await go(`https://${u.host}/api/2026-10/graphql.json`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:Q,variables:{h:handle}})});if(r.ok)p=(await r.json()).data?.product}catch{}
  if(!p)throw Error('no price');return shape(p,u.searchParams.get('variant'))}
// What changes on a saved piece. A piece saved in one color keeps only that color's sizes.
export function changes(it,r){
  const now=Date.now();if(r.cur!='USD')return{checked:now};
  if(it.variants?.length){const by=new Map(r.all.map(v=>[v.id,v])),mine=it.variants.filter(v=>by.has(v.id));
    if(mine.length)return{price:Math.min(...mine.map(v=>by.get(v.id).price)),variants:it.variants.map(v=>({l:v.l,id:v.id,...(by.has(v.id)&&by.get(v.id).a!==0?{}:{a:0})})),checked:now}}
  return{price:r.price,...(it.variants?.length?{}:{variants:r.all.map(({l,id,a})=>({l,id,...(a===0?{a}:{})}))}),checked:now}}
