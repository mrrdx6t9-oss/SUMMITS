import assert from "node:assert/strict";
import {createHandler} from "../api/pebble.js";
import {askModel,extractResponse,parseQuiz} from "../server/pebble-ai.js";
import {makeRedisStore,correctCode,TRIAL_MS,EXTENSION_MS} from "../server/trials.js";
import {memoryStore,TEST_CODE,sampleQuiz,sampleModel} from "./pebble-test-support.mjs";

let now=1000000000;
const session=memoryStore();
const handler=createHandler({env:{PEBBLE_UNLOCK_CODE:TEST_CODE},store:session,model:sampleModel,clock:()=>now});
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
const result=await askModel({GEMINI_API_KEY:"test-secret"},{action:"chat",question:"Mountains",history:[],chapter:"Formation",research:true,level:"simple"},async (url,options)=>{
 sent=JSON.parse(options.body);assert.match(url,/generativelanguage.googleapis.com\/v1beta\/interactions/);
 assert.equal(options.headers["x-goog-api-key"],"test-secret");
 return new Response(JSON.stringify(sample),{status:200});
});
assert.ok(result.researched);
assert.equal(sent.store,false);assert.equal(sent.tools[0].type,"google_search");
assert.equal(typeof sent.system_instruction,"string");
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
assert.equal(redisCommand[0],"EVAL");assert.equal(redisCommand[2],3);
console.log("Pebble endpoint, trial timing, persistent cookie, one-time extension, CSRF, expired AI access, quiz validation, Gemini payload and Redis REST contract tests passed (test doubles; live provider validation pending).");

// Research-specific regression cases.
const plain = {status:"completed",steps:[{type:"model_output",content:[{type:"text",text:"A model answer without web sources."}]}]};
const args={action:"chat",question:"Find a USGS source about fold mountains.",history:[],chapter:"Formation",research:true};
const ungrounded=await askModel({GEMINI_API_KEY:"test-secret",PEBBLE_RESEARCH_MODEL:"test-search-model"},args,async (_,o)=>{
 const body=JSON.parse(o.body);
 assert.equal(body.model,"test-search-model");
 assert.match(body.system_instruction,/use Google Search before answering/);
 assert.deepEqual(body.tools,[{type:"google_search"}]);
 return new Response(JSON.stringify(plain));
});
assert.equal(ungrounded.researchRequested,true);
assert.equal(ungrounded.researched,false);
const ordinary=await askModel({GEMINI_API_KEY:"test-secret",PEBBLE_MODEL:"chat-model",PEBBLE_RESEARCH_MODEL:"search-model"},{...args,research:false},async (_,o)=>{
 const body=JSON.parse(o.body);
 assert.equal(body.model,"chat-model");
 assert.equal(body.tools,undefined);
 return new Response(JSON.stringify(sample));
});
assert.equal(ordinary.researched,false);
assert.deepEqual(ordinary.citations,[]);
assert.equal(ordinary.suggestions,"");
for (const [status,reason] of [[429,"quota"],[400,"grounding_unavailable"],[403,"grounding_unavailable"],[404,"grounding_unavailable"],[500,"provider_unavailable"]]){
 const fail=()=>askModel({GEMINI_API_KEY:"test-secret"},args,async()=>new Response("PRIVATE PROVIDER DETAIL", {status}));
 await assert.rejects(fail,e=>e.reason===reason&&!e.message.includes("PRIVATE"));
 const api=createHandler({env:{PEBBLE_UNLOCK_CODE:TEST_CODE},store:memoryStore(),model:fail,clock:()=>now});
 const started=await api(new Request(url));const sessionCookie=started.headers.get("Set-Cookie").split(";")[0];
 const response=await api(new Request(url,{method:"POST",headers:{Cookie:sessionCookie,Origin:new URL(url).origin,"Content-Type":"application/json"},body:JSON.stringify({action:"chat",question:"x",research:true})}));
 assert.equal(response.status,status===429?429:503);
 const body=await response.json();assert.equal(body.reason,reason);assert.ok(!JSON.stringify(body).includes("PRIVATE"));
}
console.log("Research on/off, dedicated model selection, ungrounded responses, sanitized quota and provider errors verified with test doubles.");
