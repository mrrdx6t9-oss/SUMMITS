// Local test fixture ONLY. Production always uses the durable Redis store.
import { TRIAL_MS, EXTENSION_MS } from "../server/trials.js";
import { PebbleProviderError } from "../server/pebble-ai.js";
export function memoryStore() {
  const sessions=new Map(), days=new Map(), researchDays=new Map(), creates=new Map();
  return async ({id,action,now,ip,grant})=>{
    let s=sessions.get(id);
    const fail=(error,status,expired=false)=>({error,status,expired});
    if(!s){
      if(action!=="status")return fail("Open SUMMITS to start your trial.",401);
      const key=ip+":"+Math.floor(now/3600000);
      const count=(creates.get(key)||0)+1;creates.set(key,count);
      if(count>20)return fail("Too many new sessions. Try again later.",429);
      s={expiresAt:now+TRIAL_MS,extended:false,requests:0,attempts:0,attemptWindow:now,redeemed:new Set()};
      sessions.set(id,s);
    }
    const day=Math.floor(now/86400000);
    if(s.unlimited && s.requestDay!==day){s.requests=0;s.requestDay=day;}
    if(action==="unlock"){
      if(s.unlimited||now<s.expiresAt)return fail("Your access is still active.",409);
      if(now-s.attemptWindow>=60000){s.attemptWindow=now;s.attempts=0}
      if(s.attempts>=4)return fail("Try again in one minute.",429);
      s.attempts++;
      const durations={five:EXTENSION_MS,ten:600000,twenty:1200000,thirty:1800000};
      if(!durations[grant] && grant!=="forever")return fail("Incorrect access code.",403);
      if(s.redeemed.has(grant))return fail("This access code has already been used.",403);
      s.redeemed.add(grant);s.extended=true;
      if(grant==="forever"){s.unlimited=true;s.expiresAt=0;s.requests=0;s.requestDay=day;}
      else s.expiresAt=now+durations[grant];
    }else if(action==="chat"||action==="quiz"||action==="research"){
      if(!s.unlimited&&now>=s.expiresAt)return fail("Your access has expired.",403,true);
      if(s.requests>=12)return fail("Your AI request limit has been reached.",429);
      const total=days.get(day)||0;
      if(total>=60)return fail("Today's AI capacity has been reached. Try tomorrow.",429);
      if(action==="research"){const count=researchDays.get(day)||0;if(count>=10)return fail("Today’s web research limit has been reached. Turn off Research web to continue chatting.",429);researchDays.set(day,count+1);}
      days.set(day,total+1);s.requests++;
    }
    return {expiresAt:s.expiresAt,serverNow:now,active:!!s.unlimited||now<s.expiresAt,unlimited:!!s.unlimited,extended:s.extended,requestsRemaining:12-s.requests};
  };
}
export const TEST_CODE="TEST-EXTENSION";
export const TEST_CODES={"10":"TEST-TEN","20":"TEST-TWENTY","30":"TEST-THIRTY",forever:"TEST-FOREVER"};
export const sampleQuiz={question:"How do fold mountains form?",options:["Plate collision","Tides","Wind","Rain"],answer:0,explanation:"Continental collision folds and thickens the crust."};
export const sampleModel=async({action,research,question})=>{
 if(research && question==="Test unavailable research")throw new PebbleProviderError("Web research quota is currently unavailable.",429,"quota");
 if(research && question==="Test ungrounded answer")return {answer:"An answer without sources.",citations:[],researched:false,researchRequested:true};
 return action==="quiz"?{quiz:sampleQuiz}:{
 answer:"Fold mountains form when tectonic plates collide.",
 researched:research===true, researchRequested:research===true,
 citations:research?[{url:"https://pubs.usgs.gov/gip/dynamic/himalaya.html",title:"USGS",start:0,end:47}]:[],
 suggestions:"",
};
};
