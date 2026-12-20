const PREF_KEY="summits-pebble-preferences-v1", PROGRESS_KEY="summits-learning-v1";
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{}};
export const initialPrefs=()=>{const p=read(PREF_KEY,{});return {level:p.level==="detailed"?"detailed":"simple",voice:p.voice===true,research:p.research===true}};
export const storePrefs=p=>write(PREF_KEY,p);
export const initialProgress=()=>{
 const p=read(PROGRESS_KEY,{});
 return {visited:Array.isArray(p.visited)?[...new Set(p.visited.filter(x=>["Home","Formation","Biodiversity","About"].includes(x)))]:[],attempted:Number.isSafeInteger(p.attempted)&&p.attempted>=0?p.attempted:0,correct:Number.isSafeInteger(p.correct)&&p.correct>=0?Math.min(p.correct,p.attempted||0):0};
};
export const storeProgress=p=>write(PROGRESS_KEY,p);
export const practice=[
 {id:"everest",topic:"Home",question:"Which summit is the highest above mean sea level?",options:["Mount Fuji","Mount Everest","K2","Denali"],answer:1,explanation:"Mount Everest reaches 8,849 metres above mean sea level."},
 {id:"fold",topic:"Formation",question:"What forms fold mountains such as the Himalaya?",options:["Wind carving sand","Continental plates colliding","Ocean tides","Seasonal snow"],answer:1,explanation:"Continental collision compresses and thickens crust. Folding and thrust faulting help create mountain ranges."},
 {id:"volcanic",topic:"Formation",question:"Which summit is a volcanic mountain?",options:["Margherita Peak","Mount Everest","Ojos del Salado","Ben Nevis"],answer:2,explanation:"Ojos del Salado is the world's highest active volcano above sea level."},
 {id:"fault",topic:"Formation",question:"What raises a fault-block mountain?",options:["Uplift along faults","A river depositing mud","Snow melting","Ocean waves"],answer:0,explanation:"Movement along faults lifts and tilts blocks of crust."},
 {id:"habitat",topic:"Biodiversity",question:"What generally happens to air temperature as mountain altitude increases?",options:["It usually rises","It stays exactly constant","It usually decreases","It always reaches freezing"],answer:2,explanation:"Air generally cools with increasing altitude. This helps create distinct habitat zones."},
 {id:"cave",topic:"Biodiversity",question:"Which process can form limestone caves?",options:["Wind polishing granite","Water dissolving limestone","Lava freezing","Trees splitting sandstone"],answer:1,explanation:"Slightly acidic water slowly dissolves limestone, producing underground spaces."},
];
export function nextPractice(topic, previous) {
 const pool=practice.filter(q=>q.topic===topic);
 const list=pool.length?pool:practice;
 return list[(list.findIndex(q=>q.id===previous)+1)%list.length];
}
