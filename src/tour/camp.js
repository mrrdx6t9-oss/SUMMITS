// In-frame cosmetic progress, persisted by the same-origin parent. No storage access in opaque iframe.
let expeditionRewards=normalizeRewards(__REWARDS__,[...completed]);
const treasureNames={Everest:"Icefall crystal",Kangchenjunga:"Alpine bloom photograph","Mont Blanc":"Glacier pennant",Kilimanjaro:"Wildlife field sketch",Denali:"Arctic supply badge",Fuji:"Volcanic echo stone",Aconcagua:"Wind compass",K2:"Karakoram rope badge","Ben Nevis":"Highland trail map",Kosciuszko:"Alpine nature collection"};
const outfitLabel={alpine:"Alpine beanie",ski:"Alpine goggles",safari:"Safari hat & binoculars",ranger:"Ranger hat & compass",japan:"Straw hiking hat",andes:"Andean knit cap",highland:"Highland wool cap",bush:"Australian bush hat"};
function chosenOutfit(regional){return expeditionRewards.outfit==="auto"?regional:expeditionRewards.outfit}
function chosenAccessory(){return expeditionRewards.accessory}
function rewardEmit(action){
 const old=JSON.stringify(expeditionRewards);expeditionRewards=rewardAction(expeditionRewards,action);
 if(old===JSON.stringify(expeditionRewards))return false;
 if(action.type!=="complete")window.parent.postMessage({type:"summits-reward",action},tourParentOrigin);
 updateCampSummary();window.expeditionGames?.refresh();return true;
}
function updateCampSummary(){
 const p=expeditionRewards;const xp=rewardXP(p),r=rewardRank(p);
 $("explorerRank").textContent=r.name+" · "+xp+" XP";$("passportCount").textContent=Object.keys(p.stamps).length+"/10 stamps";
}
const campUI=(()=>{
 const view=$("campView");let current="passport";
 function el(tag,text,className){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n}
 function button(label,action,active=false,disabled=false){const b=el("button",label,"camp-choice");b.disabled=disabled;b.setAttribute("aria-pressed",String(active));b.onclick=action;return b}
 function section(title){const n=el("section",undefined,"camp-section");n.append(el("h3",title));return n}
 function drawCamp(){
  const c=$("campCanvas"),g=c.getContext("2d");if(!g)return;const choice=expeditionRewards.camp;const palette=choice==="stars"?["#10243c","#465771","#b5af8f"]:choice==="alpine"?["#436482","#a7d3df","#d7e5df"]:["#173d3b","#799d89","#b7c49b"];
  const grad=g.createLinearGradient(0,0,0,300);grad.addColorStop(0,palette[0]);grad.addColorStop(1,palette[1]);g.fillStyle=grad;g.fillRect(0,0,640,300);
  gameCircle(g,530,65,30,"#efd59c");if(choice==="stars")for(let i=0;i<45;i++)gameCircle(g,i*97%640,i*43%139,1.5,"#f2dfbd");
  gameP(g,[[0,195],[125,73],[240,194],[347,45],[515,191],[591,110],[640,170],[640,300],[0,300]],palette[0]);
  gameP(g,[[294,105],[347,45],[403,108],[352,96],[337,106],[325,92]],"#e0e7df");
  gameP(g,[[0,230],[90,207],[240,226],[400,202],[640,225],[640,300],[0,300]],palette[2]);
  for(const x of [34,65,568,604]){gameRect(g,x-4,227,8,35,"#453e33",1);for(let i=0;i<3;i++)gameP(g,[[x-24+i*3,238-i*18],[x,194-i*17],[x+24-i*3,238-i*18]],"#294d43")}
  if(choice==="alpine"){gameRect(g,126,151,174,102,"#886d4e",3);gameP(g,[[106,170],[213,102],[320,170]],"#e5e8d7");gameRect(g,197,211,29,42,"#482e25",2);gameRect(g,145,182,32,25,"#abdcdf",2);gameRect(g,246,182,32,25,"#abdcdf",2)}
  else{gameP(g,[[103,252],[205,131],[304,252]],choice==="stars"?"#b8a7cf":"#d9a85f");gameP(g,[[153,252],[205,171],[246,252]],"#54483b");gameP(g,[[205,132],[304,252],[205,252]],"#8e7355")}
  gameRect(g,371,253,45,8,"#5b4030",3);gameP(g,[[379,253],[375,234],[392,215],[397,232],[408,223],[408,246],[400,254]],"#e6a64d");gameP(g,[[386,254],[389,237],[398,254]],"#fff0ac");
  expeditionPebble(g,486,239,1.1,chosenOutfit(REWARD_OUTFITS[peaks[selected].name]),chosenAccessory());
 }
 function render(){
  const p=expeditionRewards, xp=rewardXP(p),r=rewardRank(p),next=REWARD_RANKS.find(a=>a.xp>xp);
  $("campRank").textContent=r.name;$("campXP").textContent=xp+" XP";$("campProgress").max=next?.xp||1500;$("campProgress").value=xp;$("campNext").textContent=next?next.name+" at "+next.xp+" XP":"Highest rank unlocked";
  const root=$("campContent");root.replaceChildren();
  if(current==="passport"){
   const a=section("Expedition passport"), grid=el("div",undefined,"stamp-grid");
   for(const peak of peaks){const earned=Object.hasOwn(p.stamps,peak.name),card=el("article",undefined,"stamp "+(earned?"earned":"locked"));card.append(el("div",earned?"⛰":"◇","stamp-mark"),el("strong",peak.title),el("small",earned?(p.stamps[peak.name]?new Date(p.stamps[peak.name]).toLocaleDateString():"Previously completed"):"Complete guided expedition"));grid.append(card)}
   a.append(grid);root.append(a);const b=section("Milestones"),badges=el("div",undefined,"camp-choices");
   for(const rank of REWARD_RANKS)badges.append(el("span", (xp>=rank.xp?"✓ ":"◯ ")+rank.name+" · "+rank.xp+" XP","rank-badge "+(xp>=rank.xp?"earned":"")));b.append(badges,el("p","100 XP per first guided completion · 50 XP per first game win. Replays do not grant additional XP."));root.append(b);
  }else if(current==="wardrobe"){
   const a=section("Pebble’s wardrobe"),row=el("div",undefined,"camp-choices");row.append(button("Automatic regional gear",()=>{rewardEmit({type:"equip",value:"auto"});render()},p.outfit==="auto"));
   const unlocked=rewardOutfits(p);
   for(const [id,label] of Object.entries(outfitLabel))row.append(button(label+(unlocked.includes(id)?"":" · Locked"),()=>{rewardEmit({type:"equip",value:id});render()},p.outfit===id,!unlocked.includes(id)));
   a.append(el("p","Complete a journey or win its game to wear that regional outfit anywhere."),row);root.append(a);
   const b=section("Accessories"),choices=el("div",undefined,"camp-choices");
   for(const item of REWARD_ACCESSORIES)choices.append(button(item.name+(xp<item.xp?" · "+item.xp+" XP":""),()=>{rewardEmit({type:"accessory",value:item.id});render()},p.accessory===item.id,xp<item.xp));b.append(choices);root.append(b);
   const preview=el("canvas");preview.width=180;preview.height=170;preview.className="wardrobe-preview";root.append(preview);const g=preview.getContext("2d");if(g)expeditionPebble(g,90,89,1.5,chosenOutfit(REWARD_OUTFITS[peaks[selected].name]),chosenAccessory());
  }else{
   const a=section("Personal base camp"),row=el("div",undefined,"camp-choices");
   for(const item of REWARD_CAMPS)row.append(button(item.name+(xp<item.xp?" · "+item.xp+" XP":""),()=>{rewardEmit({type:"camp",value:item.id});render()},p.camp===item.id,xp<item.xp));a.append(row);root.append(a);
   const b=section("Field treasures"),treasures=el("div",undefined,"stamp-grid");
   for(const peak of peaks){const earned=Object.hasOwn(p.wins,peak.name),card=el("article",undefined,"stamp "+(earned?"earned":"locked"));card.append(el("div",earned?"✦":"◇","stamp-mark"),el("strong",treasureNames[peak.name]),el("small",earned?peak.title:"Win the mountain challenge"));treasures.append(card)}b.append(treasures);root.append(b);
   const gallery=section("Expedition postcards"),grid=el("div",undefined,"postcards");
   for(const peak of peaks.filter(q=>Object.hasOwn(p.stamps,q.name))){const card=el("article",undefined,"postcard"),img=el("img");img.src=photos[peak.name].data;img.alt=peak.title;img.loading="lazy";const link=el("a",photos[peak.name].author+" / photo source");link.href=photos[peak.name].url;link.target="_blank";link.rel="noopener noreferrer";card.append(img,el("strong",peak.title),link);grid.append(card)}gallery.append(grid);if(!Object.keys(p.stamps).length)gallery.append(el("p","Finish an expedition to unlock its illustrated postcard."));root.append(gallery);
  }
  $("campCanvas").hidden=current!=="camp";if(current==="camp")drawCamp();
  for(const name of ["passport","wardrobe","camp"]) $("tab-"+name).setAttribute("aria-pressed",String(current===name));
 }
 function open(tab){current=tab||"passport";view.hidden=false;document.body.style.overflow="hidden";render();$("closeCamp").focus()}
 function close(){view.hidden=true;document.body.style.overflow="";$("openCamp").focus()}
 $("openCamp").onclick=()=>open("camp");$("openPassport").onclick=()=>open("passport");$("openWardrobe").onclick=()=>open("wardrobe");$("closeCamp").onclick=close;
 for(const name of ["passport","wardrobe","camp"])$("tab-"+name).onclick=()=>{current=name;render()};
 document.addEventListener("keydown",e=>{if(!view.hidden&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close()}},true);
 updateCampSummary();return {open,close,render};
})();
window.expeditionWardrobe={outfit:chosenOutfit,accessory:chosenAccessory};
window.expeditionRewardsUI={complete:peak=>rewardEmit({type:"complete",peak}),win:peak=>rewardEmit({type:"win",peak})};
window.expeditionGames?.refresh();
