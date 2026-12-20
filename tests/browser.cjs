// Run against a fresh local Compose database, never a production URL.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const base = "http://127.0.0.1:3000";
async function run() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  const page = async (width) => {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", e => { console.error(e); errors.push(e.message); });
    p.on("console", m => { if (m.type() === "error") console.error(m.text()); });
    await p.goto(base);
    await p.locator(".product").first().waitFor();
    assert.equal(await p.locator(".product").count(), 6);
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    return p;
  };
  async function proof(p,name){
    const file=await p.screenshot({type:"jpeg",quality:75,path:"proof/"+name+".jpg"});
    if(process.env.DOC_CAPTURE==="1")for(const part of file.toString("base64").match(/.{1,3900}/g))console.log("SHOT:"+name+":"+part);
  }
  const click = (p, name) => p.getByRole("button", {name,exact:true}).first().click();
  const fill = (p, field, text) => p.locator("dialog [name=" + field + "]").fill(text);
  try {
    const c = await page(390);
    await c.locator("#lang").selectOption("en");
    await c.getByRole("button",{name:"Sign in"}).waitFor();
    await c.locator("#lang").selectOption("ru");
    await c.getByRole("button",{name:"Войти"}).waitFor();
    await c.locator("#lang").selectOption("az");
    await click(c,"+ Səbətə");
    await c.locator('[data-act="cart"]').click();
    await click(c,"Daxil ol və davam et");
    await click(c,"Yeni müştəri hesabı yarat");
    await fill(c,"name","Test Müştəri");
    await fill(c,"phone","0501112233");
    await fill(c,"email",randomUUID()+"@gmail.com");
    await fill(c,"password",randomUUID());
    await click(c,"Qeydiyyatdan keç");
    await click(c,"Sifarişi tamamla");
    await click(c,"Sifarişi təsdiqlə");
    await c.locator(".pending").waitFor();
    console.log("390px registration, checkout and customer tracking passed");
    const a = await page(1366);
    await proof(a,"menu");
    await click(a,"Daxil ol");
    await fill(a,"email","admin@shirnabat.az");
    await fill(a,"password","Local-Demo-Only-2026");
    await a.locator('dialog [type="submit"]').click();
    await click(a,"Təsdiqlə");
    await a.locator(".preparing").waitFor();
    await click(a,"İstehsal");
    await proof(a,"kitchen");
    await click(a,"Anbara sorğu göndər");
    await a.getByText("Xammal · Anbarın cavabı gözlənilir").waitFor();
    await click(a,"Anbar");
    await click(a,"Təsdiqlə");
    await a.getByText("Gözləyən sorğular").waitFor({state:"hidden"});
    await click(a,"İstehsal");
    await click(a,"Faktiki sərfi yaz");
    await fill(a,"quality","Baxışdan keçdi");
    await click(a,"Hazırdır");
    await a.locator(".empty").waitFor();
    await click(a,"Sifarişlər");
    await click(a,"Təhvil ver");
    await a.locator(".collected").waitFor();
    await click(a,"Qəbz");
    await a.waitForFunction(()=>document.querySelector("#qr")?.width!==200);
    await a.keyboard.press("Escape");
    await click(a,"Hesabat");
    await a.getByRole("heading",{name:"Faktiki sərf",exact:true}).waitFor();
    await a.getByText("Tamamlanmış sifariş",{exact:true}).waitFor();
    assert.ok(await a.evaluate(() => document.body.scrollWidth <= innerWidth));
    await proof(a,"report");
    const download=a.waitForEvent("download");
    await click(a,"Excel");
    assert.match((await download).suggestedFilename(),/\.xlsx$/);
    await click(a,"Anbar");
    await proof(a,"stock");
    await click(a,"Məhsullar");
    await a.getByRole("button",{name:"+ Məhsul"}).waitFor();
    await proof(a,"catalog");
    await c.reload();
    await click(c,"Sifarişlər");
    await c.locator(".collected").waitFor();
    await proof(c,"customer");
    await click(c,"Rəy yaz");
    await fill(c,"comment","Əla");
    await click(c,"Yadda saxla");
    await c.getByText("★★★★★ Əla").waitFor();
    assert.deepEqual(errors,[]);
    console.log("1366px approval, warehouse, production, pickup and reports passed");
  } finally {
    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
