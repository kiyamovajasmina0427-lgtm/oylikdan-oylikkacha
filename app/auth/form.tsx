'use client';
import {useState} from 'react';
export default function Auth(){
 const [register,R]=useState(false),[challenge,C]=useState(false),[backup,BK]=useState(false),[name,N]=useState(''),[email,E]=useState(''),[password,P]=useState(''),[code,K]=useState(''),[error,X]=useState(''),[busy,B]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();B(true);X('');try{
  const path=challenge?(backup?'two-factor/verify-backup-code':'two-factor/verify-totp'):(register?'sign-up/email':'sign-in/email');
  const body=challenge?{code,trustDevice:false}:register?{name,email,password}:{email,password};
  const r=await fetch('/api/auth/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  const data=await r.json();
  if(!r.ok){X('So‘rov rad etildi. Ma’lumotlarni tekshiring.');return}
  if(data.twoFactorRedirect){P('');C(true);return}
  P('');K('');location.href='/account';
 }catch{X('Server bilan bog‘lanib bo‘lmadi')}finally{B(false)}}
 return <main className="auth"><h1>OYLIK+ TEST</h1><p>{challenge?'Ikki bosqichli tasdiqlash':register?'Sun’iy test akkaunti':'Test tizimiga kirish'}</p><form onSubmit={submit}>{challenge?<label>{backup?'Zaxira kodi':'Authenticator kodi'}<input required autoComplete="one-time-code" inputMode={backup?'text':'numeric'} value={code} onChange={e=>K(e.target.value)}/></label>:<>{register&&<label>Ism<input required value={name} onChange={e=>N(e.target.value)}/></label>}<label>Test email (@example.test)<input required type="email" value={email} onChange={e=>E(e.target.value)}/></label><label>Parol<input required type="password" minLength={15} maxLength={64} autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>P(e.target.value)}/></label></>}<button className="primary" disabled={busy}>{busy?'...':'Davom etish'}</button></form><p role="alert">{error}</p>{challenge?<button onClick={()=>{BK(!backup);K('')}}>{backup?'Authenticator kodi':'Zaxira kodidan foydalanish'}</button>:<button onClick={()=>R(!register)}>{register?'Kirish':'Ro‘yxatdan o‘tish'}</button>}<p><a href="/">← Demo</a></p></main>
}
