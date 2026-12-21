import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {TOUR_PEAKS,createTourDocument} from "../src/tour/core.js";
const src=fs.readFileSync(new URL("../src/tour/games.js",import.meta.url),"utf8");
let seed=42;const math=Object.create(Math);math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const context=vm.createContext({Math:math});
vm.runInContext(src.split("const expeditionGames=(()=>")[0]+"\n globalThis.g={expeditionCatalog,gameState,gameTick,gameJump,gameMove,gamePick,gameDraw,gameHit,gameMetrics,gameMaze};",context);
const {expeditionCatalog,gameState,gameTick,gameJump,gameMove,gamePick,gameDraw,gameHit,gameMetrics,gameMaze}=context.g;
assert.deepEqual(Object.keys(expeditionCatalog).sort(),[...TOUR_PEAKS].sort());
assert.equal(new Set(Object.values(expeditionCatalog).map(x=>x.mode)).size,10);
const grad={addColorStop(){}};const mock=new Proxy({createLinearGradient:()=>grad},{get:(obj,k)=>obj[k]??(()=>{})});
for(const [peak,cfg] of Object.entries(expeditionCatalog)){
 const s=gameState(cfg);gameDraw(mock,cfg,s);assert.equal(s.status,"playing");assert.equal(typeof gameMetrics(s),"string");
 switch(s.mode){
 case "jump": {
   gameJump(s);assert(s.vy<0);let lastJump=-10;
   for(let i=0;i<27*60&&s.status==="playing";i++){if(s.items.some(a=>!a.hit&&a.x>=s.x&&a.x-s.x<110)&&s.time-lastJump>.7&&s.y>=337){gameJump(s);lastJump=s.time}gameTick(s,1/60)}
   break;
 }
 case "collect":for(const a of [...s.items]){s.x=a.x;s.y=a.y;gameTick(s,.01)}break;
 case "ski":for(let i=0;i<28*60&&s.status==="playing";i++){const a=s.items.find(a=>!a.hit);if(a)s.x=a.x;gameTick(s,1/60)}break;
 case "spot":for(let i=0;i<6;i++)gameHit(s,84+s.target*164+70,200);break;
 case "catch":for(let i=0;i<40*60&&s.status==="playing";i++){const a=s.items.find(a=>!a.bad&&a.y>180);if(a)s.x=a.x;const bad=s.items.find(a=>a.bad&&Math.abs(a.y-s.y)<45&&Math.abs(a.x-s.x)<40);if(bad)s.x=s.x>400?s.x-85:s.x+85;gameTick(s,1/60)}break;
 case "sequence":for(let r=1;r<=4;r++){while(s.phase==="show")gameTick(s,.1);for(let i=0;i<r;i++)gamePick(s,s.sequence[i])}break;
 case "balance":for(let i=0;i<21*60&&s.status==="playing";i++){s.keys.clear();if(s.x>410)s.keys.add("left");if(s.x<390)s.keys.add("right");gameTick(s,1/60)}break;
 case "dodge":for(let i=0;i<25*60&&s.status==="playing";i++){for(const a of s.items)if(Math.abs(a.x-s.x)<50&&Math.abs(a.y-s.y)<70){s.x=s.x>400?s.x-110:s.x+110}gameTick(s,1/60)}break;
 case "maze":{
  const queue=[[1,1,[]]],visited=new Set(["1,1"]);let moves;
  while(queue.length){const [x,y,path]=queue.shift();if(gameMaze[y][x]==="G"){moves=path;break}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+","+ny;if(gameMaze[ny]?.[nx]&&gameMaze[ny][nx]!=="#"&&!visited.has(k)){visited.add(k);queue.push([nx,ny,[...path,[dx,dy]]])}}}
  assert(moves?.length>0);for(const m of moves)gameMove(s,...m);break;
 }
 case "memory":for(let symbol=0;symbol<6;symbol++){const ids=s.cards.map((v,i)=>v===symbol?i:-1).filter(i=>i>=0);gamePick(s,ids[0]);gamePick(s,ids[1])}break;
 }
 assert.equal(s.status,"won",peak+" must be completable.");gameDraw(mock,cfg,s);console.log(peak+" · "+cfg.title+" complete");
}
const wrong=gameState(expeditionCatalog.Kilimanjaro);for(let i=0;i<3;i++)gamePick(wrong,(wrong.target+1)%4);assert.equal(wrong.status,"lost");
const template=fs.readFileSync(new URL("../src/tour/atlas.html",import.meta.url),"utf8"),photos=JSON.parse(fs.readFileSync(new URL("../src/peakPhotos.json",import.meta.url),"utf8")),terrain=fs.readFileSync(new URL("../src/tour/terrain.js",import.meta.url),"utf8");
const [rewards,camp,weather]=["rewards.js","camp.js","weather.js"].map(n=>fs.readFileSync(new URL("../src/tour/"+n,import.meta.url),"utf8"));
const html=createTourDocument(template,photos,"https://preview.example",[],terrain,src,rewards,camp,weather);assert.doesNotMatch(html,/__(GAMES_CODE|TERRAIN_CODE|REWARDS_CODE|CAMP_CODE|WEATHER_CODE|REWARDS)__/);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
console.log("10 different mechanics, goal states, original Canvas rendering and generated document passed.");
