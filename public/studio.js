"use strict";
const op=(action,id="",more={})=>send("ops",{action,id,...more},"Yadda saxlanıldı.");
const dayOffset=(d,n)=>new Date(Date.parse(d.slice(0,10)) + 86400000*n).toISOString().slice(0,10);
const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${esc(value)}">`;
const cashInput=(name,title,v=0)=>input(name,title,"number",v/100,"required min=0 step=0.01");
const imgInput=()=>input("picture","Şəkil","file","","accept='image/jpeg,image/png,image/webp'");
const ids=["choco","berry","pakhlava","badam","cookie","honey"];
const picture=p=>!p?pastry("berry"):p.image||ids.includes(p.id)?
  `<img src="${esc(p.image||"/"+p.id+".webp")}" alt="${esc(p.name)}">`:pastry("berry");
async function upload(form){
  const f=form.elements.picture.files[0];
  if(!f)return "";
  if(f.size>10000000||!["image/png","image/jpeg","image/webp"].includes(f.type))throw Error("JPEG, PNG, WebP · max 10 MB");
  const bmp=await createImageBitmap(f,{resizeWidth:540,resizeQuality:"high"});
  const canvas=document.createElement("canvas");
  canvas.width=540;canvas.height=Math.min(bmp.height,720);
  canvas.getContext("2d").drawImage(bmp,0,(canvas.height-bmp.height)/2);
  bmp.close();
  for(const q of [.84,.7,.5,.35]){
    const src=canvas.toDataURL("image/jpeg",q);
    if(src.length<125000)return src;
  }
  throw Error("Daha kiçik şəkil seçin.");
}
function customization(){
  return `<div id="tailor" hidden>${input("weight","Arzu olunan çəki · q","number",1000,"min=100 max=50000")}
    ${input("people","Nəfər sayı","number",6,"min=1 max=500")}${imgInput()}
    <small>Çəki və dizayn arzu kimi ötürülür. Qiymət və sərf səbətdəki ədədə əsaslanır.</small></div>`+
    select("coupon","Kupon",opt("","—")+state.coupons.map(c=>opt(c.code,c.code+" · "+c.percent+"%")).join(""))+
    input("points","Bonus · "+state.me.points+" × 0,01 AZN","number",0,"min=0 max="+state.me.points)+
    `<div class="note" id="net">${money(total(cart))}</div>`;
}
function reprice(form){
  const gross=total(cart), c=state.coupons.find(c=>c.code===form.elements.coupon.value);
  $("#net").textContent=money(gross-Math.round(gross*(c?.percent||0)/100)-Number(form.elements.points.value));
}
async function drawQR(id){
  const canvas=$("#qr"), {matrix}=await api("qr?id="+id), n=matrix.length;
  const ctx=canvas.getContext("2d");
  canvas.width=canvas.height=n*5;
  ctx.fillStyle="white";ctx.fillRect(0,0,n*5,n*5);
  ctx.fillStyle="black";
  matrix.forEach((r,y)=>r.forEach((v,x)=>{if(v)ctx.fillRect(5*x,5*y,5,5);}));
}
function myAccount(){
  const at=state.attendance?.find(x=>x.uid===state.me.id&&!x.departure);
  return row("Sessiyalar",state.sessions)+`<div class="actions">${role()==="customer"?row("Bonus",money(state.me.points)):
    button(at?"out":"in",at?"İşi bitir":"İşə başla","soft")}${button("password","Şifrəni dəyiş","soft")}
    ${button("revoke","Bütün sessiyaları bağla","ghost")}</div>`;
}
function orderPlus(o){
  let out="";
  if(o.design)out+=button("design","Dizayna bax","soft",o.id);
  if(o.stage==="preparing"&&o.started){
    const late=o.due<state.today||Date.now()>Date.parse(o.started)+o.minutes*60000;
    out+=`<p>${o.priority?"⚑ ":""}${esc(o.cook||"—")} · ${o.minutes} dəq ${late?'<span class="tag cancelled">Gecikir</span>':""}</p>`;
    if(role()==="admin")out+=button("assign","Aşpaz və vaxt","ghost",o.id);
  }
  if(o.quality)out+=row("Keyfiyyət",esc(o.quality));
  if(role()==="customer"&&o.stage!=="cancelled"){
    const route=o.delivery==="pickup"?["pending","preparing","ready","collected"]:["pending","preparing","ready","claimed","road","delivered"];
    out+=`<progress max="${route.length}" value="${route.indexOf(o.stage)+1}"></progress><small>${route.map(k=>labels[k]).join(" › ")}</small>`;
    if(o.completed&&!o.rating)out+=button("review","Rəy yaz","soft",o.id);
  }
  if(o.rating)out+=`<p>${"★".repeat(o.rating)} ${esc(o.comment)}</p>`;
  return out;
}
function board(orders){
  orders.sort((a,b)=>b.priority-a.priority);
  if(!orders.length)return empty("Bu bölmədə hələ sifariş yoxdur.");
  return grid([["Sorğu üçün",["none","rejected"]],["Anbarda",["requested"]],["Hazırlanır",["approved"]]].map(([title,keys])=>{
    const items=orders.filter(o=>keys.includes(o.material));
    return `<section class="lane"><h3>${title} · ${items.length}</h3>${items.map(orderCard).join("")}</section>`;
  }).join(""));
}
function pantry(){
  const raw=Object.values(state.raw);
  const expiring=raw.flatMap(i=>i.lots.filter(l=>l.amount&&l.expires<=dayOffset(state.today,7))
    .map(l=>row(esc(i.name+" · "+l.code),date(l.expires)+(l.expired?" ⚠":""))));
  const need=raw.map(i=>[i,Math.max(0,i.minimum+(state.demand[i.id]||0)-i.free)]).filter(([,q])=>q);
  return `<div class="toolbar">${button("strategy",state.strategy+" ⇄ "+(state.strategy==="FIFO"?"FEFO":"FIFO"),"soft",state.strategy==="FIFO"?"FEFO":"FIFO")}
    ${button("suppliers","Təchizatçılar","soft")}${button("movements","Hərəkətlər","ghost")}</div>
    <section class="split"><div class="panel"><h3>Son istifadə · 7 gün</h3>${expiring.join("")||"—"}</div>
    <div class="panel"><h3>Alış siyahısı</h3>${need.map(([i,q])=>row(esc(i.name),q+" q")).join("")||"—"}
    <small>Minimum + 7 günlük tələbat − sərbəst qalıq</small></div></section>`;
}
function library(){
  return head("Məhsullar",button("product","+ Məhsul"))+
    `<div class="toolbar">${button("coupon","+ Kupon","soft")}${state.coupons.map(c=>button("coupon",esc(c.code)+" · "+c.percent+"% "+(c.active?"✓":"×"),"ghost",c.code)).join("")}</div>`+
    grid(state.products.map(p=>`<article><div class="art">${picture(p)}</div><div class="pad"><h3>${esc(p.name)}</h3>
      <p>${recipe(p.recipe)}</p>${row("Qiymət",money(p.price))}${row("Maya dəyəri",money(p.cost))}
      ${row("Marja",((p.price-p.cost)*100/p.price).toFixed(1)+"%")}
      <div class="actions">${button("product","Redaktə et","soft",p.id)}${button("toggle",p.active?"Gizlət":"Aktiv et","ghost",p.id)}</div></div></article>`).join(""));
}
function editProduct(id){
  const p=product(id)||{};
  dialog("Məhsul",hidden("id",id)+input("name","Ad","text",p.name)+input("category","Kateqoriya","text",p.category)+
    select("size","Ölçü",opt("S","Kiçik")+opt("L","Böyük",p.size_code==="L"))+
    cashInput("price","Qiymət · AZN",p.price)+cashInput("overhead","Qablaşdırma və digər · AZN",p.overhead)+
    input("allergens","Allergenlər","text",p.allergens)+imgInput()+"<h3>Resept · q</h3>"+
    Object.entries(state.ingredients).map(([k,t])=>input("q_"+k,esc(t),"number",p.recipe?.[k]||0,"required min=0")).join("")+
    submit("Yadda saxla"),"op-product");
}
function team(){
  const staff=state.users.filter(u=>u.role!=="customer");
  const shifts=state.attendance;
  return head("Heyət")+grid(staff.map(u=>{
    const records=shifts.filter(a=>a.uid===u.id);
    const closed=records.filter(a=>a.departure);
    const hours=a=>(Date.parse(a.departure)-Date.parse(a.entry))/36e5;
    const active=records.some(a=>!a.departure);
    return `<article class="panel"><small>${labels[u.role]} ${active?" · ●":""}</small><h3>${esc(u.name)}</h3>
      ${row("Saatlıq",money(u.wage))}${row("Saat",closed.reduce((n,a)=>n+hours(a),0).toFixed(2))}
      ${row("Əməkhaqqı",money(Math.round(closed.reduce((n,a)=>n+hours(a)*a.wage,0))))}
      ${button("wage","Tarif","soft",u.id)}<details><summary>Giriş və çıxış</summary>${records.map(a=>row(date(a.entry),a.departure?date(a.departure):"—")).join("")}</details></article>`;
  }).join(""));
}
function analytics(rows,batches,amount,matchDate){
  const costs=rows.reduce((s,o)=>s+o.cost,0), net=amount-costs;
  const sales={}, performance={}, waste={};
  for(const o of rows)for(const i of o.items)sales[i.id]=(sales[i.id]||0)+i.qty;
  let delays=0;
  for(const o of batches){
    const key=o.baker||"-";
    performance[key]=(performance[key]||0)+1;
    if(o.produced.slice(0,10)>o.due||(o.started&&Date.parse(o.produced)-Date.parse(o.started)>o.minutes*60000))delays++;
    for(const [k,v] of Object.entries(o.used))waste[k]=(waste[k]||0)+Math.max(0,v-o.needs[k]);
  }
  const name=k=>esc(product(k)?.name||k), person=k=>esc(state.users.find(u=>u.id===k)?.name||"—");
  const best=Object.entries(sales).sort((a,b)=>b[1]-a[1]);
  const byDate=Object.entries(rows.reduce((d,o)=>{const k=o.completed.slice(0,10);d[k]=(d[k]||0)+o.total;return d;},{})).sort();
  const highest=Math.max(...byDate.map(r=>r[1]),1);
  const pay=Math.round(state.attendance.filter(a=>matchDate(a.departure)).reduce((n,a)=>n+a.wage*(Date.parse(a.departure)-Date.parse(a.entry))/36e5,0));
  const metrics=[["Dövriyyə",money(amount)],["Maya dəyəri",money(costs)],["Ümumi mənfəət",money(net)],["Marja",amount?(100*net/amount).toFixed(1)+"%":"—"],["Əməkhaqqı",money(pay)],["Əməkhaqqından sonra",money(net-pay)]];
  dataRows[1][0]=weekly?dayOffset(period,-6)+" / "+period:period;
  dataRows.push(...metrics,["Gecikmə",delays],...state.products.map(p=>[p.name,"7 gün",p.forecast]),...Object.entries(waste).map(([k,v])=>[state.ingredients[k],"Artıq sərf",v]));
  return grid(metrics.map(([k,v])=>`<div class="panel"><small>${k}</small><h2>${v}</h2></div>`).join(""))+
    `<p>Satış maya dəyərinə xammal və qablaşdırma daxildir. Mağaza satışı son alış qiyməti ilə hesablanır.</p>
    <div class="split"><section class="panel"><h3>Satış dinamikası</h3>${byDate.map(([k,v])=>row(date(k),money(v))+`<progress value="${v}" max="${highest}"></progress>`).join("")||"—"}
    <h3>Ən çox satılanlar</h3>${best.map(([k,n])=>row(name(k),n)).join("")||"—"}
    <h3>İşçi üzrə istehsal</h3>${Object.entries(performance).map(([k,n])=>row(person(k),n)).join("")}${row("Gecikmə",delays)}</section>
    <section class="panel"><h3>Satış proqnozu · 7 gün</h3><small>Son 28 günün həftəlik ortası, yuxarı yuvarlaq</small>
    ${state.products.filter(p=>p.active).map(p=>row(esc(p.name),p.forecast)).join("")}
    <h3>Artıq sərf</h3>${Object.entries(waste).map(([k,v])=>row(esc(state.ingredients[k]),v+" q")).join("")||"—"}</section></div>`;
}
function download(data,ext){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([data]));
  a.download="Shirnabat-"+state.today+"."+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
