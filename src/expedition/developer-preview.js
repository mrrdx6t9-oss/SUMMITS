// A wholly fictional completed journey, rendered locally for the approved owner.
// Never send this state to a learning API or use it as evidence of achievement.
import {newState,checkpoints,addDays,blankDay,ACTIVITIES,SEASONS,METRICS} from "./core.js";

export function completedPreview(serverDate) {
  const year=Number(serverDate.slice(0,4))-1;
  const start=year+"-01-01",end=year+"-12-31";
  const state=newState(start);
  state.settings={...state.settings,learnerName:"Sample Learner",subject:"Mountain science",start,months:12};
  const topics=["Plate tectonics","Mountain ecosystems","Glacial landforms","High-altitude adaptation"];
  for(let day=start;day<=end;day=addDays(day,1)){
    const topic=topics[Math.floor((Number(day.slice(5,7))-1)/3)];
    state.days[day]={...blankDay(),topic,objectives:"Sample study objective: explain "+topic.toLowerCase()+".",concepts:topic,notes:"Fictional completed-developer-preview record.",exercises:"Sample comparison and explanation.",minutes:30,confidence:5,completed:[...ACTIVITIES]};
  }
  for(const c of checkpoints(state.settings)){
    const topic=topics[c.season],metrics=METRICS.slice(0,4);
    const questions=metrics.map(([metric,label])=>({metric,type:"short-answer",concept:topic,prompt:"Sample question: "+label.toLowerCase()+" of "+topic.toLowerCase()+".",rubric:"Fictional rubric",options:[]}));
    const items=questions.map(q=>({concept:q.concept,metric:q.metric,score:100,feedback:"Sample evaluation only."}));
    state.assessments[c.id]={id:c.id,checkpoint:c.id,revision:null,date:c.date,topic:c.name,questions,threshold:70,result:{score:100,passed:true,items,answers:questions.map(()=>"Fictional example answer."),submittedAt:Date.parse(c.date+"T12:00:00Z")}};
  }
  SEASONS.forEach((s,i)=>{state.themes["reward-"+i]={method:"sample",claimedAt:Date.parse(end+"T12:00:00Z")};});
  topics.forEach((topic,i)=>{
    const id="sample-"+i,date=year+"-"+String(3*i+1).padStart(2,"0")+"-01";
    state.notes[id]={id,date,topic,title:"Sample lesson · "+topic,explanation:"Illustrative notebook entry for the completed developer preview. No learning record is awarded.",objectives:["Explain the core idea","Compare examples","Review evidence"],concepts:[topic],diagram:{title:"Sample concept map",steps:["Observe","Explain","Apply"]},exercise:"Compare two examples.",recall:"Summarize the concept."};
    state.revisions[id]={id,concept:topic,learned:date,due:addDays(end,30),level:5,attempts:6,lastScore:100};
  });
  state.reports.sample={id:"sample",period:"month",from:year+"-12-01",to:end,heading:"Sample learning report",summary:"Fictional completed journey for interface review.",insights:["All sample milestones are complete."],nextSteps:["Exit preview to continue your actual journey."]};
  return {state,serverDate:end};
}
