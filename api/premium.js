// Catalog and quote endpoint. No payment capture, account creation or entitlement
// mutation is permitted until the verified gateway and authentication flow exists.
import { createHash } from "node:crypto";
import { plansFor, discountFor, quotePlans, ownerMasterMatch } from "../server/premium-catalog.js";
import { createTestQr } from "../server/premium-test-qr.js";

function json(body,status=200){
  return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
export function makeQuoteLimiter(env,fetcher=fetch) {
  const url=env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL;
  const token=env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN;
  if(!url||!token)return null;
  if(new URL(url).protocol!=="https:")throw Error("Storage unavailable.");
  return async(request)=>{
    const ip=(request.headers.get("x-vercel-forwarded-for")||"unknown").split(",")[0].trim();
    const key="summits:premium:quote:"+createHash("sha256").update(ip).digest("hex");
    const response=await fetcher(url,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify(["EVAL","local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",1,key]),signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error("Storage unavailable.");
    const body=await response.json();
    if(body.error||!Number.isInteger(body.result))throw Error("Storage unavailable.");
    return body.result<=8;
  };
}

export function createPremiumHandler({env=process.env,limiter,fetcher=fetch}={}) {
  return async request=>{
    try{
      const plans=plansFor(env);
      // Keep these unavailable until checkout, verified claim and access
      // enforcement are implemented together. Credentials alone cannot enable sales.
      const capabilities={phonepe:false,razorpay:false,google:false};
      if(request.method==="GET")return json({currency:"USD",plans:quotePlans(plans),capabilities});
      if(request.method!=="POST")return json({error:"Method not allowed."},405);
      if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid request origin."},403);
      if(!request.headers.get("content-type")?.startsWith("application/json"))return json({error:"Expected JSON."},415);
      if(Number(request.headers.get("content-length"))>2048)return json({error:"Request too large."},413);
      const raw=await request.text();
      if(raw.length>2048)return json({error:"Request too large."},413);
      let input;
      try{input=JSON.parse(raw)}catch{return json({error:"Invalid JSON."},400)}
      if(!input||!["quote","test-qr"].includes(input.action))return json({error:"Invalid premium action."},400);
      const isQr=input.action==="test-qr";
      if(isQr&&(typeof input.planId!=="string"||!plans.some(p=>p.id===input.planId&&p.id!=="free")))return json({error:"Select a paid plan."},400);
      if(typeof input.code!=="string"||input.code.length>100||(!isQr&&!input.code.trim()))return json({error:"Enter a valid discount code."},400);
      const hasCode=Boolean(input.code.trim());
      if(hasCode&&!env.PREMIUM_DISCOUNT_CODES&&!env.SUMMITS_MASTER_CODE)return json({error:"Discount codes are not configured yet."},503);
      const limit=limiter||makeQuoteLimiter(env,fetcher);
      if(!limit)return json({error:"Discount service is unavailable."},503);
      if(!await limit(request))return json({error:"Too many attempts. Try again in a minute."},429);
      const discount=hasCode?discountFor(input.code,env):0;
      if(discount===null)return json({error:"Invalid expedition code."},403);
      const quoted=quotePlans(plans,discount);
      if(isQr){
        if(discount===100)return json({error:"No QR is required for a master-code claim."},400);
        const plan=quoted.find(p=>p.id===input.planId);
        if(plan.quotedPaise<=0)return json({error:"No QR is required for a zero-price pass."},400);
        return json(createTestQr(plan));
      }
      return json({currency:"USD",plans:quoted,discountPercent:discount,selectedPlan:discount===100?"permanent":null,...(discount===100&&ownerMasterMatch(input.code,env)?{ownerMaster:true}:{}),capabilities});
    }catch{return json({error:"Premium service is unavailable. Try again later."},503)}
  };
}
export default {fetch:createPremiumHandler()};
