import { spawn } from 'node:child_process'; import { setTimeout as delay } from 'node:timers/promises'; import fs from 'node:fs';
const ROOT='E:\\班级王朝'; const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
async function run(width,height,name,port,profile){
  const c=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${port}`,`--user-data-dir=${ROOT}\\.tmp\\${profile}`,'about:blank'],{stdio:'ignore'});
  try{
    let p; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();p=l.find(x=>x.type==='page');if(p)break}catch{}await delay(200)}
    const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j}); let id=0; const pend=new Map(); const errs=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id!==undefined){const w=pend.get(m.id); if(w){pend.delete(m.id); m.error?w.reject(new Error(JSON.stringify(m.error))):w.resolve(m.result)};return;} if(m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails?.text??'exception'); if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push(m.params.args.map(a=>a.value??a.description??'').join(' '));};
    const send=(method,params={})=>new Promise((res,rej)=>{const i=++id; pend.set(i,{resolve:res,reject:rej}); ws.send(JSON.stringify({id:i,method,params}))});
    const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text); return r.result.value;};
    const wait=async(expr,label,t=20000)=>{const st=Date.now(); while(Date.now()-st<t){try{if(await ev(expr))return;}catch{} await delay(150);} throw new Error('timeout '+label);};
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<1000,screenOrientation:{type:'landscapePrimary',angle:90}});
    await send('Page.navigate',{url:'http://127.0.0.1:4173/?manual=1'}); await wait("document.querySelector('#boot-status')?.textContent === 'Phaser 场景已就绪'",'boot'); await delay(500);
    await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
    const base=await ev(`(()=>{const shell=document.querySelector('.game-shell')?.getBoundingClientRect();const canvas=document.querySelector('canvas')?.getBoundingClientRect();return {inner:[window.innerWidth,window.innerHeight],doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],version:document.getElementById('version')?.textContent,shell:shell?{x:shell.x,y:shell.y,w:shell.width,h:shell.height}:null,canvas:canvas?{x:canvas.x,y:canvas.y,w:canvas.width,h:canvas.height}:null,ap:document.getElementById('ap')?.textContent,energy:document.getElementById('energy')?.textContent,hudVisible:[...document.querySelectorAll('.hud-btn')].every(b=>b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0)}})()`);
    // 打开班级面板，验证可读且未溢出视口
    await ev(`document.querySelector('.hud-btn[data-drawer-tab="class"]')?.click()`); await delay(400);
    const panel=await ev(`(()=>{const d=document.querySelector('.drawer');const r=d.getBoundingClientRect();const fold=d.querySelector('details.class-fold');return {drawer:{x:r.x,y:r.y,w:r.width,h:r.height},withinViewport:r.right<=window.innerWidth+1&&r.bottom<=window.innerHeight+1,hasForced:!!fold,paneTitle:d.querySelector('.pane-title')?.textContent,visibleTabs:[...d.querySelectorAll('.drawer-tab')].filter(b=>b.getBoundingClientRect().width>0).length};})()`);
    await ev("document.getElementById('btn-drawer-close')?.click()"); await delay(200);
    // 打开行动面板并走到走廊，确认主要交互可用
    await ev(`document.querySelector('.hud-btn[data-drawer-tab="actions"]')?.click()`); await delay(200);
    await ev("[...document.querySelectorAll('#exits button')].find(b=>b.textContent.includes('走廊'))?.click()"); await delay(450);
    const moved=await ev(`({loc:document.getElementById('location-name')?.textContent,actions:[...document.querySelectorAll('.action-item')].length,guide:!!document.querySelector('.hud-btn[data-drawer-tab="guide"]')})`);
    const shot=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(ROOT+`\\.tmp\\landscape-shots\\${name}.png`,Buffer.from(shot.data,'base64'));
    console.log(name, JSON.stringify({width,height,base,panel,moved,errors:errs.length,errtail:errs.slice(0,2)}));
    ws.close(); c.kill(); await delay(300); return true;
  }catch(e){console.error(name,'FAIL',e.message);try{c.kill()}catch{}await delay(300);return false}
}
await run(960,540,'C1-960x540',9523,'profile-cross-960');
await run(1920,1080,'C2-1920x1080',9524,'profile-cross-1920');
