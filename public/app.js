"use strict";
const $ = s => document.querySelector(s);
const main = $("#main"), modal = $("#modal"), header = $("#top");
const labels = {
  menu:"Menyu", orders:"Sifarişlər", kitchen:"İstehsal", stock:"Anbar", delivery:"Çatdırılma",
  pos:"Kassa", users:"Hesablar", report:"Hesabat", audit:"Jurnal",
  admin:"Administrator", baker:"Aşpaz", customer:"Müştəri", courier:"Kuryer", warehouse:"Anbardar", cashier:"Kassir",
  pending:"Gözləyir", preparing:"Hazırlanır", ready:"Hazırdır", claimed:"Kuryer götürdü", road:"Yoldadır",
  delivered:"Çatdırıldı", collected:"Təhvil verildi", stocked:"Anbara verildi", cancelled:"Ləğv edildi",
  pickup:"Mağazadan götürmə", web:"Onlayn", plan:"Gündəlik plan", half:"50% beh", later:"Təhvil zamanı",
  card:"Kart · demo", terminal:"Terminal", cash:"Nağd", none:"Sorğu yoxdur", approved:"Təsdiqləndi",
  rejected:"Rədd edildi", requested:"Anbarın cavabı gözlənilir"
};
const pages = {
  guest:["menu"], customer:["menu","orders"], baker:["kitchen"], warehouse:["stock"],
  courier:["delivery"], cashier:["pos","orders"],
  admin:["orders","kitchen","stock","delivery","pos","users","report","audit"]
};
let state, tab, query="", category="Hamısı", filter="", cart={}, sale={}, timer, busy=false, revision=0;
const esc = v => String(v??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const az = s=>s.toLocaleLowerCase("az");
const money = v=>(v/100).toFixed(2).replace(".",",")+" ₼";
const role = ()=>state.me?.role||"guest";
const product = id=>state.products.find(p=>p.id===id);
const count = items=>Object.values(items).reduce((s,n)=>s+n,0);
const total = items=>Object.entries(items).reduce((s,[id,n])=>s+n*product(id).price,0);
const itemText = o=>o.items.map(i=>i.qty+" × "+i.name).join(", ");
const short = id=>"#"+id.slice(-6);
const date = v=>v.slice(0,10).split("-").reverse().join(".")+(v.length>10?" · "+v.slice(11,16):"");
const button = (a,title,cls="",v="")=>`<button type="button" class="${cls}" data-act="${a}" data-v="${esc(v)}">${title}</button>`;
const opt = (value,title,sel=false)=>`<option value="${esc(value)}" ${sel?"selected":""}>${esc(title)}</option>`;
const input = (name,title,type="text",value="",attrs="required")=>`<label>${title}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const select = (name,title,options)=>`<label>${title}<select name="${name}">${options}</select></label>`;
const submit = title=>`<button type="submit">${title}</button>`;
const empty = text=>`<div class="empty">${text}</div>`;
const head = (title,action="")=>`<div class="heading"><h1>${title}</h1>${action}</div>`;
const grid = inner=>`<div class="grid">${inner}</div>`;
const row = (a,b)=>`<div class="row"><span>${a}</span><strong>${b}</strong></div>`;
function notice(text) {
  clearTimeout(timer);
  const el=$("#toast");
  el.hidden=false; el.textContent=text;
  timer=setTimeout(()=>el.hidden=true,4600);
}
async function api(path,data) {
  const result=await fetch("/v1/"+path,data===undefined?{cache:"no-store"}:{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)
  });
  const json=await result.json().catch(()=>({error:"Server cavabı düzgün deyil. Vercel quruluşunu yoxlayın."}));
  if (!result.ok||json.error) throw Error(json.error||"Sorğu alınmadı.");
  return json;
}
async function refresh(reset=false) {
  const version=++revision;
  const next=await api("state");
  if(version!==revision) return;
  if(reset||state?.me?.id!==next.me?.id) {
    tab=null; sale={}; filter=""; category="Hamısı"; query="";
  }
  state=next;
  if(!pages[role()].includes(tab)) tab=pages[role()][0];
  render();
}
function render() {
  const r=role();
  const nav=pages[r].map(k=>button("nav",labels[k],tab===k?"nav active":"nav",k)).join("");
  header.innerHTML=`<a class="brand" href="/"><img width="40" height="40" src="/mark.svg" alt="">Şirnabat</a>
    <nav>${nav}</nav><div class="actions">
    ${state.me?button("profile",esc(state.me.name.split(" ")[0]),"ghost"):button("login","Daxil ol","ghost")}
    ${["customer","guest"].includes(r)?button("cart",`Səbət <b>${count(cart)}</b>`):button("refresh","Yenilə","soft")}</div>`;
  main.innerHTML=({menu,orders:orderPage,kitchen,stock,delivery,pos,users,report,audit})[tab]();
}
function dialog(title,html,form="") {
  modal.innerHTML=`<div class="row"><h2 id="dialogTitle">${title}</h2>${button("close","✕","ghost")}</div>
    ${form?`<form data-form="${form}">${html}</form>`:html}`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function auth(register=false) {
  dialog(register?"Hesab yarat":"Daxil ol",
    (register?input("name","Ad və soyad")+input("phone","Telefon","tel","+994"):"")+
    input("email",register?"Gmail ünvanı":"E-poçt","email")+
    input("password","Şifrə","password","","required minlength=10 maxlength=128")+
    (register?"<small>Ən azı 10 simvol seçin.</small>":"")+
    submit(register?"Qeydiyyatdan keç":"Daxil ol")+
    button(register?"login":"register",register?"Hesabım var":"Yeni müştəri hesabı yarat","ghost"),register?"register":"login");
}
function menu() {
  const groups=["Hamısı",...new Set(state.products.map(p=>p.category))];
  return `<section class="hero"><div><div class="eyebrow">BAKI &nbsp; / &nbsp; ŞİRNİYYAT EVİ</div>
    <h1>Şirin anların<br><i>öz dadı var.</i></h1>
    <p>Seçimini et, təhvil gününü özün müəyyənləşdir.</p>${button("feature","Çiyələkli torta bax &nbsp; ↗","light")}</div>
    <div class="heroart">${pastry("berry")}</div></section>
    <div class="toolbar"><div class="actions">${groups.map(g=>button("category",esc(g),category===g?"":"ghost",g)).join("")}</div>
    <input type="search" id="query" placeholder="Şirniyyat axtar…" aria-label="Axtarış" value="${esc(query)}"></div>
    <div id="catalog">${cards()}</div>`;
}
function stepper(id,n,mode="cart") {
  return `<div class="step">${button("minus","−","mini",mode+":"+id)}<b>${n}</b>${button("plus","+","mini",mode+":"+id)}</div>`;
}
function cards() {
  const products=state.products.filter(p=>(category==="Hamısı"||p.category===category)&&az(p.name+" "+p.ingredients.join(" ")).includes(az(query.trim())));
  if(!products.length)return empty("Bu axtarışa uyğun məhsul tapılmadı.");
  return grid(products.map(p=>`<article class="product"><div class="art ${p.id}">${pastry(p.id)}</div>
    <div class="pad"><small>${esc(p.category)} · ${p.size_code==="L"?"böyük":"kiçik"}</small><h2>${esc(p.name)}</h2>
    <p>${esc(p.ingredients.join(", "))}</p><div class="row"><strong>${money(p.price)}</strong>
    ${cart[p.id]?stepper(p.id,cart[p.id]):p.available?button("plus","+ Səbətə","soft","cart:"+p.id):"<small>Bitib</small>"}</div></div></article>`).join(""));
}
function cartRows(items,mode) {
  return Object.entries(items).map(([k,n])=>`<div class="row item"><div>${esc(product(k).name)}<small>${money(product(k).price*n)}</small></div>${stepper(k,n,mode)}</div>`).join("")+row("Cəmi",money(total(items)));
}
function showCart() {
  dialog("Səbət",count(cart)?cartRows(cart,"cart")+button(state.me?"checkout":"login",state.me?"Sifarişi tamamla":"Daxil ol və davam et","wide"):empty("Səbətin hələ boşdur."));
}
function checkout() {
  dialog("Sifariş detalları",row("Cəmi",money(total(cart)))+
    input("phone","Telefon","tel",state.me.phone)+input("due","Təhvil tarixi","date",state.today,"required min="+state.today)+
    select("delivery","Təhvil üsulu",opt("pickup",labels.pickup)+opt("courier","Kuryer"))+
    `<label id="address" hidden>Ünvan<input name="address" maxlength="240"></label>
    <label class="check"><input type="checkbox" name="custom">Xüsusi sifariş</label>
    <small>Ən çox 10 böyük və 200 kiçik məhsul. Xüsusi sifariş üçün istəklərinizi yazın.</small>
    <label>Qeyd və dizayn istəyi<textarea name="note" maxlength="400" rows="2"></textarea></label>`+
    select("payment","Ödəniş",opt("later","Təhvil zamanı")+opt("half","50% beh · "+money(Math.round(total(cart)/2)))+opt("card","Tam ödəniş · kart"))+
    `<div id="simulate" hidden>${select("simulate","Kart simulyasiyası",opt("ok","Uğurlu")+opt("fail","Uğursuz"))}</div>
    <small>Demo rejimi. Real pul tutulmur.</small>`+submit("Sifarişi təsdiqlə"),"checkout");
}
function recipe(items) {
  return Object.entries(items).map(([k,n])=>esc(state.ingredients[k])+" "+n+" q").join(" · ");
}
function orderCard(o) {
  const r=role(), admin=r==="admin", amount=o.total!==undefined&&o.channel!=="plan";
  const action=(k,t,cls="")=>button("step",t,cls,o.id+":"+k);
  let actions="",extra="";
  if(tab==="orders") {
    if(admin&&o.stage==="pending")actions+=action("approve","Təsdiqlə");
    if((admin&&["pending","preparing","claimed","road"].includes(o.stage))||(r==="customer"&&o.stage==="pending"))
      actions+=action("cancel","Ləğv et","danger");
    if(o.stage==="ready"&&o.delivery==="pickup"&&r!=="customer")actions+=action("pickup","Təhvil ver");
    if(r==="customer") actions+=button("repeat","Səbətə yenidən əlavə et","soft",o.id);
    if(amount)actions+=button("receipt","Qəbz","ghost",o.id);
  }
  if(tab==="kitchen"||tab==="stock") {
    extra=`<p>${recipe(o.needs)}</p><strong>Xammal · ${labels[o.material]}</strong>`;
    if(tab==="kitchen"&&["none","rejected"].includes(o.material))actions=action("request","Anbara sorğu göndər");
    if(tab==="kitchen"&&o.material==="approved")actions=button("finish","Faktiki sərfi yaz", "",o.id);
    if(tab==="stock")actions=action("grant","Təsdiqlə")+action("reject","Rədd et","danger");
  }
  if(tab==="delivery") {
    if(o.stage==="ready")actions=action("claim","Təhvil al");
    if(o.stage==="claimed")actions=action("depart","Yola çıx");
    if(o.stage==="road")actions=action("deliver","Çatdırıldı");
    if(["claimed","road"].includes(o.stage))actions+=action("cancel","Ləğv et","danger");
  }
  return `<article class="panel order">
    <div class="row"><strong>${short(o.id)}</strong><span class="tag ${o.stage}">${labels[o.stage]}</span></div>
    <small>${labels[o.channel]} · ${date(o.due)} · ${o.delivery==="stock"?"Mağaza":labels[o.delivery]}</small>
    <h3>${esc(itemText(o))}</h3>
    ${o.name?`<p>${esc(o.name)} ${esc(o.phone)}<br>${esc(o.address)}</p>`:""}
    ${o.note?`<p class="note">${esc(o.note)}</p>`:""}${extra}
    ${amount?row(money(o.total)+" · "+labels[o.payment],o.stage==="cancelled"?"Ləğv edilib":"Qalıq "+money(o.total-o.paid)):""}
    <div class="actions">${actions}</div></article>`;
}
function list(rows) {
  return rows.length?grid(rows.map(orderCard).join("")):empty("Bu bölmədə hələ sifariş yoxdur.");
}
function orderPage() {
  const all=state.orders;
  const stages=[...new Set(all.map(o=>o.stage))];
  if(!stages.includes(filter))filter="";
  return head(role()==="customer"?"Sifarişlərim":"Sifarişlər",button("refresh","Yenilə","soft"))+
    `<div class="toolbar"><small>${all.length} sifariş · avtomatik yenilənir</small>
    <select aria-label="Status" id="filter">${opt("","Bütün mərhələlər")}${stages.map(s=>opt(s,labels[s],s===filter)).join("")}</select></div>`+
    list(all.filter(o=>!filter||o.stage===filter));
}
function delivery() {
  return head("Çatdırılma")+list(state.orders.filter(o=>o.delivery==="courier"&&["ready","claimed","road"].includes(o.stage)));
}
function kitchen() {
  const orders=state.orders.filter(o=>o.stage==="preparing").sort((a,b)=>a.due.localeCompare(b.due)||a.created.localeCompare(b.created));
  return head("İstehsal",role()==="admin"?button("plan","+ Gündəlik plan"):"")+
    "<p>İşlər təhvil tarixinə görə sıralanıb.</p>"+list(orders);
}
function stock() {
  const pending=state.orders.filter(o=>o.stage==="preparing"&&o.material==="requested");
  return head("Xammal anbarı",button("lot","+ Partiya qəbul et"))+
    (pending.length?"<h2>Gözləyən sorğular</h2>"+list(pending):"")+
    `<h2>Partiyalar və qalıqlar</h2>${grid(Object.values(state.raw).map(i=>`<article class="panel">
      <div class="row"><h3>${esc(i.name)}</h3>${i.free<=i.minimum?'<span class="tag cancelled">Az qalıb</span>':""}</div>
      ${row("Sərbəst",i.free+" q")}${row("Rezerv",i.reserved+" q")}${row("Minimum",i.minimum+" q")}
      <details><summary>Partiyalar · ${i.lots.length}</summary>${i.lots.map(l=>`<p>${esc(l.code)} · ${esc(l.supplier)}<br>Qəbul ${date(l.received)}<br>Son tarix ${date(l.expires)} · ${l.amount} q ${l.expired?"· Vaxtı keçib":""}</p>`).join("")}</details>
    </article>`).join(""))}`;
}
function pos() {
  const open=state.shifts.find(s=>!s.closed);
  return head("Satış kassası",open?button("closeShift","Növbəni bağla","soft"):button("openShift","Növbə aç"))+
    (open?`<div class="split"><section class="panel"><h2>Hazır məhsullar</h2>
    ${state.products.map(p=>row(esc(p.name)+" · "+p.stock+" əd.",sale[p.id]?stepper(p.id,sale[p.id],"sale"):button("plus","+ "+money(p.price),"soft","sale:"+p.id))).join("")}</section>
    <form class="panel" data-form="pos"><h2>Satış</h2>${cartRows(sale,"sale")}${select("payment","Ödəniş",opt("cash","Nağd")+opt("terminal","Terminal"))}${submit("Satışı tamamla")}</form></div>`:empty("Satışa başlamaq üçün növbə açın."))+
    "<h2>Son növbələr · Z-hesabat</h2>"+grid(state.shifts.map(s=>`<article class="panel"><small>${date(s.opened)} · ${s.closed?"Bağlı":"Aktiv"}</small>${row("Satış sayı",s.sales)}${row("Başlanğıc",money(s.opening))}${row("Nağd",money(s.cash))}${row("Terminal",money(s.terminal))}${row("Kassa qalığı",money(s.opening+s.cash))}</article>`).join(""));
}
function users() {
  return head("Hesablar",button("staff","+ İşçi yarat"))+grid(state.users.map(u=>`<article class="panel"><h3>${esc(u.name)}</h3><p>${esc(u.email)}</p>
    ${row(labels[u.role],u.active?"Aktiv":"Bağlı")}${u.role!=="admin"?button("change","İdarə et","soft",u.id):""}</article>`).join(""));
}
function csv(rows) {
  const value=v=>'"'+String(v).replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"';
  const blob=new Blob(["\ufeff",rows.map(r=>r.map(value).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8;"});
  const link=document.createElement("a");
  link.href=URL.createObjectURL(blob);link.download="Shirnabat-"+state.today+".csv";link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
let period="", dataRows=[], logQuery="";
function report() {
  if(!period)period=state.today;
  const rows=state.orders.filter(o=>o.completed?.startsWith(period)&&o.channel!=="plan");
  const done=new Set(state.events.filter(e=>["order.ready","order.stocked"].includes(e.action)&&e.stamp.startsWith(period)).map(e=>e.target));
  const batches=state.orders.filter(o=>done.has(o.id));
  const totals={};
  for(const o of batches)for(const [k,n] of Object.entries(o.used))totals[k]=(totals[k]||0)+n;
  const amount=rows.reduce((a,o)=>a+o.total,0);
  const volume=batches.reduce((a,o)=>a+o.items.reduce((s,i)=>s+i.qty,0),0);
  dataRows=[["Dövr","Satış sayı","Satış (qəpik)","İstehsal (ədəd)"],[period,rows.length,amount,volume],["Xammal","Sərf (q)"],
    ...Object.entries(totals).map(([k,n])=>[state.ingredients[k],n]),["Sifariş","Məhsul","Məbləğ (qəpik)"],...rows.map(o=>[o.id,itemText(o),o.total])];
  return head("Hesabat",`<div class="actions">${button("csv","CSV endir")}${button("print","PDF / Çap","soft")}</div>`)+
    `<div class="toolbar"><input type="date" id="day" value="${period.length===10?period:period+'-01'}" aria-label="Hesabat günü">${button("period",period.length===10?"Ayı göstər":"Günü göstər","ghost")}</div>`+
    `<h2>${esc(period)}</h2>`+grid([["Satış",money(amount)],["Tamamlanmış sifariş",rows.length],["İstehsal",volume+" əd."]].map(([a,b])=>`<div class="panel"><small>${a}</small><h2>${b}</h2></div>`).join(""))+
    `<h2>Faktiki sərf</h2><div class="panel">${recipe(totals)||"Sərf qeydə alınmayıb."}</div><h2>Satışlar</h2>`+list(rows);
}
function logRows() {
  return state.events.filter(e=>az(Object.values(e).join(" ")).includes(az(logQuery))).map(e=>
    `<div class="event"><small>${date(e.stamp)}</small><b>${esc(e.name)}</b><span>${esc(e.action)}</span><span>${esc(e.target)} ${esc(e.detail)}</span></div>`).join("")||empty("Qeyd tapılmadı.");
}
function audit() {
  return head("Əməliyyat jurnalı")+`<input id="log" type="search" value="${esc(logQuery)}" placeholder="Son 500 qeyddə tarix, ad, əməliyyat və ya nömrə axtar"><section id="logs">${logRows()}</section>`;
}
