import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9513, PROFILE=ROOT+'\\.tmp\\profile-promise-ui-1';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
try{
 let p; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)}
 const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));};
 const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
 const wait=async(expr,label,t=20000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(150);} throw new Error('timeout '+label);};
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(ROOT+`\\.tmp\\landscape-shots\\${name}.png`,Buffer.from(r.data,'base64')); console.log('shot',name);};
 const panel=()=>ev(`(()=>{const secs=[...document.querySelectorAll('.class-section')];const s=secs.find(x=>x.innerText.includes('竞选 / 谋略'));return {section:s?s.innerText.replace(/\\s+/g,' '):null,ap:document.getElementById('ap')?.textContent,forecastA:document.querySelector('.forecast-card[data-voter-id="npc-a"] .forecast-reason')?.textContent};})()`);
 await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'}); await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(600);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="class"]')?.click()`); await delay(350);
 console.log('before declare:', JSON.stringify(await panel()));
 await ev(`document.querySelector('.platform-declare[data-platform="study"]')?.click()`); await delay(400);
 console.log('after declare:', JSON.stringify(await panel()));
 console.log('promise buttons:', JSON.stringify(await ev(`[...document.querySelectorAll('.promise-btn')].map(b=>({npc:b.dataset.promiseNpc,disabled:b.disabled,text:b.textContent}))`)));
 await shot('P1-promise-panel-before');
 await ev(`document.querySelector('.promise-btn[data-promise-npc="npc-a"]')?.click()`); await delay(400);
 console.log('after promise A:', JSON.stringify(await panel()));
 await shot('P2-promise-panel-pending');
 // fulfill: close drawer, go actions -> corridor -> library -> study
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(150);
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="actions"]')?.click()`); await delay(200);
 await ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('走廊'))?.click()"); await delay(350);
 await ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('图书馆'))?.click()"); await delay(350);
 console.log('actions at library:', JSON.stringify(await ev(`[...document.querySelectorAll('.action-item')].map(li=>({id:li.dataset.actionId,disabled:li.querySelector('.action-btn')?.disabled,reason:li.querySelector('.reason')?.textContent||null}))`)));
 await ev(`document.querySelector('.action-btn[data-action-id="study-library"]')?.click()`); await delay(500);
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="class"]')?.click()`); await delay(400);
 console.log('after fulfill:', JSON.stringify(await panel()));
 await shot('P3-promise-panel-fulfilled');
 console.log('errors',errs.length,errs.slice(0,5)); fin(0);
}catch(e){console.error('PROMISE UI E2E FAIL',e.message);fin(1)}
