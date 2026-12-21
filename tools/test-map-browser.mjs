import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const port=Number(process.env.PEBBLE_TEST_PORT)||4196,url="http://127.0.0.1:"+port+"/";
const server=spawn(process.execPath,["tools/pebble-browser-fixture.mjs"],{env:{...process.env,PEBBLE_TEST_PORT:String(port)},stdio:["ignore","pipe","inherit"]});
let browser;
try{
  await new Promise((resolve,reject)=>{server.stdout.once("data",resolve);server.once("error",reject);server.once("exit",reject)});
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  for(const mobile of [false,true]){
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},reducedMotion:"reduce",...(mobile?{isMobile:true,hasTouch:true}:{})});
    const p=await context.newPage(),errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.route("**/api/pebble",r=>r.fulfill({json:{active:true,unlimited:true,serverNow:Date.now(),expiresAt:0,requestsRemaining:80,aiAvailable:true}}));
    await p.route("**/api/premium",r=>r.fulfill({json:{plans:[]}}));
    await p.route("**/api/member",r=>r.fulfill({json:{member:null,enabled:false}}));
    await p.goto(url);
    const launch=p.getByRole("button",{name:"Open SUMMITS map"}),map=p.locator("dialog.atlas-map");
    await launch.waitFor();
    await launch.click();await map.waitFor();
    assert.equal(await map.locator("[data-map-destination]").count(),7);
    assert.equal(await map.locator(".map-branch-premium [data-map-destination]").count(),3);
    assert.equal(await map.locator("details[open]").count(),0);
    const details=map.locator(".map-branch-premium details").first();
    await details.locator("summary").click();assert.equal(await details.getAttribute("open"),"");
    await details.locator("summary").click();assert.equal(await details.getAttribute("open"),null);
    const style=()=>map.evaluate(e=>({bg:getComputedStyle(e).backgroundColor,edge:getComputedStyle(e).borderColor,rim:parseFloat(getComputedStyle(e).paddingLeft),within:e.getBoundingClientRect().width<=innerWidth+1,sheet:e.querySelector(".atlas-map-sheet").scrollWidth<=e.querySelector(".atlas-map-sheet").clientWidth+2}));
    const a=await style();assert.equal(a.bg,"rgba(0, 0, 0, 0)");assert.ok(a.rim>=10&&a.within&&a.sheet);
    await map.getByRole("button",{name:/Change backdrop/}).click();
    await p.locator(".page[data-season=summer]").waitFor();
    const b=await style();assert.notEqual(a.edge,b.edge);assert.equal(b.bg,a.bg);
    await p.keyboard.press("Escape");await map.waitFor({state:"detached"});assert.equal(await launch.evaluate(e=>document.activeElement===e),true);
    await launch.click();await map.locator('[data-map-destination="Formation"]').click();
    await p.waitForURL("**/#formation");await map.waitFor({state:"detached"});
    await p.goto(url+"#home");await launch.click();
    for(const mode of ["learning","tour"]){
      await map.locator('[data-map-destination="'+mode+'"]').click();
      const gateway=p.locator("dialog.premium-gateway");await gateway.waitFor();
      assert.match(await gateway.locator(".premium-kicker").innerText(),new RegExp(mode,"i"));
      await gateway.getByRole("button",{name:"Close premium"}).click();await launch.click();
    }
    await map.getByRole("button",{name:"Close map"}).click();assert.deepEqual(errors,[]);
    console.log((mobile?"Mobile":"Desktop")+": compass, details, seasonal clear rim, navigation, premium routing PASS");
    await context.close();
  }
}finally{await browser?.close();server.kill()}
