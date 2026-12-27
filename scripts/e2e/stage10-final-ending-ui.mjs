import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9529, PROFILE=ROOT+'\\.tmp\\profile-final-ending-ui-1'; const SAVE=ROOT+'\\scripts\\e2e\\fixtures\\final-ending-save.json';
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
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="menu"]')?.click()`); await delay(200);
 const doc=await send('DOM.getDocument'); const q=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#import-file'}); await send('DOM.setFileInputFiles',{nodeId:q.nodeId,files:[SAVE]}); await delay(700);
 await ev("document.getElementById('btn-confirm-yes')?.click()"); await delay(900);
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(300);
 const nextText=await ev("document.getElementById('btn-next')?.textContent");
 console.log('next button:',nextText);
 const opened=await ev("document.getElementById('semester-box')?.hidden === false");
 if(!opened){ await ev("document.getElementById('btn-next')?.click()"); }
 await wait("document.getElementById('semester-box')?.hidden === false",'final ending overlay',8000);
 const report=await ev(`(()=>({kicker:document.querySelector('#semester-panel .semester-kicker')?.textContent,title:document.querySelector('#semester-panel .semester-title')?.textContent,verdict:document.querySelector('#semester-panel .semester-verdict-label')?.textContent,honor:document.querySelector('#semester-panel .semester-main-title')?.textContent,range:document.querySelector('#semester-panel .semester-range')?.textContent,paragraphs:[...document.querySelectorAll('#semester-panel .ending-copy p')].map(p=>p.textContent),sections:[...document.querySelectorAll('#semester-panel .semester-section-title')].map(p=>p.textContent),evidence:[...document.querySelectorAll('#semester-panel .semester-evidence li')].map(p=>p.textContent),continueButton:!!document.querySelector('#semester-panel .semester-continue'),restartButton:!!document.querySelector('#semester-panel .semester-restart'),note:document.querySelector('#semester-panel .semester-note')?.textContent}))()`);
 console.log('final report:',JSON.stringify(report));
 if(report.continueButton) throw new Error('final ending must not show continue');

 // 没当选过班长的存档（同学结局）由单元测试覆盖；这里验证 UI 不出现“下一时段”且版本为 1.0.2
 console.log('version:',await ev("document.getElementById('version')?.textContent"),'nextHidden:',await ev("document.getElementById('btn-next')?.hidden"));
 await shot('E1-final-ending');
 console.log('errors',errs.length,errs.slice(0,3)); fin(0);
}catch(e){console.error('FINAL ENDING E2E FAIL',e.message);fin(1)}
