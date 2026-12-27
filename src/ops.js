/* Business rules. Screens call these; every rule and permission is enforced here, not only in the screens. */
const { paise, addMonths, dn } = Engine;
const db = () => Store.db, all = t => [...Store.db[t].values()], S = () => { const s = Store.db.settings?.get('shop'); return s && { ...NEWSHOP, ...s }; }; // settings added in later versions get their default
let USER = null;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
class Err extends Error { constructor(m, v) { super(m); this.vars = v; } }
const need = (c, m, v) => { if (!c) throw new Err(m, v); };
const PERMS = { 'customer.add': 'Add customers', 'customer.edit': 'Edit customers', 'girvi.add': 'Create girvi entries', 'pay.add': 'Record payments',
  'pay.reverse': 'Reverse payments', 'release': 'Release jewellery', 'reports': 'View reports', 'export': 'Export reports' };
const can = p => !!USER && (USER.role === 'owner' || !!S()?.perms?.[USER.role]?.[p]);
const allow = p => need(can(p), 'You do not have permission for this. Ask the shop owner.');
const NEWSHOP = { id: 'shop', name: '', owner: '', phone: '', address: '', city: '', state: '', pin: '', licence: '', logo: null, lang: 'en', theme: 'auto', accent: 'gold',
  policy: { ...Engine.DEFAULT }, alloc: 'interest', dueMonths: 12, maxLtv: 75, goldRate: '', silverRate: '', needSign: true,
  prefix: { girvi: 'GP', customer: 'C', payment: 'PY', release: 'RL', receipt: 'R', item: 'J' }, seq: {},
  cats: ['Gold necklace', 'Gold chain', 'Gold ring', 'Gold bracelet', 'Gold bangles', 'Gold earrings', 'Gold coins', 'Silver jewellery', 'Silver utensils', 'Other precious metal'],
  terms: '', receiptHead: '', paper: 'a4', show: { value: true, sign: true, father: true, breakdown: true }, lockMin: 5, remindDays: 7, backupDays: 7,
  notify: { due: true, overdue: true, ready: true, backup: true }, msgs: {},
  perms: { employee: { 'customer.add': true, 'pay.add': true, 'girvi.add': true, 'customer.edit': false, 'pay.reverse': false, 'release': true, 'reports': false, 'export': false },
    accountant: { 'pay.add': true, 'reports': true, 'export': true } } };

const ids = () => { const seq = { ...S().seq }, px = S().prefix;
  return { next: k => { seq[k] = (seq[k] || 1000) + 1; return px[k] + seq[k]; }, done: () => ['settings', 'shop', { ...S(), seq }] }; };
let auditN = 0;
const log = (action, ref, detail) => { const id = Date.now().toString(36) + '-' + (auditN++).toString(36) + Math.random().toString(36).slice(2, 5); return ['audit', id, { id, at: new Date().toISOString(), user: USER?.id || '-', userName: USER?.name || '-', action, ref: ref || '', detail: detail || '' }]; };
const photoRec = data => { const id = 'ph' + crypto.randomUUID(); return [id, ['photos', id, { data }]]; };

let cache = new Map(), cacheDay = '';
async function commit(ch) { await Store.commit(ch); cache.clear(); }
const by = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1;
const paysOf = id => all('payments').filter(p => p.girviId === id).sort(by);
const relsOf = id => all('releases').filter(r => r.girviId === id).sort(by);
const itemsOf = id => all('items').filter(i => i.girviId === id);
const live = p => p.kind === 'payment' && !p.reversedBy;
function events(id) {
  return [...paysOf(id).filter(live), ...relsOf(id).filter(r => r.waiveI || r.waiveP).map(r => ({ ...r, interest: 0, principal: 0 }))].sort(by);
}
const lastEvent = id => { const e = [...paysOf(id).filter(live), ...relsOf(id)].sort(by); return e[e.length - 1]; };
// The one place balances come from: always replayed from the girvi and its payments, never stored.
function state(g, asOf = today()) {
  if (cacheDay !== today()) { cache.clear(); cacheDay = today(); }
  const k = g.id + asOf; if (cache.has(k)) return cache.get(k);
  const ev = events(g.id), its = itemsOf(g.id), held = its.filter(i => i.status === 'pledged');
  const r = g.status === 'void' ? { principal: 0, interest: 0, total: 0, charged: 0, lines: [] } : Engine.run(g, ev, asOf);
  const paid = ev.filter(e => e.date <= asOf), od = g.due && dn(asOf) > dn(g.due) + Number(g.policy.graceDays || 0);
  r.paidI = paid.reduce((a, e) => a + (e.interest || 0), 0); r.paidP = paid.reduce((a, e) => a + (e.principal || 0), 0);
  r.overdue = !!od && g.status === 'open' && r.total > 0;
  r.status = g.status === 'void' ? 'Cancelled' : g.status === 'closed' ? 'Fully Released' : r.total <= 0 ? 'Ready to Release' : r.overdue ? 'Overdue'
    : held.length < its.length ? 'Partially Released' : paid.length ? 'Partially Paid' : 'Active';
  cache.set(k, r); return r;
}

