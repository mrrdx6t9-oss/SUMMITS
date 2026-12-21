import React,{useId} from "react";
import {SEASONS} from "./core.js";
const metals={
 bronze:["#bc8050","#ffe1aa","#69412c"],silver:["#acc2d4","#f3fbff","#455e76"],gold:["#d9a62d","#fff1aa","#82500c"],platinum:["#b9ddec","#f6feff","#527ba0"],locked:["#53636e","#8999a3","#263541"]
};
const lv={locked:0,bronze:1,silver:2,gold:3,platinum:4};
export function Medal({grade="locked",checkpoint={id:"annual",type:"annual",season:3},className=""}){
 const uid=useId().replace(/:/g,""),[metal,light,dark]=metals[grade]||metals.locked,level=lv[grade]??0;
 const n=Number(checkpoint.id.split("-")[1]||0),type=checkpoint.type;
 const rays=type==="week"?5+n%8:type==="month"?8+n%5:type==="season"?12:16;
 return <svg className={"fs-medal "+className} viewBox="0 0 200 230" role="img" aria-label={checkpoint.name?checkpoint.name+" · "+grade:grade+" summit medal"}>
  <defs><linearGradient id={uid+"metal"} x1="0" y1="0" x2="1" y2="1"><stop stopColor={light}/><stop offset=".35" stopColor={metal}/><stop offset=".65" stopColor={dark}/><stop offset="1" stopColor={light}/></linearGradient><linearGradient id={uid+"peak"} x2=".25" y2="1"><stop stopColor={light}/><stop offset="1" stopColor={dark}/></linearGradient><radialGradient id={uid+"disc"}><stop stopColor="#263e52"/><stop offset="1" stopColor="#0a1320"/></radialGradient></defs>
  <ellipse cx="100" cy="215" rx="62" ry="6" fill={metal} opacity=".14"/>
  <path d="M56 147 46 210 77 194 100 211 123 194 154 210 144 147Z" fill={dark} stroke={metal} strokeWidth="1.5"/>
  <path d="M67 153 60 194 78 184 100 200 122 184 140 194 133 153Z" fill={metal} opacity=".5"/>
  <path d="M100 9 119 21 140 18 151 37 173 44 176 66 191 84 182 106 187 128 166 143 156 165 133 168 116 184 100 177 84 184 67 168 44 165 34 143 13 128 18 106 9 84 24 66 27 44 49 37 60 18 81 21Z" fill={"url(#"+uid+"metal)"} stroke={light} strokeWidth="1.7"/>
  <circle cx="100" cy="97" r="72" fill={dark} stroke={light} strokeWidth="1.6"/><circle cx="100" cy="97" r="65" fill={"url(#"+uid+"disc)"} stroke={metal} strokeWidth="2"/>
  {Array.from({length:Math.max(12,level*12)},(_,i)=><path key={i} d="M100 27V32" stroke={light} strokeWidth="1" opacity=".7" transform={"rotate("+(i*360/Math.max(12,level*12))+" 100 97)"}/>)}
  {level>=2&&<><circle cx="100" cy="97" r="59" fill="none" stroke={light} strokeWidth=".8" strokeDasharray="2 3"/>{Array.from({length:6},(_,i)=><g key={i} fill={metal} stroke={light} strokeWidth=".55"><ellipse cx={49+i*2.5} cy={77+i*9} rx="3" ry="8" transform={`rotate(${-38+i*8} ${49+i*2.5} ${77+i*9})`}/><ellipse cx={151-i*2.5} cy={77+i*9} rx="3" ry="8" transform={`rotate(${38-i*8} ${151-i*2.5} ${77+i*9})`}/></g>)}</>}
  {level>=3&&<><circle cx="100" cy="97" r="54" fill="none" stroke={light} strokeWidth=".6"/><g fill={light}><path d="M100 40 103 50 113 53 103 56 100 66 97 56 87 53 97 50Z"/><path d="M66 50 68 56 74 58 68 60 66 66 64 60 58 58 64 56Z"/><path d="M134 50 136 56 142 58 136 60 134 66 132 60 126 58 132 56Z"/></g></>}
  {level===4&&<>{Array.from({length:8},(_,i)=><g key={i} transform={"rotate("+i*45+" 100 97)"}><path d="M100 18 106 25 100 34 94 25Z" fill="#dffbff" stroke="#67bde5"/><path d="M100 18V34L106 25Z" fill="#80a9ef"/></g>)}<path d="M84 24 89 12 95 19 100 3 105 19 111 12 116 24Z" fill={light} stroke={metal} strokeWidth="1.1"/><path d="M100 65V44M114 67 127 48M86 67 73 48" stroke={light} opacity=".6" fill="none"/></>}
  <g fill="none" stroke={metal} strokeWidth=".7" opacity=".7">{Array.from({length:rays},(_,i)=><path key={i} d="M100 69V79" transform={"rotate("+((i*360/rays)+n*13)+" 100 97)"}/>)}</g>
  {checkpoint.season===1?<g fill={light}><path d="M100 62Q112 45 124 55Q118 68 100 71Q93 59 81 56Q86 73 100 76Z"/></g>:checkpoint.season===2?<g stroke={light} strokeWidth="1.4">{[0,60,120].map(a=><path key={a} d="M100 47V71M95 50 100 55 105 50M95 68 100 63 105 68" transform={`rotate(${a} 100 59)`}/>)}</g>:checkpoint.season===3?<g fill={light}>{[0,72,144,216,288].map(a=><ellipse key={a} cx="100" cy="52" rx="3.5" ry="7" transform={`rotate(${a} 100 59)`}/>)}</g>:<g fill={light}><circle cx="100" cy="59" r="7"/>{Array.from({length:10},(_,i)=><path key={i} d="M100 45V49" stroke={light} transform={`rotate(${i*36} 100 59)`}/>)}</g>}
  <path d={`M48 128 ${71+n%9} ${85+n%8} 89 105 ${109+n%7} 68 153 128Z`} fill={"url(#"+uid+"peak)"} stroke={light} strokeWidth=".9"/>
  <path d={`M95 91 ${109+n%7} 68 128 91 111 83 104 92 100 86Z`} fill="#eaf7ff"/><path d="M48 128 81 112 90 117 110 101 153 128Z" fill={dark} opacity=".65"/>
  <path d="M66 140H134" stroke={light} strokeWidth=".7"/>
  <text x="100" y="151" fill={light} fontSize="9" letterSpacing="2" fontWeight="bold" textAnchor="middle">{type==="week"?"WEEK "+String(n).padStart(2,"0"):type==="month"?"DIVISION "+n:type==="season"?SEASONS[checkpoint.season].name.toUpperCase():"SUMMIT"}</text>
  {Array.from({length:level},(_,i)=><path key={i} d="M0-4 2-1 5 0 2 1 0 4 -2 1 -5 0 -2-1Z" fill={light} transform={`translate(${100+(i-(level-1)/2)*12} 163)`}/>)}
 </svg>
}
export function PebbleCompanion({color="#c8e8b6",size=70}){return <svg viewBox="0 0 100 92" width={size} aria-hidden="true" className="fs-pebble"><ellipse cx="50" cy="87" rx="31" ry="4" fill="#000" opacity=".2"/><g fill={color}><rect x="28" y="70" width="13" height="15" rx="7"/><rect x="59" y="70" width="13" height="15" rx="7"/><path d="M8 60C7 31 24 9 50 9S96 32 92 59C89 75 71 79 50 79S11 75 8 60Z"/></g><path d="M21 38Q32 17 48 19" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round"/><ellipse cx="37" cy="47" rx="4" ry="5.5" fill="#132d31"/><ellipse cx="63" cy="47" rx="4" ry="5.5" fill="#132d31"/><path d="M43 58Q50 65 57 58" fill="none" stroke="#132d31" strokeWidth="2.5" strokeLinecap="round"/></svg>}
export const routePoints=[[18,89],[40,84],[63,78],[47,69],[69,62],[79,53],[57,46],[39,38],[60,31],[72,23],[52,16],[48,7]];
export function mapPoints(months){if(months===12)return routePoints;const step=12/months;return Array.from({length:months},(_,i)=>routePoints[Math.min(11,Math.round(i*step+(step-1)))])}
export function MountainMap({months,complete,mastered,selected,onMonth,color="#b9da9a",theme="seasonal"}){
 const id=useId().replace(/:/g,""),points=mapPoints(months.length);
 const path=points.map(([x,y],i)=>(i===0?"M":"L")+(x*9)+" "+(y*6.4)).join(" ");
 const firstIncomplete=mastered.findIndex(x=>!x); const current=firstIncomplete<0?months.length-1:firstIncomplete;
 const peak=points[current];
 return <div className="fs-map" aria-label="Mountain expedition roadmap">
 <svg viewBox="0 0 900 640" preserveAspectRatio="none" className="fs-landscape" aria-hidden="true">
  <defs>
   <linearGradient id={id+"sky"} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#637da5"/><stop offset=".24" stopColor="#e9a7bd"/><stop offset=".43" stopColor="#a0c7dd"/><stop offset=".65" stopColor="#c9a06e"/><stop offset="1" stopColor="#4b7770"/></linearGradient>
   <linearGradient id={id+"mount"} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d9dce7"/><stop offset=".24" stopColor="#a2b9ce"/><stop offset=".48" stopColor="#6b8eac"/><stop offset=".63" stopColor="#9d7553"/><stop offset=".82" stopColor="#647a51"/><stop offset="1" stopColor="#274b43"/></linearGradient>
   <linearGradient id={id+"shade"}><stop stopColor="#193e43"/><stop offset="1" stopColor="#25364a"/></linearGradient>
   <pattern id={id+"grain"} width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 0 26 26M0 26 26 0" stroke="#f8eacd" strokeOpacity=".045"/></pattern>
   <filter id={id+"glow"}><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <rect width="900" height="640" fill={"url(#"+id+"sky)"}/>
  <circle cx="762" cy="74" r="52" fill="#fff0cf" opacity=".58"/><circle cx="762" cy="74" r="62" fill="none" stroke="#fff0cf" opacity=".22"/>
  <g fill="#f4e5df" opacity=".26"><path d="M0 135Q131 85 260 130T530 130V153H0Z"/><path d="M550 154Q720 109 900 158V177H550Z"/></g>
  <path d="M0 400 87 223 154 278 254 130 336 249 430 172 529 302 666 173 738 257 834 190 900 260V640H0Z" fill="#36566b" opacity=".62"/>
  <path d="M0 478 127 312 203 373 310 257 392 345 499 216 624 319 713 284 900 392V640H0Z" fill="#405d63" opacity=".63"/>
  <path d="M0 620 103 488 149 442 208 365 265 302 292 251 341 205 376 122 431 42 459 91 489 71 541 161 588 209 619 266 696 325 744 370 808 446 900 536V640H0Z" fill={"url(#"+id+"mount)"}/>
  <path d="M431 42 459 91 489 71 541 161 588 209 619 266 696 325 744 370 808 446 900 536V640L704 640 654 539 606 502 570 424 523 339 480 287 488 216 454 170 465 108Z" fill={"url(#"+id+"shade)"} opacity=".48"/>
  <path d="M431 42 459 91 489 71 541 161 492 131 476 150 452 116 427 137 414 111 376 122Z" fill="#eaf3f2"/>
  <path d="M341 205 366 177 395 201 426 166 457 205 481 187 512 229 489 211 470 233 439 215 416 243 381 221Z" fill="#d5f0f3" opacity=".85"/>
  <path d="M0 523Q140 486 260 515T550 508T900 521V640H0Z" fill="#305b4d" opacity=".55"/>
  <path d="M0 610Q140 550 289 592T600 572T900 590V640H0Z" fill="#1a3c36" opacity=".85"/>
  {Array.from({length:10},(_,i)=><path key={i} d={`M${20+i*30} ${590-i*15} Q${280+i*8} ${510-i*19} ${620+i*22} ${610-i*18}`} fill="none" stroke="#e5e7b8" strokeOpacity=".12"/>)}
  <g>{Array.from({length:52},(_,i)=>{const x=(i*137+37)%900,y=510+(i*43)%128,s=.55+(i%5)*.22;return <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill={i%2?"#1c4237":"#203f39"} opacity=".85"><path d="M0-23 -8-8H-4L-11 4H11L4-8H8Z"/><path d="M-1 4H1V10H-1Z" fill="#674f3c"/></g>})}</g>
  {Array.from({length:32},(_,i)=>{const x=(i*131+74)%900,y=345+(i*29)%164;return <g key={i} transform={`translate(${x} ${y})`} opacity=".8"><path d="M0-10V9" stroke="#684a37" strokeWidth="2"/><path d="M0-15 9-7 7 1-7 1-9-7Z" fill={["#a66b42","#c68b4e","#d69c58"][i%3]}/></g>})}
  {Array.from({length:32},(_,i)=><circle key={i} cx={(i*151+43)%900} cy={94+(i*37)%235} r={i%3+1} fill={i%4===0?"#ffc1d0":"#eafaff"} opacity=".65"/>)}
  {theme!=="seasonal"&&Array.from({length:36},(_,i)=><circle key={i} cx={(i*89+25)%900} cy={(i*37+55)%640} r={1+i%4} fill={color} opacity=".5"/>)}
  <rect width="900" height="640" fill={"url(#"+id+"grain)"}/>
  <path d={path} fill="none" stroke="#132728" strokeWidth="12" strokeLinejoin="round" opacity=".6"/><path d={path} fill="none" stroke="#ffedb8" strokeWidth="4" strokeDasharray="5 10" strokeLinecap="round" strokeLinejoin="round"/>
  {complete>0&&<path d={points.slice(0,firstIncomplete<0?months.length:firstIncomplete).map(([x,y],i)=>(i===0?"M":"L")+x*9+" "+y*6.4).join(" ")} fill="none" stroke="#e4c971" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>}
 </svg>
 <div className="fs-map-seasons">{SEASONS.map((s,i)=><span key={s.name} style={{top:(77-i*23)+"%",color:s.color}}><i/>{s.name}</span>)}</div>
 {months.map((d,i)=>{const [x,y]=points[i];return <button key={d.number} className={"fs-map-node "+(i===selected?"selected ":"")+(mastered[i]?"passed":"")} style={{left:x+"%",top:y+"%","--node-tone":SEASONS[d.season].color}} onClick={()=>onMonth(i)} aria-label={`Division ${d.number} · ${d.name}`} aria-pressed={i===selected}><span>{String(d.number).padStart(2,"0")}</span>{i===selected&&<strong>{d.name.split(" ")[0]}</strong>}</button>})}
 <div className="fs-map-pebble" style={{left:peak[0]+"%",top:peak[1]+"%"}}><PebbleCompanion color={color} size={47}/></div>
 <div className="fs-map-compass" aria-hidden="true"><b>N</b><span>✧</span></div>
 <div className="fs-map-caption"><span>BASE CAMP</span><span>{months.length} MONTHS · FOUR SEASONS</span></div>
 </div>
}
export function ThemeArt({index,cl="season"}){
 const palettes=[["#f7b8ce","#745d99","#eaa0c0","#32545c"],["#f3bc77","#271e49","#a66450","#1f3449"],["#7fe2d4","#0c233c","#316c83","#859dc9"],["#e1d5fd","#5b5988","#9b85b1","#42556d"]];
 const [a,b,c,d]=palettes[index];
 return <svg viewBox="0 0 400 200" className="fs-theme-art" aria-hidden="true"><rect width="400" height="200" fill={b}/><circle cx={index===1?325:300} cy="45" r="32" fill={a} opacity=".8"/>
 {index===1&&[60,170,280].map((x,i)=><g key={x} transform={`translate(${x} ${35+i%2*22})`} stroke={a} strokeWidth="1.1">{Array.from({length:12},(_,j)=><path key={j} d="M0-4 0-31" transform={"rotate("+j*30+")"}/>)}</g>)}
 {index===2&&[0,1,2].map(i=><path key={i} d={`M0 ${40+i*13}Q110 ${-15+i*13} 220 ${60-i*9}T400 ${22+i*15}`} fill="none" stroke={a} strokeWidth={10+i*6} opacity=".22"/>)}
 <path d="M0 167 91 77 133 115 201 35 273 133 326 83 400 151V200H0Z" fill={c}/><path d="M137 116 201 35 251 109 208 84 191 99 183 80Z" fill={a}/><path d="M0 173 90 135 166 163 231 118 301 159 400 124V200H0Z" fill={d}/>
 {Array.from({length:12},(_,i)=><g key={i} transform={`translate(${(i*83+18)%400} ${170+(i*21)%36})`}><path d="M0-15V8" stroke={b} strokeWidth="2"/>{index===0||index===3?<circle cy="-11" r="7" fill={a}/>:<path d="M0-21 -8-7H8Z" fill={a} opacity=".8"/>}</g>)}
 {index===0&&Array.from({length:14},(_,i)=><ellipse key={i} cx={(i*61+13)%400} cy={(i*23+9)%170} rx="2" ry="4" fill={a} transform={`rotate(35 ${(i*61+13)%400} ${(i*23+9)%170})`}/>)}
 </svg>
}
export function Diagram({diagram}){return <figure className="fs-diagram"><figcaption>{diagram.title}</figcaption><div>{diagram.steps.map((step,i)=><React.Fragment key={i}>{i!==0&&<span aria-hidden="true" className="fs-diagram-arrow">→</span>}<div className="fs-diagram-node"><span>{String(i+1).padStart(2,"0")}</span><strong>{step}</strong></div></React.Fragment>)}</div></figure>}
