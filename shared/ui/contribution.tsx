'use client';
import {useState} from 'react';
import {somToMinor} from '../money.mjs';
import {splitMinor} from '../finance/analytics.mjs';
export function formatMinor(v:string,ru=false){const n=BigInt(v),x=n<0n?-n:n;return (n<0n?'−':'')+new Intl.NumberFormat(ru?'ru-RU':'uz-UZ').format(x/100n)+','+String(x%100n).padStart(2,'0')+(ru?' сум':' so‘m')}
export default function Contribution({ru=false,visible=true}:{ru?:boolean;visible?:boolean}){
 const [total,T]=useState('1000000'),[incomes,I]=useState('3000000, 2000000'),[mode,M]=useState('proportional');
 let rows:ReturnType<typeof splitMinor>|null=null;
 try{rows=splitMinor(somToMinor(total).toString(),incomes.split(',').map(x=>somToMinor(x.trim()).toString()),mode)}catch{}
 const t=(a:string,b:string)=>ru?b:a;
 return <section className="oy-card"><h3>{t('Oilaviy hissa','Семейный взнос')}</h3><p>{t('Faqat hisoblash; pul o‘tkazilmaydi. Daromadlarni rozilik bilan kiriting.','Только расчёт, без перевода. Вводите доходы по согласию.')}</p><div className="oy-fields"><label>{t('Umumiy xarajat (so‘m)','Общий расход (сум)')}<input inputMode="decimal" value={total} onChange={e=>T(e.target.value)}/></label><label>{t('Daromadlar, vergul bilan ajrating','Доходы через запятую')}<input value={incomes} onChange={e=>I(e.target.value)}/></label><label>{t('Taqsimlash','Распределение')}<select value={mode} onChange={e=>M(e.target.value)}><option value="proportional">{t('Proporsional','Пропорционально')}</option><option value="equal">{t('Teng','Поровну')}</option></select></label></div>{rows?rows.map((r,i)=><p key={i}>{i+1}. {t('A’zo','Участник')}: {visible?formatMinor(r.amountMinor,ru):'••••'} {r.exceedsIncome?' · '+t('Daromaddan yuqori','Выше дохода'):''}</p>):<p role="status">{t('Qiymatlarni tekshiring','Проверьте значения')}</p>}</section>
}
