"use strict";
const el=s=>document.querySelector(s);
fetch("/openapi.json").then(r=>r.json()).then(schema=>{
  for(const [path,methods] of Object.entries(schema.paths)){
    const [method,meta]=Object.entries(methods)[0], d=document.createElement("details");
    const title=document.createElement("summary"), pre=document.createElement("pre");
    title.textContent=method.toUpperCase()+" "+path+" · "+meta.summary;
    pre.textContent=JSON.stringify(meta,null,2);
    d.append(title,pre);el("section").append(d);
  }
});
el("#search").oninput=e=>document.querySelectorAll("details").forEach(d=>{
  d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase());
});
el("#check").onclick=async()=>{el("output").textContent=await (await fetch("/health")).text();};
