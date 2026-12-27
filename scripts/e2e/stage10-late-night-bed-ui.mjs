import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9528, PROFILE=ROOT+'\\.tmp\\profile-late-night-bed-ui-1'; const SAVE=ROOT+'\\scripts\\e2e\\fixtures\\late-night-save.json';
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
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="menu"]')?.click()`); await delay(200);
 const doc=await send('DOM.getDocument'); const q=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#import-file'}); await send('DOM.setFileInputFiles',{nodeId:q.nodeId,files:[SAVE]}); await delay(700);
 await ev("document.getElementById('btn-confirm-yes')?.click()"); await delay(900);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 await wait("document.getElementById('clock-time')?.textContent === '21:59'",'clock 21:59',8000);
 const far=await ev("({day:document.getElementById('day')?.textContent,clock:document.getElementById('clock-time')?.textContent,sleepText:document.getElementById('btn-sleep')?.textContent,sleepDisabled:document.getElementById('btn-sleep')?.disabled,loc:document.getElementById('location-name')?.textContent})");
 await delay(4200);
 const still=await ev("({day:document.getElementById('day')?.textContent,clock:document.getElementById('clock-time')?.textContent,sleepText:document.getElementById('btn-sleep')?.textContent,sleepDisabled:document.getElementById('btn-sleep')?.disabled})");
 console.log('21:59 far from bed:', JSON.stringify({far,still}));
 if (still.day !== '第 1 天') throw new Error('far from bed auto-slept at 22:00');
 const canvas=await ev(`(()=>{const c=document.querySelector('#game-root canvas');const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
 const bx=canvas.x+canvas.w*(160/512), by=canvas.y+canvas.h*(205/288);
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:bx,y:by});
 await send('Input.dispatchMouseEvent',{type:'mousePressed',x:bx,y:by,button:'left',clickCount:1});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:bx,y:by,button:'left',clickCount:1});
 await wait("document.getElementById('day')?.textContent === '第 2 天'",'forced sleep after reaching bed',9000);
 console.log('after reaching bed at 22:00:', JSON.stringify(await ev("({day:document.getElementById('day')?.textContent,period:document.getElementById('period')?.textContent,clock:document.getElementById('clock-time')?.textContent,ap:document.getElementById('ap')?.textContent,energy:document.getElementById('energy')?.textContent})")));
 console.log('errors',errs.length,errs.slice(0,3)); fin(0);
}catch(e){console.error('LATE NIGHT BED E2E FAIL',e.message);fin(1)}
