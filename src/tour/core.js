// Local journal is a convenience, not a membership grant or certification.
export const TOUR_PEAKS=Object.freeze(["Everest","Kangchenjunga","Mont Blanc","Kilimanjaro","Denali","Fuji","Aconcagua","K2","Ben Nevis","Kosciuszko"]);
export const terrainSlug=name=>TOUR_PEAKS.includes(name)?name.toLowerCase().replaceAll(" ","-"):null;
const validPeak=name=>typeof name==="string"&&TOUR_PEAKS.includes(name);
export const normalizeJournal=value=>Array.isArray(value)?[...new Set(value.filter(validPeak))]:[];
export function tourJournalKey(memberId,profileId){
  return "summits:tour:v1:"+encodeURIComponent(String(memberId||"unknown"))+":"+encodeURIComponent(String(profileId||"default"));
}
export function readJournal(storage,key){
  try{return normalizeJournal(JSON.parse(storage.getItem(key)||"[]"))}catch{return []}
}
export function recordPeak(storage,key,name){
  const prior=readJournal(storage,key);
  if(!validPeak(name)||prior.includes(name))return prior;
  const next=[...prior,name];
  try{storage.setItem(key,JSON.stringify(next))}catch{}
  return next;
}
export function validTourMessage(event,source){
  if(!source||event.source!==source||event.origin!=="null")return null;
  const d=event.data;
  if(!d||typeof d!=="object")return null;
  if(d.type==="summits-tour-close")return {type:"close"};
  if(d.type==="summits-tour-complete"&&validPeak(d.peak))return {type:"complete",peak:d.peak};
  if(d.type==="summits-terrain-request"&&validPeak(d.peak)&&Number.isSafeInteger(d.request)&&d.request>0)return {type:"terrain",peak:d.peak,request:d.request};
  if(d.type==="summits-reward"&&d.action&&typeof d.action==="object"){
    const a=d.action;
    if(a.type==="win"&&validPeak(a.peak))return {type:"reward",action:{type:"win",peak:a.peak}};
    const values={equip:["auto","alpine","ski","safari","ranger","japan","andes","highland","bush"],accessory:["none","pin","pack","lantern"],camp:["forest","alpine","stars"]};
    if(Object.hasOwn(values,a.type)&&values[a.type].includes(a.value))return {type:"reward",action:{type:a.type,value:a.value}};
  }
  return null;
}
const safeJSON=value=>JSON.stringify(value).replaceAll("<","\\u003c");
export function createTourDocument(template,photos,origin,journal,terrainCode="const terrainViewer={open(){},close(){}};",gamesCode="",rewardsCode="",campCode="",weatherCode="",rewards=null){
  const url=new URL(origin);
  if(!["https:","http:"].includes(url.protocol)||url.origin!==origin)throw Error("Invalid tour origin.");
  const selected=Object.fromEntries(TOUR_PEAKS.map(name=>{
    const item=photos[name];if(!item||!/^\.\/peaks\/[0-9]+\.webp$/.test(item.src))throw Error("Missing tour photo.");
    // Credits are checked-in, trusted project metadata; no visitor-supplied HTML.
    return [name,{...item,data:new URL(item.src,origin+"/").href}];
  }));
  return template.replace("__IMAGE_ORIGIN__",origin).replace("__PHOTOS__",()=>safeJSON(selected)).replace("__JOURNAL__",()=>safeJSON(normalizeJournal(journal))).replace("__EMBEDDED_TERRAIN__","null").replace("__GAMES_CODE__",()=>gamesCode).replace("__TERRAIN_CODE__",()=>terrainCode).replace("__REWARDS_CODE__",()=>rewardsCode.replace(/^export /gm,"")).replace("__CAMP_CODE__",()=>campCode).replace("__WEATHER_CODE__",()=>weatherCode).replace("__REWARDS__",()=>safeJSON(rewards)).replaceAll("__PARENT_ORIGIN__",()=>safeJSON(origin));
}
