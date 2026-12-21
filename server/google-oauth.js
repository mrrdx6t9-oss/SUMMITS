import {createHash,createPublicKey,verify} from "node:crypto";
import {randomToken,validEmail} from "./members.js";

export function googleConfig(env,request){
  const clientId=env.GOOGLE_OAUTH_CLIENT_ID,clientSecret=env.GOOGLE_OAUTH_CLIENT_SECRET,base=env.SUMMITS_AUTH_ORIGIN;
  if(!clientId||!clientSecret||!base)return null;
  const url=new URL(base);
  if(url.protocol!=="https:"||url.origin!==base||new URL(request.url).origin!==url.origin)return null;
  return {clientId,clientSecret,origin:url.origin,redirectUri:url.origin+"/api/member?oauth=callback"};
}
export function googleStart(config){
  const state=randomToken(),nonce=randomToken(),verifier=randomToken();
  const u=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search=new URLSearchParams({client_id:config.clientId,redirect_uri:config.redirectUri,response_type:"code",scope:"openid email",state,nonce,code_challenge:createHash("sha256").update(verifier).digest("base64url"),code_challenge_method:"S256",prompt:"select_account"}).toString();
  return {state,nonce,verifier,url:u.href};
}
export async function verifyGoogleIdToken(token,{clientId,nonce},fetcher=fetch,now=Date.now()){
  if(typeof token!=="string"||token.length>12000)throw Error("Invalid Google identity.");
  const parts=token.split(".");if(parts.length!==3)throw Error("Invalid Google identity.");
  const [header,payload]=parts.slice(0,2).map(s=>JSON.parse(Buffer.from(s,"base64url").toString("utf8")));
  if(header.alg!=="RS256"||typeof header.kid!=="string")throw Error("Invalid Google identity.");
  const r=await fetcher("https://www.googleapis.com/oauth2/v3/certs",{signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error("Google identity unavailable.");
  const keys=await r.json();
  const jwk=keys.keys?.find(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.alg||k.alg==="RS256"));
  if(!jwk||!verify("RSA-SHA256",Buffer.from(parts[0]+"."+parts[1]),createPublicKey({key:jwk,format:"jwk"}),Buffer.from(parts[2],"base64url")))throw Error("Invalid Google identity.");
  const seconds=Math.floor(now/1000);
  if(!["https://accounts.google.com","accounts.google.com"].includes(payload.iss)||payload.aud!==clientId||payload.azp&&payload.azp!==clientId||!Number.isFinite(payload.exp)||payload.exp<=seconds||!Number.isFinite(payload.iat)||payload.iat>seconds+60||payload.nonce!==nonce||typeof payload.sub!=="string"||!payload.sub||payload.sub.length>255||payload.email_verified!==true||!validEmail(payload.email))throw Error("Invalid Google identity.");
  return {sub:payload.sub,email:payload.email,emailAuthoritative:payload.email.toLowerCase().endsWith("@gmail.com")||typeof payload.hd==="string"&&Boolean(payload.hd)};
}
export async function googleFinish(config,state,code,fetcher=fetch){
  const r=await fetcher("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:config.clientId,client_secret:config.clientSecret,redirect_uri:config.redirectUri,grant_type:"authorization_code",code_verifier:state.verifier}),signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error("Google sign-in failed.");
  const data=await r.json();
  return verifyGoogleIdToken(data.id_token,{clientId:config.clientId,nonce:state.nonce},fetcher);
}
