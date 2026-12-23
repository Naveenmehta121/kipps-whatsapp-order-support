const fs=require('fs');const code=fs.readFileSync(__dirname+'/classify.js','utf8');
const run=p=>{const f=new Function('$json',code);return f({body:{problem:p}})[0].json};
const cases=[
['Mera order tut gya',1],['Mera order Tut gya',1],['order toota hua aaya',1],['bouquet tooooota hai',1],['Bouquet toota hua aaya, mujhe refund chahiye',1],
['Mera order tuta hua h',1],['flowers murjha gaye',1],['phool sad gaye',1],['vase phat gaya',1],['packet gila tha',1],['saman kharab nikla',1],['khrab hai',1],
['galat bouquet bhej diya',1],['wrong item received',1],['paise wapas karo',1],['mujhe paisa vapas chahiye',1],['I want a refund',1],['worst service, fraud',1],['bahut gussa aa raha hai',1],
['मेरा ऑर्डर टूट गया',1],['फूल मुरझा गए',1],['गलत सामान आया',1],['पैसे वापस करो',1],['बहुत गुस्सा है',1],['सामान ख़राब है',1],['पैकेट गीला था',1],
['Delivery is late by one day',0],['order kab aayega',0],['delivery late hai',0],['abhi tak nahi aaya',0],['ऑर्डर देर से आएगा क्या',0],['Can I change the address',0],['thank you',0],['tutorial video',0],['sad that it is late',0],['phool sadd gaye',1]
];
let bad=0;for(const [p,e] of cases){const r=run(p);const ok=(r.escalate==='yes')===!!e;if(!ok)bad++;console.log((ok?'ok  ':'FAIL')+' | '+r.escalate.padEnd(3)+' | '+(r.matched_keywords||'-').padEnd(18)+' | '+p)}
console.log('failures',bad);
