import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {TEST_CODE,TEST_CODES} from "./pebble-test-support.mjs";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const server=spawn(process.execPath,["tools/pebble-browser-fixture.mjs"],{stdio:["ignore","pipe","inherit"]});
let browser;
const url="http://127.0.0.1:"+(Number(process.env.PEBBLE_TEST_PORT)||4174)+"/";
try {
 await new Promise((resolve,reject)=>{server.stdout.once("data",resolve);server.once("error",reject);server.once("exit",code=>reject(new Error("Fixture exited "+code)))});
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 for (const mode of [{name:"desktop",viewport:{width:1440,height:900}},{name:"mobile",viewport:{width:390,height:844},isMobile:true,hasTouch:true},{name:"reduced",viewport:{width:360,height:800},reducedMotion:"reduce"}].filter(m=>!process.env.PEBBLE_TEST_MODE||m.name===process.env.PEBBLE_TEST_MODE)){
  const ctx=await browser.newContext(mode);
  const page=await ctx.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url+"#home");await page.locator(".pebble-launch").waitFor();
  assert.equal(await page.locator(".beacon").count(),10);
  const trial=await (await page.request.get(url+"api/pebble")).json();
  assert.ok(trial.active && trial.expiresAt-trial.serverNow<=180000 && trial.expiresAt-trial.serverNow>165000);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const openNav=async(label)=>{
   const button=page.getByRole("button",{name:label,exact:true});
   if(!await button.isVisible())await page.getByRole("button",{name:"Navigation menu"}).click();
   await button.click();
   await page.locator(["Learning","Tour"].includes(label)?"dialog.premium-gateway":"dialog.pebble-panel").waitFor();
  };
  // Original chapters and 10 mountain profiles.
  for(let i=0;i<10;i++){
   await page.locator(".index .row").nth(i).click();
   await page.locator("dialog[open] .profile img").evaluate(img=>img.decode());
   await page.keyboard.press("Escape");
  }
  await page.goto(url+"#formation");await page.locator(".formation-rail").first().waitFor();assert.equal(await page.locator(".formation-rail").count(),3);
  await page.goto(url+"#biodiversity");await page.locator(".world-card").first().waitFor();assert.equal(await page.locator(".world-card").count(),6);
  await page.goto(url+"#about");await page.locator(".person").waitFor();
  await page.getByRole("button",{name:"Open Pebble AI assistant"}).click();
  await page.getByRole("checkbox",{name:"Research web"}).check();
  await page.getByRole("combobox",{name:"Explanation style"}).selectOption("detailed");
  await page.getByRole("textbox",{name:"Ask Pebble"}).fill("How do mountains form?");
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.locator(".pebble-message.assistant").waitFor();
  assert.ok((await page.locator(".pebble-message.assistant").innerText()).includes("tectonic plates"));
  assert.equal(await page.locator(".pebble-sources a").count(),1);
  await page.getByText("Web-researched answer",{exact:true}).waitFor();
  await page.getByRole("checkbox",{name:"Research web"}).uncheck();
  await page.getByRole("textbox",{name:"Ask Pebble"}).fill("What is erosion?");
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.locator(".pebble-message.assistant").nth(1).waitFor();
  assert.equal(await page.locator(".pebble-message.assistant").nth(1).locator(".pebble-sources").count(),0);
  await page.getByRole("checkbox",{name:"Research web"}).check();
  await page.getByRole("textbox",{name:"Ask Pebble"}).fill("Test ungrounded answer");
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.getByText(/Web research did not return verified citations/).waitFor();
  await page.getByRole("textbox",{name:"Ask Pebble"}).fill("Test unavailable research");
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.getByText("Web research quota is currently unavailable.",{exact:true}).waitFor();
  assert.equal(await page.getByRole("textbox",{name:"Ask Pebble"}).inputValue(),"Test unavailable research");
  await page.getByRole("checkbox",{name:"Research web"}).uncheck();
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.locator(".pebble-message.assistant").nth(3).waitFor();
  await page.getByRole("checkbox",{name:"Research web"}).check();
  await page.getByRole("button",{name:"Expand assistant"}).click();
  assert.ok(await page.locator("dialog.pebble-full").count());
  if(process.env.PEBBLE_SCREENSHOTS)await page.screenshot({path:"/tmp/pebble-"+mode.name+"-chat.png"});
  if(process.env.AXE_MODULE){
   await page.addScriptTag({path:process.env.AXE_MODULE});
   const violations=await page.evaluate(async()=> (await axe.run()).violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)})));
   console.log(mode.name,"chat axe",JSON.stringify(violations));
   assert.deepEqual(violations,[]);
  }
  await page.getByRole("button",{name:"Close Pebble panel"}).click();
  assert.equal((await (await page.request.get(url+"api/pebble")).json()).expiresAt,trial.expiresAt);
  await openNav("Learning");
  await page.getByRole("heading",{name:"Explore Premium."}).waitFor();
  await page.getByRole("group",{name:"Premium plans"}).waitFor();
  assert.equal(await page.locator(".premium-plan").count(),6);
  const beforePremium=await (await page.request.get(url+"api/pebble")).json();
  await page.getByLabel("Special expedition code").fill("TEST-QUARTER");
  await page.getByRole("button",{name:"Apply",exact:true}).click();
  await page.getByText("25% discount applied.",{exact:false}).waitFor();
  await page.getByRole("button",{name:"Generate test QR",exact:true}).click();
  await page.getByRole("img",{name:"Scannable test QR, no real payment"}).waitFor();
  assert.ok((await page.locator(".premium-qr-copy").innerText()).includes("₹33.75"));
  assert.ok((await page.locator(".premium-qr-copy").innerText()).includes("NO REAL PAYMENT"));
  await page.getByRole("button",{name:/^Temporary II/}).click();
  assert.equal(await page.locator(".premium-qr-panel").count(),0);
  await page.getByLabel("Special expedition code").fill("TEST-MASTER");
  await page.getByRole("button",{name:"Apply",exact:true}).click();
  await page.getByRole("button",{name:"Claim with Google"}).waitFor();
  assert.ok(await page.getByRole("button",{name:"Claim with Google"}).isDisabled());
  assert.equal((await (await page.request.get(url+"api/pebble")).json()).expiresAt,beforePremium.expiresAt);
  await page.getByRole("button",{name:/^Free/}).click();
  await page.getByRole("button",{name:"Continue free Learning"}).click();
  await page.getByRole("button",{name:"Generate AI quiz"}).click();
  await page.getByRole("button",{name:"A Plate collision"}).click();
  await page.getByText("Correct!",{exact:true}).waitFor();
  assert.ok((await page.locator(".learning-progress").innerText()).includes("1 / 1"));
  if(process.env.PEBBLE_SCREENSHOTS)await page.screenshot({path:"/tmp/pebble-"+mode.name+"-learning.png"});
  if(process.env.AXE_MODULE){
   const violations=await page.evaluate(async()=> (await axe.run()).violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)})));
   console.log(mode.name,"learning axe",JSON.stringify(violations));assert.deepEqual(violations,[]);
  }
  console.log(mode.name,"learning finished, timer",await page.locator(".pebble-trial-time").textContent().catch(()=>"expired"));
  await page.getByRole("button",{name:"Close Pebble panel"}).click();
  await openNav("Tour");await page.getByRole("heading",{name:"Explore Premium."}).waitFor();
  await page.getByRole("button",{name:"Close premium"}).click();
  // User closes and reopens website in SAME browser context.
  await page.close();
  const reopen=await ctx.newPage();reopen.on("pageerror",e=>errors.push(e.message));
  await reopen.goto(url+"#home");await reopen.locator(".pebble-launch").waitFor();
  await reopen.getByRole("button",{name:"Open Pebble AI assistant"}).click();
  assert.ok(await reopen.getByRole("checkbox",{name:"Research web"}).isChecked());
  assert.equal(await reopen.getByRole("combobox",{name:"Explanation style"}).inputValue(),"detailed");
  await reopen.getByRole("button",{name:"Close Pebble panel"}).click();
  const persisted=(await (await reopen.request.get(url+"api/pebble")).json()).expiresAt;
  assert.equal(persisted,trial.expiresAt);
  const learningButton=reopen.getByRole("button",{name:"Learning",exact:true});
  if(!await learningButton.isVisible())await reopen.getByRole("button",{name:"Navigation menu"}).click();
  await learningButton.click();await reopen.getByRole("button",{name:/^Free/}).click();await reopen.getByRole("button",{name:"Continue free Learning"}).click();await reopen.locator(".learning-progress").waitFor();
  assert.ok((await reopen.locator(".learning-progress").innerText()).includes("1 / 1"));
  await reopen.getByRole("button",{name:"Close Pebble panel"}).click();
  await reopen.reload();await reopen.locator(".pebble-launch").waitFor();
  assert.equal((await (await reopen.request.get(url+"api/pebble")).json()).expiresAt,persisted);
  await reopen.request.post(url+"__test/advance?ms=180500");
  await reopen.reload();await reopen.getByRole("heading",{name:"Your trial has ended."}).waitFor();
  await reopen.locator(".loader").waitFor({state:"detached"});
  assert.equal(await reopen.locator(".beacon").count(),0);
  await reopen.getByRole("button",{name:"Explore Premium"}).click();
  await reopen.getByRole("button",{name:/^Free/}).click();
  assert.ok(await reopen.getByRole("button",{name:"Continue free",exact:true}).isDisabled());
  await reopen.getByRole("button",{name:"Close premium"}).click();
  const codeInput=reopen.getByLabel("Access code");
  // Some headless Chromium builds suppress synthesized typing in password fields.
  // Set the fixture value via the native input setter, then exercise the actual form.
  const enterCode=value=>codeInput.evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));},value);
  await enterCode("wrong");
  assert.equal(await codeInput.inputValue(),"wrong");
  await reopen.getByRole("button",{name:"Unlock access"}).click();
  await reopen.getByText("Incorrect access code.",{exact:true}).waitFor();
  assert.equal((await (await reopen.request.get(url+"api/pebble")).json()).active,false);
  await enterCode(TEST_CODE);
  assert.equal(await codeInput.inputValue(),TEST_CODE);
  await reopen.getByRole("button",{name:"Unlock access"}).click();
  await reopen.locator(".pebble-launch").waitFor();
  const extended=await (await reopen.request.get(url+"api/pebble")).json();
  assert.equal(extended.extended,true);
  assert.ok(extended.expiresAt-extended.serverNow<=300000 && extended.expiresAt-extended.serverNow>290000);
  await reopen.reload();await reopen.locator(".pebble-launch").waitFor();
  assert.equal((await (await reopen.request.get(url+"api/pebble")).json()).expiresAt,extended.expiresAt);
  await reopen.request.post(url+"__test/advance?ms=300500");
  await reopen.reload();await reopen.getByRole("heading",{name:"Your access has ended."}).waitFor();
  await reopen.locator(".loader").waitFor({state:"detached"});
  assert.equal(await reopen.getByLabel("Access code").count(),1);
  await enterCode(TEST_CODE);
  await reopen.getByRole("button",{name:"Unlock access"}).click();
  await reopen.getByText("This access code has already been used.",{exact:true}).waitFor();
  if(process.env.AXE_MODULE){await reopen.addScriptTag({path:process.env.AXE_MODULE});assert.deepEqual(await reopen.evaluate(async()=> (await axe.run()).violations.map(v=>v.id)),[]);}
  if(process.env.PEBBLE_SCREENSHOTS)await reopen.screenshot({path:"/tmp/pebble-"+mode.name+"-lock.png"});
  await enterCode(TEST_CODES.forever);
  await reopen.getByRole("button",{name:"Unlock access"}).click();
  await reopen.locator(".pebble-launch").waitFor();
  await reopen.getByLabel("Unlimited access").waitFor();
  await reopen.request.post(url+"__test/advance?ms=31622400000");
  await reopen.reload();
  await reopen.getByLabel("Unlimited access").waitFor();
  assert.equal((await (await reopen.request.get(url+"api/pebble")).json()).unlimited,true);
  assert.deepEqual(errors,[]);
  console.log(mode.name,"PASS");
  await ctx.close();
 }
}finally{await browser?.close();server.kill()}

