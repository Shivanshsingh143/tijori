// Expected values are worked by hand in the comments, not produced by the engine.
const E=require('../src/engine.js'),a=require('assert');let n=0;
const t=(name,pol,date,asOf,exp,o={})=>{const r=E.run({date,principal:o.P??15000000,due:o.due,policy:{round:'paise',...pol}},o.ev||[],asOf);
 try{a.deepEqual([r.principal,r.interest],[o.p??o.P??15000000,exp]);n++}catch(e){console.log('FAIL',name,r.principal,r.interest,'expected',exp);process.exitCode=1}return r};
t('simple 3 months',{},'2026-01-01','2026-04-01',900000);              // 150000*2*3/100=9000
t('part month is full',{},'2026-01-01','2026-01-10',300000);           // 1 month = 3000
t('one day over',{},'2026-01-01','2026-02-02',600000);                 // 2 months
t('half month 15d',{count:'half'},'2026-01-01','2026-01-16',150000);   // 15 days = half = 1500
t('half month 16d',{count:'half'},'2026-01-01','2026-01-17',300000);
t('exact days',{count:'days'},'2026-01-01','2026-01-16',150000);       // 15/30*3000
t('compound 3 months',{method:'compound'},'2026-01-01','2026-04-01',918120); // 150000*(1.061208-1)=9181.20
t('compound 12',{method:'compound',rate:'1'},'2025-01-01','2026-01-01',1268250,{P:10000000}); // 1.01^12=1.12682503013 -> 12682.50
t('yearly days leap',{per:'year',rate:'12',count:'days'},'2024-02-28','2024-03-01',6575,{P:10000000}); // 2 days: 100000*.12*2/365=65.7534
t('yearly days non-leap',{per:'year',rate:'12',count:'days'},'2023-02-28','2023-03-01',3288,{P:10000000}); // 32.8767
t('yearly rate by months',{per:'year',rate:'12'},'2026-01-01','2026-03-01',200000,{P:10000000}); // 1%*2
t('yearly compound',{per:'year',rate:'10',method:'compound',compEvery:12},'2024-01-01','2026-01-01',2100000,{P:10000000}); // 1.1^2; monthly slices, yearly compounding
t('daily',{per:'day',rate:'0.05'},'2026-01-01','2026-01-11',50000,{P:10000000}); // 100000*.0005*10=500
t('month-end clamp',{},'2026-01-31','2026-02-28',200000,{P:10000000});  // 31 Jan->28 Feb = 1 month
t('month-end clamp +1',{},'2026-01-31','2026-03-01',400000,{P:10000000});
t('same day zero',{},'2026-01-01','2026-01-01',0);
t('count pledge day',{count:'days',start:'pledge'},'2026-01-01','2026-01-10',100000); // 10 days: 150000*.02*10/30=1000
t('minimum 15 days',{count:'days',minDays:15},'2026-01-01','2026-01-03',150000);
t('custom 45 day',{per:'custom',customDays:45,rate:'3'},'2026-01-01','2026-02-16',600000,{P:10000000}); // 46 days: 2 periods
t('overdue extra',{count:'days',overdueExtra:'1',graceDays:5},'2026-01-01','2026-02-15',330000,{P:10000000,due:'2026-01-31'});
// due day30 + grace5 => 36 days (day idx 0..35) at 2%: 2400.00 ; 9 days at 3%: 900  = 3300
t('interest part paid',{},'2026-01-01','2026-04-01',400000,{ev:[{date:'2026-04-01',interest:500000}]});
t('principal part paid',{count:'days'},'2026-01-01','2026-03-02',500000,{ev:[{date:'2026-01-31',principal:5000000}],p:10000000}); // 30d*150000=3000 +30d*100000=2000 =5000
t('advance interest',{},'2026-01-01','2026-01-15',-300000,{ev:[{date:'2026-01-01',interest:600000}]}); // paid 6000, 3000 used
t('min not charged twice',{count:'days',minDays:30},'2026-01-01','2026-01-20',0,{ev:[{date:'2026-01-05',interest:300000}]});
t('settled stays zero',{},'2026-01-01','2027-01-01',0,{ev:[{date:'2026-02-01',interest:300000,principal:15000000}],p:0});
t('round rupee',{round:'rupee',count:'days'},'2026-01-01','2026-01-02',700,{P:1000000}); // 10000*.02/30=6.67->7
t('round up',{round:'rupeeUp',count:'days'},'2026-01-01','2026-01-03',1400,{P:1000000}); // 13.33->14
t('round ten',{round:'ten',count:'days'},'2026-01-01','2026-01-03',1000,{P:1000000});
a.equal(E.paise('1,50,000.5'),15000050);a.equal(E.paise('abc'),null);a.equal(E.paise('-5'),null);
a.deepEqual(E.split(100,[1,1,1]),[33,33,34]);
console.log(n,'passed');
