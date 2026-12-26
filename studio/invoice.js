// Turns the cart into a client invoice: an itemized page with sales tax, then a page of pictures.
import{NAVY,PAPER,STONE,GREY,PW,PH,SERIF,SANS,fonts,text,wrap,page,foot,pack}from'./lookbook.js';
export const usd=c=>(c<0?'-':'')+'$'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
// Full rate, then the rate on clothing and shoes priced under $110. New York State Publications 718 and 718-C, March 2025.
export const AREAS={nyc:['New York City',8.875,0],wp:['White Plains',8.375,4.375],yonkers:['Yonkers',8.875,4.875],custom:['Another rate','',''],none:['No sales tax',0,0]};
// New York's under-$110 rule covers clothing and shoes, not jewelry, watches, sunglasses or bags
export const isClothing=it=>['Outerwear','Tops','Dresses','Bottoms','Shoes','Hats'].includes(it.type)||it.type=='Accessories'&&/\b(belts?|socks?|scar(f|ves)|gloves?|ties?|bow ?ties?|suspenders)\b/i.test(it.name);
const cents=n=>Math.round((+n||0)*100),part=(c,r)=>Math.round(c*r/100+1e-7);
export function tally({lines,full=0,small=0,shipping=0,shipTax=true,fee=0,feeTax=false}){
  const base=new Map,add=(r,c)=>r>0&&c>0&&base.set(r,(base.get(r)||0)+c),rows=lines.map(l=>{const unit=cents(l.it.price),rate=isClothing(l.it)&&unit<11000?small:full;add(rate,unit*l.qty);return{...l,unit,rate,sum:unit*l.qty}});
  const goods=rows.reduce((s,r)=>s+r.sum,0),ship=cents(shipping),f=cents(fee);if(shipTax)add(Math.max(0,...rows.map(r=>r.rate)),ship);if(feeTax)add(full,f);
  const taxes=[...base].sort((a,b)=>b[0]-a[0]).map(([rate,on])=>({rate,on,tax:part(on,rate)})),tax=taxes.reduce((s,t)=>s+t.tax,0);
  return{rows,goods,ship,fee:f,taxes,tax,total:goods+ship+f+tax}}
