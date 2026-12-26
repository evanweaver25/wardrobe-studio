/* Saves an outfit as a picture. */
import{canvas,ctx}from'./vision.js';import{drawPiece,W,H}from'./board.js';
export const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
export function paintBoard(x,pieces,img,px,py,w){x.save();x.beginPath();x.rect(px,py,w,w*H/W);x.clip();x.fillStyle='#fff';x.fillRect(px,py,w,w*H/W);x.translate(px,py);
  x.imageSmoothingQuality='high';x.shadowColor='rgba(13,27,62,.16)';x.shadowBlur=w*.012;x.shadowOffsetY=w*.005;for(const p of pieces)if(img(p.id))drawPiece(x,img(p.id),p,w/W);x.restore()}
export const jpeg=(c,q=.92)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
export async function boardImage(look,img){const c=canvas(1600,2000);paintBoard(ctx(c),look.pieces,img,0,0,1600);return jpeg(c,.94)}
