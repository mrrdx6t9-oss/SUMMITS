import assert from "node:assert/strict";
import {createContactHandler} from "../api/contact.js";
import {contactInput,makeContactLimiter,buildContactMail,sendContactMail} from "../server/contact.js";
const origin="https://preview.example",question={kind:"question",subject:"Expedition accessibility",message:"Can you add a keyboard shortcut?"},feedback={kind:"feedback",topic:"Bug report",rating:4,message:"Terrain graphics look great."};
function req(body,opts={}){
 const {headers,...rest}=opts;
 return new Request(origin+"/api/contact",{method:"POST",headers:{origin,"content-type":"application/json","x-vercel-forwarded-for":"192.0.2.1",...headers},body:typeof body==="string"?body:JSON.stringify(body),...rest});
}
const verified={active:true,id:"fake-member",email:"verified@example.com"},cookie="summits_member="+"a".repeat(64);
let calls=[],member=verified;
const store={async transition(op,input){assert.equal(op,"status");assert.equal(input.session.length,64);return member||{error:"expired"}}};
const handle=createContactHandler({env:{},store,limiter:async(r,kind,m)=>true,mailer:async(e,entry,member)=>{calls.push({entry,member});return "submitted"}});
assert.equal((await handle(req(question))).status,403);
assert.equal(calls.length,0);
member={...verified,active:false};assert.equal((await handle(req(question,{headers:{cookie}}))).status,403);assert.equal(calls.length,0);
member=verified;const response=await handle(req({...question,email:"forged@example.com",recipient:"other@example.com"},{headers:{cookie}}));
assert.equal(response.status,200);assert.equal((await response.json()).status,"submitted");assert.deepEqual(calls.pop(),{entry:question,member:verified});
assert.equal((await handle(req(feedback))).status,200);assert.deepEqual(calls.pop(),{entry:feedback,member:null});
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
let n=0;const result=await sendContactMail(env,feedback,null,async(url,options)=>{
 n++;if(n===1){assert.equal(url,"https://oauth2.googleapis.com/token");return Response.json({access_token:"test-token",scope:"https://www.googleapis.com/auth/gmail.send"})}
 assert.match(url,/gmail.googleapis.com/);const content=Buffer.from(JSON.parse(options.body).raw,"base64url").toString("utf8");assert.match(content,/To: owner@example.com/);assert.doesNotMatch(content,/Reply-To:/);return Response.json({id:"test-mail"})
});assert.equal(result,"submitted");
console.log("Contact: active-member gating, anonymous free feedback, input validation, origin/content checks, rate limits, fixed destination, verified Reply-To, mail failure and mocked Gmail submission passed.");
