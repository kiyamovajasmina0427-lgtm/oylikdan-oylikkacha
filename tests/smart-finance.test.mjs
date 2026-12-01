import {test} from 'node:test';import assert from 'node:assert/strict';
import {pair,balancedLegs,reverseLegs,nextBalance,positiveMinor,legacyPreview} from '../shared/finance/ledger.mjs';
import {forecastMinor,simulatePurchase,rescueMinor} from '../shared/finance/forecast.mjs';
import {parseMinor,somToMinor} from '../shared/money.mjs';
const input={balanceMinor:'100000',reserveMinor:'10000',dailySpendMinor:'5000',today:'2026-12-01',payday:'2026-12-04',flows:[]};
const flow=(date,kind,amountMinor)=>({date,kind,amountMinor});
const cases=[
 ['balanced debit credit',()=>assert.deepEqual(pair('a','b',5n),[{accountId:'a',amountMinor:5n},{accountId:'b',amountMinor:-5n}])],
 ['duplicate account denied',()=>assert.throws(()=>pair('a','a',5n))],
 ['unbalanced denied',()=>assert.throws(()=>balancedLegs([{accountId:'a',amountMinor:1n},{accountId:'b',amountMinor:-2n}]))],
 ['zero denied',()=>assert.throws(()=>pair('a','b',0n))],
 ['reverse exact',()=>assert.deepEqual(reverseLegs(pair('a','b',5n)),pair('b','a',5n).reverse())],
 ['asset overdraft denied',()=>assert.throws(()=>nextBalance('WALLET',1n,-2n))],
 ['savings overdraft denied',()=>assert.throws(()=>nextBalance('SAVINGS',0n,-1n))],
 ['debt overpay denied',()=>assert.throws(()=>nextBalance('LIABILITY',-1n,2n))],
 ['debt borrow valid',()=>assert.equal(nextBalance('LIABILITY',0n,-100n),-100n)],
 ['overflow denied',()=>assert.throws(()=>nextBalance('WALLET',9223372036854775807n,1n))],
 ['exact canonical amount',()=>assert.equal(positiveMinor('9007199254740993'),9007199254740993n)],
 ['decimal rejected',()=>assert.throws(()=>positiveMinor('1.2'))],
 ['newline canonical rejected',()=>assert.throws(()=>parseMinor('1\n'))],
 ['newline decimal rejected',()=>assert.throws(()=>somToMinor('1\n'))],
 ['legacy preview no goal double count',()=>assert.deepEqual(legacyPreview(100,[{kind:'INCOME',amount:50},{kind:'EXPENSE',amount:25}],[{saved:10}]),{openingMinor:'10000',incomeMinor:'5000',expenseMinor:'2500',balanceMinor:'12500',unfundedGoalClaimsMinor:'1000',entries:2})],
 ['daily exact limit',()=>assert.equal(forecastMinor(input).limitMinor,'30000')],
 ['payday exclusive',()=>assert.equal(forecastMinor({...input,flows:[flow('2026-12-04','EXPENSE','100000')]}).limitMinor,'30000')],
 ['planned income excluded conservative',()=>assert.equal(forecastMinor({...input,flows:[flow('2026-12-02','INCOME','500000')]}).limitMinor,'30000')],
 ['overdue expense counted',()=>assert.equal(forecastMinor({...input,flows:[flow('2026-11-30','EXPENSE','30000')]}).limitMinor,'20000')],
 ['overdue income ignored',()=>assert.equal(forecastMinor({...input,flows:[flow('2026-11-30','INCOME','500000')]}).endBalanceMinor,'85000')],
 ['same day expense first',()=>assert.equal(forecastMinor({...input,flows:[flow(input.today,'EXPENSE','100000'),flow(input.today,'INCOME','200000')]}).firstShortfall,input.today)],
 ['early expense caps limit',()=>assert.equal(forecastMinor({...input,flows:[flow(input.today,'EXPENSE','89000')]}).limitMinor,'333')],
 ['stress higher outflow',()=>assert.equal(forecastMinor(input).stressEndMinor,'83500')],
 ['no cycle',()=>assert.equal(forecastMinor({...input,payday:input.today}).risk,'NO_CYCLE')],
 ['unfunded reserve',()=>assert.equal(forecastMinor({...input,balanceMinor:'5000'}).unfundedMinor,'5000')],
 ['negative flow denied',()=>assert.throws(()=>forecastMinor({...input,flows:[flow(input.today,'EXPENSE','-1')]}))],
 ['invalid date denied',()=>assert.throws(()=>forecastMinor({...input,payday:'2026-02-30'}))],
 ['purchase not mutation',()=>{const r=simulatePurchase(input,'30000');assert.equal(r.before.limitMinor,'30000');assert.equal(r.after.limitMinor,'20000');assert.equal(input.balanceMinor,'100000')}],
 ['purchase reserve risk',()=>assert.equal(simulatePurchase(input,'95000').withinReserve,false)],
 ['rescue discretionary',()=>assert.equal(rescueMinor(forecastMinor(input),'40000').dailyCutMinor,'10000')],
 ['large exact balance',()=>assert.equal(forecastMinor({...input,balanceMinor:'9007199254740993',reserveMinor:'0',dailySpendMinor:'0'}).limitMinor,'3002399751580331')]
];for(const [name,fn] of cases)test(name,fn);
