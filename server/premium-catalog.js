// Plans are priced in USD cents. The payment integration must lock a separate
// provider-specific checkout currency and amount before creating an order.
import { createHash, timingSafeEqual } from "node:crypto";

const defaults = [
  { id:"free", name:"Free", priceCents:0,pricePaise:0, durationUnit:"current", durationCount:0, devices:0, profiles:0 },
  { id:"temporary-i", name:"Temporary I", priceCents:50,pricePaise:4500, durationUnit:"day", durationCount:1, devices:1, profiles:1 },
  { id:"temporary-ii", name:"Temporary II", priceCents:100,pricePaise:9000, durationUnit:"week", durationCount:1, devices:3, profiles:1 },
  { id:"temporary-iii", name:"Temporary III", priceCents:250,pricePaise:22500, durationUnit:"month", durationCount:1, devices:6, profiles:2 },
  { id:"temporary-iv", name:"Temporary IV", priceCents:1000,pricePaise:90000, durationUnit:"year", durationCount:1, devices:9, profiles:3 },
  { id:"permanent", name:"Permanent", priceCents:2500,pricePaise:225000, durationUnit:"forever", durationCount:0, devices:15, profiles:5 },
];
const validInteger=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function parseObject(value) {
  const result=JSON.parse(value||"{}");
  if(!result||typeof result!=="object"||Array.isArray(result))throw Error("Invalid premium configuration.");
  return result;
}

export function plansFor(env={}) {
  const overrides=parseObject(env.PREMIUM_PLAN_OVERRIDES);
  for(const id of Object.keys(overrides))if(!defaults.some(p=>p.id===id&&id!=="free"))throw Error("Unknown plan override.");
  return defaults.map(plan=>{
    const change=overrides[plan.id]||{};
    if(!change||typeof change!=="object"||Array.isArray(change))throw Error("Invalid plan override.");
    for(const key of Object.keys(change))if(!["priceCents","pricePaise","durationUnit","durationCount","devices","profiles"].includes(key))throw Error("Unknown plan field.");
    const next={...plan,...change};
    if(plan.id!=="free"){
      if(!validInteger(next.priceCents,1,1_000_000)||!validInteger(next.pricePaise,1,100_000_000)||!validInteger(next.devices,1,100)||!validInteger(next.profiles,1,100)||next.profiles>next.devices)throw Error("Invalid price or plan limits.");
      if(next.id==="permanent"){
        if(next.durationUnit!=="forever"||next.durationCount!==0)throw Error("Permanent plan must be lifetime.");
      }else if(!["day","week","month","year"].includes(next.durationUnit)||!validInteger(next.durationCount,1,365))throw Error("Invalid duration.");
    }
    return next;
  });
}

const digest=value=>createHash("sha256").update(value).digest();
// Owner-only master code is a separate server-side secret, never a catalog entry.
export function ownerMasterEmail(env={}) {
  const email=(env.SUMMITS_MASTER_OWNER_EMAIL||"").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=254?email:null;
}
export function ownerMasterMatch(candidate,env={}) {
  const secret=env.SUMMITS_MASTER_CODE;
  if(typeof candidate!=="string"||candidate.length>100||typeof secret!=="string"||!secret.trim())return false;
  return timingSafeEqual(digest(candidate.trim().toUpperCase()),digest(secret.trim().toUpperCase()));
}
export function ownerMasterIdentity(identity,env={}) {
  const email=ownerMasterEmail(env);
  return Boolean(env.SUMMITS_MASTER_CODE?.trim()&&email&&identity?.emailAuthoritative===true&&identity.email?.trim().toLowerCase()===email);
}
export function ownerMasterMember(member,env={}) {
  const email=ownerMasterEmail(env);
  return Boolean(env.SUMMITS_MASTER_CODE?.trim()&&email&&member?.active===true&&member.plan==="permanent"&&member.role==="owner"&&member.developerMaster===true&&member.email?.trim().toLowerCase()===email);
}

export function discountFor(candidate,env={}) {
  if(typeof candidate!=="string"||!candidate.trim()||candidate.length>100)return null;
  if(ownerMasterMatch(candidate,env))return ownerMasterEmail(env)?100:null;
  const codes=parseObject(env.PREMIUM_DISCOUNT_CODES);
  const supplied=digest(candidate.trim().toUpperCase());
  let discount=null;
  for(const [code,percent] of Object.entries(codes)){
    if(!/^[A-Z0-9_-]{1,100}$/.test(code)||!validInteger(percent,1,100))throw Error("Invalid discount configuration.");
    if(timingSafeEqual(supplied,digest(code)))discount=percent;
  }
  return discount;
}

export function quotePlans(plans,discount=0) {
  if(!validInteger(discount,0,100))throw Error("Invalid discount.");
  return plans.map(plan=>{
    const percent=plan.id==="free"||(discount===100&&plan.id!=="permanent")?0:discount;
    return {...plan,discountPercent:percent,quotedCents:Math.round(plan.priceCents*(100-percent)/100),quotedPaise:Math.round(plan.pricePaise*(100-percent)/100)};
  });
}