function checkPolicy(p) {
  need(Engine.rate4(p.rate) !== null, 'Enter a valid interest rate.'); need(Engine.rate4(p.overdueExtra || '0') !== null, 'Enter a valid extra rate.');
  for (const k of ['minDays', 'graceDays']) need(/^\d{1,4}$/.test(String(p[k])), 'Days must be a whole number.');
  need(p.per !== 'custom' || Number(p.customDays) >= 1 && Number.isInteger(Number(p.customDays)), 'Billing period must be at least 1 day.');
  return { ...p, rate: String(p.rate).trim(), minDays: Number(p.minDays), graceDays: Number(p.graceDays), customDays: Number(p.customDays) || 30, compEvery: Number(p.compEvery) || 1, overdueExtra: String(p.overdueExtra || '0').trim() };
}
const phone = v => String(v || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
const dupes = (c, self) => all('customers').filter(x => x.id !== self && ((c.mobile && x.mobile === phone(c.mobile)) ||
  (x.name.trim().toLowerCase() === String(c.name).trim().toLowerCase() && (x.father || '').trim().toLowerCase() === String(c.father || '').trim().toLowerCase())));
const CF = ['name', 'father', 'mobile', 'alt', 'address', 'city', 'state', 'pin', 'idType', 'idNo', 'notes', 'consent', 'promo'];

const Ops = {
  // Checks the details and makes the record; the caller saves it.
  custRec(d, id, n) {
    allow(id ? 'customer.edit' : 'customer.add');
    need(String(d.name || '').trim(), 'Enter the customer name.');
    const m = phone(d.mobile); need(!d.mobile || /^[6-9]\d{9}$/.test(m), 'Enter a valid 10-digit mobile number.');
    need(!d.pin || /^\d{6}$/.test(d.pin), 'PIN code must have 6 digits.');
    const old = id && db().customers.get(id), ch = [], c = { ...(old || { id: n.next('customer'), date: d.date || today() }) };
    for (const k of CF) c[k] = typeof d[k] === 'boolean' ? d[k] : String(d[k] ?? '').trim(); c.mobile = m; c.alt = phone(d.alt);
    for (const k of ['photo', 'sign']) if (String(d[k] || '').startsWith('data:')) { const [pid, rec] = photoRec(d[k]); ch.push(rec); c[k] = pid; } else if (d[k] === null) c[k] = null;
    const diff = old ? CF.filter(k => (old[k] ?? '') !== c[k]).map(k => `${k}: ${old[k] || '–'} → ${c[k] || '–'}`).join('; ') : c.name;
    return { c, old, ch: [...ch, ['customers', c.id, c], log(old ? 'Customer edited' : 'Customer added', c.id, diff)] };
  },
  async saveCustomer(d, id) {
    const n = ids(), { c, old, ch } = Ops.custRec(d, id, n); await commit([...ch, ...(old ? [] : [n.done()])]); return c;
  },
  checkItem(i) {
    const o = { ...i, gross: String(i.gross || '').trim(), net: String(i.net || '').trim() || String(i.gross || '').trim() };
    for (const k of ['gross', 'net']) need(/^\d{1,6}(\.\d{1,3})?$/.test(o[k]) && Number(o[k]) > 0, 'Enter a valid weight in grams.');
    need(Number(o.net) <= Number(o.gross), 'Net weight cannot be more than gross weight.');
    o.value = paise(i.value); need(o.value > 0, 'Enter the agreed value.');
    o.market = i.market ? paise(i.market) : null; need(o.market !== null || !i.market, 'Enter a valid market value.');
    o.rate = i.rate ? paise(i.rate) : null; need(o.rate > 0 || !['Gold', 'Silver'].includes(i.metal) && !i.rate, 'Enter the gold or silver rate per gram.');
    o.loan = paise(i.loan); need(o.loan > 0, 'Enter the loan amount for this item.');
    need(o.cat, 'Choose a category.'); return o;
  },
  async addGirvi(d) {
    allow('girvi.add'); const n = ids(), nw = !d.customerId && d.nc ? Ops.custRec({ ...d.nc, date: d.date }, null, n) : null, c = nw ? nw.c : db().customers.get(d.customerId); need(c, 'Choose a customer first.'); need(d.items?.length, 'Add at least one jewellery item.');
    need(d.date && d.date <= today(), 'The girvi date cannot be in the future.'); need(!d.due || d.due > d.date, 'The due date must be after the girvi date.');
    need(!S().needSign || d.date < today() || d.custSign, 'Take the customer signature.');
    const pol = checkPolicy(d.policy), gid = n.next('girvi'), ch = nw ? [...nw.ch] : [], its = [], sig = {};
    for (const raw of d.items) {
      const i = Ops.checkItem(raw), id = n.next('item'), photos = [];
      for (const p of raw.photos || []) { const [pid, rec] = photoRec(p); ch.push(rec); photos.push(pid); }
      const it = { id, girviId: gid, customerId: c.id, cat: i.cat, name: i.name || i.cat, metal: i.metal, gross: i.gross, net: i.net, purity: i.purity || '', rate: i.rate, hallmark: i.hallmark || '', market: i.market, value: i.value, loan: i.loan, desc: i.desc || '', marks: i.marks || '', loc: i.loc || '', photos, status: 'pledged' };
      its.push(it); ch.push(['items', id, it]);
    }
    for (const k of ['custSign', 'staffSign']) if (d[k]) { const [pid, rec] = photoRec(d[k]); ch.push(rec); sig[k] = pid; sig[k + 'At'] = new Date().toISOString(); }
    const g = { id: gid, customerId: c.id, date: d.date, due: d.due || null, principal: its.reduce((a, i) => a + i.loan, 0), policy: pol, status: 'open', notes: d.notes || '', oldRef: d.oldRef || '', by: USER.id, byName: USER.name, ...sig };
    need(g.principal < 9e13, 'Amount is too large.');
    const r = receipt(n, 'girvi', g, c, its, { P: g.principal }); g.receiptNo = r.id;
    await commit([...ch, ['girvis', gid, g], ['receipts', r.id, r], n.done(), log('Girvi created', gid, `${c.name}, ${money(g.principal)}`)]); return { g, r };
  },
  // Works out a payment without saving it.
  quote(g, amount, mode, date, custom) {
    const s = state(g, date), due = Math.max(0, s.interest); let i, p;
    if (mode === 'interest') { i = Math.min(amount, due); p = Math.min(amount - i, s.principal); i += amount - i - p; }
    else if (mode === 'principalFirst') { p = Math.min(amount, s.principal); i = amount - p; }
    else if (mode === 'onlyInterest') { i = amount; p = 0; }
    else if (mode === 'onlyPrincipal') { p = amount; i = 0; }
    else { i = custom.i; p = custom.p; }
    return { i, p, s, leftP: s.principal - p, leftI: s.interest - i, left: s.total - amount };
  },
  checkPay(g, date) {
    need(g.status === 'open', 'This girvi is already closed.'); need(date && date <= today(), 'The date cannot be in the future.'); need(date >= g.date, 'The date cannot be before the girvi date.');
    const l = lastEvent(g.id); need(!l || date >= l.date, 'There is a later entry on {d}. Choose that date or after.', { d: l && fdate(l.date) });
  },
  payRec(n, g, q, amount, d, extra) {
    const id = n.next('payment');
    return { id, kind: 'payment', girviId: g.id, customerId: g.customerId, date: d.date, amount, mode: d.mode || 'Cash', ref: d.ref || '', interest: q.i, principal: q.p, leftP: q.leftP, leftI: q.leftI, by: USER.id, byName: USER.name, notes: d.notes || '', ...extra };
  },
  async addPayment(gid, d) {
    allow('pay.add'); const g = db().girvis.get(gid), amount = paise(d.amount); need(amount > 0, 'Enter a valid amount.'); Ops.checkPay(g, d.date);
    const cu = { i: paise(d.ci || '0'), p: paise(d.cp || '0') }; if (d.alloc === 'custom') need(cu.i !== null && cu.p !== null && cu.i + cu.p === amount, 'Interest and principal parts must add up to the amount.');
    const q = Ops.quote(g, amount, d.alloc, d.date, cu);
    need(q.p <= q.s.principal, 'Principal part is more than the outstanding principal.'); need(q.left >= 0, 'This is more than the total due of {m}.', { m: money(q.s.total) });
    const n = ids(), c = db().customers.get(g.customerId), ch = [], ex = {};
    if (d.custSign) { const [pid, rec] = photoRec(d.custSign); ch.push(rec); ex.custSign = pid; }
    const p = Ops.payRec(n, g, q, amount, d, ex), r = receipt(n, 'payment', g, c, itemsOf(gid).filter(i => i.status === 'pledged'), { pay: p, P: q.leftP, I: q.leftI }); p.receiptNo = r.id;
    await commit([...ch, ['payments', p.id, p], ['receipts', r.id, r], n.done(), log('Payment received', p.id, `${gid}, ${money(amount)}, ${p.mode}`)]); return { p, r };
  },
  async reverse(pid, reason) {
    allow('pay.reverse'); const p = db().payments.get(pid), g = db().girvis.get(p.girviId); need(live(p), 'This payment is already reversed.'); need(String(reason || '').trim(), 'Enter a reason.');
    need(!p.releaseId, 'This payment is part of a jewellery release and cannot be reversed.');
    need(lastEvent(g.id).id === pid, 'Only the latest entry can be reversed. Reverse later payments first.');
    const n = ids(), id = n.next('payment'), rv = { ...p, id, kind: 'reversal', of: pid, date: today(), amount: -p.amount, interest: -p.interest, principal: -p.principal, notes: reason, by: USER.id, byName: USER.name, createdAt: undefined, receiptNo: '', custSign: null };
    const old = p.receiptNo && db().receipts.get(p.receiptNo);
    await commit([['payments', id, rv], ['payments', pid, { ...p, reversedBy: id }], ...(old ? [['receipts', old.id, { ...old, cancelled: true }]] : []), n.done(), log('Payment reversed', pid, reason)]);
  },
  // Least that must be received before these items may leave the shop.
  releaseDue(g, itemIds, date) {
    const s = state(g, date), held = itemsOf(g.id).filter(i => i.status === 'pledged'), rest = held.filter(i => !itemIds.includes(i.id)), full = itemIds.length > 0 && !rest.length;
    const cover = rest.reduce((a, i) => a + i.loan, 0), p = full ? s.principal : Math.max(0, s.principal - cover), i = full ? s.interest : Math.max(0, s.interest);
    return { s, full, i, p, need: Math.max(0, p + i), refund: Math.max(0, -(p + i)) };
  },
  async release(gid, d) {
    allow('release'); const g = db().girvis.get(gid); Ops.checkPay(g, d.date);
    const pick = itemsOf(gid).filter(i => d.items.includes(i.id)); need(pick.length, 'Choose at least one item to release.'); need(pick.every(i => i.status === 'pledged'), 'An item here is already released.');
    const q = Ops.releaseDue(g, d.items, d.date), amt = q.need ? paise(d.amount) : 0; need(amt !== null, 'Enter a valid amount.');
    need(amt <= q.need, 'This is more than the settlement amount of {m}. Record extra money as a payment first.', { m: money(q.need) });
    const short = q.need - amt; if (short) { need(USER.role === 'owner', 'The full settlement amount must be received. Only the owner can allow an exception.'); need(String(d.reason || '').trim(), 'Enter the reason for the exception.'); }
    need(d.verified, 'Confirm that the items were checked and handed over.'); need(!S().needSign || d.date < today() || d.custSign, 'Take the customer signature.');
    const n = ids(), rid = n.next('release'), ch = [], c = db().customers.get(g.customerId);
    const i = q.full && q.i < 0 ? q.i : Math.min(amt, Math.max(0, q.i)), p = amt - i, wI = q.full ? q.i - i : 0, wP = q.full ? q.p - p : 0;
    const rel = { id: rid, girviId: gid, customerId: g.customerId, itemIds: d.items, date: d.date, full: q.full, amount: amt, waiveI: wI, waiveP: wP, reason: short ? d.reason : '', receivedBy: d.receivedBy || c.name, by: USER.id, byName: USER.name };
    for (const k of ['custSign', 'staffSign']) if (d[k]) { const [pid, rec] = photoRec(d[k]); ch.push(rec); rel[k] = pid; }
    const leftP = q.s.principal - p - wP, leftI = q.s.interest - i - wI; let pay = null;
    if (i || p) { pay = Ops.payRec(n, g, { i, p, leftP, leftI }, amt, d, { releaseId: rid }); rel.paymentId = pay.id; ch.push(['payments', pay.id, pay]); }
    for (const it of pick) ch.push(['items', it.id, { ...it, status: 'released', releasedOn: d.date, releaseId: rid }]);
    if (q.full) ch.push(['girvis', gid, { ...g, status: 'closed', closedOn: d.date }]);
    const r = receipt(n, q.full ? 'closure' : 'release', g, c, pick, { pay, rel, P: leftP, I: leftI }); rel.receiptNo = r.id;
    await commit([...ch, ['releases', rid, rel], ['receipts', r.id, r], n.done(), log(short ? 'Released with exception' : 'Jewellery released', rid, `${gid}: ${pick.map(x => x.name).join(', ')}; ${money(amt)}${short ? '; ' + d.reason : ''}`)]); return { rel, r };
  },
  async voidGirvi(gid, reason) {
    need(USER.role === 'owner', 'Only the owner can do this.'); need(String(reason || '').trim(), 'Enter a reason.');
    const g = db().girvis.get(gid); need(g.status === 'open' && !lastEvent(gid), 'A girvi with payments or releases cannot be cancelled. Reverse the payments first.');
    const r = db().receipts.get(g.receiptNo);
    await commit([['girvis', gid, { ...g, status: 'void', voidReason: reason }], ...itemsOf(gid).map(i => ['items', i.id, { ...i, status: 'cancelled' }]), ...(r ? [['receipts', r.id, { ...r, cancelled: true }]] : []), log('Girvi cancelled', gid, reason)]);
  },
  async editGirvi(gid, d) {
    need(USER.role === 'owner', 'Only the owner can do this.'); const g = db().girvis.get(gid); need(g.status === 'open', 'This girvi is already closed.'); need(!d.due || d.due > g.date, 'The due date must be after the girvi date.');
    await commit([['girvis', gid, { ...g, due: d.due || null, notes: d.notes || '' }], log('Girvi edited', gid, `due: ${g.due || '–'} → ${d.due || '–'}; notes: ${g.notes || '–'} → ${d.notes || '–'}`)]);
  },
  async moveItem(iid, loc) { allow('girvi.add'); const i = db().items.get(iid); await commit([['items', iid, { ...i, loc }], log('Storage place changed', iid, `${i.loc || '–'} → ${loc || '–'}`)]); },
  async settings(patch, what) {
    need(USER.role === 'owner', 'Only the owner can do this.'); const ch = [], s = { ...S(), ...patch };
    if (String(s.logo || '').startsWith('data:')) { const [pid, rec] = photoRec(s.logo); ch.push(rec); s.logo = pid; }
    await commit([...ch, ['settings', 'shop', s], log('Settings changed', '', what)]);
  }
};
// A receipt keeps its own copy of what was true when it was issued.
function receipt(n, type, g, c, its, x) {
  const s = S();
  return { id: n.next('receipt'), type, girviId: g.id, customerId: c.id, date: x.pay?.date || x.rel?.date || g.date, at: new Date().toISOString(), lang: s.lang,
    shop: { name: s.name, address: [s.address, s.city, s.state, s.pin].filter(Boolean).join(', '), phone: s.phone, licence: s.licence, logo: s.logo, head: s.receiptHead, terms: s.terms, show: s.show },
    cust: { id: c.id, name: c.name, father: c.father, mobile: c.mobile, address: [c.address, c.city].filter(Boolean).join(', ') },
    girvi: { date: g.date, due: g.due, principal: g.principal, policy: g.policy }, items: its.map(({ id, name, metal, gross, net, purity, value, loan }) => ({ id, name, metal, gross, net, purity, value, loan })),
    pay: x.pay && (({ id, amount, mode, ref, interest, principal }) => ({ id, amount, mode, ref, interest, principal }))(x.pay), waive: x.rel ? x.rel.waiveI + x.rel.waiveP : 0, receivedBy: x.rel?.receivedBy,
    leftP: x.P ?? 0, leftI: x.I ?? 0, custSign: x.rel?.custSign || x.pay?.custSign || (type === 'girvi' ? g.custSign : null) || null, staffSign: x.rel?.staffSign || (type === 'girvi' ? g.staffSign : null) || null, byName: USER.name };
}
