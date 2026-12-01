import {parseMinor} from '../money.mjs';
export const PLANS=Object.freeze(['FREE','PREMIUM_DEMO']);
export const HELP_CATEGORIES=Object.freeze(['FOOD','TRANSPORT','EDUCATION','ESSENTIAL_BILL']);
export const LESSONS=Object.freeze([
 {id:'reserve',uz:'Zaxira',ru:'Резерв',bodyUz:'Majburiy xarajat va zaxirani ajratib, qolgan pulni kunlarga taqsimlang.',bodyRu:'Отделите обязательные расходы и резерв, остаток распределите по дням.',questionUz:'Zaxirani xariddan oldin ajratamizmi?',questionRu:'Выделяем резерв до покупки?',correct:true},
 {id:'debt',uz:'Qarz',ru:'Долг',bodyUz:'Qarz — daromad emas; uni qaytarish majburiyati bor.',bodyRu:'Заём не является доходом: его нужно вернуть.',questionUz:'Qarz haqiqiy daromadmi?',questionRu:'Заём — это доход?',correct:false},
 {id:'unknown',uz:'To‘lov xavfsizligi',ru:'Безопасность платежей',bodyUz:'To‘lov holati noma’lum bo‘lsa, qayta yubormay holatini aniqlang.',bodyRu:'При неизвестном статусе выясните результат, не повторяя платёж.',questionUz:'Noma’lum to‘lovni darhol qayta yuborish kerakmi?',questionRu:'Нужно сразу повторять неизвестный платёж?',correct:false}
]);
export function helpAmount(category,value){if(!HELP_CATEGORIES.includes(category))throw new RangeError('Invalid category');const n=parseMinor(value);if(n<=0n||n>100000000n)throw new RangeError('Invalid amount');return n}
export function lessonCorrect(id,answer){const l=LESSONS.find(x=>x.id===id);if(!l||typeof answer!=='boolean')throw new RangeError('Invalid answer');return l.correct===answer}
export function planFeatures(plan){if(!PLANS.includes(plan))throw new RangeError('Invalid plan');return {plan,simulated:true,chargeMinor:'0',protection:true,education:true,advancedInsights:plan==='PREMIUM_DEMO'}}
export function noticeCutoff(now){if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw new RangeError('Invalid date');return new Date(now.getTime()-30*86400000)}
