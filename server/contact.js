// Fixed-destination mail; no caller can select a recipient or forge a reply address.
import {makeMemberRedis,memberNamespace,hash} from "./members.js";
const address=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z0-9-]+$/;
const validAddress=s=>typeof s==="string"&&s.length<=254&&address.test(s);
export const CONTACT_TOPICS=Object.freeze(["General","Bug report","Suggestion","Learning","Tour","Appearance"]);
const clean=s=>typeof s==="string"?s.trim().replace(/\r\n?/g,"\n"):"";
export function contactInput(value){
 if(!value||typeof value!=="object"||Array.isArray(value)||!["question","feedback"].includes(value.kind)||value.website)return null;
 const message=clean(value.message);
 if(message.length<10||message.length>1500||/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(message))return null;
 if(value.kind==="question"){
  const subject=clean(value.subject);
  if(subject.length<3||subject.length>80||/[\x00-\x1F\x7F]/.test(subject))return null;
  return {kind:"question",subject,message};
 }
 if(!CONTACT_TOPICS.includes(value.topic)||!Number.isInteger(value.rating)||value.rating<0||value.rating>5)return null;
 return {kind:"feedback",topic:value.topic,rating:value.rating,message};
}
export const contactRateLua=`
 local ip=tonumber(redis.call("GET",KEYS[1]) or "0")
 local member=tonumber(redis.call("GET",KEYS[2]) or "0")
 local total=tonumber(redis.call("GET",KEYS[3]) or "0")
 if ip>=tonumber(ARGV[1]) or member>=tonumber(ARGV[2]) or total>=tonumber(ARGV[3]) then return 0 end
 for i=1,3 do local n=redis.call("INCR",KEYS[i]);if n==1 then redis.call("EXPIRE",KEYS[i],tonumber(ARGV[i+3])) end end
 return 1
`;
export function makeContactLimiter(env,redis=makeMemberRedis(env)){
 if(!redis)return null;
 return async(request,kind,member)=>{
  // Vercel-provided IP only. Absent header uses a shared conservative bucket.
  const ip=(request.headers.get("x-vercel-forwarded-for")||"unknown").split(",")[0].trim().slice(0,100),base=memberNamespace(env)+"contact:",key=hash(ip);
  const identity=kind==="question"?hash(String(member.id)):"guest:"+key;
  const result=await redis(["EVAL",contactRateLua,3,base+"ip:"+kind+":"+key,base+"actor:"+kind+":"+identity,base+"global",kind==="question"?8:3,kind==="question"?5:8,40,3600,86400,86400]);
  if(result!==0&&result!==1)throw Error("Contact limiter unavailable");
  return result===1;
 };
}
export function buildContactMail({sender,recipient,entry,member}){
 if(!validAddress(sender)||!validAddress(recipient))throw Error("Invalid mailbox");
 const question=entry.kind==="question";
 if(question&&(!member?.active||!validAddress(member.email)))throw Error("Verified membership required");
 const lines=question?["SUMMITS · Premium question","Verified member: "+member.email,"Topic: "+entry.subject,"",entry.message]:["SUMMITS · Visitor feedback","Category: "+entry.topic,"Rating: "+(entry.rating?entry.rating+"/5":"Not provided"),"",entry.message];
 const body=Buffer.from(lines.join("\n"),"utf8").toString("base64").match(/.{1,76}/g).join("\r\n");
 // Header values are fixed or strictly validated server-derived email addresses.
 const headers=["From: SUMMITS <"+sender+">","To: "+recipient,"Subject: "+(question?"SUMMITS | Premium question":"SUMMITS | Visitor feedback")];
 if(question)headers.push("Reply-To: "+member.email);
 return Buffer.from([...headers,"MIME-Version: 1.0","Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",body,""].join("\r\n"),"utf8").toString("base64url");
}
export async function sendContactMail(env,entry,member,fetcher=fetch){
 if(entry.kind!=="question")return "failed";
 const {SUMMITS_GMAIL_CLIENT_ID:clientId,SUMMITS_GMAIL_CLIENT_SECRET:clientSecret,SUMMITS_GMAIL_REFRESH_TOKEN:refreshToken,SUMMITS_GMAIL_SENDER:sender}=env;
 const recipient=env.SUMMITS_CONTACT_RECIPIENT||sender;
 if(!clientId||!clientSecret||!refreshToken||!validAddress(sender)||!validAddress(recipient))return "not-configured";
 try{
  const raw=buildContactMail({sender,recipient,entry,member});
  const tokenResponse=await fetcher("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refreshToken,grant_type:"refresh_token"}),signal:AbortSignal.timeout(5000)});
  if(!tokenResponse.ok){console.warn("[SUMMITS contact] oauth",tokenResponse.status);return "failed"}
  const token=await tokenResponse.json();
  if(typeof token.access_token!=="string"||!token.access_token||token.scope&&!token.scope.split(" ").includes("https://www.googleapis.com/auth/gmail.send"))return "failed";
  const response=await fetcher("https://gmail.googleapis.com/gmail/v1/users/"+encodeURIComponent(sender)+"/messages/send",{method:"POST",headers:{Authorization:"Bearer "+token.access_token,"Content-Type":"application/json"},body:JSON.stringify({raw}),signal:AbortSignal.timeout(8000)});
  if(!response.ok){console.warn("[SUMMITS contact] send",response.status);return "failed"}
  const result=await response.json();return typeof result.id==="string"&&result.id?"submitted":"failed";
 }catch{console.warn("[SUMMITS contact] request failed");return "failed"}
}

// The sheet deployment is private-by-secret, and receives only anonymous feedback.
// Google Content Service may redirect the result to a Google-owned one-time URL;
// follow only that exact HTTPS host, using GET without forwarding the secret.
export async function sendFeedbackToSheet(env,entry,fetcher=fetch){
 const url=env.SUMMITS_FEEDBACK_URL,secret=env.SUMMITS_FEEDBACK_SECRET;
 // Only log fixed diagnostic labels and HTTP status codes; never log the URL,
 // secret, response body, visitor message or request headers.
 const unavailable=(reason,status)=>{console.warn("[SUMMITS feedback]",reason, ...(Number.isInteger(status)?[status]:[]));return "failed"};
 if(entry.kind!=="feedback")return "not-configured";
 if(typeof url!=="string"||!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)){unavailable("endpoint missing or invalid");return "not-configured"}
 if(typeof secret!=="string"||!secret.trim()){unavailable("secret missing");return "not-configured"}
 try{
  const signal=AbortSignal.timeout(18000);
  let response=await fetcher(url,{method:"POST",redirect:"manual",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret,topic:entry.topic,rating:entry.rating,message:entry.message}),signal});
  if([301,302,303].includes(response.status)){
   const location=response.headers.get("location");if(!location)return unavailable("redirect without location",response.status);
   const next=new URL(location);
   if(next.protocol!=="https:"||next.hostname!=="script.googleusercontent.com"||next.port||next.username||next.password)return unavailable("unexpected redirect destination",response.status);
   response=await fetcher(next.href,{method:"GET",redirect:"error",signal});
  }
  if(!response.ok)return unavailable("upstream HTTP failure",response.status);
  if(!response.headers.get("content-type")?.includes("application/json"))return unavailable("upstream did not return JSON",response.status);
  let result;try{result=await response.json()}catch{return unavailable("upstream invalid JSON",response.status)}
  return result?.ok===true?"submitted":unavailable("upstream did not confirm write",response.status);
 }catch(error){return unavailable(error?.name==="TimeoutError"||error?.name==="AbortError"?"upstream timeout":"upstream request failed")}
}
