import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const EVENT_SAVE=ROOT+'\\scripts\\e2e\\fixtures\\teacher-event-clock-save.json'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9522, PROFILE=ROOT+'\\.tmp\\profile-teacher-events-ui-1';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
try{
 let p; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)}
 const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails?.text??'exception'); if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));};
 const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
 const wait=async(expr,label,t=20000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(150);} throw new Error('timeout '+label);};
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(ROOT+`\\.tmp\\landscape-shots\\${name}.png`,Buffer.from(r.data,'base64')); console.log('shot',name);};
 await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable'); await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/'}); await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(600);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 // 自动时钟：导入第二周周一 13:29 的存档，1 秒后 13:30 自动进入下午并触发数学课小帮手。
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="menu"]')?.click()`); await delay(200);
 const doc=await send('DOM.getDocument'); const q=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#import-file'}); await send('DOM.setFileInputFiles',{nodeId:q.nodeId,files:[EVENT_SAVE]}); await delay(700);
 await ev("document.getElementById('btn-confirm-yes')?.click()"); await delay(900);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 await wait("document.getElementById('event-box')?.classList.contains('is-open')",'teacher event',12000);
 console.log('event:', JSON.stringify(await ev(`(()=>{const box=document.getElementById('event-box');return {open:box?.classList.contains('is-open'),title:document.getElementById('event-panel')?.querySelector('.event-title')?.textContent,buttons:[...document.querySelectorAll('.event-choice')].map(b=>({id:b.dataset.choiceId,label:b.textContent,disabled:b.disabled}))};})()`)));
 await shot('T1-teacher-event');
 await ev(`document.querySelector('.event-choice[data-choice-id="math-help"]')?.click()`); await delay(600);
 console.log('after teacher event:', JSON.stringify(await ev(`({eventOpen:document.getElementById('event-box')?.classList.contains('is-open'),log:[...document.querySelectorAll('#log li')].slice(-3).map(e=>e.textContent)})`)));
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="class"]')?.click()`); await delay(400);
 await ev(`(()=>{const d=[...document.querySelectorAll('#council-panel details.class-fold')].find(x=>x.querySelector('summary')?.textContent.includes('日常出勤'));d?.querySelector('summary')?.click();})()`); await delay(250);
 console.log('teacher note:', JSON.stringify(await ev(`(()=>{const d=[...document.querySelectorAll('#council-panel details.class-fold')].find(x=>x.querySelector('summary')?.textContent.includes('日常出勤'));return {open:d?.open,note:[...d?.querySelectorAll('p')??[]].map(p=>p.textContent).filter(t=>t.includes('数学课：')||t.includes('陈老师'))};})()`)));
 await shot('T2-teacher-note');
 console.log('errors',errs.length,errs.slice(0,5)); fin(0);
}catch(e){console.error('TEACHER EVENTS E2E FAIL',e.message);fin(1)}
