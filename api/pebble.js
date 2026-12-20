import { resolveGrant, cookieFor, makeRedisStore, newSessionId, readSession } from "../server/trials.js";
import {cookieToken,getMember} from "../server/members.js";
import { askModel, PebbleProviderError } from "../server/pebble-ai.js";

const json = (value, status=200, cookie) => new Response(JSON.stringify(value), {
  status, headers: {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(cookie ? {"Set-Cookie":cookie}: {})},
});

export function createHandler({env=process.env, store, memberStore, model, clock=Date.now}={}) {
  return async function handle(request) {
    try {
      const sessionStore = store || makeRedisStore(env);
      if (!sessionStore || !env.PEBBLE_UNLOCK_CODE) return json({error:"Access service is not configured. Contact the project maintainer."},503);
      const action = request.method === "GET" ? "status" : null;
      let body = {};
      if (!action) {
        if (request.method !== "POST") return json({error:"Method not allowed."},405);
        const origin = request.headers.get("origin");
        if (!origin || origin !== new URL(request.url).origin) return json({error:"Invalid request origin."},403);
        if (!request.headers.get("content-type")?.startsWith("application/json")) return json({error:"Expected JSON."},415);
        if (Number(request.headers.get("content-length")) > 20000) return json({error:"Request too large."},413);
        const raw = await request.text();
        if (raw.length > 20000) return json({error:"Request too large."},413);
        try { body=JSON.parse(raw); } catch { return json({error:"Invalid JSON."},400); }
        if (!body || typeof body !== "object" || Array.isArray(body)) return json({error:"Invalid request."},400);
      }
      const operation = action || body.action;
      if (!["status","unlock","chat","quiz"].includes(operation) || (!action && operation==="status")) return json({error:"Unknown action."},400);
      const membership=cookieToken(request)?await getMember(request,env,memberStore):null;
      const premium=membership?.active===true;
      const guestId=readSession(request) || (operation === "status" ? newSessionId() : null);
      const id=premium?"member:"+membership.id:guestId;
      if(premium&&operation==="unlock")return json({error:"Your Premium membership is active."},409);
      if (!id) return json({error:"Open SUMMITS to begin."},401);
      const ai = operation === "chat" || operation === "quiz";
      if (ai && (!env.GEMINI_API_KEY && !model)) return json({error:"Pebble AI is awaiting API configuration."},503);
      const question = typeof body.question === "string" ? body.question.trim() : "";
      if (ai && (!question || question.length>1200)) return json({error:"Enter a question of 1–1,200 characters."},400);
      const history = Array.isArray(body.history) ? body.history.slice(-6).filter(m=>m && ["user","assistant"].includes(m.role) && typeof m.content==="string").map(m=>({role:m.role,content:m.content.slice(0,1800)})) : [];
      const now=clock();
      const state=await sessionStore({id,action:operation==="chat" && body.research===true?"research":operation,now,ip:(request.headers.get("x-vercel-forwarded-for")||"unknown").split(",")[0],grant:operation==="unlock" ? resolveGrant(body.code,env) : "",memberUntil:premium?(membership.expiresAt===0?"forever":String(membership.expiresAt)):""});
      if (state.error) return json({error:state.error,expired:state.expired===true},state.status||400);
      const status={...state,aiAvailable:Boolean(env.GEMINI_API_KEY||model),...(premium?{member:membership}:{})};
      if (!ai) return json(status,200,premium?undefined:cookieFor(id,request));
      const result=await (model || ((args)=>askModel(env,args)))({action:operation,question,history,chapter:body.chapter,research:body.research===true,level:body.level});
      // Never return an AI response after access has expired.
      if (premium&&!(await getMember(request,env,memberStore))?.active) return json({error:"Membership access has expired or changed.",expired:true},403);
      if (!state.unlimited && clock() >= state.expiresAt) return json({error:"Your access has expired.",expired:true},403);
      return json({...result,requestsRemaining:state.requestsRemaining});
    } catch (error) {
      if (error instanceof PebbleProviderError) {
        // Only allowlisted diagnostic categories are logged.
        console.warn("Pebble provider:", error.reason);
        return json({error:error.message,reason:error.reason},error.status);
      }
      return json({error:"Service unavailable. Please try again."},503);
    }
  };
}
export default {fetch:createHandler()};

