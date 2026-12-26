/* Pictures and paper: a share card for one piece, a set as a picture, and the insurance list as a PDF. */
import{canvas,ctx}from'./vision.js';import{drawPiece,W,H}from'./board.js';
import{NAVY,PAPER,STONE,GREY,PW,PH,SERIF,SANS,fonts,text,wrap,page,foot,pack,money}from'./lookbook.js';
export{money};
const jpg=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.92)),get=async u=>{const i=new Image;i.src=u;await i.decode();return i};
/* A cut-out sits whole on stone. An ordinary photo fills its frame */
function frame(x,i,cut,l,t,w,h,pad=.1){x.save();x.beginPath();x.rect(l,t,w,h);x.clip();x.fillStyle=STONE;x.fillRect(l,t,w,h);x.imageSmoothingQuality='high';const a=i.naturalWidth,b=i.naturalHeight,k=cut?Math.min(w*(1-2*pad)/a,h*(1-2*pad)/b):Math.max(w/a,h/b);if(cut){x.shadowColor='rgba(13,27,62,.18)';x.shadowBlur=10;x.shadowOffsetY=3}x.drawImage(i,l+w/2-a*k/2,t+h/2-b*k/2,a*k,b*k);x.restore()}
export async function shareCard(i,pics){await fonts();const c=canvas(1080,1350),x=ctx(c),P=await Promise.all(pics.map(async p=>[await get(p.url),p.cut]));x.fillStyle=PAPER;x.fillRect(0,0,1080,1350);
  const n=P.length;if(n)frame(x,...P[0],60,60,960,n>1?660:960);if(n>1){const w=(960-24*(n-2))/(n-1);P.slice(1).forEach((p,k)=>frame(x,...p,60+k*(w+24),744,w,276))}
  const l=wrap(x,i.name,'400 54px '+SERIF,960,2);l.forEach((t,k)=>text(x,t,60,1110+k*60,'400 54px '+SERIF,NAVY,{max:960}));if(i.brand)text(x,i.brand,60,1110+l.length*60-10,'400 30px '+SANS,GREY,{max:960});text(x,'THE HIGH PROFILE',60,1296,'400 22px '+SERIF,NAVY,{track:5});return jpg(c)}
export async function setImage(s,img){const c=canvas(1600,2000),x=ctx(c),k=1600/W;x.fillStyle='#fff';x.fillRect(0,0,1600,1600*H/W);x.imageSmoothingQuality='high';x.shadowColor='rgba(13,27,62,.16)';x.shadowBlur=16;x.shadowOffsetY=6;for(const p of s.pieces)if(img(p.id))drawPiece(x,img(p.id),p,k);return jpg(c)}

