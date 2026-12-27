import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs';
const BASE='E:/班级王朝/.tmp', CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9500;
const PROFILE=BASE+'/profile-desktop-seat'; fs.rmSync(PROFILE,{recursive:true,force:true}); fs.mkdirSync(BASE+'/desktop-shots',{recursive:true});
const chrome=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'--window-size=1440,900','about:blank'],{stdio:'ignore'});
let done=false; const finish=(c)=>{if(done)return;done=true;try{chrome.kill();}catch{}process.exit(c);};
try{
 let page=null; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();page=l.find(x=>x.type==='page');if(page)break;}catch{}await delay(200);}
 const ws=new WebSocket(page.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let id=0;const pending=new Map();const errs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id!==undefined){const w=pending.get(m.id);if(w){pending.delete(m.id);m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result);}return;}if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));else if(m.method==='Runtime.exceptionThrown')errs.push('exception: '+(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text));};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}));});
 const ev=async(expression)=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 const waitFor=async(expr,label,t=25000)=>{const st=Date.now();while(Date.now()-st<t){try{if(await ev(expr))return;}catch{}await delay(150);}throw new Error('timeout '+label);};
 const shot=async(name)=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`${BASE}/desktop-shots/${name}.png`,Buffer.from(r.data,'base64'));console.log('shot',name);};
 const clickMap=async(gx,gy)=>{const c=await ev(`(()=>{const c=document.querySelector('#game-root canvas');const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`); const x=c.x+c.w*(gx/512), y=c.y+c.h*(gy/288); await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y}); await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1}); await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1}); await delay(350);};
 const ui=()=>ev(`(()=>({vw:innerWidth,vh:innerHeight,period:document.getElementById('period').textContent,marker:document.getElementById('teacher-marker').hidden?'hidden':document.getElementById('teacher-marker').innerText.replace(/\\s+/g,' '),log:document.getElementById('log').innerText.split('\\n').filter(Boolean).slice(-4)}))()`);
 await send('Runtime.enable'); await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'});
 await waitFor("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(500);
 await ev(`document.querySelector('.drawer-tab[data-drawer-tab="menu"]')?.click()`); await delay(120); await ev(`document.getElementById('btn-new').click()`); await delay(120); await ev(`document.getElementById('btn-confirm-yes').click()`); await delay(450); await ev(`document.getElementById('btn-drawer-close')?.click()`); await delay(250);
 console.log('initial', JSON.stringify(await ui()));
 await clickMap(76,143); await delay(250); console.log('after sit', JSON.stringify(await ui())); await shot('D1-desktop-seated');
 await clickMap(300,225); await delay(400); console.log('after stand', JSON.stringify(await ui()));
 await clickMap(76,143); await delay(250); await ev(`document.getElementById('btn-next').click()`); await delay(800); console.log('seated advance', JSON.stringify(await ui()));
 await clickMap(300,225); await delay(400); await ev(`document.getElementById('btn-next').click()`); await delay(850); console.log('standing advance', JSON.stringify(await ui())); await shot('D2-desktop-penalty');
 console.log('errors',errs.length,errs.slice(0,3)); finish(0);
}catch(e){console.error('DESKTOP SEAT E2E FAIL',e?.message??e);finish(1);}
