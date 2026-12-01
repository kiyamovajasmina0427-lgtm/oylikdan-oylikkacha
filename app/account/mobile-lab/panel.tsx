'use client';
import {useEffect,useRef,useState} from 'react';
import {createLocalMobileClient} from '../../../shared/mobile/local-session-client.mjs';
import type {LocalMobileClient,MobileWorkspace,MobileSummary} from '../../../shared/mobile/local-session-client.mjs';
const fmt=(n:number)=>new Intl.NumberFormat('uz-UZ').format(n)+' so‘m';
export default function MobileLab(){
 const client=useRef<LocalMobileClient|null>(null),[busy,B]=useState(false),[active,A]=useState(false),[workspaces,W]=useState<MobileWorkspace[]>([]),[id,I]=useState(''),[summary,S]=useState<MobileSummary|null>(null),[error,E]=useState('');
 const reset=()=>{A(false);W([]);I('');S(null)};
 useEffect(()=>{const c=createLocalMobileClient(location.origin);client.current=c;const clear=()=>{c.clear();reset()};window.addEventListener('pagehide',clear);const timer=window.setInterval(()=>{if(!c.connected())reset()},1000);return()=>{clearInterval(timer);window.removeEventListener('pagehide',clear);c.clear();client.current=null}},[]);
 async function run(fn:(c:LocalMobileClient)=>Promise<void>){const c=client.current;if(!c||busy)return;B(true);E('');try{await fn(c)}catch{try{await c.revoke()}catch{c.clear()}reset();E('Sinov so‘rovi bajarilmadi. Sessiya yopildi; qayta ulaning.')}finally{B(false)}}
 return <main className="auth" style={{maxWidth:'min(520px, calc(100% - 24px))',color:'#142e32'}}><p>OYLIK+ · LOCAL MOBILE LAB</p><h1>Mobil sessiya sinovi</h1><p>Bu Android klient protokolining lokal brauzer sinovi. Haqiqiy telefon ulanishi emas. Faqat sun’iy ma’lumotlar.</p><p role="status" data-testid="mobile-session-status">{active?'Sinov sessiyasi faol':'Sinov sessiyasi yopiq'}</p>
 {!active?<button className="primary" disabled={busy} onClick={()=>run(async c=>{await c.connect();const rows=await c.list();const first=rows[0]?await c.summary(rows[0].id):null;if(!c.connected())throw Error('Session expired');W(rows);I(rows[0]?.id||'');S(first);A(true)})}>Sinov sessiyasini ochish</button>:<><label>Moliyaviy muhit<select value={id} disabled={busy} onChange={e=>{I(e.target.value);S(null)}}>{workspaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><button disabled={busy||!id} onClick={()=>run(async c=>S(await c.summary(id)))}>Balansni yangilash</button>{summary&&<section data-testid="mobile-summary"><p>Joriy balans</p><h2 data-testid="mobile-balance">{fmt(summary.balance)}</h2><p>Kunlik limit: {summary.forecast?fmt(summary.forecast.limit):'Reja yo‘q'}</p><p>Maoshgacha: {summary.forecast?.days??0} kun</p></section>}<button disabled={busy} onClick={()=>run(async c=>{reset();await c.revoke()})}>Mobil sessiyani yopish</button></>}
 {error&&<p role="alert">{error}</p>}<p><a href="/account">← Kabinetga qaytish</a></p></main>
}
