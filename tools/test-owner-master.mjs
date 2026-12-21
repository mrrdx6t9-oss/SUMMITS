import assert from "node:assert/strict";
import {createMemberHandler} from "../api/member.js";
import {createPremiumHandler} from "../api/premium.js";
import {createExpeditionHandler} from "../api/expedition.js";
import {discountFor,ownerMasterMember} from "../server/premium-catalog.js";
import {completedPreview} from "../src/expedition/developer-preview.js";
import {checkpoints,earnedBadges,periodStats} from "../src/expedition/core.js";
import {memoryExpedition} from "./expedition-test-support.mjs";

const origin="https://summits.example",addr=origin+"/api/member",code="FIXTURE-OWNER-ONLY";
const env={GOOGLE_OAUTH_CLIENT_ID:"fixture-id",GOOGLE_OAUTH_CLIENT_SECRET:"fixture-secret",SUMMITS_AUTH_ORIGIN:origin,SUMMITS_MASTER_CODE:code,SUMMITS_MASTER_OWNER_EMAIL:"approved@gmail.com",PREMIUM_DISCOUNT_CODES:'{"LEGACY-TEST":100,"TEST-25":25}'};
const post=(url,body)=>new Request(url,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
assert.equal(discountFor(code,env),100);
assert.equal(discountFor(code,{...env,SUMMITS_MASTER_OWNER_EMAIL:""}),null);
assert.equal(discountFor(code,{}),null);
const quotes=createPremiumHandler({env,limiter:async()=>true});
const quote=await (await quotes(post(origin+"/api/premium",{action:"quote",code}))).json();
assert.equal(quote.ownerMaster,true);assert.equal(quote.selectedPlan,"permanent");assert.equal(quote.plans.find(p=>p.id==="permanent").quotedPaise,0);
assert.ok(!JSON.stringify(quote).includes(code));assert.ok(!JSON.stringify(quote).includes(env.SUMMITS_MASTER_OWNER_EMAIL));
const legacy=await (await quotes(post(origin+"/api/premium",{action:"quote",code:"LEGACY-TEST"}))).json();
assert.equal(legacy.ownerMaster,undefined);
assert.equal((await quotes(post(origin+"/api/premium",{action:"test-qr",planId:"permanent",code}))).status,400);

let identity,calls=[];const pending=new Map();
const store={async saveOAuth(state,data){pending.set(state,data);return true},async takeOAuth(state){const val=pending.get(state);pending.delete(state);return val},async transition(op,input){calls.push({op,input});return {active:true}}};
const auth=createMemberHandler({env,store,limiter:async()=>true,oauthFinish:async()=>identity});
async function redeem(who){
 identity=who;
 const start=await auth(post(addr,{action:"start",code}));assert.equal(start.status,200);
 const cookie=start.headers.get("set-cookie").split(";")[0],state=new URL((await start.json()).url).searchParams.get("state");
 assert.equal(pending.get(state).ownerMaster,true);
 const cb=addr+"?oauth=callback&state="+state+"&code=fixture";
 const response=await auth(new Request(cb,{headers:{cookie}}));
 assert.match((await auth(new Request(cb,{headers:{cookie}}))).headers.get("location"),/failed/);
 return response;
}
assert.match((await redeem({email:"wrong@gmail.com",sub:"wrong",emailAuthoritative:true})).headers.get("location"),/no-membership/);
assert.match((await redeem({email:"approved@gmail.com",sub:"fake",emailAuthoritative:false})).headers.get("location"),/no-membership/);
assert.equal(calls.length,0);
assert.match((await redeem({email:"approved@gmail.com",sub:"verified-owner",emailAuthoritative:true})).headers.get("location"),/signed-in/);
assert.equal(calls.length,1);assert.equal(calls[0].input.ownerMaster,true);assert.equal(calls[0].input.grant.expiresAt,0);assert.equal(calls[0].input.grant.id,"permanent");

let member={active:true,role:"owner",plan:"permanent",email:"approved@gmail.com",developerMaster:true,id:"fixture-owner",selectedProfile:"fixture-profile",expiresAt:0,profiles:{}};
assert.equal(ownerMasterMember(member,env),true);
for(const overrides of [{role:"member"},{plan:"temporary-iv"},{active:false},{email:"other@gmail.com"},{developerMaster:false}])assert.equal(ownerMasterMember({...member,...overrides},env),false);
const db=memoryExpedition();
const expedition=createExpeditionHandler({env,store:db,trialStore:async()=>({active:true,requestsRemaining:8}),memberStore:{transition:async()=>member},clock:()=>Date.parse("2026-12-21T12:00:00Z")});
const read=()=>expedition(new Request(origin+"/api/expedition",{headers:{cookie:"summits_member="+"a".repeat(64)}})).then(x=>x.json());
let response=await read();assert.equal(response.developerPreviewAvailable,true);assert.equal(earnedBadges(response.state).length,0);
const themeClaim=()=>expedition(new Request(origin+"/api/expedition",{method:"POST",headers:{cookie:"summits_member="+"a".repeat(64),origin,"content-type":"application/json"},body:JSON.stringify({action:"theme",version:0,index:0,method:"owner-master"})}));
member={...member,role:"member"};assert.equal((await themeClaim()).status,403);
member={...member,role:"owner"};const claimed=await themeClaim();assert.equal(claimed.status,200);
const claimedState=(await claimed.json()).state;
assert.equal(claimedState.themes["reward-0"].method,"owner-master");assert.equal(earnedBadges(claimedState).length,0);

member={...member,role:"member"};assert.equal((await read()).developerPreviewAvailable,undefined);
member={...member,role:"owner",developerMaster:false};assert.equal((await read()).developerPreviewAvailable,undefined);

for(const current of ["2026-12-21","2029-04-01"]){
 const {state,serverDate}=completedPreview(current);
 assert.equal(earnedBadges(state).length,checkpoints(state.settings).length);
 assert.equal(periodStats(state,state.settings.start,serverDate,serverDate).score,100);
 assert.equal(Object.keys(state.themes).length,4);assert.equal(state.settings.learnerName,"Sample Learner");
 assert.equal(Object.keys(state.days).length,Number(current.slice(0,4))===2029?366:365);
}
console.log("Owner master: separate secret, owner-only OAuth, replay rejection, lifetime grant, role restrictions, sample isolation and full sample achievement fixtures passed.");
