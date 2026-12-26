// Draws the client lookbook as pages and packs them into a PDF with live shopping links.
import{canvas,ctx}from'./vision.js';import{drawPiece,W,H}from'./board.js';
export const NAVY='#0d1b3e',PAPER='#fdfcfa',STONE='#f4f1ec',GREY='#5f6675',PW=1275,PH=1650,SERIF='"Playfair Display",Georgia,serif',SANS='Jost,"Century Gothic",sans-serif';
export const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
export const fonts=()=>Promise.all(['400 40px "Playfair Display"','italic 400 40px "Playfair Display"','400 20px Jost','500 20px Jost'].map(f=>document.fonts.load(f).catch(()=>{})));
export function paintBoard(x,pieces,img,px,py,w){x.save();x.beginPath();x.rect(px,py,w,w*H/W);x.clip();x.fillStyle='#fff';x.fillRect(px,py,w,w*H/W);x.translate(px,py);
  x.imageSmoothingQuality='high';x.shadowColor='rgba(13,27,62,.16)';x.shadowBlur=w*.012;x.shadowOffsetY=w*.005;for(const p of pieces)if(img(p.id))drawPiece(x,img(p.id),p,w/W);x.restore()}
export const jpeg=(c,q=.92)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
export async function boardImage(look,img){const c=canvas(1600,2000);paintBoard(ctx(c),look.pieces,img,0,0,1600);return jpeg(c,.94)}
export function text(x,t,px,py,font,color,{track=0,align='left',max}={}){x.font=font;x.fillStyle=color;x.textAlign=align;x.letterSpacing=track+'px';t=String(t);
  if(max)while(t.length>2&&x.measureText(t).width>max)t=t.replace(/.…?$/,'…');x.fillText(t,px+(align=='center'?track/2:0),py);const w=x.measureText(t).width;x.letterSpacing='0px';const z=+font.match(/(\d+)px/)[1];x.font=z+'px Helvetica,Arial,sans-serif';x.said?.push([t,align=='right'?px-w:align=='center'?px-w/2:px,py,z,Math.max(20,Math.min(300,100*w/(x.measureText(t).width||1)))]);return w}
export function wrap(x,t,font,max,lines){x.font=font;const out=[''];for(const w of String(t).split(/\s+/)){const n=(out.at(-1)+' '+w).trim();if(x.measureText(n).width<=max)out[out.length-1]=n;else if(out.length<lines)out.push(w);else{out[out.length-1]+='…';break}}return out}
export function page(bg){const c=canvas(PW,PH),x=ctx(c);x.fillStyle=bg;x.fillRect(0,0,PW,PH);x.said=[];return{c,x,links:[]}}
export const foot=(p,t,n)=>{text(p.x,'THE HIGH PROFILE',90,PH-70,'400 19px '+SERIF,NAVY,{track:4});text(p.x,t,PW/2,PH-70,'400 20px '+SANS,GREY,{align:'center',max:560});text(p.x,n,PW-90,PH-70,'400 20px '+SANS,GREY,{align:'right'})};

