import {randomUUID,createHash} from "node:crypto";
import {cookieToken,getMember,makeMemberRedis,memberNamespace} from "../server/members.js";
import {readSession,makeRedisStore,correctCode} from "../server/trials.js";
import {ownerMasterMember} from "../server/premium-catalog.js";
import {PebbleProviderError} from "../server/pebble-ai.js";
import {expeditionModel} from "../server/expedition-ai.js";
import {SEASONS,METRICS,TYPES,normalizeSettings,divisions,checkpoints,newState,cleanDay,conceptsFrom,validDate,addDays,today,iso,text,periodStats,awardFor,publicState,revise} from "../src/expedition/core.js";
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const digest=x=>createHash("sha256").update(x).digest("hex").slice(0,32);
const problem=(message,status=400)=>Object.assign(new Error(message),{status});
const casLua=`local raw=redis.call("GET",KEYS[1]);local v=0;if raw then v=cjson.decode(raw).version or 0 end;if v~=tonumber(ARGV[1]) then return 0 end;redis.call("SET",KEYS[1],ARGV[2],"EX",63072000);return 1`;
export function expeditionStore(env,redis=makeMemberRedis(env)){
 if(!redis)return null;const ns=memberNamespace(env)+"learning:";
 return {async read(id){const raw=await redis(["GET",ns+id]);return raw?JSON.parse(raw):null},async save(id,version,state){return Number(await redis(["EVAL",casLua,1,ns+id,String(version),JSON.stringify(state)]))===1},async rate(id){const n=await redis(["EVAL",'local n=redis.call("INCR",KEYS[1]);if n==1 then redis.call("EXPIRE",KEYS[1],60) end;return n',1,ns+"code:"+id]);return n<=4}}
}
export function createExpeditionHandler({env=process.env,store,trialStore,memberStore,model,clock=Date.now}={}){
 return async request=>{
  try{
   const db=store||expeditionStore(env),quota=trialStore||makeRedisStore(env);if(!db||!quota)throw problem("Expedition storage is unavailable.",503);
   const membership=cookieToken(request)?await getMember(request,env,memberStore):null;
   const active=membership?.active===true, guest=readSession(request);
   if(!active&&!guest)throw problem("Open SUMMITS to begin your trial.",401);
   if(active&&!membership.selectedProfile)throw problem("Choose a learning profile first.",409);
   const session=active?"member:"+membership.id:guest,id=active?"profile:"+membership.id+":"+membership.selectedProfile:"guest:"+guest;
   const now=clock(),date=iso(new Date(now)),memberUntil=active?(membership.expiresAt===0?"forever":String(membership.expiresAt)):"";
   const access=async(action)=>{const s=await quota({id:session,action,now:clock(),ip:(request.headers.get("x-vercel-forwarded-for")||"unknown").split(",")[0],grant:"",memberUntil});if(s.error||!s.active)throw problem(s.error||"Your access has expired.",s.status||403);return s};
   let usage=await access("status");
   const state=await db.read(id)||newState(date);
   const reply=()=>json({state:publicState(state),quota:usage.requestsRemaining,profile:active?membership.profiles?.[membership.selectedProfile]?.name:null,serverDate:date,...(ownerMasterMember(membership,env)?{developerPreviewAvailable:true}:{})});
   if(request.method==="GET")return reply();
   if(request.method!=="POST")throw problem("Method not allowed.",405);
   if(request.headers.get("origin")!==new URL(request.url).origin)throw problem("Invalid request origin.",403);
   if(!request.headers.get("content-type")?.startsWith("application/json"))throw problem("Expected JSON.",415);
   const raw=await request.text();if(raw.length>44000)throw problem("Request too large.",413);
   let b;try{b=JSON.parse(raw)}catch{throw problem("Invalid JSON.")}if(!b||typeof b.action!=="string")throw problem("Invalid action.");
   if(b.version!==state.version)throw problem("Your journey changed elsewhere. Refresh before saving.",409);
   const priorVersion=state.version, ds=divisions(state.settings),start=ds[0].start,end=ds.at(-1).end;
   const dayDate=b.date, validDay=validDate(dayDate)&&dayDate>=start&&dayDate<=end;
   const assertDay=()=>{if(!validDay||dayDate>date)throw problem("Choose an elapsed day in your expedition.")};
   const callAI=async(kind,payload)=>{usage=await access("chat");const r=await (model?model(kind,payload):expeditionModel(env,kind,payload));if(active){const m=await getMember(request,env,memberStore);if(!m?.active||m.selectedProfile!==membership.selectedProfile)throw problem("Membership or learning profile changed.",409)}else await access("status");return r};
   const action=b.action;
   const recent=Object.values(state.assessments).filter(a=>a.result).sort((a,b)=>b.result.submittedAt-a.result.submittedAt).slice(0,5);
   const recentScore=recent.length?recent.reduce((sum,a)=>sum+a.result.score,0)/recent.length:0;
   const difficulty=state.settings.difficulty==="Adaptive"?(recent.length>=5&&recentScore>=90?"Advanced":recent.length>=2&&recentScore>=80?"Intermediate":"Beginner"):state.settings.difficulty;
   if(action==="settings"){
    const next=normalizeSettings(b.settings,date);if(Object.keys(state.days).length||Object.keys(state.assessments).length||Object.keys(state.notes).length){next.start=state.settings.start;next.months=state.settings.months;next.subject=state.settings.subject}
    if(next.theme!=="seasonal"&&!state.themes[next.theme])throw problem("Claim this theme before applying it.",403);state.settings=next;
   }else if(action==="day"){
    assertDay();const d=cleanDay(b.value);state.days[dayDate]=d;
    for(const concept of conceptsFrom(d)){const k=digest(concept.toLowerCase());if(!state.revisions[k])state.revisions[k]={id:k,concept,learned:dayDate,due:addDays(dayDate,1),level:0,attempts:0,lastScore:null}}
   }else if(action==="lesson"){
    assertDay();const topic=text(b.topic,160);if(!topic)throw problem("Enter a topic for Pebble.");const key=dayDate+":"+digest(topic.toLowerCase());if(state.notes[key])return reply();
    const lesson=await callAI("lesson",{subject:state.settings.subject,topic,difficulty,previous:conceptsFrom(state.days[dayDate]||{topic:""})});state.notes[key]={...lesson,date:dayDate,topic,id:key};
   }else if(action==="assessment"){
    assertDay();let checkpoint=null,revision=null,metrics,count,topic=text(b.topic,160)||state.days[dayDate]?.topic||state.settings.subject;
    if(b.checkpoint){checkpoint=checkpoints(state.settings).find(c=>c.id===b.checkpoint);if(!checkpoint||checkpoint.date>date||dayDate<checkpoint.date)throw problem("This checkpoint is not open yet.",403);if(checkpoint.type==="annual"&&[0,1,2,3].some(i=>!awardFor(state,"season-"+i)))throw problem("Pass every seasonal gate before the final summit.",403);count=({week:4,month:8,season:12,annual:16})[checkpoint.type];metrics=Array.from({length:count},(_,i)=>["understanding","practical","retention","problem"][i%4]);topic=state.settings.subject}
    else if(b.revision){revision=state.revisions[b.revision];if(!revision||revision.due>date)throw problem("This revision is not due yet.",403);metrics=["retention"];count=1;topic=revision.concept}
    else{metrics=["understanding","practical","retention","problem"];count=4}
    const existing=Object.values(state.assessments).find(a=>!a.result&&a.checkpoint===(checkpoint?.id||null)&&a.revision===(revision?.id||null)&&a.date===dayDate&&a.topic===topic);
    if(existing)return reply();
    if(Object.keys(state.assessments).length>=900)throw problem("Assessment archive is full.",409);
    const prior=Object.values(state.assessments).filter(a=>a.result).flatMap(a=>a.result.items).filter(x=>x.score<70).slice(-12).map(x=>({concept:x.concept,score:x.score}));
    const learned=Object.entries(state.days).filter(([d])=>d<=dayDate).sort(([a],[b])=>a.localeCompare(b)).flatMap(([,d])=>conceptsFrom(d));const unique=[...new Set(learned)];const cumulative=checkpoint?unique.length>70?Array.from({length:70},(_,i)=>unique[Math.round(i*(unique.length-1)/69)]):unique:unique.slice(-70);
    const questions=await callAI("questions",{subject:state.settings.subject,topic,count,metrics,difficulty,checkpoint:checkpoint?.name||"Daily practice",questionFormats:TYPES,weaknesses:prior,learned:cumulative});
    const a={id:randomUUID(),date:dayDate,topic,checkpoint:checkpoint?.id||null,revision:revision?.id||null,questions,threshold:state.settings.threshold};state.assessments[a.id]=a;
   }else if(action==="submit"){
    const a=state.assessments[b.id];if(!a)throw problem("Assessment not found.",404);if(a.result)return reply();
    if(!Array.isArray(b.answers)||b.answers.length!==a.questions.length||b.answers.some(x=>typeof x!=="string"||x.length>2000||!x.trim()))throw problem("Attempt every question before submitting.");
    const answers=b.answers.map(x=>x.trim());const open=a.questions.flatMap((q,i)=>q.type==="multiple-choice"?[]:[{index:i,prompt:q.prompt,rubric:q.rubric,answer:answers[i]}]);
    const graded=open.length?await callAI("grade",{subject:state.settings.subject,items:open}):[];
    const items=a.questions.map((q,i)=>{const g=q.type==="multiple-choice"?{score:answers[i]===q.key?100:0,feedback:answers[i]===q.key?"Correct. "+q.rubric:"Correct answer: "+q.key+". "+q.rubric}:graded.find(x=>x.index===i);return {concept:q.concept,metric:q.metric,score:g.score,feedback:g.feedback}});
    const score=Math.round(a.revision?items[0].score:METRICS.slice(0,4).reduce((n,[key,,w])=>{const rows=items.filter(x=>x.metric===key);return n+(rows.length?rows.reduce((sum,x)=>sum+x.score,0)/rows.length*w:0)},0)/90),coverage=new Set(items.map(x=>x.metric)).size;
    a.result={score,passed:a.checkpoint?coverage===4&&score>=a.threshold&&items.every(x=>x.score>=Math.max(40,a.threshold-30)):score>=a.threshold,items,answers,submittedAt:now};
    if(a.revision&&state.revisions[a.revision])state.revisions[a.revision]=revise(state.revisions[a.revision],score,date,state.settings.revision);
   }else if(action==="report"){
    assertDay();const period=b.period==="month"?"month":"week",d=ds.find(x=>dayDate>=x.start&&dayDate<=x.end);const from=period==="month"?d.start:addDays(dayDate,-6),to=period==="month"?d.end:dayDate,key=period+":"+from+":"+to;
    if(state.reports[key])return reply();const previousEnd=addDays(from,-1),previousStart=addDays(previousEnd,period==="month"?-29:-6);
    const rows=Object.values(state.assessments).filter(a=>a.result&&a.date>=from&&a.date<=to).flatMap(a=>a.result.items),byTopic={};for(const row of rows)(byTopic[row.concept]??=[]).push(row.score);
    const topicScores=Object.entries(byTopic).map(([concept,scores])=>({concept,score:Math.round(scores.reduce((n,x)=>n+x,0)/scores.length),samples:scores.length})).sort((a,b)=>a.score-b.score);
    state.reports[key]={...(await callAI("report",{subject:state.settings.subject,period,current:periodStats(state,from,to,date),prior:periodStats(state,previousStart,previousEnd,date),strongest:topicScores.slice(-8).reverse(),weakest:topicScores.slice(0,8),weak:Object.values(state.revisions).filter(r=>r.lastScore!==null&&r.lastScore<70).map(r=>r.concept).slice(0,20),dueRevisions:Object.values(state.revisions).filter(r=>r.due<=date).length,difficulty})),period,from,to,id:key};
   }else if(action==="theme"){
    const index=Number(b.index);if(!Number.isInteger(index)||index<0||index>3)throw problem("Invalid reward.");const key="reward-"+index;if(state.themes[key])return reply();
    if(b.method==="earned"){if(!awardFor(state,"season-"+index))throw problem("Reach and pass the seasonal gate first.",403)}
    else if(b.method==="owner-master"){if(!ownerMasterMember(membership,env))throw problem("Owner master access required.",403)}
    else if(b.method==="code"){if(!await db.rate(id))throw problem("Too many attempts. Try again in a minute.",429);let codes;try{codes=JSON.parse(env.LEARNING_THEME_CODES||"{}")}catch{codes={}}if(!correctCode(b.code,codes?.[key]))throw problem("Reward code is invalid or not configured.",403)}
    else throw problem("Early purchase is not available in this preview.",403);
    state.themes[key]={method:b.method,claimedAt:now};state.settings.theme=key;
   }else throw problem("Unknown expedition action.");
   state.version=priorVersion+1;
   if(JSON.stringify(state).length>5000000)throw problem("Journey archive is full. Contact support.",409);
   if(!await db.save(id,priorVersion,state))throw problem("Your journey changed elsewhere. Refresh before saving.",409);
   return reply();
  }catch(e){if(e instanceof PebbleProviderError)return json({error:e.message},e.status);return json({error:e.status?e.message:"Expedition service unavailable. Please try again."},e.status||503)}
 };
}
export default {fetch:createExpeditionHandler()};
