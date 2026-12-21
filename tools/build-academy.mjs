// Web-only QA preview, reusing the optimized public images. Native builds embed their own pack.
import fs from "node:fs";
import {peaks} from "../src/data.js";
import {formationExamples,mountainRegions} from "../src/worldData.js";
const read=name=>JSON.parse(fs.readFileSync("src/"+name,"utf8")),atlas=[];
for(const [title,m] of Object.entries(read("peakPhotos.json"))){const p=peaks.find(x=>x.name===title);if(!p)throw Error("Peak metadata missing: "+title);atlas.push({id:"peak-"+atlas.length,title,group:"Ten summit atlas",caption:p.height.toLocaleString("en-US")+" m · "+p.range+(title==="Mont Blanc"?" · 2023 survey":""),path:m.src.replace("./",""),author:m.author,url:m.url,license:m.license,terms:m.terms})}
for(const m of read("worldPhotos.json")){const p=[...formationExamples,...mountainRegions].find(x=>x.photo===m.id);atlas.push({id:"world-"+m.id,title:p?.name||m.id,group:"Global mountain regions",caption:p?.caption||m.id,path:"world/"+m.id+".webp",author:m.author,url:m.url,license:m.license,terms:m.terms})}
for(const m of read("fieldPhotos.json"))atlas.push({id:"field-"+m.id,title:m.caption,group:"Sikkim field notes",caption:m.caption,path:"field-notes/"+m.id+(m.fullWidth?"-4k":"")+".webp",author:m.author,url:m.url,license:m.license,terms:m.terms});
const captions={spring:"Mountain stream in a green valley",summer:"Alpine lake",autumn:"Autumn forest and mountains",winter:"Snow-covered mountain summit",trees:"Sunlight on forest floor",tahr:"Himalayan tahr",leopard:"Snow leopard",goose:"Bar-headed geese",glacier:"Crevasses in glacial ice",everest:"Himalayan skyline",bat:"Bat at rest",vol:"Volcanic eruption",bio:"Misty mountain forest",cave:"Limestone cave",astro:"Milky Way over mountains"};
const credits=Object.fromEntries([...fs.readFileSync("src/Seasons.jsx","utf8").matchAll(/(\w+):\s*"(https:\/\/unsplash\.com\/photos\/[^"]+)"/g)].map(x=>[x[1],x[2]]));
for(const [id,caption] of Object.entries(captions))if(credits[id])atlas.push({id:"art-"+id,title:caption,group:"Seasonal landscapes & wildlife",caption,path:"art/"+id+".webp",author:"Photographer on source page",license:"Unsplash License",terms:"https://unsplash.com/license",url:credits[id]});
for(const p of atlas)if(!fs.existsSync("public/"+p.path))throw new Error("Missing atlas plate: "+p.path);
const dir="dist/academy-preview";fs.mkdirSync(dir,{recursive:true});fs.cpSync("apps/offline/fonts",dir+"/fonts",{recursive:true});
for(const p of ["index.html","style.css","content.js","academy.js"]){let data=fs.readFileSync("apps/offline/"+p,"utf8");if(p==="style.css")data=data.replaceAll("media/fonts/","fonts/");else if(p!=="content.js")data=data.replaceAll("media/","/");fs.writeFileSync(dir+"/"+p,data)}
fs.writeFileSync(dir+"/atlas.js","const ATLAS="+JSON.stringify(atlas)+";\n");
fs.writeFileSync(dir+"/films.js","const FILMS="+fs.readFileSync("apps/offline/films.json","utf8")+";\n");
console.log("Built Offline Academy web QA preview with "+atlas.length+" credited plates.");
