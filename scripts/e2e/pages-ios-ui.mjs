import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9530, PROFILE=ROOT+'\\.tmp\\profile-pages-ios-1';
const URL='https://cgdsg2014-lgtm.github.io/class-dynasty/';
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let errsGlobal=[]; let failedGlobal=[]; let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
try{
 let p; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)}
 const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=errsGlobal; const failed=failedGlobal;
 ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails?.text??'exception'); if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' ')); if(m.method==='Network.loadingFailed') failed.push(m.params.errorText);};
 const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
 const wait=async(expr,label,t=30000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(200);} throw new Error('timeout '+label);};
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(ROOT+`\\.tmp\\landscape-shots\\${name}.png`,Buffer.from(r.data,'base64')); console.log('shot',name);};
 await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
 await send('Emulation.setUserAgentOverride',{userAgent:UA,platform:'iPhone',acceptLanguage:'zh-CN'});
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:URL});
 await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'live boot',150000); await delay(800);
 await wait("document.getElementById('pwa-status')?.textContent.includes('已缓存') || document.getElementById('pwa-status')?.textContent.includes('离线')",'sw',40000);
 console.log('landscape:', JSON.stringify(await ev(`({version:document.getElementById('version')?.textContent,sw:document.getElementById('pwa-status')?.textContent,iosHintHidden:document.getElementById('ios-install-hint')?.hidden,rotateDisplay:getComputedStyle(document.getElementById('rotate-hint')).display,granted:(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true),scope:(navigator.serviceWorker?.controller?.scriptURL||'')})`)));
 await ev("document.querySelector('.hud-btn[data-drawer-tab=\"menu\"]')?.click()"); await delay(350);
 console.log('menu ios hint:', JSON.stringify(await ev(`({hidden:document.getElementById('ios-install-hint')?.hidden,text:document.getElementById('ios-install-hint')?.innerText})`)));
 await shot('P1-pages-ios-landscape');
 await shot('P2-pages-ios-menu');
 // cancel by dismiss
 await ev("document.getElementById('btn-ios-install-dismiss')?.click()"); await delay(150);
 console.log('dismissed:', await ev("document.getElementById('ios-install-hint')?.hidden === true"));
 // portrait => rotate hint
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true,screenOrientation:{type:'portraitPrimary',angle:0}});
 await delay(500);
 console.log('portrait:', JSON.stringify(await ev(`({inner:[innerWidth,innerHeight],coarse:window.matchMedia('(orientation: portrait) and (pointer: coarse)').matches,rotateDisplay:getComputedStyle(document.getElementById('rotate-hint')).display})`)));
 await shot('P3-pages-ios-portrait');
 console.log('errors',errs.length,errs.slice(0,3),'failed',failed.length,failed.slice(0,3));
 ws.close(); fin(0);
}catch(e){console.error('PAGES IOS E2E FAIL',e.message); console.error('errs', errsGlobal.slice(0,10)); console.error('failed', failedGlobal.slice(0,10)); try{const st=await ev2("document.getElementById('boot-status')?.textContent + ' | ' + document.getElementById('pwa-status')?.textContent + ' | ' + document.body.innerText.slice(0,200)"); console.error('state', st);}catch{} fin(1)}
