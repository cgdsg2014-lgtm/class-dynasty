import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9530, PROFILE=ROOT+'\\.tmp\\profile-year-review-ui-1'; const SAVE=ROOT+'\\scripts\\e2e\\fixtures\\year-review-save.json';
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
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(300);
 console.log('next button:',await ev("document.getElementById('btn-next')?.textContent"));
 await ev("document.getElementById('btn-next')?.click()");
 await wait("document.getElementById('semester-box')?.hidden === false",'year review overlay',8000);
 const year=await ev(`(()=>({kicker:document.querySelector('#semester-panel .semester-kicker')?.textContent,title:document.querySelector('#semester-panel .semester-title')?.textContent,verdict:document.querySelector('#semester-panel .semester-verdict-label')?.textContent,continueText:document.querySelector('#semester-panel .semester-continue')?.textContent,evidence:[...document.querySelectorAll('#semester-panel .semester-evidence li')].map(p=>p.textContent),hasRestart:!!document.querySelector('#semester-panel .semester-restart')}))()`);
 console.log('year review:',JSON.stringify(year));
 if (!year.continueText?.includes('进入第 2 学年')) throw new Error('year review must continue to year 2');
 await ev("document.querySelector('#semester-panel .semester-continue')?.click()");
 await wait("document.getElementById('semester-box')?.hidden === true",'continue to year 2',8000);
 const next=await ev("({day:document.getElementById('day')?.textContent,period:document.getElementById('period')?.textContent,nextText:document.getElementById('btn-next')?.textContent})");
 console.log('after year review continue:',JSON.stringify(next));
 if (next.day !== '第 41 天') throw new Error('expected day 41 after year 1 review');
 console.log('errors',errs.length,errs.slice(0,3)); fin(0);
}catch(e){console.error('YEAR REVIEW E2E FAIL',e.message);fin(1)}
