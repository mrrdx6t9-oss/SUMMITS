// Illustrative weather, not live forecasts. Only animate while an expedition is visible.
const expeditionWeather=(()=>{
 let mode="auto",phase=0,clock=0,timer=0,cycling=false;
 const patterns={Denali:["cloud","snow","clear","aurora"],Everest:["clear","cloud","snow","cloud"],Kangchenjunga:["cloud","snow","clear","cloud"],K2:["cloud","snow","clear","cloud"],"Mont Blanc":["clear","cloud","snow","storm"],Kilimanjaro:["clear","cloud","storm","clear"],Fuji:["clear","cloud","storm","clear"],Aconcagua:["clear","cloud","snow","clear"],"Ben Nevis":["cloud","storm","clear","cloud"],Kosciuszko:["clear","cloud","snow","storm"]};
 const lights=["dawn","day","dusk","night"];
 function apply(){
  const peak=peaks[selected].name,weather=mode==="auto"?patterns[peak][phase%4]:mode;
  for(const id of ["terrainAtmos","journeyAtmos"]){const e=$(id);e.dataset.weather=weather;e.dataset.night=String(cycling&&lights[clock%4]==="night"||weather==="aurora");}
  $("weatherLabel").textContent=(mode==="auto"?"Simulated · ":"")+({clear:"Clear skies",cloud:"Drifting clouds",snow:"Snowfall",storm:"Rainstorm",aurora:"Aurora"}[weather]||"Clear skies");
  $("jWeatherLabel").textContent=$("weatherLabel").textContent;
  if(weather==="aurora")window.terrainViewerControl?.setLight("night");
  else if(cycling)window.terrainViewerControl?.setLight(lights[clock%4]);
  if(typeof setAmbientWeather==="function")setAmbientWeather(weather);
 }
 function configure(value){mode=["auto","clear","cloud","snow","storm","aurora"].includes(value)?value:"auto";$("weatherSelect").value=mode;$("jWeatherSelect").value=mode;apply()}
 function cycle(){cycling=!cycling;$("cycleLight").setAttribute("aria-pressed",String(cycling));$("jCycleLight").setAttribute("aria-pressed",String(cycling));apply()}
 function manualLight(){cycling=false;$("cycleLight").setAttribute("aria-pressed","false");$("jCycleLight").setAttribute("aria-pressed","false");if(mode==="aurora")configure("clear");apply()}
 function reset(){phase=0;clock=1;apply()}
 $("weatherSelect").onchange=e=>configure(e.target.value);$("jWeatherSelect").onchange=e=>configure(e.target.value);$("cycleLight").onclick=cycle;$("jCycleLight").onclick=cycle;
 $("tSound").onclick=toggleSound;
 timer=setInterval(()=>{if(document.hidden||(!$("gameView").hidden)||($("terrainView").hidden&&$("journey").hidden))return;phase++;clock++;apply()},15000);
 window.addEventListener("pagehide",()=>clearInterval(timer),{once:true});reset();return {reset,manualLight,apply};
})();
window.expeditionWeather=expeditionWeather;
