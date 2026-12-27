import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs';
const EXE='E:/班级王朝/release/win-unpacked/ClassDynasty.exe';
const SAVES='C:/Users/Administrator/AppData/Roaming/ClassDynasty/saves';
const PORT=9230;
const getTarget=async()=>{ for(let i=0;i<80;i++){ try{ const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p=l.find(x=>x.type==='page'&&x.url.startsWith('app://bundle')); if(p) return p; }catch{} await delay(250);} throw new Error('no CDP page'); };
async function connect(){
  const page=await getTarget(); const ws=new WebSocket(page.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0; const pending=new Map(); const errs=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pending.get(m.id); if(w){pending.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result);} return;} if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' ')); else if(m.method==='Runtime.exceptionThrown') errs.push('exception: '+(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text));};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const i=++id; pending.set(i,{resolve,reject}); ws.send(JSON.stringify({id:i,method,params}));});
  const ev=async(expression)=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
  await send('Runtime.enable');
  const waitFor=async(expr,label,t=30000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr)) return;}catch{} await delay(150);} throw new Error('timeout '+label);};
  return {page,ev,waitFor,send,errs};
}
async function closeApp(c){ try{ await c.send('Browser.close'); }catch{} }
const env={...process.env}; delete env.ELECTRON_RUN_AS_NODE;
let proc=null;
try{
  // use the already running packaged app if the port is up, else launch
  try{ await getTarget(); }catch{ proc=spawn(EXE,[`--remote-debugging-port=${PORT}`],{env,stdio:'ignore'}); }
  let c=await connect();
  await c.waitFor("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot');
  await delay(600);
  console.log('pkg initial', JSON.stringify(await c.ev(`(()=>({title:document.title,version:document.getElementById('version').textContent,url:location.href,guideOpen:document.getElementById('drawer').classList.contains('is-open')}))()`)));
  // if guide isn't open, clear old save? userData was fresh; proceed with new game
  await c.ev(`document.querySelector('.drawer-tab[data-drawer-tab="menu"]').click()`); await delay(150);
  await c.ev(`document.getElementById('btn-new').click()`); await delay(150);
  await c.ev(`document.getElementById('btn-confirm-yes').click()`); await delay(500);
  await c.ev(`document.getElementById('btn-drawer-close').click()`); await delay(200);
  await c.ev(`document.getElementById('btn-next').click()`); await delay(800);
  console.log('pkg after advance', JSON.stringify(await c.ev(`(()=>({period:document.getElementById('period').textContent,classState:document.getElementById('class-state').textContent,save:document.getElementById('save-status').textContent,log:[...document.querySelectorAll('#log li')].slice(-2).map(e=>e.textContent),event:document.getElementById('event-box').classList.contains('is-open')}))()`)));
  await delay(300);
  console.log('saves before close', fs.existsSync(SAVES) ? fs.readdirSync(SAVES) : []);
  await c.ev(`window.close()`); await delay(1800);
  console.log('process after close', proc ? proc.exitCode : 'using existing instance');
  // close via browser if window.close didn't end it; wait for port down
  try{ await fetch(`http://127.0.0.1:${PORT}/json/version`,{signal:AbortSignal.timeout(800)}); console.log('port still up; sending Browser.close'); await closeApp(c); await delay(1500); }catch{}
  // relaunch cleanly to verify autosave-loaded state
  proc=spawn(EXE,[`--remote-debugging-port=${PORT}`],{env,stdio:'ignore'});
  c=await connect();
  await c.waitFor("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot2');
  await delay(600);
  console.log('pkg relaunch', JSON.stringify(await c.ev(`(()=>({version:document.getElementById('version').textContent,period:document.getElementById('period').textContent,save:document.getElementById('save-status').textContent,guideOpen:document.getElementById('drawer').classList.contains('is-open'),log:[...document.querySelectorAll('#log li')].slice(-3).map(e=>e.textContent)}))()`)));
  console.log('console errors', c.errs.length, c.errs.slice(0,3));
  console.log('window title', c.page.title);
  await c.ev(`window.close()`); await delay(1800);
  console.log('electron smoke done (window closed)');
  process.exit(0);
}catch(e){ console.error('ELECTRON SMOKE FAIL', e?.message??e); try{ if(proc) proc.kill(); }catch{} process.exit(1); }
