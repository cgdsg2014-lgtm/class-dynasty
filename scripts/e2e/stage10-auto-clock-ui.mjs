import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9525, PROFILE=ROOT+'\\.tmp\\profile-auto-clock-ui-1'; const SAVE=ROOT+'\\scripts\\e2e\\fixtures\\evening-clock-save.json';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
try{
 let p; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)}
 const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails?.text??'exception'); if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));};
 const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
 const wait=async(expr,label,t=20000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(150);} throw new Error('timeout '+label);};
 await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable'); await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/'}); await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(600);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 const before=await ev("({clock:document.getElementById('clock-time')?.textContent,nextHidden:document.getElementById('btn-next')?.hidden,sleepHidden:document.getElementById('btn-sleep')?.hidden,classState:document.getElementById('class-state')?.textContent,period:document.getElementById('period')?.textContent})");
 await delay(2500);
 const after=await ev("({clock:document.getElementById('clock-time')?.textContent,nextHidden:document.getElementById('btn-next')?.hidden,sleepHidden:document.getElementById('btn-sleep')?.hidden,classState:document.getElementById('class-state')?.textContent,period:document.getElementById('period')?.textContent})");
 console.log('auto initial:', JSON.stringify({before,after}));
 if (await ev("document.getElementById('clock-time')?.textContent === '07:30'")) throw new Error('auto clock did not advance');
 // import 18:05 evening fixture; then clock should advance in afterSchool and sleep must be available
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="menu"]')?.click()`); await delay(200);
 const doc=await send('DOM.getDocument'); const q=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#import-file'}); await send('DOM.setFileInputFiles',{nodeId:q.nodeId,files:[SAVE]}); await delay(700);
 await ev("document.getElementById('btn-confirm-yes')?.click()"); await delay(900);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 const evening=await ev("({day:document.getElementById('day')?.textContent,period:document.getElementById('period')?.textContent,clock:document.getElementById('clock-time')?.textContent,nextHidden:document.getElementById('btn-next')?.hidden,sleepHidden:document.getElementById('btn-sleep')?.hidden,sleepText:document.getElementById('btn-sleep')?.textContent,sleepDisabled:document.getElementById('btn-sleep')?.disabled,classState:document.getElementById('class-state')?.textContent})");
 console.log('evening (far from bed):', JSON.stringify(evening));
 // 必须走到床边才能睡：先在远处点一次睡觉按钮，不应生效。
 await ev("document.getElementById('btn-sleep')?.click()"); await delay(400);
 console.log('still day1 far from bed:', await ev("document.getElementById('day')?.textContent"));
 const canvas=await ev(`(()=>{const c=document.querySelector('#game-root canvas');const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
 const bx=canvas.x+canvas.w*(160/512), by=canvas.y+canvas.h*(205/288);
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:bx,y:by});
 await send('Input.dispatchMouseEvent',{type:'mousePressed',x:bx,y:by,button:'left',clickCount:1});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:bx,y:by,button:'left',clickCount:1});
 await wait("document.getElementById('btn-sleep')?.textContent.includes('睡觉，进入下一天') && document.getElementById('btn-sleep')?.disabled === false",'walk near bed',9000);
 console.log('at bed:', JSON.stringify(await ev("({clock:document.getElementById('clock-time')?.textContent,sleepText:document.getElementById('btn-sleep')?.textContent,sleepDisabled:document.getElementById('btn-sleep')?.disabled})")));
 await ev("document.getElementById('btn-sleep')?.click()"); await delay(1000);
 const woke=await ev("({day:document.getElementById('day')?.textContent,period:document.getElementById('period')?.textContent,clock:document.getElementById('clock-time')?.textContent,nextHidden:document.getElementById('btn-next')?.hidden,sleepHidden:document.getElementById('btn-sleep')?.hidden,ap:document.getElementById('ap')?.textContent,energy:document.getElementById('energy')?.textContent})");
 console.log('after sleep:', JSON.stringify(woke));
 console.log('errors',errs.length,errs.slice(0,3)); fin(0);
}catch(e){console.error('AUTO CLOCK E2E FAIL',e.message);fin(1)}
