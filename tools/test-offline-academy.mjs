import fs from "node:fs";import vm from "node:vm";import assert from "node:assert/strict";
const context=vm.createContext({});
const lessons=vm.runInContext(fs.readFileSync("apps/offline/content.js","utf8")+"\nLESSONS",context);
assert.equal(lessons.length,24);assert.equal(new Set(lessons.map(l=>l[0])).size,24);
for(let i=1;i<=12;i++)assert.equal(lessons.filter(l=>l[1]===i).length,2);
for(const l of lessons){assert.equal(l.length,11);assert(fs.existsSync("public/"+l[4]));assert.equal(l[9].length,3);for(const [q,options,correct,explain] of l[9]){assert(q&&explain);assert(options.length>=2);assert(correct>=0&&correct<options.length);assert.equal(new Set(options).size,options.length)}}
assert.equal(lessons.flatMap(l=>l[9]).length,72);
const js=fs.readFileSync("apps/offline/academy.js","utf8");
assert(js.includes("localStorage.setItem"));assert(js.includes("submitted||answers.filter"));assert(js.includes("isRecall"));assert(js.includes("[1,3,7,14,30]"));
const html=fs.readFileSync("apps/offline/index.html","utf8");assert(html.includes("connect-src 'none'"));assert(html.includes("Curated offline practice"));
console.log("24 unique lessons, 12 divisions, 72 valid question records, shipped image paths, local-only data controls and CSP verified.");
