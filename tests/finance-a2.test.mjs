import {test} from 'node:test';import assert from 'node:assert/strict';
import {splitMinor,expenseAnalytics,goalProgress} from '../shared/finance/analytics.mjs';
import {forecastMinor,rescueMinor} from '../shared/finance/forecast.mjs';
const today='2026-12-01',row=(amountMinor,category='Food',date=today,reversed=false)=>({amountMinor,category,date,reversed});
const cases=[
 ['equal remainder exact',()=>assert.deepEqual(splitMinor('10',['100','100','100'],'equal').map(x=>x.amountMinor),['4','3','3'])],
 ['proportional exact',()=>assert.deepEqual(splitMinor('100',['1','2','3']).map(x=>x.amountMinor),['17','33','50'])],
 ['large exact',()=>assert.equal(splitMinor('9007199254740993',['1','1']).reduce((s,x)=>s+BigInt(x.amountMinor),0n),9007199254740993n)],
 ['zero income denied',()=>assert.throws(()=>splitMinor('100',['0','0']))],
 ['negative income denied',()=>assert.throws(()=>splitMinor('100',['-1','2']))],
 ['negative total denied',()=>assert.throws(()=>splitMinor('-1',['1','2']))],
 ['single member denied',()=>assert.throws(()=>splitMinor('10',['10']))],
 ['unknown mode denied',()=>assert.throws(()=>splitMinor('10',['1','1'],'other'))],
 ['exceeds income',()=>assert.equal(splitMinor('10',['1','1'])[0].exceedsIncome,true)],
 ['equal zero incomes still works',()=>assert.equal(splitMinor('10',['0','0'],'equal')[0].amountMinor,'5')],
 ['analytics normalization',()=>assert.equal(expenseAnalytics([row('100',' FOOD '),row('200','food')],today).categories.length,1)],
 ['analytics total exact',()=>assert.equal(expenseAnalytics([row('9007199254740993')],today).totalMinor,'9007199254740993')],
 ['analytics reversal net',()=>assert.equal(expenseAnalytics([row('100','Food',today,true),row('-100')],today).totalMinor,'0')],
 ['analytics reversal count',()=>assert.equal(expenseAnalytics([row('100','Food',today,true),row('-100')],today).categories[0].count,0)],
 ['30 days inclusive',()=>assert.equal(expenseAnalytics([row('100','Food','2026-11-02'),row('100','Food','2026-11-01')],today).totalMinor,'100')],
 ['future ignored',()=>assert.equal(expenseAnalytics([row('100','Food','2026-12-02')],today).totalMinor,'0')],
 ['small repeats',()=>assert.equal(expenseAnalytics([row('100'),row('200'),row('300')],today).repeatedSmall.length,1)],
 ['large not small',()=>assert.equal(expenseAnalytics([row('5000001')],today).categories[0].smallCount,0)],
 ['empty analytics',()=>assert.equal(expenseAnalytics([],today).totalMinor,'0')],
 ['goal half',()=>assert.deepEqual(goalProgress('50','100'),{remainingMinor:'50',percent:50})],
 ['goal above target',()=>assert.deepEqual(goalProgress('150','100'),{remainingMinor:'0',percent:100})],
 ['goal zero denied',()=>assert.throws(()=>goalProgress('10','0'))],
 ['goal negative denied',()=>assert.throws(()=>goalProgress('-1','100'))],
 ['no cycle rescue not cut',()=>assert.equal(rescueMinor(forecastMinor({balanceMinor:'100',reserveMinor:'0',dailySpendMinor:'10',today,payday:today}),'10').dailyCutMinor,'0')]
];for(const [name,fn] of cases)test(name,fn);