export async function lookbook({title,client,note,looks,items,img,prices,shop,carts=[]}){
  await fonts();const pages=[],by=new Map(items.map(i=>[i.id,i]));let p=page(NAVY),x=p.x;
  text(x,'THE HIGH PROFILE',PW/2,190,'400 34px '+SERIF,'#fff',{track:9,align:'center'});
  text(x,'LOOKBOOK',PW/2,640,'500 22px '+SANS,'#c9cedb',{track:7,align:'center'});
  wrap(x,title,'400 92px '+SERIF,1020,3).forEach((l,i)=>text(x,l,PW/2,760+i*104,'400 92px '+SERIF,'#fff',{align:'center'}));
  if(client)text(x,'For '+client,PW/2,1100,'italic 400 44px '+SERIF,'#dfe3ec',{align:'center',max:1000});
  if(note)wrap(x,note,'400 27px '+SANS,820,5).forEach((l,i)=>text(x,l,PW/2,1180+i*42,'400 27px '+SANS,'#dfe3ec',{align:'center'}));
  text(x,new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'}),PW/2,1520,'400 24px '+SANS,'#c9cedb',{align:'center'});pages.push(p);
  looks.forEach((k,n)=>{
    p=page(PAPER);x=p.x;text(x,[`LOOK ${n+1}`,k.occasion?.toUpperCase()].filter(Boolean).join('  ·  '),PW/2,100,'500 20px '+SANS,GREY,{track:5,align:'center'});
    text(x,k.name,PW/2,172,'400 58px '+SERIF,NAVY,{align:'center',max:1080});
    const bw=770,bx=(PW-bw)/2;let y=212;paintBoard(x,k.pieces,img,bx,y,bw);x.strokeStyle='#dfdbd3';x.lineWidth=2;x.strokeRect(bx,y,bw,bw*1.25);y+=bw*1.25+44;
    if(k.note){wrap(x,k.note,'italic 400 27px '+SERIF,980,2).forEach((l,i)=>{text(x,l,PW/2,y+i*38,'italic 400 27px '+SERIF,NAVY,{align:'center'});});y+=wrap(x,k.note,'italic 400 27px '+SERIF,980,2).length*38+14}
    const ps=k.pieces.map(q=>by.get(q.id)).filter(Boolean),two=ps.length>1,cw=two?520:1095;
    ps.slice(0,8).forEach((it,i)=>{const px=90+(two?i%2:0)*575,py=y+(two?i/2|0:i)*64;
      const w=text(x,it.name,px,py,'500 25px '+SANS,NAVY,{max:cw-120});if(prices&&it.price!=null)text(x,money(it.price),px+cw,py,'400 23px '+SANS,NAVY,{align:'right'});
      if(it.brand)text(x,it.brand,px,py+27,'400 20px '+SANS,GREY,{max:cw-120});
      if(it.link){x.fillStyle=NAVY;x.fillRect(px,py+6,w,1.5);p.links.push([px,py-26,cw,60,it.link])}});
    foot(p,title,String(n+2));pages.push(p)});
  for(let i=0;i<shop.length;i+=9){
    p=page(PAPER);x=p.x;text(x,'SHOPPING LIST',90,120,'500 20px '+SANS,GREY,{track:5});text(x,i?'Pieces to buy, continued':'Pieces to buy',90,190,'400 58px '+SERIF,NAVY);
    shop.slice(i,i+9).forEach(({it,size},j)=>{const y=240+j*140,m=img(it.id);x.fillStyle=STONE;x.fillRect(90,y,110,120);
      if(m){const k=Math.min(94/m.naturalWidth,104/m.naturalHeight);x.drawImage(m,145-m.naturalWidth*k/2,y+60-m.naturalHeight*k/2,m.naturalWidth*k,m.naturalHeight*k)}
      text(x,it.name,230,y+48,'500 27px '+SANS,NAVY,{max:640});text(x,[it.brand,size&&'Size '+size].filter(Boolean).join('  ·  '),230,y+84,'400 22px '+SANS,GREY,{max:640});
      if(prices&&it.price!=null)text(x,money(it.price),1185,y+48,'400 26px '+SANS,NAVY,{align:'right'});
      if(it.link){text(x,'View in store',1185,y+84,'500 21px '+SANS,NAVY,{align:'right'});p.links.push([90,y,1095,120,it.link])}
      x.fillStyle='#dfdbd3';x.fillRect(90,y+130,1095,1)});
    if(prices&&i+9>=shop.length){const t=shop.reduce((s,r)=>s+(r.it.price||0),0);text(x,'Total '+money(t),1185,PH-120,'400 34px '+SERIF,NAVY,{align:'right'})}
    foot(p,title,String(pages.length+1));pages.push(p)}
  if(carts.length){
    p=page(PAPER);x=p.x;text(x,'CHECK OUT',90,120,'500 20px '+SANS,GREY,{track:5});text(x,'One cart for each store',90,190,'400 58px '+SERIF,NAVY);
    text(x,'Tap a store to open its cart with these pieces and your sizes already in it. You pay the store directly.',90,240,'400 24px '+SANS,GREY,{max:1095});
    carts.slice(0,9).forEach((s,i)=>{const y=300+i*140,l=s.lines.filter(l=>l.code);text(x,s.name,90,y+46,'400 38px '+SERIF,NAVY,{max:700});
      text(x,l.map(l=>l.it.name).join(', '),90,y+84,'400 21px '+SANS,GREY,{max:760});x.strokeStyle=NAVY;x.lineWidth=2;x.beginPath();x.roundRect(905,y+18,280,62,31);x.stroke();
      text(x,'Open cart ('+l.length+')',1045,y+57,'500 24px '+SANS,NAVY,{align:'center'});p.links.push([905,y+18,280,62,s.url]);x.fillStyle='#dfdbd3';x.fillRect(90,y+118,1095,1)});
    foot(p,title,String(pages.length+1));pages.push(p)}
  return pack(pages)}
export const pack=async pages=>pdf(await Promise.all(pages.map(async p=>({jpg:new Uint8Array(await(await jpeg(p.c)).arrayBuffer()),links:p.links,said:p.x.said}))));
// Letters for the hidden text layer, in the PDF's own encoding
const WIN={'\u2019':146,'\u2018':145,'\u201c':147,'\u201d':148,'\u2013':150,'\u2014':151,'\u2026':133,'\u2022':149,'\u2122':153},lit=t=>[...t].map(c=>{const n=WIN[c]??c.codePointAt(0);return n>255?'?':n<32||n>126||'()\\'.includes(c)?'\\'+n.toString(8).padStart(3,'0'):c}).join('');

function pdf(pages){
  const enc=new TextEncoder(),parts=[],off=[];let len=0;const put=b=>{b=typeof b=='string'?enc.encode(b):b;parts.push(b);len+=b.length};
  const obj=(n,...b)=>{off[n]=len;put(n+' 0 obj\n');b.forEach(put);put('\nendobj\n')},k=612/PW,id=i=>3+i*3;
  put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>id(i)+' 0 R').join(' ')}]>>`);
  pages.forEach((p,i)=>{const n=id(i),f=v=>v.toFixed(1);
    const an=p.links.map(([x,y,w,h,u])=>`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${f(x*k)} ${f(792-(y+h)*k)} ${f((x+w)*k)} ${f(792-y*k)}]/A<</S/URI/URI(${new URL(u).href.replace(/[\\()]/g,'\\$&')})>>>>`).join('');
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</XObject<</I ${n+2} 0 R>>/Font<</F ${id(pages.length)} 0 R>>>>/Contents ${n+1} 0 R/Annots[${an}]>>`);
    const s='q 612 0 0 792 0 0 cm /I Do Q BT 3 Tr '+(p.said||[]).map(([t,x,y,z,w])=>`/F ${f(z*k)} Tf ${f(w)} Tz 1 0 0 1 ${f(x*k)} ${f(792-y*k)} Tm (${lit(t)}) Tj`).join('\n')+' ET';obj(n+1,`<</Length ${s.length}>>stream\n${s}\nendstream`);
    obj(n+2,`<</Type/XObject/Subtype/Image/Width ${PW}/Height ${PH}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>stream\n`,p.jpg,'\nendstream')});
  obj(id(pages.length),'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
  const x=len,n=off.length;put(`xref\n0 ${n}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'})}
