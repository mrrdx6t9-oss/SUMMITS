import assert from "node:assert/strict";
import {createHandler} from "../api/pebble.js";
import {askModel,extractResponse,parseQuiz} from "../server/pebble-ai.js";
import {makeRedisStore,correctCode,TRIAL_MS,EXTENSION_MS} from "../server/trials.js";
import {memoryStore,TEST_CODE,TEST_CODES,sampleQuiz,sampleModel} from "./pebble-test-support.mjs";

let now=1000000000;
const session=memoryStore();
const handler=createHandler({env:{PEBBLE_UNLOCK_CODE:TEST_CODE,PEBBLE_ACCESS_CODES:JSON.stringify(TEST_CODES)},store:session,model:sampleModel,clock:()=>now});
const url="https://summits.example/api/pebble";
let cookie="";
async function call(payload, opts={}) {
 const response=await handler(new Request(url,{method:payload?"POST":"GET",headers:{cookie, ...(payload?{"Content-Type":"application/json",Origin:"https://summits.example"}:{}),...opts},...(payload?{body:JSON.stringify(payload)}:{})}));
 if(response.headers.get("Set-Cookie"))cookie=response.headers.get("Set-Cookie").split(";")[0];
 return {status:response.status,body:await response.json(),headers:response.headers};
}
const start=await call();
assert.equal(start.status,200);assert.equal(start.body.expiresAt-now,TRIAL_MS);
assert.match(start.headers.get("Set-Cookie"),/HttpOnly; SameSite=Strict; Secure/);
assert.equal(start.headers.get("Cache-Control"),"no-store");
const priorCookie=cookie;
now+=1000;
assert.equal((await call()).body.expiresAt,start.body.expiresAt);
assert.equal(cookie,priorCookie);
assert.equal((await call({action:"unlock",code:TEST_CODE})).status,409);
assert.equal((await call({action:"chat",question:"Fold mountains?",research:true})).body.citations.length,1);
assert.equal((await call({action:"quiz",question:"Formation"})).body.quiz.answer,0);
assert.equal((await call({action:"chat",question:"x"},{Origin:"https://evil.example"})).status,403);
now=start.body.expiresAt;
assert.equal((await call()).body.active,false);
const expired=await call({action:"chat",question:"x"});
assert.equal(expired.status,403);assert.equal(expired.body.expired,true);
assert.equal((await call({action:"unlock",code:"wrong"})).status,403);
const ext=await call({action:"unlock",code:TEST_CODE});
assert.equal(ext.status,200);assert.equal(ext.body.expiresAt-now,EXTENSION_MS);assert.equal(ext.body.extended,true);
now=ext.body.expiresAt;
assert.equal((await call()).body.active,false);
assert.equal((await call({action:"unlock",code:TEST_CODE})).status,403);
for(const minutes of [10,20,30]){
  const granted=await call({action:"unlock",code:TEST_CODES[minutes]});
  assert.equal(granted.status,200);assert.equal(granted.body.expiresAt-now,minutes*60000);
  assert.equal(granted.body.unlimited,false);assert.equal((await call()).body.expiresAt,granted.body.expiresAt);
  assert.ok(!JSON.stringify(granted.body).includes(TEST_CODES[minutes]));
  now=granted.body.expiresAt;
  assert.equal((await call()).body.active,false);
  assert.equal((await call({action:"unlock",code:TEST_CODES[minutes]})).status,403);
}
const permanent=await call({action:"unlock",code:TEST_CODES.forever});
assert.equal(permanent.status,200);assert.equal(permanent.body.unlimited,true);assert.equal(permanent.body.active,true);
now+=366*86400000;
assert.equal((await call()).body.unlimited,true);
assert.equal((await call({action:"chat",question:"x"})).status,200);
assert.equal((await call({action:"unlock",code:TEST_CODES.forever})).status,409);
assert.equal((await createHandler({env:{}})(new Request(url))).status,503);
assert.equal(correctCode(TEST_CODE,TEST_CODE),true);
assert.equal(correctCode("incorrect",TEST_CODE),false);
assert.throws(()=>parseQuiz(JSON.stringify({...sampleQuiz,answer:5})));
assert.throws(()=>parseQuiz(JSON.stringify({...sampleQuiz,options:["a","a","c","d"]})));
assert.deepEqual(parseQuiz(JSON.stringify(sampleQuiz)),sampleQuiz);
const sample={status:"completed",steps:[{type:"google_search_result",result:[{search_suggestions:"<p>Search</p>"}]},{type:"model_output",content:[{type:"text",text:"A mountain.",annotations:[{type:"url_citation",url:"https://www.usgs.gov/",title:"USGS",start_index:0,end_index:11},{type:"url_citation",url:"javascript:alert(1)",title:"bad",start_index:0,end_index:11}]}]}]};
assert.equal(extractResponse(sample).citations.length,1);
assert.throws(()=>extractResponse({status:"failed",steps:[]}));
let sent;
const fc={success:true,data:{web:[
 {url:"https://www.usgs.gov/learn",title:"USGS",description:"Tectonic plates collide to uplift mountain ranges."},
 {url:"https://nasa.gov.evil.example/",title:"Bad domain",description:"Injected"},
 {url:"javascript:alert(1)",title:"Bad URL",description:"Injected"},
 {url:"https://www.usgs.gov/learn",title:"Duplicate",description:"Duplicate"}
]}};
const responseText=text=>({status:"completed",steps:[{type:"model_output",content:[{type:"text",text}]}]});
const result=await askModel({GEMINI_API_KEY:"test-secret",FIRECRAWL_API_KEY:"test-firecrawl"},{action:"chat",question:"Mountains",history:[],chapter:"Formation",research:true,level:"simple"},async(url,o)=>{
 if(url.includes("firecrawl.dev")){
  assert.equal(o.headers.Authorization,"Bearer test-firecrawl");assert.equal(o.headers["x-goog-api-key"],undefined);
  const q=JSON.parse(o.body);assert.equal(q.limit,5);assert.equal(q.lane,"instant");assert.deepEqual(q.sources,["web"]);assert.ok(q.includeDomains.includes("usgs.gov"));assert.equal(q.scrapeOptions,undefined);
  return new Response(JSON.stringify(fc));
 }
 sent=JSON.parse(o.body);assert.match(url,/generativelanguage.googleapis.com\/v1beta\/interactions/);
 assert.equal(o.headers["x-goog-api-key"],"test-secret");assert.equal(o.headers.Authorization,undefined);
 assert.ok(sent.input.includes("Tectonic plates collide"));assert.ok(!sent.input.includes("evil.example"));
 return new Response(JSON.stringify(responseText("Mountains rise as plates collide. [S1] [S99]")));
});
assert.ok(result.researched);assert.equal(result.citations.length,1);assert.equal(result.citations[0].url,"https://www.usgs.gov/learn");
assert.ok(!result.answer.includes("[S"));assert.equal(sent.store,false);assert.equal(sent.tools,undefined);
await askModel({GEMINI_API_KEY:"test-secret"},{action:"quiz",question:"Formation",history:[],chapter:"Formation",research:false},async (_,options)=>{
 const input=JSON.parse(options.body);
 assert.equal(input.response_format.mime_type,"application/json");
 assert.equal(input.tools,undefined);
 return new Response(JSON.stringify({status:"completed",steps:[{type:"model_output",content:[{type:"text",text:JSON.stringify(sampleQuiz)}]}]}),{status:200});
}).then(data=>assert.deepEqual(data.quiz,sampleQuiz));
let redisCommand;
const fakeRedis=makeRedisStore({KV_REST_API_URL:"https://redis.example",KV_REST_API_TOKEN:"test-secret"},async (url,options)=>{
 assert.equal(options.headers.Authorization,"Bearer test-secret");redisCommand=JSON.parse(options.body);
 return new Response(JSON.stringify({result:JSON.stringify({active:true})}),{status:200});
});
assert.equal((await fakeRedis({id:"a".repeat(64),action:"status",now,ip:"test",codeOk:false})).active,true);
assert.equal(redisCommand[0],"EVAL");assert.equal(redisCommand[2],4);assert.equal(redisCommand.at(-1),"10");
console.log("Pebble endpoint, trial timing, persistent cookie, all five access tiers, reuse rejection, permanent access, CSRF, expired AI access, quiz validation, Gemini payload and Redis REST contract tests passed (test doubles; live provider validation pending).");

