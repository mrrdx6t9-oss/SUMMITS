// Original expedition minigames. All artwork and mechanics are drawn locally with Canvas 2D.
const expeditionCatalog={
 Everest:{title:"Icefall leap",mode:"jump",outfit:"alpine",subtitle:"Leap over ice blocks and cross the glacier.",help:"Jump with Space, ↑ or the Jump button. Reach the far side.",colors:["#092638","#a9deec","#e4f6f6"]},
 Kangchenjunga:{title:"Five treasures",mode:"collect",outfit:"alpine",subtitle:"Photograph eight alpine blooms without touching the rocks.",help:"Move with arrows, WASD or the directional pad. Approach each bloom to photograph it.",colors:["#1c3138","#bda7df","#e6bbde"]},
 "Mont Blanc":{title:"Glacier slalom",mode:"ski",outfit:"ski",subtitle:"Carve through the eight marked snow gates.",help:"Steer left and right. Pass between each pair of pennants as it reaches you.",colors:["#17334d","#bddcec","#e2f4fc"]},
 Kilimanjaro:{title:"Safari lens",mode:"spot",outfit:"safari",subtitle:"Identify wildlife silhouettes through Pebble's binoculars.",help:"Tap the animal matching the prompt, or press 1, 2, 3 or 4. Find six before time runs out.",colors:["#6e4b2e","#edba72","#f8d69b"]},
 Denali:{title:"Arctic supply drop",mode:"catch",outfit:"ranger",subtitle:"Catch expedition supplies drifting down through the snow.",help:"Move left and right to catch eight crates. Avoid falling ice.",colors:["#123047","#8fb9d6","#d8edf4"]},
 Fuji:{title:"Crater echoes",mode:"sequence",outfit:"japan",subtitle:"Repeat the sequence of glowing volcanic stones.",help:"Watch the four stones light up. Tap them in order or press 1–4. Complete four rounds.",colors:["#3b233d","#e8a6bb","#f4d5d6"]},
 Aconcagua:{title:"Windwalker",mode:"balance",outfit:"andes",subtitle:"Keep Pebble centered against shifting Andean winds.",help:"Hold left or right to counter the wind. Balance for 20 seconds.",colors:["#46342d","#d5a068","#f2c890"]},
 K2:{title:"Karakoram ascent",mode:"dodge",outfit:"alpine",subtitle:"Climb the high ridge and evade descending rocks.",help:"Steer left and right. Survive the rising route for 24 seconds.",colors:["#1d2c46","#9eb3d8","#f3edf3"]},
 "Ben Nevis":{title:"Highland trail",mode:"maze",outfit:"highland",subtitle:"Find the route through the misty Highland paths.",help:"Use arrows, WASD or the pad to reach the golden flag. Walls block movement.",colors:["#293d39","#97baae","#d9e7bb"]},
 Kosciuszko:{title:"Snowy Mountain pairs",mode:"memory",outfit:"bush",subtitle:"Match six pairs of alpine nature illustrations.",help:"Tap two cards to reveal a pair. Find all six within 30 turns.",colors:["#30443d","#a7c6aa","#e5dfad"]}
};
const gameClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const gameRand=(a,b)=>a+Math.random()*(b-a);
const gameShuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const gameMaze=[
"###########","#S..#.....#","###.#.###.#","#...#.#...#","#.###.#.###","#.....#...#","#.#######.#","#.........G","###########"
];
const GAMES_W=800,GAMES_H=440;
function gameState(config){
 const s={mode:config.mode,time:0,score:0,lives:3,status:"playing",x:400,y:330,vx:0,vy:0,items:[],spawn:.1,flash:0,round:0,keys:new Set()};
 if(s.mode==="jump"){s.x=135;s.y=337;s.spawn=1.35}
 if(s.mode==="collect"){s.x=400;s.y=222;s.rocks=[[240,166],[560,166],[310,316],[490,316]];s.items=[[110,110],[400,95],[690,110],[140,270],[660,270],[120,378],[400,390],[690,378]].map(([x,y])=>({x,y}));}
 if(s.mode==="ski"){s.x=400;s.y=345;s.spawn=.8;s.count=0}
 if(s.mode==="spot"){s.answers=["elephant","giraffe","zebra","bird"];s.target=gameRand(0,4)|0;s.limit=45}
 if(s.mode==="sequence"){s.sequence=[0,1,2,3].map(()=>gameRand(0,4)|0);s.round=1;s.phase="show";s.phaseTime=0;s.input=0;}
 if(s.mode==="balance"){s.x=400;s.wind=0}
 if(s.mode==="dodge"){s.x=400;s.y=337;s.spawn=.7}
 if(s.mode==="maze"){s.col=1;s.row=1;s.moves=0}
 if(s.mode==="memory"){s.cards=gameShuffle([0,1,2,3,4,5,0,1,2,3,4,5]);s.revealed=[];s.matched=new Set();s.turns=0;s.revealTime=0}
 return s;
}
function gameMove(s,dx,dy){
 if(s.mode!=="maze"||s.status!=="playing")return;
 const x=s.col+dx,y=s.row+dy;
 if(gameMaze[y]?.[x]&&gameMaze[y][x]!=="#"){s.col=x;s.row=y;s.moves++;if(gameMaze[y][x]==="G")s.status="won";}
}
function gamePick(s,i){
 if(s.status!=="playing")return;
 if(s.mode==="spot"&&i>=0&&i<4){if(i===s.target){s.score++;s.target=(s.target+1+(gameRand(0,3)|0))%4;if(s.score>=6)s.status="won"}else{s.lives--;s.flash=.35;if(!s.lives)s.status="lost"}}
 if(s.mode==="sequence"&&s.phase==="input"&&i>=0&&i<4){if(i!==s.sequence[s.input]){s.lives--;s.flash=.35;s.phase="show";s.phaseTime=0;s.input=0;if(!s.lives)s.status="lost";return} s.input++;if(s.input===s.round){s.score++;if(s.round===4)s.status="won";else{s.round++;s.phase="show";s.phaseTime=-.65;s.input=0}}}
 if(s.mode==="memory"&&i>=0&&i<12&&!s.matched.has(i)&&!s.revealed.includes(i)&&s.revealTime<=0){
  s.revealed.push(i);if(s.revealed.length===2){s.turns++;const [a,b]=s.revealed;if(s.cards[a]===s.cards[b]){s.matched.add(a);s.matched.add(b);s.revealed=[];s.score++;if(s.score===6)s.status="won";}else s.revealTime=.85;if(s.turns>=30&&s.status!=="won")s.status="lost";}
 }
}
function gameJump(s){if(s.mode==="jump"&&s.status==="playing"&&s.y>=337){s.vy=-430;s.y=336;}}
function gameTick(s,dt){
 if(s.status!=="playing")return;s.time+=dt;s.flash=Math.max(0,s.flash-dt);
 const k=s.keys,left=k.has("left"),right=k.has("right"),up=k.has("up"),down=k.has("down");
 const steer=(right?1:0)-(left?1:0);
 if(["catch","ski","dodge"].includes(s.mode))s.x=gameClamp(s.x+steer*310*dt,46,754);
 if(s.mode==="jump"){
  s.vy+=1000*dt;s.y=Math.min(337,s.y+s.vy*dt);if(s.y===337)s.vy=0;
  s.spawn-=dt;if(s.spawn<=0){s.items.push({x:830,h:gameRand(27,54)});s.spawn=gameRand(1.5,2.3)}
  for(const a of s.items){a.x-=255*dt;if(!a.hit&&Math.abs(a.x-s.x)<32&&s.y+24>361-a.h){a.hit=true;s.lives--;s.flash=.4;if(!s.lives)s.status="lost"}if(!a.passed&&a.x<s.x-40){a.passed=true;s.score++}}
  s.items=s.items.filter(a=>a.x>-80);if(s.time>=26&&s.lives>0)s.status="won";
 }
 if(s.mode==="collect"){
  const ox=s.x,oy=s.y;s.x=gameClamp(s.x+steer*224*dt,36,764);s.y=gameClamp(s.y+((down?1:0)-(up?1:0))*224*dt,68,402);
  for(const r of s.rocks)if(Math.hypot(s.x-r[0],s.y-r[1])<39){s.x=ox;s.y=oy}
  s.items=s.items.filter(a=>{if(Math.hypot(a.x-s.x,a.y-s.y)<37){s.score++;return false}return true});if(s.score>=8)s.status="won";else if(s.time>=60)s.status="lost";
 }
 if(s.mode==="ski"){
  s.spawn-=dt;if(s.spawn<=0&&s.count<10){s.items.push({x:gameRand(135,665),y:-30});s.count++;s.spawn=2.15}
  for(const a of s.items){a.y+=154*dt;if(!a.hit&&a.y>=s.y){a.hit=true;if(Math.abs(s.x-a.x)<=76){s.score++;if(s.score>=8)s.status="won"}else{s.lives--;s.flash=.4;if(!s.lives)s.status="lost"}}}
  s.items=s.items.filter(a=>a.y<490);
  if(s.count===10&&!s.items.length&&s.score<8)s.status="lost";
 }
 if(s.mode==="spot"&&s.time>=s.limit)s.status="lost";
 if(s.mode==="catch"||s.mode==="dodge"){
  s.spawn-=dt;if(s.spawn<=0){s.items.push({x:gameRand(52,748),y:-20,v:gameRand(130,215),bad:s.mode==="dodge"||Math.random()<.27});s.spawn=s.mode==="dodge"?.57:.62}
  for(const a of s.items){a.y+=a.v*dt;if(!a.hit&&Math.abs(a.x-s.x)<34&&Math.abs(a.y-s.y)<34){a.hit=true;if(a.bad){s.lives--;s.flash=.4;if(!s.lives)s.status="lost"}else{s.score++;if(s.score>=8)s.status="won"}}}
  s.items=s.items.filter(a=>a.y<470&&!a.hit);if(s.mode==="dodge"){s.score=Math.floor(s.time);if(s.time>=24&&s.lives)s.status="won"}else if(s.time>=40&&s.score<8)s.status="lost";
 }
 if(s.mode==="sequence"&&s.phase==="show"){s.phaseTime+=dt;if(s.phaseTime>=s.round*.9+.25){s.phase="input";s.input=0}}
 if(s.mode==="balance"){
  s.wind=Math.sin(s.time*1.45)*112+Math.sin(s.time*.67)*70;
  s.vx=(s.vx+(s.wind+steer*255)*dt)*Math.pow(.24,dt);
  s.x+=s.vx*dt;s.score=Math.floor(s.time);if(s.x<219||s.x>581)s.status="lost";else if(s.time>=20)s.status="won";
 }
 if(s.mode==="memory"&&s.revealTime>0){s.revealTime-=dt;if(s.revealTime<=0)s.revealed=[]}
}
function gameP(ctx,points,fill,stroke){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function gameCircle(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function gameText(ctx,text,x,y,size=20,color="#f3f5e8",align="center"){ctx.fillStyle=color;ctx.font="600 "+size+"px system-ui,sans-serif";ctx.textAlign=align;ctx.fillText(text,x,y)}
function gameRect(ctx,x,y,w,h,color,r=8){ctx.fillStyle=color;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill()}
// Same shape and friendly face as the existing PebbleArt; expedition equipment is non-ceremonial.
function expeditionPebble(ctx,x,y,scale,outfit,accessory=typeof window!=="undefined"?window.expeditionWardrobe?.accessory():"none"){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(-54,-58);
 ctx.fillStyle="#10202b50";ctx.beginPath();ctx.ellipse(54,90,34,6,0,0,Math.PI*2);ctx.fill();
 const g=ctx.createLinearGradient(20,10,85,90);g.addColorStop(0,"#cadfc3");g.addColorStop(1,"#789a83");
 gameRect(ctx,29,73,15,16,"#829c83",7);gameRect(ctx,64,73,15,16,"#829c83",7);
 ctx.beginPath();ctx.moveTo(12,59);ctx.bezierCurveTo(9,40,19,20,42,13);ctx.bezierCurveTo(58,8,76,13,88,25);ctx.bezierCurveTo(101,38,103,58,93,70);ctx.bezierCurveTo(84,82,69,83,51,83);ctx.bezierCurveTo(33,83,16,78,12,59);ctx.fillStyle=g;ctx.fill();
 gameCircle(ctx,39,47,5,"#17231f");gameCircle(ctx,69,47,5,"#17231f");ctx.beginPath();ctx.moveTo(47,58);ctx.quadraticCurveTo(55,67,63,58);ctx.strokeStyle="#17231f";ctx.lineWidth=3;ctx.stroke();
 if(outfit==="alpine"||outfit==="ski"){const c=outfit==="ski"?"#dc734f":"#c94b53";gameCircle(ctx,54,3,8,"#f4d9b5");gameP(ctx,[[15,33],[20,13],[38,2],[72,2],[90,17],[95,33]],c);gameRect(ctx,12,27,84,12,"#eac18d",5);if(outfit==="ski"){gameRect(ctx,25,39,58,15,"#263651",6);gameRect(ctx,30,41,20,9,"#8bcde1",4);gameRect(ctx,58,41,20,9,"#8bcde1",4)}else{gameRect(ctx,25,67,57,9,"#e5a35b",3);gameRect(ctx,61,72,12,17,"#d47f42",3)}}
 if(outfit==="safari"||outfit==="bush"||outfit==="ranger"){const c=outfit==="safari"?"#b88a52":outfit==="bush"?"#657d45":"#a34c3b";gameP(ctx,[[23,29],[29,9],[42,3],[64,3],[79,10],[85,29]],c);gameRect(ctx,6,25,96,10,c,5);gameRect(ctx,27,20,55,6,"#513729",2);ctx.strokeStyle="#4e493c";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(24,58);ctx.lineTo(44,82);ctx.lineTo(66,82);ctx.lineTo(84,58);ctx.stroke();if(outfit==="safari"){gameRect(ctx,39,68,30,13,"#1d2c31",3);gameCircle(ctx,39,79,9,"#2e454b");gameCircle(ctx,69,79,9,"#2e454b");gameCircle(ctx,39,79,4,"#afd3db");gameCircle(ctx,69,79,4,"#afd3db")}else{gameRect(ctx,44,72,20,12,"#d9c793",3);gameCircle(ctx,54,78,4,"#845e3b")}}
 if(outfit==="japan"){gameP(ctx,[[10,28],[54,0],[98,28]],"#d7b476");gameRect(ctx,12,27,84,6,"#795d3e",3);ctx.strokeStyle="#a58550";ctx.lineWidth=1;for(let i=20;i<90;i+=13){ctx.beginPath();ctx.moveTo(54,2);ctx.lineTo(i,27);ctx.stroke()}gameRect(ctx,38,73,32,9,"#b74e55",3)}
 if(outfit==="andes"||outfit==="highland"){const c=outfit==="andes"?"#a54759":"#3c7568";gameCircle(ctx,54,3,6,"#d7b574");gameP(ctx,[[18,32],[23,12],[39,3],[69,3],[86,14],[91,32]],c);gameRect(ctx,16,25,77,9,"#ddbd84",3);for(let i=24;i<85;i+=12)gameP(ctx,[[i,26],[i+5,31],[i+10,26]],"#6c5250");gameRect(ctx,24,67,59,11,c,3);gameRect(ctx,63,74,12,17,c,3)}
 if(accessory==="pin"){gameCircle(ctx,77,66,8,"#f7d17a");gameP(ctx,[[72,69],[77,61],[82,69]],"#6a502a")}
 if(accessory==="pack"){gameRect(ctx,81,53,22,31,"#b27c42",7);gameRect(ctx,84,57,15,6,"#eed39b",3);gameRect(ctx,84,70,15,11,"#775036",3)}
 if(accessory==="lantern"){gameRect(ctx,81,67,14,19,"#554e3a",4);gameRect(ctx,84,71,8,11,"#ffdd84",2);gameCircle(ctx,88,67,4,"#d1c391")}
 ctx.restore();
}
function gameLandscape(ctx,cfg,s){
 const [dark,mid,light]=cfg.colors,g=ctx.createLinearGradient(0,0,0,440);g.addColorStop(0,dark);g.addColorStop(.8,mid);ctx.fillStyle=g;ctx.fillRect(0,0,800,440);
 gameCircle(ctx,670,75,38,light+"bb");gameP(ctx,[[0,254],[145,120],[273,249],[440,66],[615,255],[710,130],[800,241],[800,440],[0,440]],dark+"91");
 gameP(ctx,[[0,285],[91,182],[198,255],[342,149],[497,284],[628,172],[800,290],[800,440],[0,440]],dark+"c9");
 gameP(ctx,[[377,109],[440,66],[498,137],[458,119],[440,129],[422,108]],light);
 for(let i=0;i<32;i++){const x=(i*97+s.time*(i%3+1)*12)%800,y=(i*47)%300;gameCircle(ctx,x,y,1+(i%3)*.5,light+"64")}
}
function gameAnimal(ctx,x,y,id,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const c="#26362f";
 if(id===0){gameRect(ctx,-31,-14,53,27,c,12);gameCircle(ctx,25,-12,18,c);gameCircle(ctx,17,-12,12,"#506050");gameRect(ctx,33,-2,10,30,c,5);for(let i=-22;i<25;i+=17)gameRect(ctx,i,8,9,20,c,3)}
 if(id===1){gameRect(ctx,-26,-3,52,22,c,8);gameRect(ctx,13,-45,12,52,c,5);gameRect(ctx,13,-47,23,12,c,5);gameRect(ctx,17,-53,4,11,c,2);gameRect(ctx,27,-53,4,11,c,2);for(let i=-22;i<25;i+=18)gameRect(ctx,i,12,6,23,c,2);for(let i=-19;i<14;i+=10)gameCircle(ctx,i,5,3,"#b6986b")}
 if(id===2){gameRect(ctx,-29,-9,55,25,"#eee4c5",8);gameRect(ctx,15,-23,16,24,"#eee4c5",5);gameRect(ctx,18,-26,23,12,"#eee4c5",5);for(let i=-22;i<23;i+=13){gameRect(ctx,i,-8,5,23,c,1);gameRect(ctx,i,14,5,19,c,1)}gameP(ctx,[[12,-25],[16,-38],[22,-25]],c);gameP(ctx,[[27,-25],[29,-38],[33,-25]],c)}
 if(id===3){gameCircle(ctx,8,-3,16,c);gameCircle(ctx,21,-13,9,c);gameP(ctx,[[27,-14],[40,-11],[27,-7]],"#be8d4b");gameP(ctx,[[-3,-5],[-37,-22],[-21,3],[-37,15],[6,10]],c);gameRect(ctx,11,10,3,13,c,1);gameRect(ctx,20,10,3,13,c,1)}
 ctx.restore();
}
const natureIcons=["✦","❋","❖","≋","♧","☀"];
function gameDraw(ctx,cfg,s){
 gameLandscape(ctx,cfg,s);const mode=s.mode,light=cfg.colors[2],dark=cfg.colors[0];
 if(mode==="jump"){gameRect(ctx,0,361,800,79,"#c3e2ec",0);for(let i=0;i<10;i++)gameP(ctx,[[((i*97-s.time*255)%900+900)%900,369],[((i*97-s.time*255)%900+900)%900+27,390],[((i*97-s.time*255)%900+900)%900+57,362]],"#719db4");for(const a of s.items)gameP(ctx,[[a.x-24,361],[a.x-14,361-a.h],[a.x+11,361-a.h-6],[a.x+25,361]],a.hit?"#768da0":"#e2f4fa","#86a5ba");expeditionPebble(ctx,s.x,s.y,.59,cfg.outfit)}
 if(mode==="collect"){gameRect(ctx,12,52,776,366,"#193c35b8",16);for(const [x,y] of s.rocks)gameP(ctx,[[x-31,y+26],[x-26,y-15],[x+2,y-29],[x+30,y+14],[x+24,y+27]],"#6e8984");for(const a of s.items){for(let i=0;i<5;i++){let t=i*2*Math.PI/5;gameCircle(ctx,a.x+Math.cos(t)*10,a.y+Math.sin(t)*10,7,"#d9b5e9")}gameCircle(ctx,a.x,a.y,6,"#f8da91")}expeditionPebble(ctx,s.x,s.y,.48,cfg.outfit)}
 if(mode==="ski"){gameP(ctx,[[110,80],[690,80],[800,440],[0,440]],"#cde8f0");for(const a of s.items){gameRect(ctx,a.x-90,a.y-19,5,34,"#b74a53",1);gameRect(ctx,a.x+85,a.y-19,5,34,"#b74a53",1);gameP(ctx,[[a.x-85,a.y-19],[a.x-55,a.y-11],[a.x-85,a.y-3]],"#d9554e");gameP(ctx,[[a.x+90,a.y-19],[a.x+60,a.y-11],[a.x+90,a.y-3]],"#d9554e");gameRect(ctx,a.x-83,a.y,166,4,"#edd48a",2)}gameRect(ctx,s.x-20,s.y+23,7,40,"#bb5c43",4);gameRect(ctx,s.x+13,s.y+23,7,40,"#bb5c43",4);expeditionPebble(ctx,s.x,s.y,.57,cfg.outfit)}
 if(mode==="spot"){gameText(ctx,"Find the "+s.answers[s.target],400,85,31,light);for(let i=0;i<4;i++){const x=84+i*164;gameRect(ctx,x,132,144,184,"#f5dfb2",12);gameAnimal(ctx,x+72,218,i,1.35);gameText(ctx,String(i+1),x+72,293,16,"#694927")}expeditionPebble(ctx,400,380,.65,cfg.outfit)}
 if(mode==="catch"||mode==="dodge"){gameRect(ctx,21,62,758,338,dark+"55",16);for(const a of s.items){if(a.bad)gameP(ctx,[[a.x-18,a.y+13],[a.x-15,a.y-12],[a.x+7,a.y-20],[a.x+20,a.y+7]],"#879eaf","#dce7ee");else{gameRect(ctx,a.x-15,a.y-15,30,30,"#b68042",3);gameRect(ctx,a.x-2,a.y-15,4,30,"#edd7a0",1);gameRect(ctx,a.x-15,a.y-2,30,4,"#edd7a0",1)}}if(mode==="dodge")gameText(ctx,"↑ RIDGE ASCENT",400,91,15,light);expeditionPebble(ctx,s.x,s.y,.65,cfg.outfit)}
 if(mode==="sequence"){const active=s.phase==="show"&&s.phaseTime>=0&&s.phaseTime%0.9<.5?s.sequence[Math.floor(s.phaseTime/.9)]:-1;gameText(ctx,s.phase==="show"?"Watch the echoes":"Repeat the echoes",400,84,27,light);for(let i=0;i<4;i++){const x=123+i*182;gameCircle(ctx,x,225,61,active===i?"#ffe9ba":"#283648");gameCircle(ctx,x,225,43,["#da806c","#77b7bd","#b69be3","#d1b96e"][i]);gameText(ctx,String(i+1),x,233,26,"#192b35")}expeditionPebble(ctx,400,368,.62,cfg.outfit)}
 if(mode==="balance"){gameRect(ctx,210,351,380,13,"#d3b97d",2);gameRect(ctx,396,351,8,67,"#ad8864",2);for(let i=0;i<7;i++){let x=(i*141+s.time*s.wind/4)%800;gameText(ctx,s.wind>0?"→":"←",(x+800)%800,100+i%3*45,28,"#f4dfaf98")}gameRect(ctx,219,309,362,4,"#d8dfb8",2);gameCircle(ctx,s.x,311,5,"#f8e18e");expeditionPebble(ctx,s.x,327,.66,cfg.outfit)}
 if(mode==="maze"){const size=39,ox=185,oy=54;for(let r=0;r<gameMaze.length;r++)for(let c=0;c<gameMaze[r].length;c++){const v=gameMaze[r][c],x=ox+c*size,y=oy+r*size;gameRect(ctx,x,y,size-2,size-2,v==="#"?"#253f3a":"#b3c89e",4);if(v==="G"){gameRect(ctx,x+17,y+7,3,25,"#4d462d",1);gameP(ctx,[[x+20,y+7],[x+34,y+12],[x+20,y+19]],"#e5b452")}}expeditionPebble(ctx,ox+s.col*size+size/2,oy+s.row*size+size/2,.35,cfg.outfit)}
 if(mode==="memory"){for(let i=0;i<12;i++){const x=162+i%4*122,y=65+(i/4|0)*112,shown=s.matched.has(i)||s.revealed.includes(i);gameRect(ctx,x,y,110,100,shown?"#e2dda6":"#2b473d",10);gameText(ctx,shown?natureIcons[s.cards[i]]:"?",x+55,y+64,39,shown?"#3f634d":"#b3ccb3");if(s.matched.has(i))gameText(ctx,"✓",x+88,y+20,15,"#43815c")}}
 if(s.flash>0){ctx.fillStyle="#e3624a35";ctx.fillRect(0,0,800,440)}
}
function gameHit(s,x,y){if(s.mode==="spot"&&y>=132&&y<=316){let i=Math.floor((x-84)/164);if(i>=0&&i<4&&(x-84)%164<144)gamePick(s,i)}if(s.mode==="sequence"&&y>=164&&y<=286){let i=Math.round((x-123)/182);if(i>=0&&i<4&&Math.abs(x-123-i*182)<61)gamePick(s,i)}if(s.mode==="memory"&&x>=162&&y>=65){let c=Math.floor((x-162)/122),r=Math.floor((y-65)/112);if(c>=0&&c<4&&r>=0&&r<3&&(x-162)%122<110&&(y-65)%112<100)gamePick(s,r*4+c)}}
function gameMetrics(s){const t=Math.floor(s.time);switch(s.mode){
 case "jump":return "Crossing "+Math.min(t,26)+"/26 s · "+s.lives+" hearts";
 case "collect":return "Blooms "+s.score+"/8 · "+Math.max(0,60-t)+" s";
 case "ski":return "Gates "+s.score+"/8 · "+s.lives+" hearts";
 case "spot":return "Spotted "+s.score+"/6 · "+s.lives+" hearts · "+Math.max(0,45-t)+" s";
 case "catch":return "Crates "+s.score+"/8 · "+s.lives+" hearts · "+Math.max(0,40-t)+" s";
 case "sequence":return "Round "+s.round+"/4 · "+s.lives+" hearts";
 case "balance":return "Balance "+Math.min(t,20)+"/20 s";
 case "dodge":return "Ascent "+Math.min(t,24)+"/24 s · "+s.lives+" hearts";
 case "maze":return s.moves+" moves";
 case "memory":return "Pairs "+s.score+"/6 · "+s.turns+"/30 turns";
 }}
const expeditionGames=(()=>{
 const get=id=>document.getElementById(id),view=get("gameView"),canvas=get("gameCanvas"),ctx=canvas.getContext("2d");
 let cfg,state,peak,raf=0,last=0,returnFocus=null,paused=false;
 const outfitNames={alpine:"Alpine expedition beanie & scarf",ski:"Alpine ski cap & goggles",safari:"Safari hat & binoculars",ranger:"North American ranger hat & compass",japan:"Japanese straw hiking hat",andes:"Andean knit cap & scarf",highland:"Highland wool cap & scarf",bush:"Australian bush hat & compass"};
 function refresh(){
  const p=peaks[selected],c=expeditionCatalog[p.name];if(!c)return;
  get("gameName").textContent=c.title;get("gameTeaser").textContent=c.subtitle;const outfit=window.expeditionWardrobe?.outfit(c.outfit)||c.outfit;get("pebbleOutfit").textContent=outfitNames[outfit];
  for(const id of ["pebbleAtlas","pebbleJourney","pebbleTerrain"]){const a=get(id),g=a.getContext("2d");if(g){g.clearRect(0,0,a.width,a.height);expeditionPebble(g,a.width/2,a.height*.55,id==="pebbleAtlas"?1.1:.83,outfit)}}
  get("journeyGame").textContent="Play "+c.title;get("terrainGame").textContent="Play "+c.title;
 }
 function update(){get("gameStats").textContent=gameMetrics(state);get("gamePause").textContent=paused?"Resume":"Pause";get("gameResult").hidden=state.status==="playing"&&!paused;
  if(paused){get("gameResultTitle").textContent="Paused";get("gameResultText").textContent="Take a breather. Your expedition is waiting.";get("gameRetry").textContent="Resume"}
  else if(state.status!=="playing"){if(state.status==="won"&&!state.rewardReported){state.rewardReported=true;state.rewardEarned=window.expeditionRewardsUI?.win(peak.name)}get("gameResultTitle").textContent=state.status==="won"?"Challenge complete!":"Try the ridge again";get("gameResultText").textContent=state.status==="won"?(state.rewardEarned?"First victory! +50 XP and a field treasure. ":"")+"Pebble is cheering you on. Return to your expedition or play again.":"Every expedition takes practice. Give it another go.";get("gameRetry").textContent="Play again";}
 }
 function tick(t){if(view.hidden)return;const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!paused)gameTick(state,Math.max(0,dt));gameDraw(ctx,cfg,state);update();raf=requestAnimationFrame(tick);}
 function restart(){if(paused){paused=false}else state=gameState(cfg);state.keys.clear();last=performance.now();update();canvas.focus()}
 function open(){if(!ctx)return;peak=peaks[selected];cfg=expeditionCatalog[peak.name];if(!cfg)return;cfg={...cfg,outfit:window.expeditionWardrobe?.outfit(cfg.outfit)||cfg.outfit};returnFocus=document.activeElement;state=gameState(cfg);paused=false;get("gameTitle").textContent=cfg.title;get("gameMountain").textContent=peak.title;get("gameHelp").textContent=cfg.help;view.hidden=false;document.body.style.overflow="hidden";
  const mode=cfg.mode;get("gameDirections").hidden=!["collect","maze","ski","catch","dodge","balance"].includes(mode);get("gameUp").hidden=get("gameDown").hidden=!["collect","maze"].includes(mode);get("gameJump").hidden=mode!=="jump";get("gameNumbers").hidden=!["spot","sequence"].includes(mode);get("gameMemoryKeys").hidden=mode!=="memory";get("gamePause").disabled=false;update();canvas.focus();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
 }
 function close(){if(view.hidden)return;view.hidden=true;cancelAnimationFrame(raf);state?.keys.clear();document.body.style.overflow=(!get("journey").hidden||!get("terrainView").hidden)?"hidden":"";returnFocus?.focus()}
 const keyMap={arrowleft:"left",a:"left",arrowright:"right",d:"right",arrowup:"up",w:"up",arrowdown:"down",s:"down"," ":"jump"};
 function press(k){if(!state||paused)return;if(k==="jump"||(cfg.mode==="jump"&&k==="up"))gameJump(state);else if(cfg.mode==="maze"){const m={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[k];if(m)gameMove(state,...m)}else state.keys.add(k)}
 function pause(){if(state?.status!=="playing")return;paused=!paused;state.keys.clear();update()}
 document.addEventListener("keydown",e=>{if(view.hidden)return;if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();return}const k=keyMap[e.key.toLowerCase()];if(k){e.preventDefault();e.stopImmediatePropagation();press(k)}else if(/^[1-4]$/.test(e.key)){e.preventDefault();if(!paused)gamePick(state,Number(e.key)-1)}else if(e.key.toLowerCase()==="p"){e.preventDefault();pause()}},true);
 document.addEventListener("keyup",e=>{if(state)state.keys.delete(keyMap[e.key.toLowerCase()])});window.addEventListener("blur",()=>{if(!view.hidden&&state?.status==="playing"){paused=true;state.keys.clear();update()}});
 for(const b of document.querySelectorAll("[data-game-key]")){const k=b.dataset.gameKey;b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(k)});for(const type of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(type,()=>state?.keys.delete(k));b.addEventListener("click",e=>{if(e.detail===0){press(k);setTimeout(()=>state?.keys.delete(k),160)}})}
 for(const b of document.querySelectorAll("[data-game-pick]"))b.addEventListener("click",()=>{if(!paused)gamePick(state,Number(b.dataset.gamePick))});
 canvas.addEventListener("pointerdown",e=>{if(paused||state.status!=="playing")return;const r=canvas.getBoundingClientRect();if(cfg.mode==="jump")gameJump(state);else gameHit(state,(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*440/r.height)});
 for(let i=0;i<12;i++){const b=document.createElement("button");b.textContent=String(i+1);b.setAttribute("aria-label","Reveal card "+(i+1));b.onclick=()=>{if(!paused)gamePick(state,i)};get("gameMemoryKeys").append(b)}
 get("playGame").onclick=open;get("journeyGame").onclick=open;get("terrainGame").onclick=open;get("gameExit").onclick=close;get("gameBack").onclick=close;get("gameRetry").onclick=restart;get("gamePause").onclick=pause;get("gameRestart").onclick=()=>{paused=false;restart()};
 refresh();return {refresh,open,close};
})();
window.expeditionGames=expeditionGames;
