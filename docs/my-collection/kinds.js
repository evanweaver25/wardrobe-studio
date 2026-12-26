/* What a jewelry or bag collection is made of: types, metals, stones, bag styles, and the guesses read from a name or a store link.
   Everything here runs on the device. A guess never replaces something typed by hand. */
export const TYPES=['Necklaces','Earrings','Rings','Bracelets','Watches','Brooches','Bags','Wallets'];
export const isBag=t=>t=='Bags'||t=='Wallets';
export const TONES=['Gold','Silver','Rose gold','Mixed'];
export const STONES=['Diamond','Pearl','Emerald','Sapphire','Ruby','Opal','Turquoise','Amethyst','Topaz','Onyx','Crystal','Other stone'];
export const STYLES=['Tote','Shoulder','Crossbody','Top handle','Clutch','Belt bag','Backpack','Travel'];
export const OCCASIONS=['Everyday','Work','Evening','Special'];
export const MADE={jewel:['14k gold','18k gold','22k gold','White gold','Platinum','Sterling silver','Gold vermeil','Gold plated','Gold filled','Stainless steel','Brass'],bag:['Leather','Suede','Patent leather','Exotic skin','Shearling','Canvas','Nylon','Satin','Raffia','Vegan leather']};
export const WITH={jewel:['Box','Certificate','Appraisal','Receipt','Warranty card'],bag:['Dust bag','Box','Strap','Authenticity card','Receipt','Lock and keys']};
export const SHOTS=['Main','Front','Back','Side','Inside','Clasp','Hallmark','Serial or date code','Stone','Hardware','On me','Wear or damage','Box and papers','Receipt','Original','Other'];
export const CARE={jewel:['Cleaned','Stones checked','Repaired','Resized','New battery','Appraised','Other'],bag:['Cleaned','Conditioned','Repaired','Hardware replaced','Authenticated','Appraised','Other']};

const KIND=[['Wallets',/\b(wallets?|card ?(case|holder)|coin purse|billfold)\b/],['Bags',/\b(bags?|totes?|purses?|clutch(es)?|satchels?|hobos?|crossbody|handbags?|backpacks?|weekenders?|baguettes?|minaudi[eè]re|pochette)\b/],['Watches',/\bwatch(es)?\b/],['Earrings',/\b(earrings?|hoops?|huggies?|studs?|ear cuffs?)\b/],['Rings',/\b(rings?|bands?|signet)\b/],['Bracelets',/\b(bracelets?|bangles?|cuffs?|anklets?)\b/],['Brooches',/\b(brooch(es)?|pins?)\b/],['Necklaces',/\b(necklaces?|pendants?|chokers?|chains?|lockets?|lariats?|charms?)\b/]];
const low=t=>String(t||'').toLowerCase().replace(/[-_]/g,' ');
/* English names the thing last: "chain bracelet" is a bracelet, "chain strap bag" is a bag */
export function kindOf(name){const head=low(name).split(/\b(?:in|with|for)\b/)[0],find=t=>{let best='',at=-1;for(const[k,re]of KIND)for(const m of t.matchAll(new RegExp(re.source,'g'))){const e=m.index+m[0].length;if(e>at){at=e;best=k}}return best};return find(head)||find(low(name))}
export function toneOf(name){const n=low(name),g=/\b(gold|vermeil|brass)\b/.test(n.replace(/rose gold|white gold/g,'')),s=/\b(silver|platinum|steel|white gold)\b/.test(n);if(/mixed metal|two tone/.test(n)||g&&s&&!/vermeil/.test(n))return'Mixed';if(/rose gold/.test(n))return'Rose gold';return g?'Gold':s?'Silver':''}
export function madeOf(name){const n=low(name);return[['Gold vermeil',/vermeil/],['Gold plated',/gold plated/],['Gold filled',/gold filled/],['Platinum',/platinum/],['White gold',/white gold/],['18k gold',/18k|18ct/],['14k gold',/14k|14ct/],['Sterling silver',/sterling|\bsilver\b/],['Stainless steel',/steel/],['Brass',/brass/],['Suede',/suede/],['Shearling',/shearling/],['Leather',/leather|calfskin/],['Canvas',/canvas/],['Nylon',/nylon/],['Satin',/satin/],['Raffia',/raffia|straw/]].find(x=>x[1].test(n))?.[0]||''}
export const stonesOf=name=>{const n=low(name);return STONES.filter(s=>s!='Other stone'&&new RegExp('\\b'+s.toLowerCase()+'s?\\b').test(n))};
export const styleOf=name=>{const n=low(name);return[['Belt bag',/belt bag|fanny/],['Clutch',/clutch|minaudi|pochette/],['Crossbody',/crossbody|cross body/],['Tote',/\btotes?\b/],['Backpack',/backpack/],['Travel',/weekender|duffel/],['Top handle',/top handle|satchel/],['Shoulder',/shoulder|hobo|baguette/]].find(x=>x[1].test(n))?.[0]||''};
/* The metal seen in a cut-out photo, as a first guess */
export const toneSeen=c=>/Tan|Yellow|Orange|Beige|Olive|Brown/.test(c)?'Gold':/Grey|White|Charcoal/.test(c)?'Silver':/Pink/.test(c)?'Rose gold':'';
/* Metals that sit together. Anything without a metal, or in two metals, goes with either */
export const goes=(a,b)=>!a||!b||a==b||a=='Mixed'||b=='Mixed';
