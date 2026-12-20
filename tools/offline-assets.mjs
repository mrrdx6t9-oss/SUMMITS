import {mkdir,copyFile,writeFile} from "node:fs/promises";
import {dirname} from "node:path";
const photos=["spring","summer","autumn","winter"];
const paths=["mark.svg",...photos.flatMap(s=>["art/"+s+".webp","art/"+s+"-mobile.webp"]),...["leopard","tahr","goose","bat"].map(id=>"art/"+id+".webp"),...["red-panda","monal","rhododendron"].map(id=>"field-notes/"+id+".webp"),...Array.from({length:10},(_,i)=>"peaks/"+i+".webp")];
for(const p of paths){await mkdir(dirname("offline-dist/"+p),{recursive:true});await copyFile("public/"+p,"offline-dist/"+p)}
await writeFile("offline-dist/index.html",'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; img-src \'self\' data:; style-src \'self\'; font-src \'self\' data:; script-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'"><title>SUMMITS Offline Learning</title><link rel="stylesheet" href="./library.css"><script defer src="./library.js"></script></head><body><div id="root"></div></body></html>');
console.log("Offline learning assets copied:",paths.length);
