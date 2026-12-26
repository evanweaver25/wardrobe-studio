// Reads what a store link already says: the shop's name is in the address, the piece's name is in the path.
export const TYPES=['Outerwear','Tops','Dresses','Bottoms','Shoes','Bags','Hats','Accessories'];
export function web(t){t=String(t||'').trim();if(!t)return'';t=t.match(/https?:\/\/[^\s"<>]+/i)?.[0]||t;
  try{const u=new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(t)?t.replace(/^http:/i,'https:'):'https://'+t);return u.protocol=='https:'&&/\.[a-z\d-]{2,}$/i.test(u.hostname)&&!u.username?u.href:''}catch{return''}}

const WORDS={
  Shoes:/\b(sneakers?|shoes?|boots?|loafers?|derb(y|ies)|oxfords|oxford shoes?|sandals?|trainers?|heels?|pumps?|sambas?|gazelles?|mules?|slippers?|moccasins?|espadrilles?|brogues?|chukkas?|flats|low tops?|high tops?)\b/gi,
  Bottoms:/\b(jeans?|pants?|trousers?|chinos?|shorts?(?! sleeve)|skirts?|leggings?|joggers?|sweatpants?|slacks|cargos?|denims?|culottes)\b/gi,
  Outerwear:/\b(jackets?|coats?|blazers?|parkas?|overcoats?|topcoats?|trench|vests?|gilets?|bombers?|peacoats?|puffers?|anoraks?|shackets?|overshirts?|windbreakers?|sport ?coats?|tuxedos?|suits?)\b/gi,
  Tops:/\b(t ?shirts?|shirts?|tees?|tshirts?|polos?|sweaters?|hoodies?|henleys?|crewnecks?|cardigans?|blouses?|pullovers?|rugby|turtlenecks?|knits?|tanks?|tops?|sweatshirts?|jumpers?|quarter ?zip|half ?zip|camisoles?|bodysuits?)\b/gi,
  Dresses:/\b(dress(es)?|gowns?|jumpsuits?|rompers?)\b/gi,
  Hats:/\b(hats?|caps?|beanies?|fedoras?)\b/gi,
  Bags:/\b(bags?|totes?|backpacks?|briefcases?|duffels?|clutch|purses?|weekenders?|satchels?)\b/gi,
  Accessories:/\b(belts?|watch(es)?|socks?|scar(f|ves)|(?:neck|bow)?ties?|chronographs?|sunglasses|glasses|eyeglasses|gloves?|bracelets?|necklaces?|rings?|cufflinks?|pocket squares?|wallets?)\b/gi};
// English puts the real noun last: "jean jacket" is a jacket, "dress shirt" is a shirt
export function typeOf(name){
  const all=String(name||'').replace(/[-_]/g,' '),head=all.split(/\b(?:in|with|for)\b/i)[0];return noun(head)||noun(all)}
function noun(name){let best='',at=-1;
  for(const[t,re]of Object.entries(WORDS))for(const m of name.matchAll(re)){const e=m.index+m[0].length;if(e>at){at=e;best=t}}return best}

// Shops that sell their own label
const SHOPS={taylorstitch:'Taylor Stitch',gap:'Gap',bananarepublic:'Banana Republic',fahertybrand:'Faherty',levi:'Levi’s',levis:'Levi’s',thursdayboots:'Thursday Boot Company',adidas:'Adidas',nike:'Nike',vineyardvines:'Vineyard Vines',ctshirts:'Charles Tyrwhitt',jcrew:'J.Crew',bonobos:'Bonobos',everlane:'Everlane',uniqlo:'Uniqlo',zara:'Zara',hm:'H&M',cos:'COS',cosstores:'COS',stories:'& Other Stories',arket:'Arket',massimodutti:'Massimo Dutti',mango:'Mango',abercrombie:'Abercrombie & Fitch',ralphlauren:'Ralph Lauren',brooksbrothers:'Brooks Brothers',toddsnyder:'Todd Snyder',buckmason:'Buck Mason',suitsupply:'Suitsupply',theory:'Theory',vince:'Vince',rag:'Rag & Bone','rag-bone':'Rag & Bone',reiss:'Reiss',tedbaker:'Ted Baker',patagonia:'Patagonia',thenorthface:'The North Face',lululemon:'Lululemon',allbirds:'Allbirds',colehaan:'Cole Haan',allenedmonds:'Allen Edmonds',commonprojects:'Common Projects',newbalance:'New Balance',converse:'Converse',vans:'Vans',clarks:'Clarks',clarksusa:'Clarks',birkenstock:'Birkenstock',onrunning:'On','on-running':'On',veja:'Veja','veja-store':'Veja',alexmill:'Alex Mill',madewell:'Madewell',marinelayer:'Marine Layer',untuckit:'UNTUCKit',mizzenandmain:'Mizzen+Main',peterMillar:'Peter Millar',petermillar:'Peter Millar',johnstonmurphy:'Johnston & Murphy',lacoste:'Lacoste',tommy:'Tommy Hilfiger',calvinklein:'Calvin Klein',hugoboss:'Hugo Boss',gucci:'Gucci',prada:'Prada',burberry:'Burberry',warbyparker:'Warby Parker','ray-ban':'Ray-Ban',carhartt:'Carhartt',llbean:'L.L.Bean',quince:'Quince',aritzia:'Aritzia',thereformation:'Reformation',anthropologie:'Anthropologie',freepeople:'Free People',aloyoga:'Alo Yoga',vuoriclothing:'Vuori',vuori:'Vuori',rhone:'Rhone',filson:'Filson',barbour:'Barbour',drmartens:'Dr. Martens',redwingshoes:'Red Wing',redwingheritage:'Red Wing',oldnavy:'Old Navy',kith:'Kith',percivalclo:'Percival',rowingblazers:'Rowing Blazers',proof:'Proof',westernrise:'Western Rise',huckberry:''};
// Shops that sell many labels: the label has to come from the path
const MANY=/^(amazon|nordstrom|nordstromrack|mrporter|net-a-porter|ssense|farfetch|endclothing|bloomingdales|macys|saksfifthavenue|neimanmarcus|bergdorfgoodman|zappos|asos|huckberry|mytheresa|matchesfashion|therealreal|ebay|etsy|poshmark|grailed|target|walmart|dsw|footlocker|revolve|shopbop|google|instagram|pinterest|selfridges|24s|rei|backcountry|stockx|goat|tjmaxx|marshalls|costco)$/;
const LABELS={...Object.fromEntries(Object.values(SHOPS).filter(Boolean).map(b=>[b.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),b])),'levi-s':'Levi’s',levis:'Levi’s','a-p-c':'A.P.C.','apc':'A.P.C.','polo-ralph-lauren':'Polo Ralph Lauren','tom-ford':'Tom Ford','brunello-cucinelli':'Brunello Cucinelli','loro-piana':'Loro Piana','norse-projects':'Norse Projects','our-legacy':'Our Legacy','acne-studios':'Acne Studios','saint-laurent':'Saint Laurent','golden-goose':'Golden Goose','stone-island':'Stone Island','officine-generale':'Officine Générale','hugo-boss':'Hugo Boss',boss:'Boss','john-varvatos':'John Varvatos','ag-jeans':'AG',paige:'PAIGE','frame':'FRAME','citizens-of-humanity':'Citizens of Humanity',seiko:'Seiko',timex:'Timex',persol:'Persol','oliver-peoples':'Oliver Peoples','g-h-bass':'G.H. Bass','flint-and-tinder':'Flint and Tinder',wellen:'Wellen',relwen:'Relwen'};
const DROP=new Set('mens men man womens women woman ladies unisex product products html htm php aspx us en new sale buy shop pdp prd item dp style color'.split(' '));
const cap=w=>/^(and|in|of|the|with|for|on)$/.test(w)?w:/^(usa|nyc|ss|ls)$/.test(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1);
export function fromLink(text){
  const href=web(text);if(!href)return null;const u=new URL(href);
  let host=u.hostname.toLowerCase().replace(/^(www\d?|m|us|uk|shop|store|en|eu)\./,'').split('.');const co=host.length>2&&/^(co|com)$/.test(host.at(-2)),site=host.at(co?-3:-2);
  let brand=MANY.test(site)?'':SHOPS[site]??(site.length>2?site.split('-').map(cap).join(' '):'');
  const segs=u.pathname.split('/').map(s=>{try{return decodeURIComponent(s)}catch{return s}}).map(s=>s.toLowerCase().replace(/\.(html?|php|aspx|do|jsp)$/,'').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')).filter(Boolean);
  let lab='';for(const s of segs)for(const k of Object.keys(LABELS))if((s==k||s.startsWith(k+'-'))&&k.length>lab.length)lab=k;
  if(!brand&&lab)brand=LABELS[lab];
  let best=[],score=-1;segs.forEach((s,i)=>{
    if(/^(collections?|categor(y|ies)|c|browse|search)$/.test(segs[i-1]||''))return;
    let k=s;const own=[lab,brand.toLowerCase().replace(/[^a-z0-9]+/g,'-')].find(b=>b&&k.startsWith(b+'-'));if(own)k=k.slice(own.length+1);else if(k==lab)return;
    const w=k.split('-').filter(x=>!DROP.has(x)&&!/^\d{3,}$/.test(x)&&!(/\d/.test(x)&&/[a-z]/.test(x)&&x.length>5)&&!/^[a-z]$/.test(x));
    const n=w.filter(x=>/^[a-z]{2,}$/.test(x)).length,v=n+(/^(products?|p|item|pdp|dp)$/.test(segs[i-1]||'')||/^dp$/.test(segs[i+1]||'')?3:0)+(typeOf(w.join(' '))?2:0);
    if(n>=2&&v>score){score=v;best=w}});
  while(best.length&&/^(in|with|for|and|the|of)$/.test(best.at(-1)))best.pop();if(best[0]=='the')best.shift();
  let name=best.slice(0,9).map(cap).join(' ');if(name)name=name[0].toUpperCase()+name.slice(1);
  return{href,brand,name,type:typeOf(name)||typeOf(segs.join(' '))}}

const HUES=[['Navy',/\b(navy|indigo|midnight)\b/],['Light blue',/\b(light|sky|pale|baby|powder) blue\b/],['Burgundy',/\b(burgundy|merlot|wine|oxblood|maroon|black cherry)\b/],['Charcoal',/\b(charcoal|coal|graphite)\b/],['Olive',/\b(olive|army|loden|moss)\b/],['Cream',/\b(cream|ivory|off white|natural|oat|ecru)\b/],['Beige',/\b(beige|khaki|sand|stone)\b/],['Tan',/\b(tan|camel)\b/],['Brown',/\b(brown|chocolate|tobacco|espresso|walnut|mahogany|cognac)\b/],['Black',/\bblack\b/],['White',/\bwhite\b/],['Grey',/\b(gr[ea]y)\b/],['Green',/\bgreen\b/],['Red',/\bred\b/],['Pink',/\bpink\b/],['Orange',/\b(orange|rust)\b/],['Yellow',/\b(yellow|mustard)\b/],['Purple',/\b(purple|plum)\b/]];
export const colorOf=n=>HUES.find(h=>h[1].test(String(n||'').toLowerCase().replace(/[-_]/g,' ')))?.[0]||'';
