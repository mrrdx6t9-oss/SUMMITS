// Local browser test server. Fixed mock AI output and memory store are test-only.
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {hash} from "../server/members.js";
import {createHandler} from "../api/pebble.js";
import {createMemberHandler} from "../api/member.js";
import {createPremiumHandler} from "../api/premium.js";
import {createExpeditionHandler} from "../api/expedition.js";
import {memoryExpedition,fixtureModel} from "./expedition-test-support.mjs";
import {memoryStore,TEST_CODE,TEST_CODES,sampleModel} from "./pebble-test-support.mjs";
const base=resolve("dist");
const port=Number(process.env.PEBBLE_TEST_PORT)||4174;
let offset=0;
const testMemberToken="a".repeat(64),testProfile="12345678-1234-1234-1234-123456789abc";
let memberExpiry=0;
const memberStore={async transition(op,input){
 if(input.session!==hash(testMemberToken))return {error:"Invalid test session",status:401};
 const active=Date.now()+offset<memberExpiry;
 return {id:"local-test-member",plan:"temporary-ii",expiresAt:memberExpiry,active,devices:3,profileLimit:1,accountCount:1,accounts:{owner:{email:"owner@example.test",role:"owner",verified:true}},profiles:{[testProfile]:{name:"Alpine Explorer",attempted:5,correct:4,visited:{Home:true,Formation:true}}},selectedProfile:testProfile,role:"owner",email:"owner@example.test",serverNow:Date.now()+offset};
}};
const sharedTrials=memoryStore();
const expedition=createExpeditionHandler({env:{LEARNING_THEME_CODES:JSON.stringify({"reward-0":"FIXTURE-THEME"})},store:memoryExpedition(),trialStore:sharedTrials,memberStore,model:fixtureModel,clock:()=>Date.now()+offset});
const handle=createHandler({env:{PEBBLE_UNLOCK_CODE:TEST_CODE,PEBBLE_ACCESS_CODES:JSON.stringify(TEST_CODES)},store:sharedTrials,memberStore,model:sampleModel,clock:()=>Date.now()+offset});
const premium=createPremiumHandler({env:{PREMIUM_DISCOUNT_CODES:JSON.stringify({"TEST-QUARTER":25,"TEST-MASTER":100})},limiter:async()=>true});
const member=createMemberHandler({env:{},store:memberStore});
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".woff2":"font/woff2",".woff":"font/woff",".json":"application/json"};
createServer(async (req,res)=>{
 try{
  const url=new URL(req.url,"http://127.0.0.1:"+port);
  if(url.pathname==="/__test/member"&&req.method==="POST"){memberExpiry=Date.now()+offset+60000;res.setHeader("Set-Cookie","summits_member="+testMemberToken+"; Path=/; HttpOnly; SameSite=Strict");res.end("OK");return}
  if(url.pathname==="/__test/advance" && req.method==="POST"){offset+=Number(url.searchParams.get("ms"));res.end("OK");return}
  if(url.pathname==="/api/pebble"||url.pathname==="/api/premium"||url.pathname==="/api/member"||url.pathname==="/api/expedition"){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const response=await (url.pathname==="/api/expedition"?expedition:url.pathname==="/api/member"?member:url.pathname==="/api/premium"?premium:handle)(new Request(url,{method:req.method,headers:req.headers,...(req.method==="POST"?{body:Buffer.concat(chunks)}:{})}));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  const path=resolve(base,"."+decodeURIComponent(url.pathname==="/"?"/index.html":url.pathname));
  if(!path.startsWith(base+sep)){res.writeHead(403);res.end();return}
  res.setHeader("Content-Type",types[extname(path)]||"application/octet-stream");
  res.end(await readFile(path));
 }catch{res.writeHead(404);res.end("Not found")}
}).listen(port,"127.0.0.1",()=>console.log("Fixture server at http://127.0.0.1:"+port));

