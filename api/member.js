import {authCookie,cookieToken,oauthCookieName,memberCookieName,SESSION_TTL,hash,loginInput,validEmail,cleanName,makeMemberStore,getMember} from "../server/members.js";
import {googleConfig,googleStart,googleFinish} from "../server/google-oauth.js";
import {plansFor,discountFor,ownerMasterMatch,ownerMasterIdentity} from "../server/premium-catalog.js";
import {makeQuoteLimiter} from "./premium.js";
import {sendInvitationEmails} from "../server/invite-email.js";
import {randomUUID} from "node:crypto";

const json=(value,status=200,cookie)=>new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(cookie?{"Set-Cookie":cookie}:{})}});
function bounce(request,result,cookie){
  const h=new Headers({"Location":"/?membership="+result,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
  h.append("Set-Cookie",authCookie(oauthCookieName,"",0,request));
  if(cookie)h.append("Set-Cookie",cookie);
  return new Response(null,{status:303,headers:h});
}
const idPattern=/^[a-f0-9-]{36}$/;
export function createMemberHandler({env=process.env,store,oauthFinish=googleFinish,limiter,fetcher=fetch,sendInvites=sendInvitationEmails,clock=Date.now}={}){
  return async request=>{
    const url=new URL(request.url);
    const isCallback=request.method==="GET"&&url.searchParams.get("oauth")==="callback";
    try{
      const config=googleConfig(env,request);
      const db=store||makeMemberStore(env);
      if(isCallback){
        if(!config||!db)return bounce(request,"unavailable");
        const state=url.searchParams.get("state"),code=url.searchParams.get("code");
        if(!state||state!==cookieToken(request,oauthCookieName)||!code||code.length>2048)return bounce(request,"failed");
        const pending=await db.takeOAuth(state);
        if(!pending)return bounce(request,"failed");
        const identity=await oauthFinish(config,pending,code,fetcher);
        if(pending.ownerMaster&&!ownerMasterIdentity(identity,env))return bounce(request,"no-membership");
        const {token,input}=loginInput(identity,pending.grant);
        if(pending.ownerMaster)input.ownerMaster=true;
        const result=await db.transition("login",input,clock());
        if(result.error)return bounce(request,"no-membership");
        return bounce(request,"signed-in",authCookie(memberCookieName,token,SESSION_TTL,request));
      }
      if(request.method==="GET")return json({enabled:Boolean(config&&db),member:db?await getMember(request,env,db):null});
      if(request.method!=="POST")return json({error:"Method not allowed."},405);
      if(request.headers.get("origin")!==url.origin)return json({error:"Invalid request origin."},403);
      if(!request.headers.get("content-type")?.startsWith("application/json"))return json({error:"Expected JSON."},415);
      if(Number(request.headers.get("content-length"))>4096)return json({error:"Request too large."},413);
      const raw=await request.text();if(raw.length>4096)return json({error:"Request too large."},413);
      let body;try{body=JSON.parse(raw)}catch{return json({error:"Invalid JSON."},400)}
      if(!body||typeof body.action!=="string")return json({error:"Invalid action."},400);
      if(!db)return json({error:"Membership service unavailable."},503);
      if(body.action==="start"){
        if(!config)return json({error:"Google sign-in is not configured on this preview URL."},503);
        const limit=limiter||makeQuoteLimiter(env,fetcher);
        if(!limit||!await limit(request))return json({error:"Sign-in unavailable. Try again later."},429);
        let grant,ownerMaster=false;
        if(body.code!==undefined&&body.code!==""){
          if(discountFor(body.code,env)!==100)return json({error:"A verified purchase or master code is required."},403);
          ownerMaster=ownerMasterMatch(body.code,env);
          const p=plansFor(env).find(p=>p.id==="permanent");
          grant={id:p.id,expiresAt:0,devices:p.devices,profiles:p.profiles};
        }
        const start=googleStart(config);
        if(!await db.saveOAuth(start.state,{nonce:start.nonce,verifier:start.verifier,grant,...(ownerMaster?{ownerMaster:true}:{})}))return json({error:"Sign-in unavailable."},503);
        return json({url:start.url},200,authCookie(oauthCookieName,start.state,600,request));
      }
      const token=cookieToken(request);
      if(!token)return json({error:"Sign in with Google to continue."},401);
      const input={session:hash(token)};
      if(body.action==="invite"||body.action==="invite-batch"){
        const rawEmails=body.action==="invite"?[body.email]:body.emails;
        if(!Array.isArray(rawEmails)||!rawEmails.length||rawEmails.length>15||rawEmails.some(e=>typeof e!=="string"||!validEmail(e.trim())))return json({error:"Enter valid Google account emails (up to 15)."},400);
        const emails=[...new Set(rawEmails.map(e=>e.trim().toLowerCase()))];
        input.items=emails.map(email=>({email,emailKey:hash(email),invitationId:randomUUID()}));
        if(body.action==="invite")Object.assign(input,input.items[0]);
      }else if(body.action==="remove"){
        if(!/^[a-f0-9]{64}$/.test(body.slot||""))return json({error:"Invalid account."},400);
        input.slot=body.slot;
      }else if(body.action==="create-profile"||body.action==="rename-profile"){
        input.name=cleanName(body.name);if(!input.name)return json({error:"Enter a profile name."},400);
        if(body.action==="create-profile")input.profileId=crypto.randomUUID();
        else {if(!idPattern.test(body.profileId||""))return json({error:"Invalid profile."},400);input.profileId=body.profileId;}
      }else if(body.action==="select-profile"||body.action==="progress"){
        if(!idPattern.test(body.profileId||""))return json({error:"Invalid profile."},400);
        input.profileId=body.profileId;
        if(body.action==="progress"){
          if(body.chapter!==undefined&&!["Home","Formation","Biodiversity","About"].includes(body.chapter))return json({error:"Invalid chapter."},400);
          if(body.correct!==undefined&&typeof body.correct!=="boolean")return json({error:"Invalid answer."},400);
          if(body.chapter===undefined&&body.correct===undefined)return json({error:"Missing progress event."},400);
          input.chapter=body.chapter;input.correct=body.correct;
        }
      }else if(body.action!=="logout")return json({error:"Unknown membership action."},400);
      const result=await db.transition(body.action,input,clock());
      if(result.error)return json({error:result.error},result.status||400);
      if(body.action==="invite"||body.action==="invite-batch"){
        // Only a successful atomic invitation permits notification. Email failure
        // never rolls back access or falsely reports a successful send.
        let delivery="failed";
        try{delivery=await sendInvites(env,result.email,input.items,fetcher)}catch{}
        const status=typeof delivery==="string"?delivery:delivery.status;
        const items=typeof delivery==="string"?input.items.map(item=>({...item,emailStatus:status})):delivery.items;
        const updated=await db.transition("mark-invites",{session:input.session,items,emailStatus:status},clock()).catch(()=>null);
        return json({...((updated&&!updated.error&&updated.accounts)?updated:result),inviteDelivery:{status,count:input.items.length,submitted:typeof delivery==="string"?(status==="submitted"?input.items.length:0):delivery.submitted}});
      }
      return json(result,200,body.action==="logout"?authCookie(memberCookieName,"",0,request):undefined);
    }catch{
      return isCallback?bounce(request,"failed"):json({error:"Membership service unavailable. Try again."},503);
    }
  };
}
export default {fetch:createMemberHandler()};
