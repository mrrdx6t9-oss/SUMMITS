import assert from "node:assert/strict";
import {plansFor, discountFor, quotePlans} from "../server/premium-catalog.js";
import {createPremiumHandler,makeQuoteLimiter} from "../api/premium.js";

const env={PREMIUM_DISCOUNT_CODES:JSON.stringify({"TEST-75":75,"TEST-50":50,"TEST-25":25,"TEST-10":10,"TEST-MASTER":100})};
const base=plansFor(env);
assert.deepEqual(base.map(p=>p.priceCents),[0,50,100,250,1000,2500]);
assert.deepEqual(base.map(p=>p.pricePaise),[0,4500,9000,22500,90000,225000]);
assert.deepEqual(base.map(p=>p.devices),[0,1,3,6,9,15]);
assert.deepEqual(base.map(p=>p.profiles),[0,1,1,2,3,5]);
assert.equal(plansFor({PREMIUM_PLAN_OVERRIDES:JSON.stringify({"temporary-i":{priceCents:65,pricePaise:5000}})})[1].priceCents,65);
assert.throws(()=>plansFor({PREMIUM_PLAN_OVERRIDES:'{"free":{"priceCents":1}}'}));
assert.throws(()=>plansFor({PREMIUM_PLAN_OVERRIDES:'{"permanent":{"durationUnit":"day"}}'}));
assert.throws(()=>plansFor({PREMIUM_PLAN_OVERRIDES:'{"temporary-ii":{"devices":1,"profiles":2}}'}));
assert.equal(discountFor(" test-75 ",env),75);
assert.equal(discountFor("wrong",env),null);
assert.equal(discountFor("x".repeat(101),env),null);
assert.equal(quotePlans(base,75)[1].quotedCents,13);
assert.equal(quotePlans(base,75)[1].quotedPaise,1125);
assert.equal(quotePlans(base,100)[5].quotedPaise,0);
assert.equal(quotePlans(base,100)[1].quotedPaise,4500);

const url="https://example.test/api/premium";
function post(code,origin="https://example.test",action="quote"){
  return new Request(url,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action,code})});
}
const handler=createPremiumHandler({env,limiter:async()=>true});
let res=await handler(new Request(url));
assert.equal(res.status,200);assert.equal(res.headers.get("cache-control"),"no-store");
let data=await res.json();
assert.equal(data.plans.length,6);assert.deepEqual(data.capabilities,{phonepe:false,razorpay:false,google:false});
assert.ok(!JSON.stringify(data).includes("TEST-MASTER"));
res=await handler(post("TEST-50"));assert.equal(res.status,200);
data=await res.json();
assert.equal(data.plans[5].quotedPaise,112500);
assert.equal(data.discountPercent,50);
assert.ok(!JSON.stringify(data).includes("TEST-50"));
res=await handler(post("TEST-MASTER"));data=await res.json();
assert.equal(data.selectedPlan,"permanent");assert.equal(data.plans[5].quotedCents,0);
assert.equal(data.capabilities.google,false);
assert.equal((await handler(post("wrong"))).status,403);
assert.equal((await handler(post("TEST-50","https://elsewhere.test"))).status,403);
assert.equal((await handler(post("TEST-MASTER","https://example.test","claim"))).status,400);
assert.equal((await createPremiumHandler({env,limiter:async()=>false})(post("TEST-50"))).status,429);
assert.equal((await createPremiumHandler({env:{},limiter:async()=>true})(post("TEST-50"))).status,503);
assert.equal((await createPremiumHandler({env,limiter:async()=>{throw Error("private")}})(post("TEST-50"))).status,503);
function qrRequest(planId,code="",extra={}){
  return new Request(url,{method:"POST",headers:{origin:"https://example.test","content-type":"application/json"},body:JSON.stringify({action:"test-qr",planId,code,...extra})});
}
const qr1=await (await handler(qrRequest("temporary-i","TEST-75",{amountPaise:1}))).json();
assert.equal(qr1.mode,"test");assert.equal(qr1.currency,"INR");
assert.equal(qr1.amountPaise,1125);assert.equal(qr1.planId,"temporary-i");
assert.ok(qr1.expiresAt>Date.now());assert.ok(qr1.expiresAt<=Date.now()+300000);
assert.match(qr1.reference,/^[a-f0-9-]{36}$/);
assert.ok(qr1.matrix.every(row=>row.length===qr1.matrix.length&&/^[01]+$/.test(row)));
assert.ok(!JSON.stringify(qr1).includes("TEST-75"));
const qr2=await (await handler(qrRequest("temporary-i","TEST-75"))).json();
assert.notEqual(qr1.reference,qr2.reference);assert.notDeepEqual(qr1.matrix,qr2.matrix);
const regular=await (await handler(qrRequest("permanent"))).json();
assert.equal(regular.amountPaise,225000);
assert.equal((await handler(qrRequest("free"))).status,400);
assert.equal((await handler(qrRequest("unknown"))).status,400);
assert.equal((await handler(qrRequest("permanent","TEST-MASTER"))).status,400);
assert.equal((await handler(qrRequest("temporary-i","wrong"))).status,403);
assert.equal((await createPremiumHandler({env,limiter:async()=>false})(qrRequest("temporary-i"))).status,429);
assert.equal((await createPremiumHandler({env:{},limiter:async()=>true})(qrRequest("temporary-i","TEST-75"))).status,503);
assert.equal((await createPremiumHandler({env:{},limiter:async()=>true})(qrRequest("temporary-i"))).status,200);
assert.equal((await handler(qrRequest("temporary-i","",{action:"verify-payment"}))).status,400);
let hits=0;
const limiter=makeQuoteLimiter({KV_REST_API_URL:"https://redis.example.test",KV_REST_API_TOKEN:"fixture"},async(endpoint,options)=>{
  const command=JSON.parse(options.body);
  assert.equal(command[0],"EVAL");assert.match(command[3],/^summits:premium:quote:[a-f0-9]{64}$/);
  return new Response(JSON.stringify({result:++hits}));
});
for(let i=0;i<8;i++)assert.equal(await limiter(post("x")),true);
assert.equal(await limiter(post("x")),false);
console.log("Premium catalog, INR totals, discount semantics, config validation, rate limit, CSRF, test QR generation and fail-closed checks passed.");
