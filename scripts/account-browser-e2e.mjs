import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {tashkentDate,addDays} from '../shared/dates.mjs';
const editor='http://127.0.0.1:3000',reader='http://127.0.0.1:3004';
assert.equal(process.env.OYLIK_RUNTIME_MODE,'test');
assert.equal(process.env.TEST_BASE_URL,editor);
assert.ok(process.env.OYLIK_PLAYWRIGHT_MODULE);
const {chromium}=await import(pathToFileURL(process.env.OYLIK_PLAYWRIGHT_MODULE).href);
const password='Synthetic-browser-test-123456',email=randomUUID()+'@example.test';
async function setup(path,body,cookie){
 const r=await fetch(editor+path,{method:'POST',headers:{origin:editor,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});
 assert.equal(r.status,200,await r.clone().text());return r
}
const registered=await setup('/api/auth/sign-up/email',{name:'Synthetic Browser',email,password});
const cookie=registered.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');assert.ok(cookie);
const {id:workspace}=await (await setup('/api/workspaces',{type:'PERSONAL'},cookie)).json();
const today=tashkentDate();
await setup('/api/finance',{workspace,action:'profile',openingBalance:2000000,reserve:500000,dailySpend:50000,payday:addDays(today,10)},cookie);
await setup('/api/finance',{workspace,action:'entry',kind:'EXPENSE',name:'Synthetic expense',category:'Food',amount:200000,date:today},cookie);
const studentEmail=randomUUID()+'@example.test';const studentReg=await setup('/api/auth/sign-up/email',{name:'Synthetic Student',email:studentEmail,password});const studentCookie=studentReg.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');const studentIdentity=await fetch(editor+'/api/security',{method:'POST',headers:{origin:editor,'content-type':'application/json',cookie:studentCookie},body:JSON.stringify({action:'simulateIdentity',role:'STUDENT',provider:'ONEID'})});assert.equal(studentIdentity.status,201);const {id:studentWorkspace}=await (await setup('/api/workspaces',{type:'PERSONAL'},studentCookie)).json();await setup('/api/finance',{workspace:studentWorkspace,action:'profile',openingBalance:1800000,reserve:250000,dailySpend:45000,payday:addDays(today,12)},studentCookie);
const visual=process.env.OYLIK_VISUAL_EVIDENCE==='1';
if(visual)await mkdir('visual-evidence',{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const width of [320,360,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(reader+'/account');await page.waitForURL('**/auth');
   await page.goto(reader+'/login');await page.getByLabel('Test email (@example.test)',{exact:true}).fill(email);await page.getByLabel('Parol',{exact:true}).fill(password);
   await page.getByRole('button',{name:'Davom etish',exact:true}).click();
   if(width===320){
    await page.waitForURL('**/account/acceptance');
    const confirm=page.getByRole('button',{name:'Tasdiqlash va davom etish'});assert.ok(await confirm.isDisabled());
    await page.getByRole('checkbox').nth(0).check();assert.ok(await confirm.isDisabled());await page.getByRole('checkbox').nth(1).check();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'acceptance overflow');await confirm.click();
   }
   await page.waitForURL('**/account');await page.getByTestId('readonly-cabinet').waitFor();
   await page.getByTestId('account-balance').waitFor();assert.ok(await page.locator('nav a').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().height>=44)),'cabinet navigation tap target '+width);
   assert.match((await page.getByTestId('account-balance').innerText()).replace(/\D/g,''),/1800000/);
   if(visual)await page.screenshot({path:'visual-evidence/cabinet-overview-'+width+'.png',animations:'disabled',caret:'hide'});
   for(const screen of ['plan','ledger','calendar','radar','goals','intelligence','family','overview']){
    await page.locator('a[href="#/'+screen+'"]').click();
    await page.locator('main[data-account-screen="'+screen+'"]').waitFor();
    assert.equal(await page.locator('nav a[aria-current="page"]').getAttribute('href'),'#/'+screen);
    assert.equal(await page.locator('form.accountform').count(),0,'read-only mutations visible');
    assert.equal(await page.locator('#overview').count(),screen==='overview'?1:0);
    assert.equal(await page.locator('#ledger').count(),screen==='ledger'?1:0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'cabinet overflow '+screen+' '+width);
    if(visual&&screen==='ledger'&&width===1280)await page.screenshot({path:'visual-evidence/cabinet-ledger-'+width+'.png',animations:'disabled',caret:'hide'});
   }
   await page.goBack();await page.locator('main[data-account-screen="family"]').waitFor();
   await page.goto(reader+'/account#/ledger');await page.locator('main[data-account-screen="ledger"]').waitFor();await page.locator('#ledger').getByTestId('transaction-name').filter({hasText:/^Synthetic expense$/}).waitFor({state:'visible'});
   if(width===360){
    await page.getByRole('link',{name:'Mobil sessiya sinovi (LOCAL)',exact:true}).click();
    await page.waitForURL('**/account/mobile-lab');
    await page.getByRole('button',{name:'Sinov sessiyasini ochish'}).click();
    await page.getByTestId('mobile-balance').waitFor();assert.equal((await page.getByTestId('mobile-balance').innerText()).replace(/\D/g,''),'1800000');
    await page.getByRole('button',{name:'Balansni yangilash'}).click();
    await page.getByRole('button',{name:'Mobil sessiyani yopish'}).click();
    assert.equal(await page.getByTestId('mobile-summary').count(),0);
    await page.getByRole('button',{name:'Sinov sessiyasini ochish'}).waitFor();
    await page.getByRole('link',{name:'Kabinetga qaytish'}).click();await page.waitForURL('**/account');await page.getByTestId('readonly-cabinet').waitFor();
    console.log('PASS browser mobile client loopback proof, summary and revoke');
   }
   await page.getByRole('button',{name:'Chiqish',exact:true}).click();await page.waitForURL('**/login');
   await page.goto(reader+'/account');await page.waitForURL('**/auth');
   assert.deepEqual(errors,[]);
   console.log('PASS authenticated cabinet '+width+'px, legal gate, navigation, read-only UI, logout');
  }finally{await ctx.close()}
 }
 const ctx=await browser.newContext({viewport:{width:360,height:844}});try{const page=await ctx.newPage();await page.goto(editor+'/login');await page.getByLabel('Test email (@example.test)',{exact:true}).fill(studentEmail);await page.getByLabel('Parol',{exact:true}).fill(password);await page.getByRole('button',{name:'Davom etish',exact:true}).click();await page.waitForURL('**/account');await page.getByTestId('student-panel').waitFor();assert.match(await page.getByTestId('profile-label').innerText(),/Student/);assert.equal(await page.getByTestId('family-panel').count(),0);await page.getByRole('link',{name:'Stipendiya va xarajatlar'}).click();await page.locator('main[data-account-screen="ledger"]').waitFor();assert.equal(await page.locator('#student-categories option').count(),8);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS student profile and category navigation');}finally{await ctx.close()}
}finally{await browser.close()}
