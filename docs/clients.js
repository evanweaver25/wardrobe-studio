/* One document per client: their sizes, budget and brief once, every piece, and the projects those pieces belong to.
   Before 2.0 a client could have several wardrobes, and packing lists belonged to nobody. toClients() turns the old
   documents into the new ones. It gives the same answer wherever it runs, so the shared closet and a device's own copy
   still match afterwards. Rows are [id, document] pairs, as in a backup. */
export const ME='self';
export const newClient=d=>({client:'',brief:'',budget:null,target:0,sizes:{top:'',bottom:'',shoe:''},pieces:[],projects:[],...d});
const old=([,w])=>!Array.isArray(w.projects),SAY=['Owned','Delivered','Ordered','Returning','To buy'];
export const isOld=d=>(d.wardrobes||[]).some(old)||(d.trips||[]).some(([,t])=>!t.client);
export function toClients({wardrobes=[],looks=[],trips=[],cart=[]}){
  const out=wardrobes.filter(r=>!old(r)),to={},groups=new Map;
  for(const r of wardrobes.filter(old).sort(([a,x],[b,y])=>(x.added||0)-(y.added||0)||(a<b?-1:1))){const n=(r[1].client||'').trim().toLowerCase(),k=n||r[0];groups.has(k)?groups.get(k).push(r):groups.set(k,[r])}
  for(const l of groups.values()){const id=l[0][0],ws=l.map(r=>r[1]),pieces=new Map,sizes={};
    for(const w of ws)for(const p of w.pieces||[]){const q=pieces.get(p.id);if(!q||SAY.indexOf(p.s)<SAY.indexOf(q.s))pieces.set(p.id,{...p})}
    for(const k of['top','bottom','shoe'])sizes[k]=[...ws].reverse().map(w=>w.sizes?.[k]).find(Boolean)||'';
    const briefs=ws.filter(w=>w.brief),money=ws.map(w=>w.budget).filter(b=>b!=null);
    out.push([id,newClient({client:ws[0].client||'',brief:briefs.length>1?briefs.map(w=>`${w.name}: ${w.brief}`).join('\n'):briefs[0]?.brief||'',budget:money.length?money.reduce((a,b)=>a+b,0):null,target:ws.reduce((s,w)=>s+(w.target||0),0),sizes,pieces:[...pieces.values()],
      projects:l.map(([wid,w])=>({id:wid,name:w.name||'Wardrobe',pieces:(w.pieces||[]).map(p=>p.id)})),added:ws[0].added||0})]);
    for(const[wid]of l)to[wid]=id}
  if(!out.some(([id])=>id==ME))out.push([ME,newClient({client:'Me',self:true,added:0})]);
  const seen=new Set;
  return{wardrobes:out,
    looks:looks.map(([id,l])=>[id,to[l.wardrobe]?{...l,wardrobe:to[l.wardrobe],project:l.wardrobe}:l.trip&&!l.wardrobe?{...l,wardrobe:ME}:l]),
    trips:trips.map(([id,t])=>[id,t.client?t:{...t,client:ME}]),
    cart:cart.map(([id,c])=>to[c.wardrobe]&&to[c.wardrobe]!=c.wardrobe?[c.item+'~'+to[c.wardrobe],{...c,wardrobe:to[c.wardrobe]}]:[id,c]).filter(([id])=>!seen.has(id)&&seen.add(id))}}
