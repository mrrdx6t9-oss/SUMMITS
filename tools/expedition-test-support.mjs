// Deterministic fixtures only; production uses Gemini and Redis.
export function memoryExpedition(){
 const map=new Map();return {async read(id){return map.has(id)?structuredClone(map.get(id)):null},async save(id,v,s){if((map.get(id)?.version||0)!==v)return false;map.set(id,structuredClone(s));return true},async rate(){return true}};
}
export async function fixtureModel(kind,p){
 if(kind==="lesson")return {title:p.topic,explanation:"Plate boundaries shape the crust. Compare compression and extension.",objectives:["Explain compression","Compare boundaries","Predict deformation"],concepts:["Compression","Plate boundaries","Crust"],diagram:{title:"Formation sequence",steps:["Collision","Crust thickens","Mountain grows"]},exercise:"Draw a cross section.",recall:"Explain plate collision without notes."};
 if(kind==="questions")return p.metrics.map((metric,i)=>({metric,type:i===1?"reasoning":"multiple-choice",concept:metric==="retention"?"Compression":p.topic,prompt:"Question "+(i+1)+": "+metric,options:i===1?[]:["Correct","Incorrect","Unrelated","Unsure"],key:i===1?"":"Correct",rubric:"Explain the evidence."}));
 if(kind==="grade")return p.items.map(x=>({index:x.index,score:x.answer==="Evidence explains the concept."?100:25,feedback:"Compare your response with the rubric."}));
 return {heading:"Learning evidence",summary:"Assess current evidence, not activity alone.",insights:["Review retention"],nextSteps:["Practise tomorrow"]};
}
