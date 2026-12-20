// Local test fixture ONLY. Production always uses the durable Redis store.
import { TRIAL_MS, EXTENSION_MS } from "../server/trials.js";
import { PebbleProviderError } from "../server/pebble-ai.js";
export function memoryStore() {
  const sessions=new Map(), days=new Map(), researchDays=new Map(), creates=new Map();
  return async ({id,action,now,ip,codeOk})=>{
    let s=sessions.get(id);
    const fail=(error,status,expired=false)=>({error,status,expired});
    if(!s){
      if(action!=="status")return fail("Open SUMMITS to start your trial.",401);
      const key=ip+":"+Math.floor(now/3600000);
      const count=(creates.get(key)||0)+1;creates.set(key,count);
      if(count>20)return fail("Too many new sessions. Try again later.",429);
      s={expiresAt:now+TRIAL_MS,extended:false,requests:0,attempts:0,attemptWindow:now};
      sessions.set(id,s);
    }
    if(action==="unlock"){
      if(now<s.expiresAt)return fail("Your access is still active.",409);
      if(s.extended)return fail("Your extension has already been used.",403);
      if(now-s.attemptWindow>=60000){s.attemptWindow=now;s.attempts=0}
      if(s.attempts>=4)return fail("Try again in one minute.",429);
      s.attempts++;
      if(!codeOk)return fail("Incorrect access code.",403);
      s.extended=true;s.expiresAt=now+EXTENSION_MS;
    }else if(action==="chat"||action==="quiz"||action==="research"){
      if(now>=s.expiresAt)return fail("Your access has expired.",403,true);
      if(s.requests>=12)return fail("Your AI request limit has been reached.",429);
      const day=Math.floor(now/86400000),total=days.get(day)||0;
      if(total>=60)return fail("Today's AI capacity has been reached. Try tomorrow.",429);
      if(action==="research"){const count=researchDays.get(day)||0;if(count>=10)return fail("Today’s web research limit has been reached. Turn off Research web to continue chatting.",429);researchDays.set(day,count+1);}
      days.set(day,total+1);s.requests++;
    }
    return {expiresAt:s.expiresAt,serverNow:now,active:now<s.expiresAt,extended:s.extended,requestsRemaining:12-s.requests};
  };
}
export const TEST_CODE="TEST-EXTENSION";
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
