import {getMember,makeMemberStore,makeMemberRedis} from "../server/members.js";
import {contactInput,makeContactLimiter,sendContactMail,sendFeedbackToSheet} from "../server/contact.js";
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const maxBytes=8192;
async function boundedBody(request){
 if(Number(request.headers.get("content-length"))>maxBytes)return null;
 const reader=request.body?.getReader();if(!reader)return "";
 const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,raw="";
 try{for(;;){const {done,value}=await reader.read();if(done)return raw+decoder.decode();size+=value.byteLength;if(size>maxBytes){await reader.cancel();return null}raw+=decoder.decode(value,{stream:true})}}finally{reader.releaseLock()}
}
export function createContactHandler({env=process.env,store,limiter,fetcher=fetch,mailer=sendContactMail,sheetWriter=sendFeedbackToSheet}={}){
 return async request=>{
  try{
   if(request.method!=="POST")return json({error:"Method not allowed."},405);
   if(request.headers.get("origin")!==new URL(request.url).origin||request.headers.get("sec-fetch-site")==="cross-site")return json({error:"Invalid request origin."},403);
   if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return json({error:"Expected JSON."},415);
   let raw;try{raw=await boundedBody(request)}catch{return json({error:"Invalid request."},400)}
   if(raw===null)return json({error:"Request too large."},413);
   let body;try{body=JSON.parse(raw)}catch{return json({error:"Invalid JSON."},400)}
   const entry=contactInput(body);if(!entry)return json({error:"Check your message and try again."},400);
   const redis=makeMemberRedis(env,fetcher);
   let member=null;
   if(entry.kind==="question"){
    member=await getMember(request,env,store||makeMemberStore(env,redis));
    if(!member?.active)return json({error:"Active Premium membership is required for questions."},403);
   }
   const limit=limiter||makeContactLimiter(env,redis);
   if(!limit)return json({error:"Contact service is temporarily unavailable."},503);
   if(!await limit(request,entry.kind,member))return json({error:"Message limit reached. Please try again later."},429);
   const result=entry.kind==="feedback"?await sheetWriter(env,entry,fetcher):await mailer(env,entry,member,fetcher);
   if(result!=="submitted")return json({error:"Could not confirm submission. Please try again later."},503);
   return json({status:"submitted"});
  }catch{return json({error:"Contact service is temporarily unavailable."},503)}
 };
}
export default {fetch:createContactHandler()};
