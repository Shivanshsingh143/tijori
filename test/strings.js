// Lists every text the app can show; with --missing, only those without Hindi.
const fs=require('fs'),src=['ui','actions','paper','ops'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');const S=new Set();
for(const m of src.matchAll(/(?<![\w.$])(?:t|T|X|M|Nn|Err|log|setDlg|colCols)\(\s*(?:id \? |d\.\w+ \? |s\.interest < 0 \? |r\.leftI < 0 \? |r\.full \? |q\.full \? |[^'"()]{0,60}\? )?(['"])((?:(?!\1).)+)\1(?:\s*:\s*(['"])((?:(?!\3).)+)\3)?/g)){S.add(m[2]);if(m[4])S.add(m[4])}
for(const m of src.matchAll(/need\((?:.(?!need\())*?, (['"])((?:(?!\1).)*[a-z ]{3}(?:(?!\1).)*[.])\1/g))S.add(m[2]);
for(const m of src.matchAll(/(?:name|group): '([A-Z][^']+)'/g))S.add(m[1]);
for(const m of src.matchAll(/L\('\w+', '([^']+)'/g))S.add(m[1]);
for(const m of src.matchAll(/\[\s*'[\w.]+', '([A-Z][^']+)'/g))S.add(m[1]);
for(const m of src.matchAll(/'([A-Z][^']{3,})'/g))if(/ /.test(m[1])&&!/[<>{}=;]/.test(m[1].replace(/\{\w+\}/g,'')))S.add(m[1]);
for(const a of ['Active','Overdue','Cancelled','Released','Gold','Silver','Platinum','Other','Cash','UPI','PAN','Passport','Aadhaar','Closed','Backup','half months','months','days','periods','per day','per month','per year','compound','simple','actual days','full months','full billing periods'])S.add(a);
const L=[...S].filter(s=>!/^(IndexedDB|GirviPro$|Bricolage|Demo|Sample (Jew|Nagar)|Main Baz|Uttar|House |Locker [123],|Shelf|Wrong|Rahul|Sunita|Imran|Kavita|Gurpreet|Meena|Arjun|Fatima|Mohan|Anil|Salim|Ramesh|Prakash|Harjit|Shivram|Yusuf|Jan Feb|image\/|Dear)/.test(s));
if(process.argv[2]){const HI=eval(fs.readFileSync(__dirname+'/../src/hi.js','utf8')+';HI');console.log(L.filter(s=>!Object.hasOwn(HI,s)).join('\n'))}else console.log(L.join('\n'));
