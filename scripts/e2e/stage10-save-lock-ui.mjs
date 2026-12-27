import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe', PORT=9520, PROFILE=ROOT+'\\.tmp\\profile-save-lock-ui-1';
const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`,'about:blank'],{stdio:'ignore'});
let done=false; const fin=x=>{if(done)return;done=true;try{c.kill()}catch{}process.exit(x)};
async function list(){return await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();}
async function connect(wsUrl){
  const ws=new WebSocket(wsUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails?.text??'exception'); if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));};
  const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
  const wait=async(expr,label,t=20000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(150);} throw new Error('timeout '+label);};
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1.5,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
  return {ws,send,ev,wait,errs};
}
try{
  let pages=[]; for(let i=0;i<120;i++){try{const l=await list(); pages=l.filter(x=>x.type==='page'); if(pages.length>0)break;}catch{} await delay(200)}
  const a=await connect(pages[0].webSocketDebuggerUrl);
  await a.send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'});
  await a.wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'page A boot');
  await delay(500);
  await a.ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
  await a.ev(`document.querySelector('.hud-btn[data-drawer-tab="actions"]')?.click()`); await delay(200);
  await a.ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('走廊'))?.click()"); await delay(900);
  console.log('A location:', JSON.stringify(await a.ev("document.getElementById('location-name')?.textContent")));
  await delay(800);
  // 第二标签页，同 profile
  const np=await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`,{method:'PUT'})).json();
  const b=await connect(np.webSocketDebuggerUrl);
  await b.send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'});
  await delay(1500);
  await b.wait("document.getElementById('save-lock-overlay') && document.getElementById('save-lock-overlay').hidden === false",'page B save lock overlay',15000);
  console.log('B overlay:', JSON.stringify(await b.ev("document.getElementById('save-lock-overlay').innerText")));
  const r=await b.send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(ROOT+'\\.tmp\\landscape-shots\\S1-save-lock-overlay.png',Buffer.from(r.data,'base64')); console.log('shot S1-save-lock-overlay');
  await b.ev("document.getElementById('btn-retry-save-lock')?.click()"); await delay(600);
  console.log('B retry while A holds:', await b.ev("document.getElementById('save-lock-overlay').hidden === false"));
  // 关闭 A，释放 Web Lock；B 重试后应读取 A 的最后自动档（走廊）
  await fetch(`http://127.0.0.1:${PORT}/json/close/${pages[0].id}`).catch(()=>{}); await delay(900);
  await b.ev("document.getElementById('btn-retry-save-lock')?.click()");
  await b.wait("document.getElementById('save-lock-overlay').hidden === true",'B overlay hidden',12000);
  await b.wait("document.getElementById('location-name')?.textContent === '走廊'",'B loaded latest save',12000);
  console.log('B after takeover:', JSON.stringify(await b.ev("({loc:document.getElementById('location-name')?.textContent,overlay:document.getElementById('save-lock-overlay').hidden})")));
  console.log('A errors', a.errs.length, a.errs.slice(0,3)); console.log('B errors', b.errs.length, b.errs.slice(0,3));
  fin(0);
}catch(e){console.error('SAVE LOCK E2E FAIL',e.message);fin(1)}
