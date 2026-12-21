import assert from "node:assert/strict";
import {createContactHandler} from "../api/contact.js";
import {contactInput,makeContactLimiter,buildContactMail,sendContactMail,sendFeedbackToSheet} from "../server/contact.js";
const origin="https://preview.example",question={kind:"question",subject:"Expedition accessibility",message:"Can you add a keyboard shortcut?"},feedback={kind:"feedback",topic:"Bug report",rating:4,message:"Terrain graphics look great."};
function req(body,opts={}){
 const {headers,...rest}=opts;
 return new Request(origin+"/api/contact",{method:"POST",headers:{origin,"content-type":"application/json","x-vercel-forwarded-for":"192.0.2.1",...headers},body:typeof body==="string"?body:JSON.stringify(body),...rest});
}
const verified={active:true,id:"fake-member",email:"verified@example.com"},cookie="summits_member="+"a".repeat(64);
let calls=[],member=verified;
const store={async transition(op,input){assert.equal(op,"status");assert.equal(input.session.length,64);return member||{error:"expired"}}};
const handle=createContactHandler({env:{},store,limiter:async(r,kind,m)=>true,mailer:async(e,entry,member)=>{calls.push({entry,member,transport:"mail"});return "submitted"},sheetWriter:async(e,entry)=>{calls.push({entry,member:null,transport:"sheet"});return "submitted"}});
assert.equal((await handle(req(question))).status,403);
assert.equal(calls.length,0);
member={...verified,active:false};assert.equal((await handle(req(question,{headers:{cookie}}))).status,403);assert.equal(calls.length,0);
member=verified;const response=await handle(req({...question,email:"forged@example.com",recipient:"other@example.com"},{headers:{cookie}}));
assert.equal(response.status,200);assert.equal((await response.json()).status,"submitted");assert.deepEqual(calls.pop(),{entry:question,member:verified,transport:"mail"});
assert.equal((await handle(req(feedback))).status,200);assert.deepEqual(calls.pop(),{entry:feedback,member:null,transport:"sheet"});
for(const input of [null,{...feedback,rating:8},{...feedback,topic:"Other"},{...feedback,message:"short"},{...feedback,website:"bot"}, {...question,subject:"X\r\nBcc: victim@example.com"}])assert.equal((await handle(req(input))).status,400);
assert.equal((await handle(req(feedback,{headers:{origin:"https://evil.example"}}))).status,403);
assert.equal((await handle(req(feedback,{headers:{"content-type":"text/plain"}}))).status,415);
assert.equal((await handle(req(feedback,{headers:{"sec-fetch-site":"cross-site"}}))).status,403);
assert.equal((await handle(req("x".repeat(9000)))).status,413);
assert.equal((await handle(new Request(origin+"/api/contact"))).status,405);
assert.equal((await handle(req("{"))).status,400);
const capped=createContactHandler({env:{},limiter:async()=>false,mailer:async()=>{throw Error("must not send")}});
assert.equal((await capped(req(feedback))).status,429);
const down=createContactHandler({env:{},limiter:async()=>true,mailer:async()=>"failed"});assert.equal((await down(req(feedback))).status,503);
const unconfigured=createContactHandler({env:{},mailer:async()=>{throw Error("must not send")}});assert.equal((await unconfigured(req(feedback))).status,503);
let redisArgs;const limiter=makeContactLimiter({VERCEL_ENV:"preview"},async args=>{redisArgs=args;return 1});assert(await limiter(req(feedback),"feedback",null));assert.equal(redisArgs[0],"EVAL");assert(redisArgs[3].includes("preview:contact:ip:feedback:"));assert(!redisArgs.join(" ").includes("192.0.2.1"));
const raw=buildContactMail({sender:"mailer@example.com",recipient:"owner@example.com",entry:question,member:verified});
const mail=Buffer.from(raw,"base64url").toString("utf8");assert.match(mail,/To: owner@example.com/);assert.match(mail,/Reply-To: verified@example.com/);
const parts=mail.split("\r\n\r\n");assert(Buffer.from(parts.slice(1).join(""),"base64").toString().includes(question.message));
assert.throws(()=>buildContactMail({sender:"mailer@example.com",recipient:"owner@example.com",entry:question,member:{...verified,email:"x@example.com\r\nBcc: victim@example.com"}}));
const env={SUMMITS_GMAIL_SENDER:"mailer@example.com",SUMMITS_GMAIL_CLIENT_ID:"test-id",SUMMITS_GMAIL_CLIENT_SECRET:"test-secret",SUMMITS_GMAIL_REFRESH_TOKEN:"test-refresh",SUMMITS_CONTACT_RECIPIENT:"owner@example.com"};
let n=0;const result=await sendContactMail(env,question,verified,async(url,options)=>{
 n++;if(n===1){assert.equal(url,"https://oauth2.googleapis.com/token");return Response.json({access_token:"test-token",scope:"https://www.googleapis.com/auth/gmail.send"})}
 assert.match(url,/gmail.googleapis.com/);const content=Buffer.from(JSON.parse(options.body).raw,"base64url").toString("utf8");assert.match(content,/To: owner@example.com/);assert.match(content,/Reply-To: verified@example.com/);return Response.json({id:"test-mail"})
});assert.equal(result,"submitted");
assert.equal(await sendContactMail(env,feedback,null,()=>{throw Error("Feedback must not go to Gmail")}),"failed");
const sheetEnv={SUMMITS_FEEDBACK_URL:"https://script.google.com/macros/s/example/exec",SUMMITS_FEEDBACK_SECRET:"test-only-secret"};
let sheetCalls=0;
assert.equal(await sendFeedbackToSheet(sheetEnv,feedback,async(url,options)=>{
 sheetCalls++;
 if(sheetCalls===1){
  assert.equal(url,sheetEnv.SUMMITS_FEEDBACK_URL);
  assert.equal(options.redirect,"manual");assert.equal(options.method,"POST");
  assert.deepEqual(JSON.parse(options.body),{secret:"test-only-secret",topic:feedback.topic,rating:feedback.rating,message:feedback.message});
  return new Response(null,{status:302,headers:{location:"https://script.googleusercontent.com/macros/echo?test=1"}});
 }
 assert.equal(url,"https://script.googleusercontent.com/macros/echo?test=1");
 assert.equal(options.method,"GET");assert.equal(options.body,undefined);
 return Response.json({ok:true});
}),"submitted");
assert.equal(sheetCalls,2);
assert.equal(await sendFeedbackToSheet(sheetEnv,feedback,async()=>Response.json({ok:false})),"failed");
assert.equal(await sendFeedbackToSheet(sheetEnv,feedback,async()=>new Response("Login")),"failed");
assert.equal(await sendFeedbackToSheet(sheetEnv,feedback,async()=>{throw Error("timeout")}),"failed");
assert.equal(await sendFeedbackToSheet({},feedback,()=>{throw Error("No config")}),"not-configured");
assert.equal(await sendFeedbackToSheet({...sheetEnv,SUMMITS_FEEDBACK_URL:"https://script.google.com.evil.example/macros/s/example/exec"},feedback,()=>{throw Error("Bad URL")}),"not-configured");
for(const [status,location] of [[302,"https://evil.example/"],[307,"https://script.googleusercontent.com/"],[302,"https://accounts.google.com/"]]){
 let attempts=0;
 assert.equal(await sendFeedbackToSheet(sheetEnv,feedback,async()=>{attempts++;return new Response(null,{status,headers:{location}})}),"failed");
 assert.equal(attempts,1);
}
const sheetFailure=createContactHandler({env:{},limiter:async()=>true,mailer:async()=>{throw Error("No Gmail fallback")},sheetWriter:async()=>"failed"});
assert.equal((await sheetFailure(req(feedback))).status,503);
console.log("Contact: active-member gating, anonymous free feedback, input validation, origin/content checks, rate limits, fixed destination, verified Reply-To, mail failure mocked Gmail submission and private Google Sheets forwarding passed.");
