import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises';
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9503, PROFILE='E:/班级王朝/.tmp/profile-teacher';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
try{ let p; for(let i=0;i<100;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)} const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0;const pend=new Map();const errs=[]; ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id!==undefined){const w=pend.get(m.id);if(w){pend.delete(m.id);w.resolve(m.result)}}else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '))}; const send=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,{resolve:res});ws.send(JSON.stringify({id:i,method,params}))}); const ev=async e=>(await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true})).result.value;
 await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'}); for(let i=0;i<120;i++){if(await ev("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'"))break;await delay(200)} await delay(500);
 await ev(`document.querySelector('.drawer-tab[data-drawer-tab="menu"]')?.click()`); await delay(150); await ev(`document.getElementById('btn-new').click()`); await delay(150); await ev(`document.getElementById('btn-confirm-yes').click()`); await delay(500); await ev(`document.getElementById('btn-drawer-close')?.click()`); await delay(250);
 console.log('marker before', JSON.stringify(await ev(`(()=>{const m=document.getElementById('teacher-marker');return {text:m.innerText.replace(/\\s+/g,' '),role:m.getAttribute('role'),pe:getComputedStyle(m).pointerEvents};})()`)));
 await ev(`document.getElementById('teacher-marker').click()`); await delay(300);
 console.log('teacher card', JSON.stringify(await ev(`(()=>{const b=document.getElementById('dialogue-box');return {open:b.classList.contains('is-open'),title:b.querySelector('.dialogue-title')?.textContent,role:b.querySelector('.dialogue-role')?.textContent,text:b.querySelector('.dialogue-text')?.textContent,choices:b.querySelectorAll('.dialogue-choice').length,close:!!b.querySelector('.close-btn')};})()`)));
 await ev(`document.querySelector('#dialogue-box .close-btn')?.click()`); await delay(200);
 console.log('closed', await ev(`document.getElementById('dialogue-box').classList.contains('is-open')`));
 // guide lesson line uses teacher name
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="guide"]')?.click()`); await delay(250);
 console.log('guide lesson', await ev(`document.querySelector('.guide-lesson')?.innerText`));
 console.log('errors',errs.length,errs.slice(0,3)); fin(0);
}catch(e){console.error('TEACHER CARD E2E FAIL',e.message);fin(1)}
