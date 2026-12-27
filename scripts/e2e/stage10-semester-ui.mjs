import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import path from 'node:path';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9504, PROFILE=ROOT+'\\.tmp\\profile-semester-ui'; const SAVE=ROOT+'\\.tmp\\semester-end-save.json';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
try{
 let p; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)}
 const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));};
 const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
 const wait=async(expr,label,t=20000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(150);} throw new Error('timeout '+label);};
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'}); (await import('node:fs')).writeFileSync(ROOT+`\\.tmp\\landscape-shots\\${name}.png`,Buffer.from(r.data,'base64')); console.log('shot',name);};
 await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable'); await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'}); await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(500);
 await ev(`document.querySelector('.drawer-tab[data-drawer-tab="menu"]')?.click()`); await delay(200);
 // import fixture through the real file input
 const doc=await send('DOM.getDocument'); const q=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#import-file'});
 await send('DOM.setFileInputFiles',{nodeId:q.nodeId,files:[SAVE]});
 await wait("!document.getElementById('confirm-bar').hidden",'import confirm'); await delay(200);
 console.log('import confirm:', await ev("document.getElementById('confirm-text').textContent"));
 await ev("document.getElementById('btn-confirm-yes').click()"); await delay(900);
 await wait("document.getElementById('period')?.textContent === '放学后'",'imported afternoon');
 console.log('after import:', JSON.stringify(await ev(`(()=>({day:document.getElementById('day')?.textContent||document.getElementById('week')?.textContent,period:document.getElementById('period').textContent,next:document.getElementById('btn-next').textContent,nextDisabled:document.getElementById('btn-next').disabled,overlayHidden:document.getElementById('semester-box').hidden,drawerOpen:document.getElementById('drawer').classList.contains('is-open')}))()`)));
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 await shot('S1-semester-end-closed-with-reopen');
 await ev("document.getElementById('btn-next').click()"); await delay(400);
 console.log('summary open:', JSON.stringify(await ev(`(()=>{const b=document.getElementById('semester-box');return {hidden:b.hidden,grade:document.querySelector('.semester-grade')?.textContent,titles:document.querySelector('.semester-main-title')?.textContent,extra:document.querySelector('.semester-extra-titles')?.textContent||null,dims:document.querySelectorAll('.semester-dim').length,evidence:document.querySelectorAll('.semester-evidence li').length,hasContinue:!!document.querySelector('.semester-continue'),hasRestart:!!document.querySelector('.semester-restart'),score:document.querySelector('.semester-score-number')?.textContent,comment:document.querySelector('.semester-comment')?.textContent};})()`)));
 await shot('S2-semester-summary-844x390');
 // close, verify finished keeps and summary can reopen
 await ev("document.querySelector('.semester-close')?.click()"); await delay(250);
 console.log('after close:', JSON.stringify(await ev(`(()=>({overlayHidden:document.getElementById('semester-box').hidden,next:document.getElementById('btn-next').textContent,period:document.getElementById('period').textContent,nextDisabled:document.getElementById('btn-next').disabled}))()`)));
 await ev("document.getElementById('btn-next').click()"); await delay(350); console.log('reopened:', await ev("!document.getElementById('semester-box').hidden"));
 // continue to next semester
 await ev("document.querySelector('.semester-continue')?.click()"); await delay(1200);
 console.log('after continue:', JSON.stringify(await ev(`(()=>({overlayHidden:document.getElementById('semester-box').hidden,period:document.getElementById('period').textContent,day:document.getElementById('day')?.textContent||null,next:document.getElementById('btn-next').textContent,nextDisabled:document.getElementById('btn-next').disabled,eventOpen:document.getElementById('event-box').classList.contains('is-open'),logTail:[...document.querySelectorAll('#log li')].slice(-6).map(e=>e.textContent)}))()`)));
 await shot('S3-next-semester-started');
 console.log('errors',errs.length,errs.slice(0,5)); fin(0);
}catch(e){console.error('SEMESTER UI E2E FAIL',e.message);fin(1)}
