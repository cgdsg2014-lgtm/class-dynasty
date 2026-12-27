import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs';
const BASE='E:/班级王朝/.tmp', CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9497;
const PROFILE=BASE+'/profile-s9-e2e'; fs.rmSync(PROFILE,{recursive:true,force:true}); fs.mkdirSync(BASE+'/s9-e2e-shots',{recursive:true});
const chrome=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'--window-size=1440,1000','about:blank'],{stdio:'ignore'});
let done=false; const finish=(c)=>{if(done)return;done=true;try{chrome.kill();}catch{}process.exit(c);};
try{
 let page=null; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();page=l.find(x=>x.type==='page');if(page)break;}catch{}await delay(200);}
 const ws=new WebSocket(page.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let id=0;const pending=new Map();const errs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id!==undefined){const w=pending.get(m.id);if(w){pending.delete(m.id);m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result);}return;}if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));else if(m.method==='Runtime.exceptionThrown')errs.push('exception: '+(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text));};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}));});
 const ev=async(expression)=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 const waitFor=async(expr,label,t=20000)=>{const st=Date.now();while(Date.now()-st<t){try{if(await ev(expr))return;}catch{}await delay(150);}throw new Error('timeout '+label);};
 const shot=async(name)=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`${BASE}/s9-e2e-shots/${name}.png`,Buffer.from(r.data,'base64'));console.log('shot',name);};
 const waitReady=()=>waitFor("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'ready',30000);
 const clickCanvas=async(fx,fy)=>{const c=await ev(`(()=>{const c=document.querySelector('#game-root canvas');const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`); const x=c.x+c.w*fx,y=c.y+c.h*fy; await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y}); await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1}); await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});};
 await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
 await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'});
 await waitReady(); await delay(500);
 console.log('first run', JSON.stringify(await ev(`(()=>({version:document.getElementById('version').textContent,guideOpen:document.getElementById('drawer').classList.contains('is-open'),active:document.querySelector('.drawer-pane.is-active')?.dataset.pane,guideSteps:[...document.querySelectorAll('.guide-step .quest-title')].map(e=>e.textContent),teacher:!document.getElementById('teacher-marker').hidden}))()`)));
 await shot('01-first-run-guide');
 // new game with confirmation
 await ev(`document.querySelector('.drawer-tab[data-drawer-tab="menu"]').click()`); await delay(150);
 await ev(`document.getElementById('btn-new').click()`); await delay(150);
 console.log('new-game confirm', JSON.stringify(await ev(`(()=>({open:!document.getElementById('confirm-bar').hidden,text:document.getElementById('confirm-text').textContent}))()`)));
 await ev(`document.getElementById('btn-confirm-yes').click()`); await delay(500);
 console.log('new game', JSON.stringify(await ev(`(()=>({active:document.querySelector('.drawer-pane.is-active')?.dataset.pane,period:document.getElementById('period').textContent,teacher:!document.getElementById('teacher-marker').hidden,teacherText:document.getElementById('teacher-marker').innerText,classState:document.getElementById('class-state').textContent}))()`)));
 await ev(`document.getElementById('btn-drawer-close').click()`); await delay(250);
 await shot('02-new-game-teacher');
 // mobile dialogue clipping
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true}); await delay(350);
 await clickCanvas(0.27,0.49); await delay(450);
 const md=await ev(`(()=>{const box=document.querySelector('#dialogue-box');const close=document.querySelector('#dialogue-box .close-btn');const r=box.getBoundingClientRect();const c=close?close.getBoundingClientRect():null;const pane=document.querySelector('.drawer');return {open:box.classList.contains('is-open'),closeVisible:c? c.top>=0&&c.bottom<=innerHeight&&c.left>=0&&c.right<=innerWidth:false,boxHeight:Math.round(r.height),vh:innerHeight,drawerOpen:pane.classList.contains('is-open')};})()`);
 console.log('mobile dialogue', JSON.stringify(md));
 await shot('03-mobile-dialogue');
 await ev(`document.querySelector('#dialogue-box .close-btn')?.click()`); await delay(200);
 await send('Emulation.clearDeviceMetricsOverride'); await delay(300);
 // advance period: auto-save + bell + guide update
 await ev(`document.getElementById('btn-next').click()`); await delay(700);
 console.log('after advance', JSON.stringify(await ev(`(()=>({period:document.getElementById('period').textContent,classState:document.getElementById('class-state').textContent,bell:document.getElementById('class-banner').innerText,teacherText:document.getElementById('teacher-marker').innerText,log:[...document.querySelectorAll('#log li')].slice(-3).map(e=>e.textContent),eventOpen:document.getElementById('event-box').classList.contains('is-open')}))()`)));
 await shot('04-after-advance-bell');
 // menu save status + load confirm cancel/yes
 await ev(`document.querySelector('[data-drawer-tab="menu"]').click()`); await delay(250);
 console.log('save status', await ev(`document.getElementById('save-status').textContent`));
 await ev(`document.getElementById('btn-load-auto').click()`); await delay(350);
 console.log('load confirm', JSON.stringify(await ev(`(()=>({open:!document.getElementById('confirm-bar').hidden,text:document.getElementById('confirm-text').textContent}))()`)));
 await ev(`document.getElementById('btn-confirm-no').click()`); await delay(120);
 console.log('confirm cancelled', await ev(`document.getElementById('confirm-bar').hidden`));
 await ev(`document.getElementById('btn-load-auto').click()`); await delay(350); await ev(`document.getElementById('btn-confirm-yes').click()`); await delay(500);
 await shot('05-menu-save-status');
 // guide tab check and its action to class
 await ev(`document.querySelector('[data-drawer-tab="guide"]').click()`); await delay(250);
 await shot('06-guide-after-advance');
 const guideAction=await ev(`(()=>{const b=[...document.querySelectorAll('.guide-action')].find(b=>b.textContent.includes('班级面板')); if(b){b.click();return b.textContent;} return null;})()`);
 await delay(250);
 console.log('guide action', guideAction, await ev(`document.querySelector('.drawer-pane.is-active')?.dataset.pane`));
 // close drawer & reload to verify autosave restored
 await ev(`document.getElementById('btn-drawer-close').click()`); await delay(150);
 await send('Page.reload'); await waitReady(); await delay(500);
 console.log('after reload', JSON.stringify(await ev(`(()=>({period:document.getElementById('period').textContent,guideOpen:document.getElementById('drawer').classList.contains('is-open'),save:document.getElementById('save-status').textContent,version:document.getElementById('version').textContent}))()`)));
 // PWA offline check after waiting controller
 await delay(1200);
 console.log('sw', JSON.stringify(await ev(`(async()=>({controller:!!navigator.serviceWorker.controller,status:document.getElementById('pwa-status')?.textContent,manif:!!document.querySelector('link[rel="manifest"]')}))()`)));
 await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await send('Page.reload'); await waitReady(); await delay(500);
 console.log('offline boot', JSON.stringify(await ev(`(()=>({online:navigator.onLine,boot:document.getElementById('boot-status').textContent,period:document.getElementById('period').textContent,save:document.getElementById('save-status').textContent}))()`)));
 await shot('07-offline-reload');
 await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 console.log('errors',errs.length,errs.slice(0,5));
 finish(0);
}catch(e){console.error('STAGE9 E2E FAIL',e?.message??e);finish(1);}
