import assert from 'node:assert/strict';
import {createServer,request as httpRequest} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const modulePath=process.env.OYLIK_PLAYWRIGHT_MODULE;
assert.ok(modulePath,'Isolated Playwright required');
const {chromium}=await import(pathToFileURL(modulePath).href);
const base='http://127.0.0.1:3001',root=resolve('mobile/out');
assert.equal(process.env.OYLIK_RUNTIME_MODE,'demo');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);let path=resolve(root,'.'+pathname);
 if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return}
 if((await stat(path)).isDirectory())path=resolve(path,'index.html');
 res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','cache-control':'no-store'}).end(await readFile(path));
 }catch{res.writeHead(404).end()}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(3002,'127.0.0.1',ok)});
const visual=process.env.OYLIK_VISUAL_EVIDENCE==='1';
if(visual)await mkdir('visual-evidence',{recursive:true});
const capture=async(page,name)=>{if(visual)await page.screenshot({path:'visual-evidence/'+name+'.png',animations:'disabled',caret:'hide'})};
const browser=await chromium.launch({headless:true});
try{
 async function smoke(origin,width,full=false){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',serviceWorkers:'allow'}),page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error'&&/hydration|React error #418|did not match/i.test(msg.text()))console.error('Browser hydration:',msg.text())});
  try{
   await page.goto(origin,{waitUntil:'networkidle'});await page.getByRole('heading',{name:'Moliyaviy nazorat',exact:true}).waitFor();
   const balance=page.getByTestId('demo-balance'),limit=page.getByTestId('demo-daily-limit');
   const numbers=async locator=>(await locator.innerText()).replace(/[^0-9]/g,'');
   assert.equal(await numbers(balance),'2200000');assert.equal(await numbers(limit),'129166');assert.equal(await page.locator('.oy-overview-actions a').count(),2);assert.ok(await page.locator('.oy-overview-actions a').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().height>=44)),'shortcut target '+width);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'horizontal overflow '+width);
   if(width===390||width===320||width===1280)await capture(page,(origin.includes(':3002')?'offline':'demo')+'-overview-'+width);
   const nav=page.locator(width<=760?'.oy-bottom':'.oy-side nav');assert.ok(await nav.isVisible());assert.ok(await nav.locator('a').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().height>=44)),'navigation tap target '+width);
   const go=async name=>{await page.locator('a[href="#/'+name+'"]').filter({visible:true}).first().click();await page.locator('[data-screen="'+name+'"]').waitFor()};
   await go('insight');if(width===390)await capture(page,(origin.includes(':3002')?'offline':'demo')+'-forecast-'+width);assert.equal(await nav.locator('a[href="#/insight"]').getAttribute('aria-current'),'page');assert.equal(await balance.count(),0);assert.equal(await page.locator('#transactions').count(),0);
   await page.goBack();await page.locator('[data-screen="overview"]').waitFor();assert.equal(await numbers(balance),'2200000');
   await page.goForward();await page.locator('[data-screen="insight"]').waitFor();await go('overview');
   await page.getByRole('button',{name:'Rus tiliga o‘tish'}).click();await page.getByRole('heading',{name:'Контроль финансов',exact:true}).waitFor();
   assert.equal(await page.locator('.oy-app').getAttribute('lang'),'ru');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Russian overflow '+width);
   await page.getByRole('button',{name:'На узбекский'}).click();await page.getByRole('heading',{name:'Moliyaviy nazorat',exact:true}).waitFor();
   await page.getByRole('button',{name:'☾ Mavzu'}).click();assert.ok(await page.locator('.oy-app').evaluate(e=>e.classList.contains('oy-dark')));await page.waitForFunction(()=>getComputedStyle(document.querySelector('.oy-app')).backgroundColor==='rgb(15, 23, 42)');if(width===390)await capture(page,(origin.includes(':3002')?'offline':'demo')+'-dark-'+width);
   await page.getByRole('button',{name:'Yashirish',exact:true}).click();assert.equal(await balance.innerText(),'••••');await go('insight');assert.equal(await page.locator('.oy-chart').count(),0);await go('overview');
   await page.getByRole('button',{name:'Ko‘rsatish',exact:true}).click();await go('insight');await page.locator('.oy-chart').waitFor();await go('overview');
   if(full){
    await go('simulator');await page.locator('#simulator input').fill('500000');assert.equal(await numbers(page.getByTestId('purchase-limit')),'87500');assert.equal(await balance.count(),0);await go('overview');assert.equal(await numbers(balance),'2200000');
    for(const route of ['transactions','calendar','goals','debts','analytics','family']){await go(route);assert.equal(await balance.count(),0);assert.equal(await page.locator('#simulator').count(),0);await go('overview')}
    await page.getByRole('button',{name:'Oilaviy',exact:true}).click();assert.equal(await numbers(balance),'6050000');await page.getByRole('button',{name:'Shaxsiy',exact:true}).click();
    await go('protection');const pay=page.locator('#protection > section').first(),state=page.getByTestId('payment-state');assert.equal(await page.locator('#support').count(),0);
    await pay.locator('select').nth(0).selectOption('WATER');await pay.locator('select').nth(1).selectOption('UNKNOWN_SUCCESS');await pay.locator('input').first().fill('50000');
    await pay.getByRole('button',{name:'Hisoblash',exact:true}).click();await state.waitFor();
    assert.equal(await numbers(page.getByTestId('payment-total')),'5020000');
    if(await state.getAttribute('data-decision')==='WARN')await pay.getByRole('checkbox',{name:'Ogohlantirishni tushundim'}).check();
    await pay.getByRole('button',{name:'Demo tasdiqlash',exact:true}).click();assert.equal(await state.getAttribute('data-status'),'UNKNOWN');
    await go('overview');await go('protection');assert.equal(await state.getAttribute('data-status'),'UNKNOWN');await pay.getByRole('button',{name:'Holatni tekshirish',exact:true}).click();assert.equal(await state.getAttribute('data-status'),'SUCCEEDED');
    await pay.getByRole('button',{name:'Demo qaytarish',exact:true}).click();assert.equal(await state.getAttribute('data-status'),'REFUNDED');
    await pay.locator('select').nth(0).selectOption('DEMO_RISK_FIXTURE');await pay.getByRole('button',{name:'Hisoblash',exact:true}).click();assert.equal(await state.getAttribute('data-decision'),'DENY');assert.ok(await pay.getByRole('button',{name:'Demo tasdiqlash',exact:true}).isDisabled());
    await go('support');assert.equal(await state.count(),0);await page.locator('#support').getByRole('button',{name:'Premium demo',exact:true}).click();assert.ok(await page.locator('#support').getByText('Kengaytirilgan tahlil:',{exact:false}).isVisible());
    await go('overview');assert.equal(await numbers(balance),'2200000');
    await page.goto(origin+'/#/transactions',{waitUntil:'networkidle'});await page.locator('[data-screen="transactions"]').waitFor();assert.equal(await balance.count(),0);
   }
   assert.deepEqual(errors,[],'browser errors '+origin+' '+width);console.log('PASS browser '+origin+' '+width+'px UZ/RU, theme, hide, navigation'+(full?', simulator, payment lifecycle, risk deny, premium':''));
  }finally{await context.close()}
 }
 for(const width of [320,360,390,414,768,1280])await smoke(base,width,width===390);
 for(const width of [320,360,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(base+'/website',{waitUntil:'networkidle'});
   await page.getByRole('heading',{name:'Pulingizni bugun emas, ertangi kunni ham o‘ylab boshqaring.'}).waitFor();
   assert.equal(await page.locator('[data-screen]').count(),0);
   assert.equal(await page.locator('input').count(),0);assert.equal(await page.locator('#profiles .site-profile-grid article').count(),3);assert.equal(await page.locator('#profiles a').getAttribute('href'),'/#/overview');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'website overflow '+width);
   await capture(page,'website-'+width);await page.getByRole('link',{name:'Sinov maxfiyligi'}).click();await page.getByRole('heading',{name:'Sinov maxfiyligi',exact:true}).waitFor();
   await page.goBack();await page.getByRole('link',{name:'Interaktiv demo'}).click();await page.locator('[data-screen="overview"]').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS website isolation, legal navigation and demo link '+width+'px');
  }finally{await ctx.close()}
 }
 await smoke('http://127.0.0.1:3002',320);await smoke('http://127.0.0.1:3002',390,true);
 // Chromium's context offline emulation may not affect a service worker's own
 // network fetch. Use a real loopback transport interruption for that assertion.
 let disconnected=false,blockedRoot=0;
 const proxyBase='http://127.0.0.1:3003';
 const proxy=createServer((req,res)=>{
  if(disconnected){if(req.url==='/')blockedRoot++;req.socket.destroy();return}
  const upstream=httpRequest({hostname:'127.0.0.1',port:3001,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:3001'}},response=>{
   res.writeHead(response.statusCode??502,response.headers);response.pipe(res)
  });
  upstream.on('error',()=>res.destroy());req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
 });
 await new Promise((ok,fail)=>{proxy.once('error',fail);proxy.listen(3003,'127.0.0.1',ok)});
 const ctx=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}}),page=await ctx.newPage();
 try{
 await page.goto(proxyBase,{waitUntil:'networkidle'});
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const paths=await page.evaluate(async()=>{const names=await caches.keys(),requests=await Promise.all(names.map(async name=>(await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname)));return requests.flat()});
 assert.deepEqual(paths,['/offline.html']);
 assert.equal((await page.request.get(proxyBase+'/api/demo-admin')).status(),401);
 assert.equal((await page.request.get(proxyBase+'/api/smart-finance')).status(),401);
 // Separately verify the browser's offline-status UI.
 await ctx.setOffline(true);
 await page.getByText('Offline · shaxsiy ma’lumotlar keshlanmaydi',{exact:true}).waitFor();
 await ctx.setOffline(false);
 await page.waitForFunction(()=>navigator.onLine);
 // The proxy destroys all connections, including service-worker-originated fetches.
 disconnected=true;proxy.closeAllConnections();
 const fallback=await page.reload({waitUntil:'domcontentloaded'});
 assert.ok(fallback?.fromServiceWorker(),'Offline response must come from service worker');
 assert.ok(blockedRoot>0,'Actual root network request must have failed');
 await page.getByRole('heading',{name:'Internet aloqasi yo‘q'}).waitFor();
 assert.ok(await page.getByText('Shaxsiy ma’lumotlar va to‘lovlar offline saqlanmaydi.',{exact:false}).isVisible());
 disconnected=false;await page.getByRole('link',{name:'Qayta urinish'}).click();await page.getByRole('heading',{name:'Moliyaviy nazorat',exact:true}).waitFor();
 const after=await page.evaluate(async()=>{const names=await caches.keys();return (await Promise.all(names.map(async name=>(await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname)))).flat()});assert.deepEqual(after,['/offline.html']);
 console.log('PASS Chromium PWA service worker, public-only cache, offline fallback and recovery');
 }finally{await ctx.close();proxy.closeAllConnections();await new Promise(ok=>proxy.close(ok))}
}finally{await browser.close();await new Promise(ok=>server.close(ok))}