const day=d=>d?new Date(d+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'';
const line=(x,y,x0=90,x1=1185,c='#dfdbd3',h=1.5)=>{x.fillStyle=c;x.fillRect(x0,y,x1-x0,h)};
const cap=(x,t,px,y,o={})=>text(x,t,px,y,'500 17px '+SANS,GREY,{track:3,...o});
const pct=r=>+r.toFixed(3)+'%';
export async function invoice({t,from,contact,client,address,number,date,due,paid,area,note,pay,img}){
  await fonts();const pages=[],word=paid?'Receipt':'Invoice',ft=[word+' '+number,client].filter(Boolean).join('  ·  ');let p,x,y;
  const heads=()=>{x.fillStyle=STONE;x.fillRect(90,y,1095,48);cap(x,'ITEM',110,y+31);cap(x,'QTY',800,y+31,{align:'center'});cap(x,'PRICE',985,y+31,{align:'right'});cap(x,'AMOUNT',1165,y+31,{align:'right'});y+=48};
  const start=first=>{p=page(PAPER);x=p.x;pages.push(p);
    if(!first){text(x,word+' '+number+', continued',90,130,'400 40px '+SERIF,NAVY);y=170;return}
    x.fillStyle=NAVY;x.fillRect(0,0,PW,250);text(x,from.toUpperCase(),90,118,'400 32px '+SERIF,'#fff',{track:8,max:760});
    contact.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,3).forEach((l,i)=>text(x,l,90,162+i*28,'400 20px '+SANS,'#c9cedb',{max:700}));
    text(x,word,1185,136,'italic 400 68px '+SERIF,'#fff',{align:'right'});text(x,'No. '+number,1185,180,'400 22px '+SANS,'#c9cedb',{align:'right',max:380});
    cap(x,'PREPARED FOR',90,322);text(x,client||'Client',90,372,'400 40px '+SERIF,NAVY,{max:600});address.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,3).forEach((l,i)=>text(x,l,90,408+i*30,'400 22px '+SANS,GREY,{max:600}));
    [['DATE',day(date)],paid?['STATUS','Paid in full']:['DUE',day(due)||'On receipt']].forEach(([a,b],i)=>{cap(x,a,735+i*245,322);text(x,b,735+i*245,362,'500 22px '+SANS,NAVY,{max:235})});y=510};
  const sums=[['Pieces',usd(t.goods)],t.fee&&['Styling fee',usd(t.fee)],t.ship&&['Shipping',usd(t.ship)],...(t.taxes.length>1||t.taxes[0]&&t.taxes[0].on!=t.goods+t.fee+t.ship?t.taxes.map(q=>[`Sales tax, ${pct(q.rate)} on ${usd(q.on)}`,usd(q.tax)]):t.taxes[0]?[[`Sales tax, ${pct(t.taxes[0].rate)}`,usd(t.tax)]]:[['Sales tax',usd(0)]])].filter(Boolean);
  const notes=[pay&&!paid&&['HOW TO PAY',pay],note&&['A NOTE',note]].filter(Boolean),need=Math.max(sums.length*44+130,notes.length*170)+50;
  start(true);heads();const h=Math.max(58,Math.min(74,Math.floor((PH-120-y-need)/t.rows.length)));   // rows close up a little to keep the total on the first page
  for(const r of t.rows){if(y+h>PH-130){foot(p,ft,String(pages.length));start();heads()}
    text(x,r.it.name,110,y+h*.46,'500 23px '+SANS,NAVY,{max:640});
    text(x,[r.it.brand,r.size&&r.size!='One size'&&'Size '+r.size,t.tax&&!r.rate&&'No sales tax'].filter(Boolean).join('  ·  '),110,y+h*.81,'400 19px '+SANS,GREY,{max:640});
    text(x,r.qty,800,y+h*.57,'400 23px '+SANS,NAVY,{align:'center'});text(x,usd(r.unit),985,y+h*.57,'400 23px '+SANS,NAVY,{align:'right'});text(x,usd(r.sum),1165,y+h*.57,'500 23px '+SANS,NAVY,{align:'right'});y+=h;line(x,y)}
  if(y+need>PH-120){foot(p,ft,String(pages.length));start()}
  let ny=y+62;for(const[h,b]of notes){cap(x,h,90,ny);ny+=36;for(const s of b.split('\n').filter(Boolean).slice(0,4))for(const l of wrap(x,s,'400 22px '+SANS,430,3)){text(x,l,90,ny,'400 22px '+SANS,NAVY,{max:440});ny+=31}ny+=24}
  y+=58;for(const[a,b]of sums){text(x,a,620,y,'400 23px '+SANS,GREY,{max:400});text(x,b,1165,y,'400 23px '+SANS,NAVY,{align:'right'});y+=44}
  y-=12;line(x,y,620,1185,NAVY,2);text(x,paid?'Total paid':'Total due',620,y+62,'400 36px '+SERIF,NAVY);text(x,usd(t.total),1165,y+62,'400 40px '+SERIF,NAVY,{align:'right'});
  if(area&&t.tax)text(x,'Tax at '+area+' rates',1165,y+96,'400 18px '+SANS,GREY,{align:'right'});foot(p,ft,String(pages.length));
  for(let i=0;i<t.rows.length;i+=12){p=page(PAPER);x=p.x;pages.push(p);cap(x,'THE DETAILS',90,110);text(x,i?'Your pieces, continued':'Your pieces',90,176,'400 54px '+SERIF,NAVY);
    t.rows.slice(i,i+12).forEach((r,j)=>{const px=90+(j%3)*375,py=215+(j/3|0)*335,m=img(r.it.id);x.fillStyle=STONE;x.fillRect(px,py,345,205);
      if(m){const k=Math.min(285/m.naturalWidth,175/m.naturalHeight);x.save();x.imageSmoothingQuality='high';x.shadowColor='rgba(13,27,62,.18)';x.shadowBlur=7;x.shadowOffsetY=3;x.drawImage(m,px+172-m.naturalWidth*k/2,py+102-m.naturalHeight*k/2,m.naturalWidth*k,m.naturalHeight*k);x.restore()}
      const n=wrap(x,r.it.name,'500 22px '+SANS,345,2);n.forEach((l,q)=>text(x,l,px,py+234+q*26,'500 22px '+SANS,NAVY,{max:345}));const by=py+234+n.length*26-2;
      text(x,[r.it.brand,r.size&&r.size!='One size'&&'Size '+r.size].filter(Boolean).join('  ·  '),px,by,'400 19px '+SANS,GREY,{max:345});
      text(x,usd(r.sum)+(r.qty>1?`  (${r.qty} at ${usd(r.unit)})`:''),px,by+28,'400 22px '+SERIF,NAVY,{max:345})});
    foot(p,ft,String(pages.length))}
  return pack(pages)}
