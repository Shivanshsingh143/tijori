/* Draws receipts and report pages on canvas, so screen, print and PDF are always identical, in Hindi or English. */
const FONT = '"Noto Sans Devanagari","Noto Sans","Nirmala UI","Kohinoor Devanagari",system-ui,sans-serif';
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const RTITLE = r => r.type === 'girvi' ? 'New Girvi Receipt' : r.type === 'closure' ? 'Loan Closure Receipt' : r.type === 'release' ? 'Jewellery Release Receipt'
  : !r.pay.principal ? 'Interest Receipt' : r.leftP + r.leftI > 0 ? 'Partial Payment Receipt' : 'Payment Receipt';
function policyText(p, L = lang()) {
  const per = { day: 'per day', month: 'per month', year: 'per year' }[p.per];
  const cnt = p.per === 'day' || p.count === 'days' ? 'actual days' : p.per === 'custom' ? 'full billing periods' : p.count === 'half' ? 'half months' : 'full months';
  return `${p.rate}% ${per ? tl(L, per) : tl(L, 'per {n} days', { n: p.customDays })}, ${tl(L, p.method === 'compound' ? 'compound' : 'simple')}, ${tl(L, cnt)}`;
}
async function drawReceipt(r, paper) {
  const a4 = paper === 'a4', W = a4 ? 1240 : 576, M = a4 ? 90 : 18, fs = a4 ? 23 : 22, L = r.lang, T = (k, v) => tl(L, k, v), sh = r.shop.show || {};
  const [logo, cs, ss] = await Promise.all([r.shop.logo, r.custSign, r.staffSign].map(async id => id ? loadImg(await Store.photo(id) || '') : null));
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), ops = []; let y = a4 ? 80 : 24;
  const font = (s, b) => `${b ? 700 : 400} ${s}px ${FONT}`;
  const wrap = (s, w, f) => { x.font = f; const out = []; for (const para of String(s).split('\n')) { let l = ''; for (const wd of para.split(' ')) { let q = l ? l + ' ' + wd : wd; if (x.measureText(q).width > w && l) { out.push(l); l = wd; } else l = q; while (x.measureText(l).width > w && l.length > 1) { let n = l.length; while (n > 1 && x.measureText(l.slice(0, n)).width > w) n--; out.push(l.slice(0, n)); l = l.slice(n); } } out.push(l); } return out; };
  const text = (s, px, py, f, al = 'left', c = '#111') => ops.push(() => { x.font = f; x.textAlign = al; x.fillStyle = c; x.fillText(s, px, py); });
  const para = (s, size, b, al = 'left', c) => { for (const l of wrap(s, W - 2 * M, font(size, b))) { y += size * 1.35; text(l, al === 'center' ? W / 2 : M, y, font(size, b), al, c); } };
  const rule = (h = 2, c = '#111') => { y += 16; const Y = y; ops.push(() => { x.fillStyle = c; x.fillRect(M, Y, W - 2 * M, h); }); y += h + 4; };
  const row = (k, v, b, size = fs) => { const f = font(size, b), kw = (W - 2 * M) * .5, ls = wrap(v, (W - 2 * M) * .5 - 12, f), ks = wrap(k, kw - 12, f), n = Math.max(ls.length, ks.length); for (let i = 0; i < n; i++) { y += size * 1.45; if (ks[i]) text(ks[i], M, y, f, 'left'); if (ls[i]) text(ls[i], W - M, y, f, 'right'); } };
  const ink = a4 ? '#14284b' : '#111';
  if (logo) { const h = a4 ? 110 : 80, w = Math.min(W * .5, h * logo.width / logo.height), Y = y; ops.push(() => x.drawImage(logo, (W - w) / 2, Y, w, h)); y += h + 6; }
  if (r.shop.head) para(r.shop.head, fs - 2, 0, 'center');
  para(r.shop.name, a4 ? 50 : 36, 1, 'center', ink); if (r.shop.address) para(r.shop.address, fs - 1, 0, 'center');
  if (r.shop.phone) para(`${T('Phone')}: ${r.shop.phone}`, fs - 1, 0, 'center'); if (r.shop.licence) para(`${T('Licence no.')}: ${r.shop.licence}`, fs - 1, 0, 'center');
  rule(a4 ? 4 : 2, a4 ? '#b8892b' : '#111'); para(T(RTITLE(r)), a4 ? 32 : 27, 1, 'center', ink); if (r.cancelled) para(T('CANCELLED'), a4 ? 40 : 34, 1, 'center', '#b3261e');
  y += 6; row(T('Receipt no.'), r.id, 1); row(T('Date and time'), fdate(r.date) + (r.date === localDay(r.at) ? ', ' + ftime(r.at) : '')); row(T('Girvi ID'), r.girviId, 1);
  rule(1, '#999'); row(T('Customer'), `${r.cust.name} (${r.cust.id})`, 1); if (sh.father && r.cust.father) row(T("Father's / husband's name"), r.cust.father); if (r.cust.mobile) row(T('Mobile'), r.cust.mobile); if (r.cust.address) row(T('Address'), r.cust.address);
  rule(1, '#999'); y += 4; para(T(r.rel || r.type === 'release' || r.type === 'closure' ? 'Items released' : 'Pledged items'), fs + 1, 1);
  for (const i of r.items) { row(`${i.id}  ${T(i.name)}`, `${i.purity || ''} ${T(i.metal)}`, 1); row(`${T('Gross')} ${i.gross} g · ${T('Net')} ${i.net} g`, `${sh.value ? T('Value') + ' ' + money(i.value) + ' · ' : ''}${T('Loan')} ${money(i.loan)}`, 0, fs - 2); }
  rule(1, '#999'); row(T('Loan given'), money(r.girvi.principal), r.type === 'girvi'); row(T('Girvi date'), fdate(r.girvi.date)); if (r.girvi.due) row(T('Due date'), fdate(r.girvi.due)); if (sh.breakdown || r.type === 'girvi') row(T('Interest'), policyText(r.girvi.policy, L));
  if (r.pay) { rule(1, '#999'); row(T('Amount received'), money(r.pay.amount), 1, fs + 4); row(T('Payment mode'), T(r.pay.mode) + (r.pay.ref ? ' ' + r.pay.ref : '')); row(T('Towards interest'), money(r.pay.interest)); row(T('Towards principal'), money(r.pay.principal)); row(T('Payment ID'), r.pay.id); }
  if (r.waive) row(T('Discount given'), money(r.waive));
  if (r.type !== 'girvi') { rule(1, '#999'); row(T('Principal left'), money(r.leftP)); row(T(r.leftI < 0 ? 'Interest paid in advance' : 'Interest left'), money(Math.abs(r.leftI))); row(T('Total outstanding'), money(Math.max(0, r.leftP + r.leftI)), 1, fs + 2); }
  if (r.receivedBy) row(T('Handed over to'), r.receivedBy);
  if (sh.sign !== false) {
    y += 14; const h = a4 ? 120 : 90, w = (W - 2 * M) / 2 - 16, Y = y;
    [[cs, M, T('Customer signature')], [ss, W - M - w, T('For {s}', { s: r.shop.name })]].forEach(([im, px, lb]) => { if (im) { const sw = Math.min(w, h * im.width / im.height), shh = sw * im.height / im.width; ops.push(() => x.drawImage(im, px, Y + h - shh, sw, shh)); }
      ops.push(() => { x.fillStyle = '#111'; x.fillRect(px, Y + h + 4, w, 1.5); }); let yy = Y + h + 8; for (const l of wrap(lb, w, font(fs - 4))) { yy += (fs - 4) * 1.3; text(l, px, yy, font(fs - 4)); } y = Math.max(y, yy); });
    y += 8; para(`${T('Entered by')}: ${r.byName}`, fs - 4, 0);
  }
  if (r.shop.terms) { rule(1, '#999'); para(T('Terms and conditions'), fs - 3, 1); para(r.shop.terms, fs - 4, 0); }
  y += 40; const PH = a4 ? 1754 : y, n = a4 ? Math.max(1, Math.ceil(y / PH)) : 1;
  cv.width = W; cv.height = PH * n; x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); x.textBaseline = 'alphabetic'; ops.forEach(f => f());
  if (n === 1) return [cv];
  return Array.from({ length: n }, (_, i) => { const c = document.createElement('canvas'); c.width = W; c.height = PH; c.getContext('2d').drawImage(cv, 0, -i * PH); return c; });
}
function drawTable(title, sub, cols, rows, total) { // A4 landscape pages
  const W = 1754, H = 1240, M = 60, pages = [], f = (s, b) => `${b ? 700 : 400} ${s}px ${FONT}`; const m = document.createElement('canvas').getContext('2d'); m.font = f(18);
  const show = (v, c) => v === null || v === undefined || v === '' ? '' : c.type === 'money' ? money(v) : String(v);
  const data = [...rows, ...(total ? [total] : [])], raw = cols.map((c, i) => Math.min(340, Math.max(m.measureText(c.label).width, ...data.map(r => m.measureText(show(r[i], c)).width)) + 22)), sum = raw.reduce((a, b) => a + b, 0), ws = raw.map(w => w * (W - 2 * M) / sum);
  let x, y, c; const clip = (s, w) => { if (x.measureText(s).width <= w) return s; while (s && x.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
  const line = (r, b) => { let px = M; x.font = f(18, b); cols.forEach((cl, i) => { const s = clip(b === 2 ? cl.label : show(r[i], cl), ws[i] - 12), rt = cl.type === 'money' || cl.type === 'num'; x.textAlign = rt ? 'right' : 'left'; x.fillText(s, rt ? px + ws[i] - 10 : px, y); px += ws[i]; }); y += 10; x.fillRect(M, y, W - 2 * M, b ? 2 : .6); y += 24; };
  const page = () => { c = document.createElement('canvas'); c.width = W; c.height = H; x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.font = f(30, 1); x.fillText(title, M, 80); x.font = f(18); x.fillText(sub, M, 112); x.textAlign = 'right'; x.fillText(String(pages.length + 1), W - M, H - 30); x.textAlign = 'left'; y = 165; pages.push(c); line(null, 2); };
  page(); for (const r of rows) { if (y > H - 70) page(); line(r); } if (total) { if (y > H - 70) page(); line(total, 1); } return pages;
}