async function studioClick(a,v){
  const edit=(title,body)=>dialog(title,hidden("id",v)+body+submit("Yadda saxla"),"op-"+a);
  switch(a){
    case "theme":return toggleTheme();
    case "week":weekly=true;period=$("#day").value;render();return;
    case "excel":{
      const data=await api("ops",{action:a,rows:dataRows});download(Uint8Array.from(atob(data.file),c=>c.charCodeAt(0)),"xlsx");return;
    }
    case "design":return dialog("Dizayn",`<img class="design" alt="" src="${esc((await api("design?id="+v)).photo)}">`);
    case "password":case "reset":return edit("Şifrəni yenilə",(a==="password"?input("old","Cari şifrə","password"):"")+input("password","Yeni şifrə","password","","required minlength=10 maxlength=128"));
    case "assign":{
      const o=activeOrder(v);
      return edit("Aşpaz və vaxt",select("baker","Aşpaz",opt("","—")+state.users.filter(x=>x.role==="baker"&&x.active).map(x=>opt(x.id,x.name,o.baker===x.id)).join(""))+
        select("priority","Prioritet",opt("0","Normal")+opt("1","Təcili",o.priority))+input("minutes","Müddət · dəq","number",o.minutes,"required min=1 max=1440"));
    }
    case "review":return edit("Rəy yaz",select("rating","Qiymət",[5,4,3,2,1].map(n=>opt(n,"★".repeat(n))).join(""))+input("comment","Rəy","text","","maxlength=280"));
    case "wage":return edit("Saatlıq tarif",cashInput("wage","AZN",state.users.find(u=>u.id===v).wage));
    case "coupon":{
      const c=state.coupons.find(x=>x.code===v);
      return edit("Kupon",input("code","Kod","text",v)+input("percent","Endirim · %","number",c?.percent||10,"required min=1 max=80")+select("active","Status",opt(1,"Aktiv")+opt(0,"Bağlı",c?.active===0)));
    }
    case "product":return editProduct(v);
    case "count":{
      const l=Object.values(state.raw).flatMap(i=>i.lots).find(l=>l.id===v);
      return edit("Sayım",hidden("before",l.amount)+input("amount","Faktiki miqdar · q","number",l.amount,"required min="+l.held)+input("reason","Səbəb"));
    }
    case "suppliers":return dialog("Təchizatçılar",button("supplier","+ Təchizatçı")+state.suppliers.map((s,i)=>row(esc(s.name)+"<br>"+esc(s.contact)+"<br>"+esc(s.notes),button("supplier","Redaktə et","soft",i))).join(""));
    case "supplier":{
      const s=v===""?{}:state.suppliers[+v];
      return edit("Təchizatçı",input("name","Ad","text",s.name,v===""?"required":"readonly")+input("contact","Əlaqə","text",s.contact)+input("notes","Qeyd","text",s.notes,"maxlength=160"));
    }
    case "movements":return dialog("Hərəkətlər",state.movements.map(m=>row(esc(state.ingredients[m.ingredient]+" · "+m.code),m.delta+" q")+`<small>${date(m.stamp)} · ${esc(m.name)} · ${esc(m.reason)}</small>`).join("")||"—");
    case "backups":return dialog("Ehtiyat nüsxələri",state.snapshots.map(s=>row(date(s.day),button("snapshot","JSON","soft",s.day))).join("")||"—");
    case "snapshot":return download(JSON.stringify(await api("ops",{action:a,id:v})),v+".json");
    case "strategy":case "revoke":case "toggle":if(!confirm("Təsdiqləyirsiniz?"))return;
    case "favorite":case "in":case "out":return op(a,v);
  }
}
async function studioSave(action,d,form){
  for(const k of ["amount","before","rating","priority","minutes","percent","active"])if(k in d)d[k]=+d[k];
  for(const k of ["price","overhead","wage"])if(k in d)d[k]=Math.round(+d[k]*100);
  if(action==="product"){
    d.photo=await upload(form);delete d.picture;
    d.recipe=Object.fromEntries(Object.keys(state.ingredients).filter(k=>+d["q_"+k]>0).map(k=>[k,+d["q_"+k]]));
  }
  return op(action,d.id,d);
}
