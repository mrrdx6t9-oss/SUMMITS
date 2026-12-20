import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:["--no-sandbox","--disable-dev-shm-usage"]});
try{
 for(const mode of [{name:"desktop",viewport:{width:1440,height:900}},{name:"mobile",viewport:{width:390,height:844},isMobile:true,hasTouch:true},{name:"reduced",viewport:{width:360,height:800},reducedMotion:"reduce"}]){
  const ctx=await browser.newContext({...mode,offline:true,bypassCSP:true}),page=await ctx.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve("offline-dist/index.html")).href);
  await page.getByRole("heading",{name:"The mountain awakens."}).waitFor({timeout:10000});
  const course=page.locator(".four-seasons-course");
  for(const [season,title] of [["Summer","Read the rock beneath."],["Autumn","The art of adaptation."],["Winter","Life at the limit."],["Spring","The mountain awakens."]]){
   await page.locator(".course-season-picker").getByRole("button",{name:new RegExp(season)}).click();
   await page.getByRole("heading",{name:title}).waitFor();
   assert.equal(await page.locator(".course-lesson-grid button").count(),6);
   await page.locator(".course-hero-photo").evaluate(img=>img.decode());
  }
  await page.getByRole("button",{name:"Switch to day mode"}).click();
  assert.ok(await page.locator(".offline-shell.day").count());
  await page.getByRole("button",{name:/Where the forest ends/}).click();
  await page.getByRole("button",{name:"Bookmark"}).click();
  await page.getByRole("button",{name:"A fixed altitude worldwide"}).click();
  await page.getByRole("button",{name:"Mark lesson complete"}).click();
  await page.getByRole("button",{name:"Revision",exact:true}).click();
  await page.getByRole("button",{name:"Needs practice"}).click();
  assert.ok(await page.getByRole("button",{name:/Where the forest ends/}).count());
  await page.getByRole("button",{name:/Where the forest ends/}).click();
  await page.getByRole("button",{name:"A transition shaped by local conditions"}).click();
  await page.getByRole("button",{name:"Encyclopaedia",exact:true}).click();
  await page.getByRole("button",{name:"Mountains",exact:true}).click();
  assert.equal(await page.locator(".course-specimen").count(),10);
  for(const img of await page.locator(".course-specimen img").all())await img.evaluate(async i=>{i.loading="eager";await i.decode()});
  await page.getByPlaceholder("Search mountains, habitats, wildlife…").fill("Everest");
  assert.ok(await page.locator(".course-specimen").getByRole("heading",{name:"Everest",exact:true}).count());
  await page.locator(".course-season-picker").getByRole("button",{name:/Summer/}).click();
  await page.getByRole("button",{name:"Fault-block mountain",exact:true}).click();
  await page.getByRole("slider",{name:/Change through time/}).fill("100");
  await course.getByText("After",{exact:true}).waitFor();
  assert.ok(await course.evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Course horizontal overflow");
  if(process.env.PEBBLE_SCREENSHOTS)await page.screenshot({path:"/tmp/course-"+mode.name+".png"});
  if(process.env.AXE_MODULE){await page.addScriptTag({path:process.env.AXE_MODULE});const violations=await page.evaluate(async()=> (await axe.run()).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));console.log(mode.name,"course axe",JSON.stringify(violations));assert.deepEqual(violations,[])}
  await page.reload();
  assert.ok(await page.locator(".offline-shell.day").count());
  await page.getByRole("button",{name:"Revision",exact:true}).click();
  assert.ok(await page.getByRole("button",{name:/Where the forest ends/}).count());
  await page.getByRole("button",{name:"Needs practice"}).click();
  await page.getByText("No lessons in this collection yet.").waitFor();
  assert.deepEqual(errors,[]);
  console.log(mode.name,"offline course PASS");await ctx.close()
 }
}finally{await browser.close()}
