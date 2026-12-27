// Runs the interest engine and voice parser straight out of index.html. Use: node tests/engine.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert(i > 0 && j > i, 'not found: ' + a); return html.slice(i, j); };
const Engine = new Function(cut('const Engine = (() => {', 'if (false) module.exports = Engine;') + 'return Engine;')();
const Voice = new Function(cut('const Voice = (() => {', 'if (false) module.exports = Voice;') + 'return Voice;')();
const L = 10000000; // Rs 1,00,000 in paise
const run = (policy, to, ev = [], x = {}) => Engine.run({ date: '2026-01-01', principal: L, policy, ...x }, ev, to);
let n = 0; const t = (name, got, want) => { assert.deepStrictEqual(got, want, name); n++; console.log('ok', name, JSON.stringify(got)); };
t('simple, 3 full months', run({}, '2026-04-01').interest, 600000);
t('compound monthly, 3 months, paise kept', run({ method: 'compound', round: 'paise' }, '2026-04-01').interest, 612080);
t('10 days, full month rule', run({}, '2026-01-11').interest, 200000);
t('10 days, half month rule', run({ count: 'half' }, '2026-01-11').interest, 100000);
t('10 days, actual days rule', run({ count: 'days' }, '2026-01-11').interest, 66700);
const p = run({}, '2026-04-01', [{ date: '2026-02-01', interest: 200000, principal: 5000000 }]);
t('principal halved after month 1', [p.principal, p.interest], [5000000, 200000]);
t('extra 1% after due date', run({ overdueExtra: '1' }, '2026-04-01', [], { due: '2026-01-31' }).interest, 800000);
t('minimum 30 days on actual days', run({ count: 'days', minDays: 30 }, '2026-01-06').interest, 200000);
t('voice sentence', Voice.parse('Name Rahul Sharma, mobile 9876543210, one gold necklace 25 grams, loan 150000 rupees'),
  { name: 'Rahul Sharma', mobile: '9876543210', gross: '25', loan: '150000', cat: 'Gold necklace' });
console.log(n + ' checks passed');
