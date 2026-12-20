import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {TOUR_PEAKS,terrainSlug,createTourDocument} from "../src/tour/core.js";
const src=fs.readFileSync(new URL("../src/tour/terrain.js",import.meta.url),"utf8");
const ctx=vm.createContext({atob,console});
vm.runInContext(src.split("const terrainViewer=")[0]+"\n globalThis.test={decodeElevation,terrainSample,buildTerrainMesh,matrixLook,matrixPerspective,matrixMultiply};",ctx);
const {decodeElevation,terrainSample,buildTerrainMesh,matrixLook,matrixPerspective,matrixMultiply}=ctx.test;
for(const peak of TOUR_PEAKS){
 const d=JSON.parse(fs.readFileSync(new URL("../public/terrain/"+terrainSlug(peak)+".json",import.meta.url),"utf8"));
 assert.equal(d.name,peak);const h=decodeElevation(d);assert.equal(h.length,50625);assert.equal(terrainSample(d,h,0,0),d.center/1000);
 for(const step of [1,2]){const m=buildTerrainMesh(d,h,step);assert.equal(m.indices.length,6*(224/step)**2);assert.equal(m.vertices.length,6*(224/step+1)**2);assert(m.indices.every(i=>i<m.side*m.side));assert(m.vertices.every(Number.isFinite));assert(Math.abs(Math.hypot(...m.vertices.slice(3,6))-1)<.00001);assert.equal(terrainSample(d,h,-10,-10,step),h[0]/1000);}
 assert(d.max-d.min>500);assert.throws(()=>decodeElevation({...d,min:d.min-1}));console.log(peak+": "+d.min+"–"+d.max+" m; both mesh resolutions validated");
}
const m=matrixMultiply(matrixPerspective(Math.PI/3,1,.004,120),matrixLook([0,3,10],[0,0,0]));
assert(m.every(Number.isFinite));assert(Math.abs(m[12])<.0001);assert(Math.abs(m[13])<.0001);assert(m[15]>0);
const template=fs.readFileSync(new URL("../src/tour/atlas.html",import.meta.url),"utf8"),photos=JSON.parse(fs.readFileSync(new URL("../src/peakPhotos.json",import.meta.url),"utf8"));
const doc=createTourDocument(template,photos,"https://preview.example",[],src);assert.doesNotMatch(doc,/__(PHOTOS|PARENT_ORIGIN|TERRAIN_CODE|EMBEDDED_TERRAIN|IMAGE_ORIGIN|JOURNAL)__/);new vm.Script(doc.match(/<script>([\s\S]*?)<\/script>/)[1]);
console.log("Terrain dataset integrity, triangulation, normals, projection and generated document passed.");
