import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(p,'utf8');
const manifest=JSON.parse(read('public/app.webmanifest'));
assert.equal(manifest.start_url,'/?workspace=learning');
assert.equal(manifest.display,'standalone');
for(const icon of manifest.icons)assert(fs.existsSync('public'+icon.src));
const requests=[],handlers={},cached=[],network=[];
const origin='https://example.test';
vm.runInNewContext(read('public/sw.js'),{
 self:{location:{origin},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},
 URL,
 caches:{open:()=>Promise.resolve({addAll:urls=>{cached.push(...urls);return Promise.resolve()}}),match:url=>Promise.resolve('offline:'+url),keys:()=>Promise.resolve([])},
 fetch:req=>{network.push(req);return Promise.reject(new Error('Offline'))}
});
let installing;handlers.install({waitUntil:p=>installing=p});await installing;
assert(cached.includes('/offline.html'));assert(cached.every(url=>!url.startsWith('/api/')&&!url.includes('workspace')));
function trigger(path,method='GET',mode='navigate'){let response;handlers.fetch({request:{url:path.startsWith('https:')?path:origin+path,method,mode},respondWith:p=>{response=p}});return response;}
assert.equal(trigger('/api/expedition'),undefined);
assert.equal(trigger('/api/membership','POST'),undefined);
assert.equal(trigger('/offline.html','POST'),undefined);
assert.equal(trigger('https://other.test/'),undefined);
assert.equal(await trigger('/?workspace=learning'),'offline:/offline.html');
assert.equal(await trigger('/offline.js','GET','script'),'offline:/offline.js');
assert.match(read('public/downloads.html'),/free/i);
assert.match(read('apps/android/app/src/main/java/org/summits/fourseasons/MainActivity.java'),/CustomTabsIntent/);
assert.match(read('apps/windows/Program.cs'),/UseShellExecute=true/);
for(const p of ['apps/android/app/src/main/java/org/summits/fourseasons/MainActivity.java','apps/windows/Program.cs']){
 assert.match(read(p),/summits-git-feat-premium-gateway-mrrdx6t9-7877\.vercel\.app\/\?workspace=learning/);
 assert(!read(p).includes('GEMINI_API_KEY'));
}
console.log('Manifest, local-only journal cache, network-first navigation, API cache exclusion, fixed preview origins and source-only download checks passed.');
