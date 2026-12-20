import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const port=Number(process.env.PEBBLE_TEST_PORT)||4174,url="http://127.0.0.1:"+port+"/";
const server=spawn(process.execPath,["tools/pebble-browser-fixture.mjs"],{stdio:["ignore","pipe","inherit"]});let browser;
try{
 await new Promise((resolve,reject)=>{server.stdout.once("data",resolve);server.once("error",reject);server.once("exit",code=>reject(Error("Fixture exited "+code)))});
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 for(const [label,viewport] of [["desktop",{width:1440,height:900}],["mobile",{width:390,height:844}]]){
 const ctx=await browser.newContext({viewport,reducedMotion:"reduce"}),page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(url+"#home");await page.locator(".pebble-launch").waitFor();
 const open=async()=>{const b=page.getByRole("button",{name:"Learning",exact:true});if(!await b.isVisible())await page.getByRole("button",{name:"Navigation menu"}).click();await b.click();await page.getByRole("button",{name:/^Free/}).click();await page.getByRole("button",{name:"Continue free Learning"}).click();await page.locator(".fs-workspace").waitFor()};
 await open();assert.equal(await page.locator(".fs-map-node").count(),12);
 const snap=async(name)=>{if(process.env.EXPEDITION_SCREENSHOTS)await page.screenshot({path:"/tmp/expedition-"+label+"-"+name+".png"})};
 await snap("trail");
 const nav=async name=>page.locator(".fs-nav").getByRole("button",{name,exact:true}).click();
 await nav("Journey settings");await page.getByLabel("Learner name").fill("Ritam Bag");await page.getByRole("button",{name:"Save journey settings"}).click();await page.getByText("Saved",{exact:true}).waitFor();
 await nav("Today’s lesson");await page.getByLabel("Learning topic").fill("Plate tectonics");await page.locator(".fs-activity-list input").first().check();
 await page.getByLabel("Study duration (minutes)").fill("30");await page.getByRole("button",{name:"Save record"}).click();await page.getByText("Learning record saved.").waitFor();
 await page.getByRole("button",{name:"Generate lesson & notes"}).click();await page.locator(".fs-lesson-content").waitFor();
 const download=page.waitForEvent("download");await page.getByRole("button",{name:"Download notes (.md)"}).click();assert.match((await download).suggestedFilename(),/notes\.md$/);
 await snap("lesson");await page.getByRole("button",{name:"Begin daily assessment"}).click();await page.getByRole("button",{name:"Generate assessment"}).click();await page.locator(".fs-question").first().waitFor();
 assert.equal(await page.locator(".fs-question").count(),4);assert.equal(await page.locator(".fs-feedback").count(),0);
 for(const item of await page.locator(".fs-answer-options").all())await item.getByRole("button",{name:/^A Correct$/}).click();
 await page.getByLabel("Your answer").fill("Evidence explains the concept.");await page.getByRole("button",{name:"Submit answers for evaluation"}).click();await page.locator(".fs-score-highlight").waitFor();assert.match(await page.locator(".fs-score-highlight").innerText(),/100%/);
 await nav("Analytics");assert.match(await page.locator(".fs-five").innerText(),/100%/);await snap("analytics");
 await nav("Trophy room");assert.equal(await page.locator(".fs-medal-ladder svg.fs-medal").count(),4);await page.getByRole("button",{name:"All",exact:true}).click();assert.ok(await page.locator(".fs-medal-tile").count()>60);await snap("medals");assert.ok(await page.getByRole("button",{name:"Print / Save PDF"}).isDisabled());
 await nav("Theme rewards");await page.getByRole("button",{name:"View reward"}).first().click();await page.getByRole("radio",{name:/Early purchase/}).check();await page.getByText(/no payment provider/).waitFor();await page.getByRole("radio",{name:"Redeem a reward code"}).check();await page.getByLabel("Reward code").fill("FIXTURE-THEME");await page.getByRole("button",{name:"Redeem code",exact:true}).click();await page.locator('.fs-workspace[data-fs-theme="reward-0"]').waitFor();
 await nav("Notebook");await page.locator(".fs-history").first().click();await page.locator(".fs-lesson-content").waitFor();
 await nav("Calendar");assert.ok(await page.locator(".fs-calendar-day.recorded").count()===1);await snap("calendar");
 assert.ok(await page.locator(".fs-main").evaluate(e=>e.scrollWidth<=e.clientWidth+2));
 await page.getByRole("button",{name:"Close Pebble panel"}).click();await page.reload();await page.locator(".pebble-launch").waitFor();await open();
 assert.match(await page.locator(".fs-welcome").innerText(),/Ritam Bag/);assert.equal(await page.locator(".fs-workspace").getAttribute("data-fs-theme"),"reward-0");
 assert.deepEqual(errors,[]);console.log(label+": roadmap, records, notes, diagram, assessment, score, medals, locked certificate, theme code, calendar, reload and width passed.");await ctx.close();
 }
}finally{await browser?.close();server.kill()}
