import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9508, PROFILE=ROOT+'\\.tmp\\profile-library-ui';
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
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
 // go actions -> corridor -> library
 await ev(`document.querySelector('.hud-btn[data-drawer-tab="actions"]')?.click()`); await delay(250);
 console.log('classroom exits:', await ev("document.getElementById('exits')?.innerText || [...document.querySelectorAll('#exits button')].map(b=>b.textContent).join('|')"));
 await ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('走廊'))?.click()"); await delay(400);
 await ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('图书馆'))?.click()"); await delay(500);
 console.log('at:', JSON.stringify(await ev(`(()=>({loc:document.getElementById('location-name')?.textContent||document.getElementById('location')?.textContent,period:document.getElementById('period')?.textContent,actions:[...document.querySelectorAll('.action-item')].map(li=>({id:li.dataset.actionId,name:li.querySelector('.action-btn')?.textContent,disabled:li.querySelector('.action-btn')?.disabled,reason:li.querySelector('.reason')?.textContent||null}))}))()`)));
 await shot('L1-library-actions');
 // dispatch library object click (real click on Phaser canvas is covered by stage-specific visual checks; here verify handler wiring)
 await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(150);
 await ev("window.dispatchEvent(new CustomEvent('campus:object',{detail:{objectId:'library-shelf'}}))"); await delay(350);
 console.log('object click:', JSON.stringify(await ev(`(()=>({drawerOpen:document.getElementById('drawer').classList.contains('is-open'),tab:document.querySelector('.drawer-tab.is-active')?.textContent,toast:document.getElementById('toast').textContent,log:[...document.querySelectorAll('#log li')].slice(-1).map(e=>e.textContent)}))()`)));
 // perform borrow, research, reading share
 await ev(`document.querySelector('.action-btn[data-action-id="library-borrow"]')?.click()`); await delay(400);
 console.log('after borrow:', JSON.stringify(await ev(`(()=>({ap:document.getElementById('ap')?.textContent,energy:document.getElementById('energy')?.textContent,disabled:document.querySelector('.action-item[data-action-id="library-borrow"] .action-btn')?.disabled,logTail:[...document.querySelectorAll('#log li')].slice(-3).map(e=>e.textContent)}))()`)));
 await ev(`document.querySelector('.action-btn[data-action-id="library-research"]')?.click()`); await delay(400);
 console.log('after research:', JSON.stringify(await ev(`(()=>({ap:document.getElementById('ap')?.textContent,energy:document.getElementById('energy')?.textContent,knowledge:document.getElementById('knowledge')?.textContent,logTail:[...document.querySelectorAll('#log li')].slice(-4).map(e=>e.textContent)}))()`)));
 await ev(`document.querySelector('.action-btn[data-action-id="library-read-share"]')?.click()`); await delay(450);
 console.log('after read-share:', JSON.stringify(await ev(`(()=>({ap:document.getElementById('ap')?.textContent,energy:document.getElementById('energy')?.textContent,logTail:[...document.querySelectorAll('#log li')].slice(-5).map(e=>e.textContent),disabledNow:[...document.querySelectorAll('.action-item')].filter(li=>li.querySelector('.action-btn')?.disabled).map(li=>({id:li.dataset.actionId,reason:li.querySelector('.reason')?.textContent||null}))}))()`)));
 await shot('L2-library-after-actions');
 console.log('errors',errs.length,errs.slice(0,5)); fin(0);
}catch(e){console.error('LIBRARY UI E2E FAIL',e.message);fin(1)}