// Firecrawl-specific regression cases, including no-key mode.
const args={action:"chat",question:"Find a USGS source about fold mountains.",history:[],chapter:"Formation",research:true};
const ungrounded=await askModel({GEMINI_API_KEY:"test-secret"},args,async (url,o)=>{
 if(url.includes("firecrawl.dev")){assert.equal(o.headers.Authorization,undefined);return new Response(JSON.stringify(fc));}
 assert.ok(JSON.parse(o.body).system_instruction.includes("Firecrawl search excerpts"));
 return new Response(JSON.stringify(responseText("A model answer without web sources.")));
});
assert.equal(ungrounded.researchRequested,true);assert.equal(ungrounded.researched,false);
const ordinary=await askModel({GEMINI_API_KEY:"test-secret",PEBBLE_MODEL:"chat-model"},{...args,research:false},async (url,o)=>{
 assert.ok(url.includes("googleapis.com"));const body=JSON.parse(o.body);assert.equal(body.model,"chat-model");assert.equal(body.tools,undefined);
 return new Response(JSON.stringify(sample));
});
assert.equal(ordinary.researched,false);assert.deepEqual(ordinary.citations,[]);assert.equal(ordinary.suggestions,"");
for (const [status,reason] of [[429,"firecrawl_quota"],[402,"firecrawl_quota"],[401,"firecrawl_config"],[403,"firecrawl_config"],[500,"firecrawl_unavailable"]]){
 const fail=()=>askModel({GEMINI_API_KEY:"test-secret"},args,async(url)=>{assert.ok(url.includes("firecrawl.dev"));return new Response("PRIVATE PROVIDER DETAIL", {status})});
 await assert.rejects(fail,e=>e.reason===reason&&!e.message.includes("PRIVATE"));
 const api=createHandler({env:{PEBBLE_UNLOCK_CODE:TEST_CODE},store:memoryStore(),model:fail,clock:()=>now});
 const started=await api(new Request(url));const sessionCookie=started.headers.get("Set-Cookie").split(";")[0];
 const response=await api(new Request(url,{method:"POST",headers:{Cookie:sessionCookie,Origin:new URL(url).origin,"Content-Type":"application/json"},body:JSON.stringify({action:"chat",question:"x",research:true})}));
 assert.equal(response.status,[429,402].includes(status)?429:503);
 const body=await response.json();assert.equal(body.reason,reason);assert.ok(!JSON.stringify(body).includes("PRIVATE"));
}
const cap=memoryStore(),capArgs={id:"b".repeat(64),now:Date.now(),ip:"test",codeOk:false};
await cap({...capArgs,action:"status"});
for(let i=0;i<10;i++)assert.ok(!(await cap({...capArgs,action:"research"})).error);
assert.equal((await cap({...capArgs,action:"research"})).status,429);
assert.ok(!(await cap({...capArgs,action:"chat"})).error);
console.log("Firecrawl research on/off, source filtering, citation resolution, research quota and sanitized error tests passed.");

