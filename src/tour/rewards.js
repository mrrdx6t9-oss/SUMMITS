// Cosmetic, browser-local rewards. Never used for membership, payments, or authorization.
export const REWARD_PEAKS=Object.freeze(["Everest","Kangchenjunga","Mont Blanc","Kilimanjaro","Denali","Fuji","Aconcagua","K2","Ben Nevis","Kosciuszko"]);
export const REWARD_OUTFITS=Object.freeze({Everest:"alpine",Kangchenjunga:"alpine","Mont Blanc":"ski",Kilimanjaro:"safari",Denali:"ranger",Fuji:"japan",Aconcagua:"andes",K2:"alpine","Ben Nevis":"highland",Kosciuszko:"bush"});
export const REWARD_RANKS=Object.freeze([{name:"Wanderer",xp:0},{name:"Trekker",xp:150},{name:"Mountaineer",xp:400},{name:"Alpinist",xp:750},{name:"Summit Legend",xp:1200}]);
export const REWARD_CAMPS=Object.freeze([{id:"forest",name:"Forest refuge",xp:0},{id:"alpine",name:"Alpine lodge",xp:300},{id:"stars",name:"Starlight camp",xp:750}]);
export const REWARD_ACCESSORIES=Object.freeze([{id:"none",name:"None",xp:0},{id:"pin",name:"Explorer pin",xp:150},{id:"pack",name:"Expedition backpack",xp:400},{id:"lantern",name:"Summit lantern",xp:750}]);
export function rewardXP(p){return Object.keys(p.stamps).length*100+Object.keys(p.wins).length*50}
export function rewardRank(p){const xp=rewardXP(p);return REWARD_RANKS.filter(r=>r.xp<=xp).at(-1)}
export function rewardOutfits(p){return [...new Set([...Object.keys(p.stamps),...Object.keys(p.wins)].map(n=>REWARD_OUTFITS[n]).filter(Boolean))]}
function rewardDate(v){return typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))?v:null}
export function normalizeRewards(value,legacy=[]){
 const v=value&&typeof value==="object"?value:{},stamps={},wins={};legacy=Array.isArray(legacy)?legacy:[];
 for(const n of REWARD_PEAKS){if(Object.hasOwn(v.stamps||{},n)||legacy.includes(n))stamps[n]=rewardDate(v.stamps?.[n]);if(Object.hasOwn(v.wins||{},n))wins[n]=rewardDate(v.wins?.[n]);}
 const p={version:1,stamps,wins,outfit:"auto",accessory:"none",camp:"forest"},xp=rewardXP(p);
 if(rewardOutfits(p).includes(v.outfit))p.outfit=v.outfit;
 if(REWARD_ACCESSORIES.some(x=>x.id===v.accessory&&x.xp<=xp))p.accessory=v.accessory;
 if(REWARD_CAMPS.some(x=>x.id===v.camp&&x.xp<=xp))p.camp=v.camp;
 return p;
}
export function rewardAction(prior,action,now=new Date().toISOString()){
 const p=normalizeRewards(prior),t=action?.type;
 if((t==="complete"||t==="win")&&REWARD_PEAKS.includes(action.peak)){
   const book=t==="complete"?p.stamps:p.wins;
   if(!Object.hasOwn(book,action.peak))book[action.peak]=rewardDate(now);
 }else if(t==="equip"&&(action.value==="auto"||rewardOutfits(p).includes(action.value)))p.outfit=action.value;
 else if(t==="accessory"&&REWARD_ACCESSORIES.some(x=>x.id===action.value&&x.xp<=rewardXP(p)))p.accessory=action.value;
 else if(t==="camp"&&REWARD_CAMPS.some(x=>x.id===action.value&&x.xp<=rewardXP(p)))p.camp=action.value;
 return normalizeRewards(p);
}
export function readRewards(storage,key,legacy=[]){try{return normalizeRewards(JSON.parse(storage.getItem(key+":rewards")||"null"),legacy)}catch{return normalizeRewards(null,legacy)}}
export function saveReward(storage,key,legacy,action){const p=rewardAction(readRewards(storage,key,legacy),action);try{storage.setItem(key+":rewards",JSON.stringify(p))}catch{}return p}
