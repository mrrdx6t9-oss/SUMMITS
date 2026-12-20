import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {TOUR_PEAKS,createTourDocument,normalizeJournal,recordPeak,readJournal,tourJournalKey,validTourMessage} from "../src/tour/core.js";
const template=readFileSync(new URL("../src/tour/atlas.html",import.meta.url),"utf8");
const photos=JSON.parse(readFileSync(new URL("../src/peakPhotos.json",import.meta.url),"utf8"));
const origin="https://preview.example";
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
const key=tourJournalKey("test-member","test-profile"),other=tourJournalKey("test-member","second-profile");
assert.notEqual(key,other);assert.deepEqual(normalizeJournal(["Everest","Everest","unrecognized",42]),["Everest"]);
assert.deepEqual(recordPeak(storage,key,"Everest"),["Everest"]);
assert.deepEqual(readJournal(storage,other),[]);
const frame={};
assert.equal(validTourMessage({source:{},origin:"null",data:{type:"summits-tour-complete",peak:"Everest"}},frame),null);
assert.equal(validTourMessage({source:frame,origin:origin,data:{type:"summits-tour-complete",peak:"Everest"}},frame),null);
assert.equal(validTourMessage({source:frame,origin:"null",data:{type:"summits-tour-complete",peak:"invalid"}},frame),null);
assert.deepEqual(validTourMessage({source:frame,origin:"null",data:{type:"summits-tour-complete",peak:"Everest"}},frame),{type:"complete",peak:"Everest"});
assert.throws(()=>createTourDocument(template,photos,"javascript:alert(1)",[]));
assert.deepEqual(validTourMessage({source:frame,origin:"null",data:{type:"summits-terrain-request",peak:"K2",request:4}},frame),{type:"terrain",peak:"K2",request:4});
assert.equal(validTourMessage({source:frame,origin:"null",data:{type:"summits-terrain-request",peak:"../secret",request:1}},frame),null);
const html=createTourDocument(template,photos,origin,readJournal(storage,key));
assert.doesNotMatch(html,/__PHOTOS__|__JOURNAL__|__PARENT_ORIGIN__|__IMAGE_ORIGIN__/);
assert.match(html,/img-src https:\/\/preview\.example/);
for(const name of TOUR_PEAKS)assert.ok(html.includes(origin+photos[name].src.slice(1)));
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class Element{
 constructor(id=""){this.id=id;this.style={};this.attrs={};this.children=[];this.listeners={};this.hidden=["journey","log"].includes(id);this.classList={add(){},remove(){},toggle(){}}}
 setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}append(v){this.children.push(v)}replaceChildren(){this.children=[]}addEventListener(k,v){this.listeners[k]=v}focus(){}getBoundingClientRect(){return {width:780,height:430}}getContext(t){if(t==="webgl")return null;return {fillRect(){},beginPath(){},lineTo(){},moveTo(){},closePath(){},fill(){},getImageData(){return {data:new Uint8ClampedArray(1024*512*4)}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(q){assert(q.data.some(v=>v>0))}}}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element(id));return els.get(id)};
const messages=[],ctx=vm.createContext({Math,console,Uint8ClampedArray,devicePixelRatio:1,window:{parent:{postMessage:(d,o)=>messages.push([d,o])}},document:{getElementById:get,createElement:()=>new Element(),body:{style:{}},addEventListener(){}},matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}},requestAnimationFrame(){}});
vm.runInContext(script,ctx);
assert.equal(get("peakName").textContent,"Mount Everest");assert.equal(get("rail").children.length,10);
assert.equal(get("logCount").textContent,1);
vm.runInContext("draw()",ctx);get("rail").children[4].onclick();assert.equal(get("peakName").textContent,"Denali");
get("begin").onclick();assert.equal(get("journey").hidden,false);assert.match(get("jTitle").textContent,/Tundra/);
for(let i=0;i<4;i++)get("next").onclick();
assert.equal(get("jTitle").textContent,"Summit reached.");assert.equal(get("logCount").textContent,2);
assert.equal(messages.length,1);assert.equal(messages[0][0].type,"summits-tour-complete");assert.equal(messages[0][0].peak,"Denali");assert.equal(messages[0][1],origin);
get("next").onclick();assert.equal(get("journey").hidden,true);
get("showLog").onclick();assert.equal(get("log").hidden,false);get("closeLog").onclick();assert.equal(get("log").hidden,true);
get("zoomIn").onclick();assert(vm.runInContext("zoom>1",ctx));get("reset").onclick();assert(vm.runInContext("zoom===1",ctx));
console.log("Tour: 10 destinations, scoped browser journal, strict iframe messages, safe asset origins, canvas fallback, navigation and completion passed.");