let searches=0,generation=0;
const retry=await askModel({GEMINI_API_KEY:"test-secret"},args,async (url)=>{
 if(url.includes("firecrawl.dev")){searches++;return new Response(JSON.stringify(fc));}
 generation++;
 return generation===1?new Response("temporary",{status:503}):new Response(JSON.stringify(responseText("Plate collision builds mountains. [S1]")));
});
assert.ok(retry.researched);assert.equal(searches,1);assert.equal(generation,2);
generation=0;
await assert.rejects(()=>askModel({GEMINI_API_KEY:"test-secret"},{...args,research:false},async()=>{generation++;return new Response("quota",{status:429})}),e=>e.status===429);
assert.equal(generation,1);
console.log("One bounded Gemini retry on transient failures, no second search and no quota retry verified.");


const chatArgs={...args,research:false};
for(const [reason,fetcher] of [
 ["provider_connection",async()=>{throw new Error("PRIVATE provider message")}],
 ["provider_config",async()=>new Response("PRIVATE provider detail",{status:403})],
 ["provider_response",async()=>new Response("not-json")],
 ["provider_response",async()=>new Response(JSON.stringify({status:"in_progress",steps:[]}))]
]){
 await assert.rejects(()=>askModel({GEMINI_API_KEY:"test-secret"},chatArgs,fetcher),e=>e.reason===reason&&e.status===503&&!e.message.includes("PRIVATE"));
}
console.log("Gemini connection, configuration, malformed and unfinished responses return sanitized recoverable errors.");