const date=k=>k?new Date(k+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'',usd=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const cap=(x,t,px,py,o)=>text(x,t,px,py,'500 17px '+SANS,GREY,{track:2.5,...o});
/* Two parts: every piece on a list with its value, then each piece with its photos and details. Where things are kept is left out on purpose */
export async function report({owner,today,items}){await fonts();const pages=[],total=items.reduce((s,i)=>s+i.worth,0),ft='Insurance list, '+date(today);let p,x,y;
  const heads=()=>{x.fillStyle=STONE;x.fillRect(90,y,1095,46);cap(x,'PIECE',110,y+30);cap(x,'BOUGHT',790,y+30);cap(x,'VALUE',1165,y+30,{align:'right'});y+=46};
  const start=first=>{p=page(PAPER);x=p.x;pages.push(p);if(!first){text(x,'Insurance list, continued',90,130,'400 40px '+SERIF,NAVY);y=170;return heads()}
    x.fillStyle=NAVY;x.fillRect(0,0,PW,250);text(x,'THE HIGH PROFILE',90,112,'400 26px '+SERIF,'#c9cedb',{track:6});text(x,'Jewelry and bags',90,190,'400 60px '+SERIF,'#fff');
    cap(x,'OWNER',90,322);text(x,owner||'Not given',90,368,'400 38px '+SERIF,NAVY,{max:520});cap(x,'DATE',690,322);text(x,date(today),690,362,'500 24px '+SANS,NAVY);cap(x,'TOTAL VALUE',930,322);text(x,usd(total),930,366,'400 38px '+SERIF,NAVY,{max:260});text(x,`${items.length} ${items.length==1?'piece':'pieces'}. Values are the owner’s own record: an appraisal or price paid where dated, not a new appraisal.`,90,430,'400 20px '+SANS,GREY,{max:1095});y=470;heads()};
  start(true);items.forEach((i,k)=>{if(y+66>PH-130){foot(p,ft,String(pages.length));start()}text(x,`${k+1}. ${i.name}`,110,y+30,'500 23px '+SANS,NAVY,{max:640});text(x,[i.brand,i.serial&&'Serial '+i.serial].filter(Boolean).join('  ·  '),110,y+55,'400 18px '+SANS,GREY,{max:640});text(x,date(i.bought)||'Not recorded',790,y+38,'400 21px '+SANS,i.bought?NAVY:GREY);text(x,usd(i.worth),1165,y+38,'500 23px '+SANS,NAVY,{align:'right'});y+=66;x.fillStyle='#dfdbd3';x.fillRect(90,y,1095,1.5)});
  text(x,'Total',790,y+48,'400 30px '+SERIF,NAVY);text(x,usd(total),1165,y+48,'400 34px '+SERIF,NAVY,{align:'right'});foot(p,ft,String(pages.length));
  for(let n=0;n<items.length;n++){const i=items[n],half=n%2;if(!half){p=page(PAPER);x=p.x;pages.push(p)}const t=90+half*735,P=[];for(const q of i.pics.slice(0,5))try{P.push([await get(q.url),q.cut,q.kind])}catch{}
    text(x,`${n+1}. ${i.name}`,90,t+34,'400 36px '+SERIF,NAVY,{max:860});text(x,usd(i.worth),1185,t+34,'400 36px '+SERIF,NAVY,{align:'right'});
    if(P[0])frame(x,P[0][0],P[0][1],90,t+62,430,430);P.slice(1).forEach((q,k)=>{const l=90+k*109;frame(x,q[0],q[1],l,t+506,102,102,.06);text(x,q[2]||'',l+51,t+628,'400 13px '+SANS,GREY,{align:'center',max:104})});
    const f=[['Brand',i.brand],['Type',[i.type,i.style].filter(Boolean).join(', ')],['Made of',[i.made,i.tone&&!(i.made||'').toLowerCase().includes(i.tone.toLowerCase())&&`${i.tone} ${i.style||i.color?'hardware':'tone'}`].filter(Boolean).join(', ')],['Stones',(i.stones||[]).join(', ')],['Color',i.color],['Size',i.size],['Serial or date code',i.serial],['Bought',[date(i.bought),i.from].filter(Boolean).join(', ')],['Price paid',i.price!=null&&usd(i.price)],['Value',usd(i.worth)+(i.value!=null&&i.valued?', '+date(i.valued):i.value==null?', price paid':'')],['Came with',(i.with||[]).join(', ')],['Care',(i.log||[]).slice(-3).map(l=>`${l.what} ${date(l.d)}`).join('; ')]].filter(q=>q[1]);
    let fy=t+82;for(const[a,b]of f){const l=wrap(x,b,'400 22px '+SANS,400,2);if(fy+l.length*28>t+640)break;text(x,a,560,fy,'400 19px '+SANS,GREY,{max:200});l.forEach((s,k)=>text(x,s,775,fy+k*28,'400 22px '+SANS,NAVY,{max:410}));fy+=l.length*28+17}
    if(half==0){x.fillStyle='#dfdbd3';x.fillRect(90,t+690,1095,1.5)}if(half||n==items.length-1)foot(p,ft,String(pages.length))}
  return pack(pages)}
