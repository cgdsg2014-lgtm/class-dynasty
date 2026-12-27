import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9505, PROFILE=ROOT+'\\.tmp\\profile-invite-ui'; const SAVE=ROOT+'\\.tmp\\invitation-save.json';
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
 await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable'); await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'}); await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(500);
 await ev(`document.querySelector('.drawer-tab[data-drawer-tab="menu"]')?.click()`); await delay(200);
 const doc=await send('DOM.getDocument'); const q=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#import-file'}); await send('DOM.setFileInputFiles',{nodeId:q.nodeId,files:[SAVE]});
 await wait("!document.getElementById('confirm-bar').hidden",'import confirm'); await ev("document.getElementById('btn-confirm-yes').click()"); await delay(800);
 await wait("document.getElementById('period')?.textContent === '放学后'",'afterSchool');
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(150);
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="guide"]')?.click()`); await delay(350);
 console.log('guide invitations:', JSON.stringify(await ev(`(()=>({cards:[...document.querySelectorAll('.guide-invitation')].map(c=>({text:c.innerText.replace(/\\s+/g,' '),buttons:[...c.querySelectorAll('button')].map(b=>b.textContent)})),ap:document.getElementById('ap')?.textContent}))()`)));
 await shot('I1-guide-invitations');
 // accept A invite
 await ev("document.querySelector('.guide-invitation-accept')?.click()"); await delay(350);
 console.log('after accept:', JSON.stringify(await ev(`(()=>({accepted:[...document.querySelectorAll('.guide-invitation')].filter(c=>c.classList.contains('is-accepted')).map(c=>({text:c.innerText.replace(/\\s+/g,' '),buttons:[...c.querySelectorAll('button')].map(b=>b.textContent)})),ap:document.getElementById('ap')?.textContent,log:[...document.querySelectorAll('#log li')].slice(-2).map(e=>e.textContent)}))()`)));
 await shot('I2-guide-invitation-accepted');
 // click go to playground if shown (if not, go actions and exit)
 const goLabel = await ev("document.querySelector('.guide-invitation.is-accepted .guide-action')?.textContent || null");
 console.log('go label:', goLabel);
 if (goLabel && goLabel.includes('前往')) {
   await ev("document.querySelector('.guide-invitation.is-accepted .guide-action').click()");
 } else {
   await ev("document.querySelector('.hud-btn[data-drawer-tab=\"actions\"]')?.click()"); await delay(250);
   await ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('操场'))?.click()");
 }
 await delay(700);
 console.log('after arrival:', JSON.stringify(await ev(`(()=>({location:document.getElementById('location-name')?.textContent||document.querySelector('.hud-chip')?.textContent, dialogueOpen:document.getElementById('dialogue-box').classList.contains('is-open'), dialogueTitle:document.querySelector('#dialogue-box .dialogue-title')?.textContent||null, period:document.getElementById('period').textContent}))()`)));
 await shot('I3-arrived-invitation-dialogue');
 console.log('errors',errs.length,errs.slice(0,5)); fin(0);
}catch(e){console.error('INVITATION UI E2E FAIL',e.message);fin(1)}
