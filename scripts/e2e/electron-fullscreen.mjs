import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const EXE='E:/班级王朝/release/win-unpacked/ClassDynasty.exe'; const PORT=9231;
const env={...process.env}; delete env.ELECTRON_RUN_AS_NODE;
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
async function keyF11(c, key='F11'){
  const code = key==='Escape' ? 'Escape' : 'F11';
  const vk = key==='Escape' ? 27 : 122;
  await c.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:key==='Escape'?'Escape':key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
  await c.send('Input.dispatchKeyEvent',{type:'keyUp',key:key==='Escape'?'Escape':key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
}
let proc=null;
try{
  proc=spawn(EXE,[`--remote-debugging-port=${PORT}`],{env,stdio:'ignore'});
  const c=await connect(); await c.waitFor("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot');
  const size=async(label)=>{ const v=await c.ev("({outerW:window.outerWidth,outerH:window.outerHeight,innerW:window.innerWidth,innerH:window.innerHeight,screenW:screen.width,screenH:screen.height})"); console.log(label, JSON.stringify(v)); return v; };
  const normal=await size('normal window:');
  await keyF11(c,'F11'); await delay(900);
  const full=await size('after F11:');
  if (full.outerH === normal.outerH && full.outerW === normal.outerW) throw new Error('F11 did not change window size');
  await c.waitFor("document.body.classList.contains('is-desktop-fullscreen')",'fullscreen layout class');
  const filled=await c.ev("(()=>{const c=document.querySelector('#game-root canvas');const r=c.getBoundingClientRect();const m=document.querySelector('.map-wrap').getBoundingClientRect();return {canvasW:r.width,canvasH:r.height,mapW:m.width,mapH:m.height,cls:document.body.className}})()");
  console.log('fullscreen layout:', JSON.stringify(filled));
  if (Math.abs(filled.canvasW - full.innerW) > 2 || Math.abs(filled.canvasH - full.innerH) > 2) throw new Error('game canvas does not fill fullscreen');
  const shot=await c.send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync('E:/班级王朝/.tmp/landscape-shots/FS1-fullscreen.png',Buffer.from(shot.data,'base64'));
  await keyF11(c,'Escape'); await delay(900);
  const escaped=await size('after Esc:');
  if (escaped.outerH !== normal.outerH || escaped.outerW !== normal.outerW) throw new Error('Esc did not restore window size');
  await keyF11(c,'F11'); await delay(900);
  const full2=await size('after F11 again:');
  if (full2.outerH === normal.outerH && full2.outerW === normal.outerW) throw new Error('second F11 did not enter fullscreen');
  await keyF11(c,'F11'); await delay(900);
  const restored=await size('after F11 toggle back:');
  if (restored.outerH !== normal.outerH || restored.outerW !== normal.outerW) throw new Error('second F11 did not restore window size');
  console.log('page:',JSON.stringify(await c.ev("({title:document.title,version:document.getElementById('version')?.textContent,boot:document.getElementById('boot-status')?.textContent})")));
  console.log('console errors', c.errs.length, c.errs.slice(0,3));
  await c.ev('window.close()'); await delay(1200);
  console.log('FULLSCREEN E2E PASS'); process.exit(0);
}catch(e){ console.error('FULLSCREEN E2E FAIL', e?.message??e); try{ if(proc) proc.kill(); }catch{} process.exit(1); }
