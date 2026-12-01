const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const code=ts.transpileModule(fs.readFileSync(path.resolve(__dirname,'../../src/features/auth/utils/googleWeb.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
function setup(){
 const scripts=new Map(),timers=new Set(),calls=[];
 const api={initialize:options=>calls.push(['initialize',options]),disableAutoSelect:()=>calls.push(['disableAutoSelect']),renderButton:(element,options)=>calls.push(['renderButton',options])};
 const window={};
 const document={getElementById:id=>scripts.get(id)??null,createElement:()=>{
  const handlers={};return {isConnected:false,addEventListener:(event,fn)=>handlers[event]=fn,removeEventListener:event=>delete handlers[event],remove(){scripts.delete(this.id);this.isConnected=false},emit(event){handlers[event]?.()}};
 },head:{appendChild(script){scripts.set(script.id,script);script.isConnected=true;}}};
 const exports={};vm.runInNewContext(code,{exports,window,document,Promise,Error,Math,setTimeout:fn=>{timers.add(fn);return fn},clearTimeout:fn=>timers.delete(fn)});
 const element={replaceChildren:()=>calls.push(['clear'])};
 return {helpers:exports,api,window,scripts,timers,calls,element,loaded(){window.google={accounts:{id:api}};scripts.get('cleanwise-google-identity').emit('load')}};
}
test('GIS loader deduplicates requests and uses only the official script URL',async()=>{
 const s=setup(),a=s.helpers.loadGoogleIdentity(),b=s.helpers.loadGoogleIdentity();
 assert.equal(a,b);assert.equal(s.scripts.size,1);
 assert.equal(s.scripts.values().next().value.src,'https://accounts.google.com/gsi/client');
 s.loaded();assert.equal(await a,s.api);assert.equal(s.timers.size,0);
 assert.equal(await s.helpers.loadGoogleIdentity(),s.api);
});
test('failed GIS download can be retried successfully',async()=>{
 const s=setup(),first=s.helpers.loadGoogleIdentity();
 const failed=assert.rejects(first,/GOOGLE_SCRIPT_UNAVAILABLE/);
 s.scripts.values().next().value.emit('error');await failed;
 assert.equal(s.scripts.size,0);
 const retry=s.helpers.loadGoogleIdentity();s.loaded();assert.equal(await retry,s.api);
});
test('GIS timeout rejects, removes the script, and allows retry',async()=>{
 const s=setup(),first=s.helpers.loadGoogleIdentity(),failed=assert.rejects(first,/GOOGLE_SCRIPT_UNAVAILABLE/);
 [...s.timers][0]();await failed;assert.equal(s.scripts.size,0);
 const retry=s.helpers.loadGoogleIdentity();s.loaded();assert.equal(await retry,s.api);
});
test('official popup button disables auto selection, configures once and ignores callbacks after unmount',()=>{
 const s=setup(),tokens=[];
 const detach=s.helpers.attachGoogleButton(s.api,s.element,'web-client',res=>tokens.push(res.credential),'vi',900);
 const config=s.calls.find(c=>c[0]==='initialize')[1];
 assert.equal(config.auto_select,false);assert.equal(config.ux_mode,'popup');
 assert.equal(s.calls.find(c=>c[0]==='renderButton')[1].width,400);
 config.callback({credential:'one'});assert.deepEqual(tokens,['one']);
 detach();config.callback({credential:'late'});assert.deepEqual(tokens,['one']);
 s.helpers.attachGoogleButton(s.api,s.element,'web-client',res=>tokens.push(res.credential),'en',300);
 assert.equal(s.calls.filter(c=>c[0]==='initialize').length,1);
 config.callback({credential:'two'});assert.deepEqual(tokens,['one','two']);
 assert.equal(s.calls.filter(c=>c[0]==='disableAutoSelect').length,2);
});
