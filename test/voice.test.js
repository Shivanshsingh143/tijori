const V=require('../src/voice.js'),a=require('assert');
const eq=(s,e)=>{const r=V.parse(s);try{a.deepEqual(r,e)}catch{console.log('DIFF',s,'\n ',JSON.stringify(r),'\n ',JSON.stringify(e));process.exitCode=1}};
eq('Customer name Rahul Sharma, mobile number 9876543210, one gold necklace weighing 25 grams, loan amount 150000 rupees.',{name:'Rahul Sharma',mobile:'9876543210',gross:'25',loan:'150000',cat:'Gold necklace'});
eq('naam Sunita Devi mobile 98765 43210 ek chain 12.5 gram 22 carat loan ek lakh pachas hazaar rupaye',{name:'Sunita Devi',mobile:'9876543210',gross:'12.5',purity:'22K',loan:'150000',cat:'Gold chain'});
eq('ग्राहक का नाम राहुल शर्मा, मोबाइल 9876543210, एक सोने की अंगूठी 10 ग्राम, लोन पचास हज़ार रुपये',{name:'राहुल शर्मा',mobile:'9876543210',gross:'10',loan:'50000',cat:'Gold ring'});
eq('customer name Mohan Lal, father name Ram Lal, address Station Road Bareilly, silver payal 200 grams, 15,000 rupees',{name:'Mohan Lal',father:'Ram Lal',address:'Station Road Bareilly',gross:'200',loan:'15000',cat:'Silver jewellery'});
console.log('voice done');
