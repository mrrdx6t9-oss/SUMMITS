// Shared calendar/scoring logic. Dates are ISO calendar dates, not local DST instants.
export const SEASONS=[
 {name:"Summer",theme:"Foundation & exploration",gate:"Foundation Gate",color:"#9ed185",image:"summer",reward:"Sakura Valley",price:2,rewardColor:"#f7b6cb"},
 {name:"Autumn",theme:"Understanding & connection",gate:"Concept Connection Gate",color:"#edb16a",image:"autumn",reward:"Festival of Lights",price:2.5,rewardColor:"#ffbd73"},
 {name:"Winter",theme:"Advanced learning & challenges",gate:"Problem-Solving Gate",color:"#9ccff4",image:"winter",reward:"Aurora Kingdom",price:3,rewardColor:"#73e1d0"},
 {name:"Spring",theme:"Mastery & achievement",gate:"Final Mastery Gate",color:"#f2b7d0",image:"spring",reward:"Celestial Summit",price:3.5,rewardColor:"#d9c5ff"},
];
export const METRICS=[["understanding","Understanding",30],["practical","Practical application",25],["retention","Retention",20],["problem","Problem-solving",15],["consistency","Consistency",10]];
export const TYPES=["multiple-choice","short-answer","reasoning","application","scenario","explain","assignment"];
export const ACTIVITIES=["Learn","Practice","Recall"];
export const INTERVALS=[1,3,7,14,30,60];
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export const text=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
export const iso=d=>d.toISOString().slice(0,10);
export function today(){const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,"0"),String(t.getDate()).padStart(2,"0")].join("-")}
export function validDate(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&iso(new Date(s))===s&&s>="1900-01-01"&&s<="2199-12-31"}
export function addDays(d,n){const t=new Date(d+"T00:00:00Z");t.setUTCDate(t.getUTCDate()+n);return iso(t)}
export function formatDate(d,opts={month:"short",day:"numeric"}){return new Intl.DateTimeFormat("en",{...opts,timeZone:"UTC"}).format(new Date(d+"T00:00:00Z"))}
export function defaultSettings(date=today()){return {learnerName:"",start:date.slice(0,7)+"-01",months:12,subject:"Mountain science",target:30,hours:"18:00",difficulty:"Adaptive",frequency:"Daily",revision:"Balanced",threshold:70,theme:"seasonal"}}
export function normalizeSettings(value,date=today()){
 const d=defaultSettings(date),v=value||{};
 return {learnerName:text(v.learnerName,80),start:validDate(v.start)?v.start:d.start,months:[4,8,12].includes(Number(v.months))?Number(v.months):12,subject:text(v.subject,100)||d.subject,target:clamp(Math.round(Number(v.target)||30),5,480),hours:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v.hours)?v.hours:d.hours,difficulty:["Adaptive","Beginner","Intermediate","Advanced"].includes(v.difficulty)?v.difficulty:d.difficulty,frequency:["Daily","Three times a week","Weekly"].includes(v.frequency)?v.frequency:d.frequency,revision:["Gentle","Balanced","Intensive"].includes(v.revision)?v.revision:d.revision,threshold:clamp(Math.round(Number(v.threshold)||70),50,95),theme:["seasonal",...SEASONS.map((_,i)=>"reward-"+i)].includes(v.theme)?v.theme:"seasonal"};
}
export function divisions(settings){
 const {start,months}=normalizeSettings(settings),first=new Date(start+"T00:00:00Z"),list=[];
 for(let i=0;i<months;i++){const d=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+i,1)),e=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0));
 list.push({index:i,season:Math.floor(i/(months/4)),number:i+1,start:i===0?start:iso(d),calendarStart:iso(d),end:iso(e),days:e.getUTCDate(),name:new Intl.DateTimeFormat("en",{month:"long",year:"numeric",timeZone:"UTC"}).format(d)})}
 return list;
}
export function checkpoints(settings){
 const ds=divisions(settings),out=[];let date=ds[0].start,n=0;
 while(date<=ds.at(-1).end){if(new Date(date+"T00:00:00Z").getUTCDay()===0)out.push({id:"week-"+(++n),type:"week",name:"Sunday challenge "+n,date,season:ds.find(x=>date>=x.start&&date<=x.end)?.season||0});date=addDays(date,1)}
 for(const d of ds)out.push({id:"month-"+d.number,type:"month",name:"Division "+d.number,date:d.end,season:d.season});
 for(let s=0;s<4;s++)out.push({id:"season-"+s,type:"season",name:SEASONS[s].gate,date:ds.filter(d=>d.season===s).at(-1).end,season:s});
 out.push({id:"annual",type:"annual",name:"Summit Master",date:ds.at(-1).end,season:3});
 return out.sort((a,b)=>a.date.localeCompare(b.date)||["week","month","season","annual"].indexOf(a.type)-["week","month","season","annual"].indexOf(b.type));
}
export const blankDay=()=>({topic:"",objectives:"",concepts:"",notes:"",exercises:"",minutes:0,confidence:3,completed:[]});
export function cleanDay(v){v=v||{};return {topic:text(v.topic,160),objectives:text(v.objectives,1200),concepts:text(v.concepts,1200),notes:text(v.notes,5000),exercises:text(v.exercises,1800),minutes:clamp(Math.round(Number(v.minutes)||0),0,1440),confidence:clamp(Math.round(Number(v.confidence)||3),1,5),completed:ACTIVITIES.filter(a=>Array.isArray(v.completed)&&v.completed.includes(a))}}
export const newState=(date=today())=>({version:0,settings:defaultSettings(date),days:{},assessments:{},revisions:{},notes:{},themes:{},reports:{}});
export const activeDay=d=>!!(d&&(d.minutes>0||d.completed?.length>0));
export function periodStats(state,start,end,asOf=today()){
 const endDate=end<asOf?end:asOf;
 const days=Object.entries(state.days||{}).filter(([d])=>d>=start&&d<=endDate);
 const scores=Object.values(state.assessments||{}).filter(a=>a.result&&a.date>=start&&a.date<=endDate);
 const accum={};for(const a of scores)for(const row of a.result.items||[]){if(!METRICS.slice(0,4).some(m=>m[0]===row.metric))continue;(accum[row.metric]??=[]).push(row.score)}
 const elapsed=Math.max(0,Math.round((Date.parse(endDate)-Date.parse(start))/86400000)+1);
 const byMetric={};for(const [key] of METRICS.slice(0,4))byMetric[key]=accum[key]?.length?Math.round(accum[key].reduce((a,b)=>a+b,0)/accum[key].length):null;
 byMetric.consistency=elapsed?Math.min(100,Math.round(days.filter(([,d])=>activeDay(d)).length/elapsed*100)):0;
 const evidence=METRICS.slice(0,4).filter(([key])=>byMetric[key]!==null).length;
 return {score:evidence?Math.round(METRICS.reduce((n,[k,,w])=>n+(byMetric[k]??0)*w/100,0)):null,evidence,metrics:byMetric,days:days.filter(([,d])=>activeDay(d)).length,minutes:days.reduce((n,[,d])=>n+d.minutes,0),activities:days.reduce((n,[,d])=>n+d.completed.length,0),attempts:scores.length,accuracy:scores.length?Math.round(scores.reduce((n,a)=>n+a.result.score,0)/scores.length):null};
}
export function streak(state,date=today()){let n=0,d=date;if(!activeDay(state.days[d]))d=addDays(d,-1);while(activeDay(state.days[d])){n++;d=addDays(d,-1)}return n}
export const grade=s=>s>=95?"platinum":s>=85?"gold":s>=75?"silver":"bronze";
export function awardFor(state,checkpoint){const a=Object.values(state.assessments||{}).filter(a=>a.checkpoint===checkpoint&&a.result?.passed).sort((a,b)=>b.result.score-a.result.score)[0];return a?{grade:grade(a.result.score),score:a.result.score}:null}
export const earnedBadges=state=>checkpoints(state.settings).flatMap(c=>{const a=awardFor(state,c.id);return a?[{...c,...a}]:[]});
export const xpFor=state=>{const byKey={};for(const a of Object.values(state.assessments||{})){if(!a.result)continue;const k=a.checkpoint||a.revision||a.date;const score=Math.round(a.result.score*(a.checkpoint?2:1));byKey[k]=Math.max(byKey[k]||0,score)}return Object.values(byKey).reduce((a,b)=>a+b,0)};
export function revise(revision,score,date,intensity="Balanced"){
 const level=score<60?0:score>=85?Math.min(INTERVALS.length-1,(revision.level||0)+1):(revision.level||0);
 const interval=Math.max(1,Math.round(INTERVALS[level]*(intensity==="Intensive"?.75:intensity==="Gentle"?1.25:1)));
 return {...revision,level,lastScore:score,attempts:(revision.attempts||0)+1,due:addDays(date,interval),lastReviewed:date};
}
export function conceptsFrom(day){return [...new Set((day.concepts||day.topic).split(/[\n,;]+/).map(v=>v.trim()).filter(Boolean))].slice(0,12)}
export function publicState(state){return {...state,assessments:Object.fromEntries(Object.entries(state.assessments).map(([k,a])=>[k,{...a,questions:a.questions.map(({key,rubric,...q})=>a.result?{...q,key,rubric}:q)}]))}}
