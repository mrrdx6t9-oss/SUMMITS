import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {newState} from "../src/expedition/core.js";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const port=Number(process.env.PEBBLE_TEST_PORT)||4195,url="http://127.0.0.1:"+port+"/";
const server=spawn(process.execPath,["tools/pebble-browser-fixture.mjs"],{env:{...process.env,PEBBLE_TEST_PORT:String(port)},stdio:["ignore","pipe","inherit"]});
let browser;
try{
 await new Promise((resolve,reject)=>{server.stdout.once("data",resolve);server.once("error",reject);server.once("exit",reject)});
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const date="2026-12-21",id="11111111-1111-1111-1111-111111111111",real=newState(date);
 let mutations=0;
 const member={id:"fixture-member",role:"owner",plan:"permanent",developerMaster:true,active:true,expiresAt:0,selectedProfile:id,profiles:{[id]:{name:"Real Learner",visited:{Home:true}}},email:"fixture@gmail.com"};
 async function testContext(mobile=false,approved=true){
   const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},reducedMotion:"reduce",...(mobile?{isMobile:true,hasTouch:true}:{} )});
   const p=await ctx.newPage(),errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   await p.route("**/api/pebble",r=>r.fulfill({json:{active:true,unlimited:true,serverNow:Date.now(),expiresAt:0,requestsRemaining:80,aiAvailable:true,member:approved?member:{...member,developerMaster:false}}}));
   await p.route("**/api/expedition",r=>{
     if(r.request().method()!=="GET"){mutations++;return r.fulfill({status:400,json:{error:"Test blocked a mutation"}});}
     return r.fulfill({json:{state:real,quota:80,serverDate:date,...(approved?{developerPreviewAvailable:true}:{})}});
   });
   await p.goto(url+"?workspace=learning");await p.locator(".fs-workspace").waitFor();
   const trophy=()=>mobile?p.locator(".fs-bottom-nav").getByRole("button",{name:"Medals",exact:true}).click():p.getByRole("button",{name:"Trophy room",exact:true}).click();
   if(!approved){assert.equal(await p.getByRole("button",{name:"Open completed preview"}).count(),0);await trophy();assert.ok(await p.getByRole("button",{name:"Print / Save PDF",exact:true}).isDisabled());await ctx.close();console.log("Ordinary Premium: no developer preview and unearned certificate remains locked PASS");return;}
   await p.getByRole("button",{name:"Open completed preview"}).click();
   await p.getByText("COMPLETED DEVELOPER PREVIEW · SAMPLE DATA",{exact:true}).waitFor();
   assert.match(await p.locator(".fs-metrics").innerText(),/100%/);
   if(!mobile){
     await p.getByRole("button",{name:"Theme rewards",exact:true}).click();
     assert.equal(await p.locator(".fs-reward-card").count(),4);
     assert.equal(await p.getByRole("button",{name:"Apply theme",exact:true}).count(),4);
     await p.getByRole("button",{name:"Apply theme",exact:true}).first().click();
     await p.locator('.fs-workspace[data-fs-theme="reward-0"]').waitFor();
     await p.getByRole("button",{name:"Today’s lesson",exact:true}).click();
     await p.getByRole("button",{name:"Save record",exact:true}).click();
     await p.getByText(/Sample preview is read-only/).waitFor();
     assert.equal(mutations,0);
   }
   await trophy();const cert=p.locator(".fs-certificate[data-sample=true]");await cert.waitFor();
   assert.match(await cert.innerText(),/SAMPLE.*NOT AN AWARDED CERTIFICATE/);
   assert.match(await cert.innerText(),/Sample Learner/);
   assert.equal(await cert.locator(".fs-cert-milestones svg").count(),5);
   assert.equal(await p.locator(".fs-annex-grid>div").count(),await p.locator(".fs-cert-annex .fs-medal").count());
   assert.ok(await p.getByRole("button",{name:"Print sample / Save PDF",exact:true}).isEnabled());
   await p.evaluate(()=>document.fonts.ready);
   assert.ok(await cert.evaluate(e=>e.scrollWidth<=e.clientWidth+2),"certificate overflow");
   if(process.env.SUMMITS_CERT_QA){await cert.screenshot({path:"/tmp/summits-certificate-"+(mobile?"mobile":"desktop")+".png"});if(!mobile)await p.pdf({path:"/tmp/summits-certificate-print.pdf",preferCSSPageSize:true,printBackground:true});}
   await p.getByRole("button",{name:"Exit completed preview"}).click();
   await trophy();await p.locator('.fs-certificate[data-sample="false"]').waitFor();
   assert.match(await p.locator(".fs-certificate").innerText(),/Real Learner/);
   assert.ok(await p.getByRole("button",{name:"Print / Save PDF",exact:true}).isDisabled());
   assert.equal(mutations,0);assert.deepEqual(errors,[]);
   console.log((mobile?"Mobile":"Desktop")+": complete sample, watermark, certificate, original journey untouched PASS");await ctx.close();
 }
 await testContext();await testContext(true);await testContext(false,false);
}finally{await browser?.close();server.kill()}
