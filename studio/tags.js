/* Tags: how dressy a piece is, the weather it suits and what it is made of.
   Until someone sets them by hand they are worked out from the name and type, on the device, so every piece has them from the start. */
export const GROUPS={dress:['Dressiness',['Casual','Smart casual','Dressy','Formal']],weather:['Weather',['Hot','Mild','Cold','Rain']],material:['Material',['Cotton','Denim','Wool','Leather','Suede','Corduroy','Flannel','Canvas','Linen']]};
const MADE=[['Cotton',/cotton|chino|poplin|jersey|slub|terry|seersucker|\btees?\b|t-shirt/],['Denim',/denim|\bjeans?\b|selvedge/],['Wool',/wool|merino|cashmere|tweed|donegal|gabardine/],['Leather',/leather/],['Suede',/suede|nubuck/],['Corduroy',/corduroy|\bcords?\b/],['Flannel',/flannel/],['Canvas',/canvas|tin cloth|\bduck\b/],['Linen',/linen/]];
const DRESS={Outerwear:0,Tops:0,Bottoms:1,Dresses:1,Shoes:1,Bags:0,Hats:0,Accessories:1};
function dress(t,n){
  if(/tuxedo|black tie|cummerbund|bow ?tie|patent|gown|dinner jacket/.test(n))return 3;
  if(/\bsuit\b|blazer|sport ?coat|overcoat|topcoat|trouser|dress shirt|cuff ?link|\b(neck)?ties?\b|\bheels?\b|pumps?\b/.test(n)||t=='Shoes'&&/cap toe|oxford|brogue|derby|monk/.test(n))return 2;
  if(/\btees?\b|t-shirt|\btank|jean|sneaker|trainer|sandal|hoodie|sweatshirt|crewneck|western|overshirt|tin cloth|\bshorts?\b(?! sleeve| lined| coat| jacket)|jogger|beanie|\bcap\b|backpack|duffel|sock|sunglasses/.test(n))return 0;
  if(/loafer|peacoat|boat shoe|chelsea|boot|chino|oxford|\bshirt\b|sweater|cardigan|polo|rib crew|turtleneck|blouse|skirt|briefcase|weekender|scarf/.test(n))return 1;
  return DRESS[t]??0}
function weather(t,n,m){const has=(...x)=>x.some(y=>m.includes(y)),out=new Set;
  if(/insulated|quilted|puffer|peacoat|topcoat|\bdown\b(?! shirt)|parka|sherpa|shearling|\blined\b|beanie|scarf|glove|mitten|overcoat|deck jacket/.test(n)||has('Wool','Corduroy','Flannel'))out.add('Cold');
  if(/\brain|waterproof|gore-?tex|trench|\bwax(ed)?\b|tin cloth/.test(n))out.add('Rain');
  if(/\btees?\b|t-shirt|\btank|\bshorts?\b(?! sleeve| lined| coat| jacket)|sandal|espadrille|boat shoe|deck shoe|slides\b|swim|sunglasses|straw|sneaker/.test(n)||has('Linen'))out.add('Hot');
  if(/rib crew|sweater|crewneck|chelsea|\bboots?\b/.test(n))out.add('Cold').add('Mild');
  if(t=='Bags'||t=='Accessories')return[...out];            // a belt or a bag goes with any weather
  if(!out.size||/\btees?\b|t-shirt|sneaker|sport ?coat|overshirt|\bjacket\b|trouser|\bcap\b|\bshirt\b/.test(n)&&!/insulated|quilted|puffer|parka|\bdown\b(?! shirt)|peacoat/.test(n))out.add('Mild');
  return GROUPS.weather[1].filter(w=>out.has(w))}
const seen=new Map;
export function guessTags(type,name){const k=type+'|'+name;let g=seen.get(k);if(g)return g;const n=(name||'').toLowerCase(),material=MADE.filter(([m,r])=>r.test(n)||m=='Cotton'&&type=='Tops'&&/oxford/.test(n)).map(x=>x[0]);
  g=type||name?{dress:[GROUPS.dress[1][dress(type,n)]],weather:weather(type,n,material),material}:{dress:[],weather:[],material:[]};seen.set(k,g);return g}
export const tagsOf=it=>{const g=guessTags(it.type,it.name);return{dress:it.dress??g.dress,weather:it.weather??g.weather,material:it.material??g.material}};
