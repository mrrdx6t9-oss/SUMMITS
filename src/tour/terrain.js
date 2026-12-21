// Real DEM mesh. Coordinates: east +X, elevation +Y, south +Z; units are kilometres.
// Data provenance is shown in the viewer. No generated terrain substitutes for missing DEM.
const terrainMath={
  clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),
  dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)},
  subtract:(a,b)=>a.map((x,i)=>x-b[i]),
  add:(a,b)=>a.map((x,i)=>x+b[i]),
  mul:(a,n)=>a.map(x=>x*n)
};
function decodeElevation(data){
  if(!data||data.encoding!=="int16-le-base64"||data.width!==225||data.height!==225||!Number.isFinite(data.extentKm)||data.extentKm!==20||typeof data.elevation!=="string")throw Error("Invalid elevation dataset");
  const raw=atob(data.elevation);if(raw.length!==data.width*data.height*2)throw Error("Incomplete elevation dataset");
  const h=new Int16Array(data.width*data.height);
  let min=Infinity,max=-Infinity;
  for(let i=0;i<h.length;i++){const u=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);h[i]=u;min=Math.min(min,h[i]);max=Math.max(max,h[i])}
  if(min!==data.min||max!==data.max||max<min||max>10000||min< -500)throw Error("Elevation checksum mismatch");
  return h;
}
function terrainSample(data,h,x,z,step=1){
  const n=data.width,half=data.extentKm/2,u=terrainMath.clamp((x+half)/data.extentKm*(n-1),0,n-1),v=terrainMath.clamp((z+half)/data.extentKm*(n-1),0,n-1);
  const i=Math.min(n-1-step,Math.floor(u/step)*step),j=Math.min(n-1-step,Math.floor(v/step)*step),f=(u-i)/step,g=(v-j)/step;
  const a=h[j*n+i],b=h[j*n+i+step],c=h[(j+step)*n+i],d=h[(j+step)*n+i+step];
  return (f+g<=1?a+f*(b-a)+g*(c-a):d+(1-f)*(c-d)+(1-g)*(b-d))/1000;
}
function buildTerrainMesh(data,h,step=1){
  const n=data.width,segments=(n-1)/step,side=segments+1,vertices=new Float32Array(side*side*6),indices=new Uint16Array(segments*segments*6),half=data.extentKm/2,spacing=data.extentKm/(n-1);
  let q=0,k=0;
  for(let r=0;r<n;r+=step)for(let c=0;c<n;c+=step){
    const x=-half+c*spacing,z=-half+r*spacing,y=h[r*n+c]/1000,a=Math.max(0,c-1),b=Math.min(n-1,c+1),d=Math.max(0,r-1),e=Math.min(n-1,r+1);
    const dx=(h[r*n+b]-h[r*n+a])/1000/((b-a)*spacing),dz=(h[e*n+c]-h[d*n+c])/1000/((e-d)*spacing);
    const normal=terrainMath.norm([-dx,1,-dz]);
    vertices.set([x,y,z,...normal],q);q+=6;
  }
  for(let r=0;r<segments;r++)for(let c=0;c<segments;c++){const i=r*side+c;indices.set([i,i+side,i+1,i+1,i+side,i+side+1],k);k+=6}
  return {vertices,indices,side,segments};
}
function matrixPerspective(fov,aspect,near,far){
  const f=1/Math.tan(fov/2),nf=1/(near-far);
  return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
}
function matrixLook(eye,target){
  const q=terrainMath,z=q.norm(q.subtract(eye,target)),x=q.norm(q.cross([0,1,0],z)),y=q.cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-q.dot(x,eye),-q.dot(y,eye),-q.dot(z,eye),1]);
}
function matrixMultiply(a,b){const c=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)c[i*4+j]+=a[k*4+j]*b[i*4+k];return c;}
const terrainViewer=(()=>{
  const get=id=>document.getElementById(id),q=terrainMath;let scene=null,token=0,requestCallback=null;
  const c=get("terrainCanvas"),screen=get("terrainView"),status=get("terrainStatus"),map=get("terrainMap"),keys=new Set();let prevTime=0;
  const presets={night:{sun:[-.25,.45,-.2],fog:[.055,.10,.19],sky:"linear-gradient(#07101f,#1d3653 65%,#46516d)",tint:[.35,.47,.75]},dawn:{sun:[-.7,.34,-.45],fog:[.50,.48,.48],sky:"linear-gradient(#263b57 0%,#bda0a0 58%,#e9c092 100%)",tint:[1.16,.91,.75]},day:{sun:[-.42,.82,-.4],fog:[.55,.68,.73],sky:"linear-gradient(#163f6a 0%,#7ea9c2 57%,#cbdbe1 100%)",tint:[1,1,1]},dusk:{sun:[.65,.27,.45],fog:[.52,.40,.47],sky:"linear-gradient(#1d2c48 0%,#916987 56%,#e3a082 100%)",tint:[1.17,.82,.68]}};
  const snow={Everest:5.5,Kangchenjunga:5.1,"Mont Blanc":2.9,Kilimanjaro:4.9,Denali:1.45,Fuji:2.75,Aconcagua:4.8,K2:5.15,"Ben Nevis":1.10,Kosciuszko:1.85};
  function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg)}return s}
  // Program uses terrain elevation and surface inclination; coloration and lighting are illustrative.
  function init(data,peak){
    const h=decodeElevation(data),gl=c.getContext("webgl",{antialias:true,alpha:true,premultipliedAlpha:false});
    if(!gl)throw Error("3D graphics are unavailable on this device. Guided photo expeditions are still available.");
    if(gl.isContextLost())throw Error("The graphics context was lost. Reopen the terrain to retry.");
    const step=matchMedia("(max-width: 700px)").matches?2:1,mesh=buildTerrainMesh(data,h,step);
    const vs=shader(gl,gl.VERTEX_SHADER,`
      attribute vec3 pos;attribute vec3 normal;uniform mat4 vp;varying vec3 vPos,vNormal;
      void main(){vPos=pos;vNormal=normal;gl_Position=vp*vec4(pos,1.);}
    `);
    const fs=shader(gl,gl.FRAGMENT_SHADER,`
      precision ${gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision?"highp":"mediump"} float;varying vec3 vPos,vNormal;
      uniform vec3 eye,sun,fog,tint;uniform float snowline,low,high;uniform int terrainStyle;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 n=normalize(vNormal);float h=vPos.y;float rel=clamp((h-low)/max(high-low,.05),0.,1.);float rough=noise(vPos.xz*11.)*.7+noise(vPos.xz*28.)*.3;
      vec3 green=mix(vec3(.16,.23,.18),vec3(.34,.40,.30),rel);vec3 rock=mix(vec3(.32,.30,.27),vec3(.60,.57,.50),rough);
      float barren=smoothstep(snowline-2.2,snowline-.45,h);float slope=1.-n.y;float snow=smoothstep(snowline-.34,snowline+.25,h)*smoothstep(.12,.66,n.y);vec3 col=mix(green,rock,max(barren,smoothstep(.23,.75,slope)));
      col=mix(col,vec3(.89,.93,.95),snow);col*=.86+rough*.2;
      if(terrainStyle==1){col=mix(vec3(.14,.30,.31),vec3(.89,.74,.43),rel);float contour=1.-smoothstep(.025,.085,abs(fract(h*4.)-.5));col=mix(col,vec3(.10,.16,.18),contour*.6);}
      float diffuse=max(.10,dot(n,normalize(sun)));float lighting=.37+diffuse*.78;col*=lighting*tint;
      float dist=length(eye-vPos);float atmosphere=1.-exp(-dist*.026);col=mix(col,fog,atmosphere*.82);
      gl_FragColor=vec4(col,1.);}
    `);
    const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    const attrs={pos:gl.getAttribLocation(prog,"pos"),normal:gl.getAttribLocation(prog,"normal")},u={};for(const name of ["vp","eye","sun","fog","tint","snowline","low","high","terrainStyle"])u[name]=gl.getUniformLocation(prog,name);
    scene={data,peak,h,step,gl,prog,vb,ib,attrs,u,count:mesh.indices.length,mode:"orbit",yaw:-.72,pitch:.55,distance:15,target:[0,terrainSample(data,h,0,0),0],eye:[0,0,0],lookYaw:0,lookPitch:0,time:"day",style:0,dirty:true,drag:null};
    get("terrainHeight").textContent=peak.height;get("terrainSample").textContent="Grid spacing "+data.sampleMeters+" m source · "+(step===2?"179 m mesh · ":"")+"20 × 20 km";
    get("terrainRange").textContent=data.min.toLocaleString()+"–"+data.max.toLocaleString()+" m DEM";
    get("terrainLoading").hidden=true;c.hidden=false;get("terrainHUD").hidden=false;
    setMode("orbit");timeOfDay("day");window.expeditionWeather?.reset();get("reliefMode").setAttribute("aria-pressed","false");drawMini();resize();status.textContent="Drag to rotate · scroll or +/− to zoom";
    prevTime=performance.now();const generation=token;requestAnimationFrame(t=>frame(t,generation));
  }
  function dispose(){if(!scene)return;const {gl,vb,ib,prog}=scene;gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteProgram(prog);scene=null}
  function reset(){if(!scene)return;const s=scene;s.mode="orbit";s.yaw=-.72;s.pitch=.55;s.distance=15;s.target=[0,terrainSample(s.data,s.h,0,0,s.step),0];setMode("orbit");s.dirty=true;}
  function orbitEye(s){
    const d=s.distance,cp=Math.cos(s.pitch);
    return [s.target[0]+d*cp*Math.sin(s.yaw),s.target[1]+d*Math.sin(s.pitch),s.target[2]+d*cp*Math.cos(s.yaw)];
  }
  function setMode(mode){
    if(!scene)return;const s=scene;if(!["orbit","fly","ground"].includes(mode))return;
    if(s.mode==="orbit"&&mode!=="orbit"){
      // Move into the terrain footprint for first-person navigation, facing the summit.
      const e=orbitEye(s),half=s.data.extentKm/2-.18;
      s.eye=[q.clamp(e[0],-half,half),e[1],q.clamp(e[2],-half,half)];
      if(mode==="fly")s.eye[1]=Math.max(terrainSample(s.data,s.h,s.eye[0],s.eye[2],s.step)+.8,s.target[1]+1.8);
      const d=q.subtract(s.target,s.eye);s.lookYaw=Math.atan2(d[0],d[2]);s.lookPitch=q.clamp(Math.atan2(d[1],Math.hypot(d[0],d[2])),-1.25,1.25);
    }
    if(mode==="ground"){s.eye[1]=terrainSample(s.data,s.h,s.eye[0],s.eye[2],s.step)+.025;s.lookPitch=.06}
    if(mode==="orbit"&&s.mode!=="orbit"){s.target=[q.clamp(s.eye[0],-9,9),terrainSample(s.data,s.h,s.eye[0],s.eye[2],s.step),q.clamp(s.eye[2],-9,9)];s.distance=9;s.pitch=.55;s.yaw=-.72;}
    s.mode=mode;s.dirty=true;keys.clear();
    document.querySelectorAll("[data-camera]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.camera===mode)));
    get("terrainMove").hidden=mode==="orbit";get("terrainOrbitZoom").hidden=mode!=="orbit";get("terrainVertical").hidden=mode!=="fly";
    status.textContent=mode==="orbit"?"Drag to rotate · scroll or +/− to zoom":mode==="fly"?"Drag to look · WASD / arrows to fly · Q/E down/up":"Drag to look · WASD / arrows to explore near ground";
  }
  function timeOfDay(t){if(!scene||!presets[t])return;scene.time=t;screen.style.background=presets[t].sky;scene.dirty=true;document.querySelectorAll("[data-light]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.light===t)))}
  function resize(){if(!scene)return;const b=c.getBoundingClientRect(),dpi=Math.min(devicePixelRatio||1,1.75);c.width=Math.max(1,b.width*dpi|0);c.height=Math.max(1,b.height*dpi|0);scene.dirty=true}
  new ResizeObserver(resize).observe(c);
  function draw(){
    const s=scene;if(!s)return;const {gl,prog,vb,ib,attrs,u}=s;
    const eye=s.mode==="orbit"?orbitEye(s):s.eye;
    const dir=[Math.sin(s.lookYaw)*Math.cos(s.lookPitch),Math.sin(s.lookPitch),Math.cos(s.lookYaw)*Math.cos(s.lookPitch)];
    const target=s.mode==="orbit"?s.target:q.add(eye,dir);
    const p=presets[s.time],vp=matrixMultiply(matrixPerspective(Math.PI/3,c.width/c.height,.004,120),matrixLook(eye,target));
    gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.enableVertexAttribArray(attrs.pos);gl.vertexAttribPointer(attrs.pos,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(attrs.normal);gl.vertexAttribPointer(attrs.normal,3,gl.FLOAT,false,24,12);
    gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.sun,p.sun);gl.uniform3fv(u.fog,p.fog);gl.uniform3fv(u.tint,p.tint);gl.uniform1f(u.snowline,snow[s.peak.name]??3);gl.uniform1f(u.low,s.data.min/1000);gl.uniform1f(u.high,s.data.max/1000);gl.uniform1i(u.terrainStyle,s.style);gl.drawElements(gl.TRIANGLES,s.count,gl.UNSIGNED_SHORT,0);
    const ground=terrainSample(s.data,s.h,q.clamp(eye[0],-10,10),q.clamp(eye[2],-10,10),s.step);
    get("terrainAlt").textContent=Math.round(eye[1]*1000).toLocaleString()+" m";
    get("terrainGround").textContent=s.mode==="orbit"?"Summit-centred":Math.round(ground*1000).toLocaleString()+" m ground";
    const lat=s.data.latitude-(s.mode==="orbit"?s.target[2]:eye[2])/111.2,lon=s.data.longitude+(s.mode==="orbit"?s.target[0]:eye[0])/(111.2*Math.cos(s.data.latitude*Math.PI/180));
    get("terrainCoords").textContent=Math.abs(lat).toFixed(4)+"° "+(lat<0?"S":"N")+" · "+Math.abs(lon).toFixed(4)+"° "+(lon<0?"W":"E");
    drawMapPosition(eye,target);
  }
  let miniBase=null;
  function drawMini(){
    const s=scene;if(!s)return;map.width=144;map.height=144;const ctx=map.getContext("2d"),img=ctx.createImageData(144,144);
    for(let y=0;y<144;y++)for(let x=0;x<144;x++){
      const wx=x/143*20-10,wz=y/143*20-10,h=terrainSample(s.data,s.h,wx,wz)*1000,t=q.clamp((h-s.data.min)/(s.data.max-s.data.min),0,1),i=(y*144+x)*4;
      const side=terrainSample(s.data,s.h,wx-.14,wz-.14)-terrainSample(s.data,s.h,wx+.14,wz+.14),lit=q.clamp(.85+side*.24,.6,1.15),line=Math.abs(h/500-Math.round(h/500))<.027?.7:1;
      img.data[i]=(37+t*180)*lit*line;img.data[i+1]=(62+t*144)*lit*line;img.data[i+2]=(66+t*116)*lit*line;img.data[i+3]=255;
    }
    miniBase=img;ctx.putImageData(img,0,0)
  }
  function drawMapPosition(eye,target){
    if(!miniBase)return;const ctx=map.getContext("2d");ctx.putImageData(miniBase,0,0);ctx.strokeStyle="#f9dc94";ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(72,72,4,0,Math.PI*2);ctx.stroke();
    const x=q.clamp((eye[0]+10)/20*144,3,141),y=q.clamp((eye[2]+10)/20*144,3,141),v=q.norm([target[0]-eye[0],0,target[2]-eye[2]]);
    ctx.fillStyle="#fff";ctx.strokeStyle="#fff";ctx.beginPath();ctx.arc(x,y,3.3,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+v[0]*12,y+v[2]*12);ctx.stroke();
  }
  function frame(t,generation){
    if(generation!==token||!scene||screen.hidden)return;const s=scene,dt=Math.min(.045,Math.max(0,(t-prevTime)/1000));prevTime=t;
    if(s.mode!=="orbit"&&keys.size){
      const speed=s.mode==="ground"?.55:2.8,forward=(keys.has("w")||keys.has("arrowup")?1:0)-(keys.has("s")||keys.has("arrowdown")?1:0),side=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0),rise=(keys.has("e")?1:0)-(keys.has("q")?1:0);
      const dx=(Math.sin(s.lookYaw)*forward+Math.cos(s.lookYaw)*side)*speed*dt,dz=(Math.cos(s.lookYaw)*forward-Math.sin(s.lookYaw)*side)*speed*dt;
      const oldX=s.eye[0],oldZ=s.eye[2];s.eye[0]=q.clamp(oldX+dx,-9.95,9.95);s.eye[2]=q.clamp(oldZ+dz,-9.95,9.95);
      const ground=terrainSample(s.data,s.h,s.eye[0],s.eye[2],s.step);s.eye[1]=s.mode==="ground"?ground+.025:q.clamp(s.eye[1]+rise*speed*dt,ground+.08,18);s.dirty=true;
    }
    if(s.dirty){draw();s.dirty=false}requestAnimationFrame(t=>frame(t,generation));
  }
  function zoom(delta){if(!scene)return;const s=scene;if(s.mode==="orbit")s.distance=q.clamp(s.distance+delta,2,35);else if(s.mode==="fly")s.eye[1]=q.clamp(s.eye[1]-delta,terrainSample(s.data,s.h,s.eye[0],s.eye[2],s.step)+.08,18);s.dirty=true}
  c.addEventListener("pointerdown",e=>{if(!scene)return;c.focus();scene.drag={x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId);c.classList.add("drag")});
  c.addEventListener("pointermove",e=>{const s=scene;if(!s?.drag)return;const dx=e.clientX-s.drag.x,dy=e.clientY-s.drag.y;s.drag={x:e.clientX,y:e.clientY};
    if(s.mode==="orbit"){s.yaw-=dx*.006;s.pitch=q.clamp(s.pitch+dy*.006,.12,1.45)}else{s.lookYaw-=dx*.004;s.lookPitch=q.clamp(s.lookPitch-dy*.004,-1.25,1.25)}s.dirty=true});
  const end=()=>{if(scene)scene.drag=null;c.classList.remove("drag")};c.addEventListener("pointerup",end);c.addEventListener("pointercancel",end);
  c.addEventListener("wheel",e=>{if(scene){e.preventDefault();zoom(e.deltaY*.009)}},{passive:false});
  const moveKeys=new Set(["w","a","s","d","q","e","arrowup","arrowdown","arrowleft","arrowright"]);
  document.addEventListener("keydown",e=>{if(!get("gameView").hidden||screen.hidden||e.altKey||e.metaKey||e.ctrlKey)return;const key=e.key.toLowerCase();if(key==="escape"){e.preventDefault();e.stopImmediatePropagation();close();return}if(!scene)return;if(moveKeys.has(key)){e.preventDefault();if(scene.mode==="orbit"){if(key==="arrowleft"||key==="a")scene.yaw-=.08;if(key==="arrowright"||key==="d")scene.yaw+=.08;if(key==="arrowup"||key==="w")scene.pitch=q.clamp(scene.pitch+.06,.12,1.45);if(key==="arrowdown"||key==="s")scene.pitch=q.clamp(scene.pitch-.06,.12,1.45);scene.dirty=true}else keys.add(key)}if(key==="+"||key==="=")zoom(-1);if(key==="-")zoom(1)},true);
  document.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));window.addEventListener("blur",()=>keys.clear());
  for(const b of document.querySelectorAll("[data-move]")){const k=b.dataset.move;const stop=()=>keys.delete(k);b.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(k);b.setPointerCapture(e.pointerId)});b.addEventListener("pointerup",stop);b.addEventListener("pointercancel",stop);b.addEventListener("lostpointercapture",stop);}
  for(const b of document.querySelectorAll("[data-camera]"))b.addEventListener("click",()=>setMode(b.dataset.camera));
  for(const b of document.querySelectorAll("[data-light]"))b.addEventListener("click",()=>{window.expeditionWeather?.manualLight();timeOfDay(b.dataset.light)});
  get("terrainReset").onclick=reset;get("terrainNear").onclick=()=>zoom(-1.1);get("terrainFar").onclick=()=>zoom(1.1);
  get("reliefMode").onclick=()=>{if(scene){scene.style=1-scene.style;scene.dirty=true;get("reliefMode").setAttribute("aria-pressed",String(scene.style===1))}};
  c.addEventListener("webglcontextlost",e=>{e.preventDefault();dispose();get("terrainHUD").hidden=true;get("terrainLoading").hidden=false;get("terrainLoadingText").textContent="Graphics context lost. Return to the atlas and reopen the mountain."});
  function loadData(peak,id){
    if(typeof embeddedTerrain!=="undefined"&&embeddedTerrain&&embeddedTerrain[peak.name])return Promise.resolve(embeddedTerrain[peak.name]);
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{if(requestCallback?.id===id)requestCallback=null;reject(Error("Elevation data could not be loaded. Return and retry."))},20000);
      requestCallback={id,peak:peak.name,resolve:data=>{clearTimeout(timeout);resolve(data)},reject:err=>{clearTimeout(timeout);reject(err)}};
      window.parent.postMessage({type:"summits-terrain-request",peak:peak.name,request:id},tourParentOrigin)
    })
  }
  window.addEventListener("message",e=>{
    if(e.source!==window.parent||e.origin!==tourParentOrigin||!requestCallback)return;
    const d=e.data,cb=requestCallback;if(!d||d.type!=="summits-terrain-response"||d.request!==cb.id||d.peak!==cb.peak)return;
    requestCallback=null;if(d.error||!d.data)cb.reject(Error("Elevation data unavailable. Please retry."));else cb.resolve(d.data)
  });
  async function open(peak){
    const id=++token;dispose();keys.clear();screen.hidden=false;document.body.style.overflow="hidden";get("terrainName").textContent=peak.title;get("terrainRegion").textContent=peak.range;c.hidden=true;get("terrainHUD").hidden=true;get("terrainLoading").hidden=false;get("terrainLoadingText").textContent="Loading recorded elevation data…";get("terrainExit").focus();
    try{const data=await loadData(peak,id);if(id!==token||screen.hidden)return;if(data.name!==peak.name)throw Error("Wrong mountain dataset");init(data,peak)}
    catch(error){if(id!==token||screen.hidden)return;dispose();get("terrainLoadingText").textContent=error.message||"Terrain could not be opened."}
  }
  function close(){if(screen.hidden)return;token++;if(requestCallback){requestCallback.reject(Error("Closed"));requestCallback=null}dispose();keys.clear();screen.hidden=true;document.body.style.overflow="";get("explore3d").focus()}
  get("terrainExit").onclick=close;
  window.terrainViewerControl={setLight:timeOfDay};return {open,close};
})();
