/* GirviPro interest engine.
   Money is whole paise. Working values are BigInt millionths of a paisa: no floating point.
   Interest is charged in slices; each slice is charged exactly once, on the principal
   standing when the slice starts. That is what prevents duplicate interest. */
const Engine = (() => {
  const SC = 1000000n, RS = 10000n;
  const dn = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const ds = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const addMonths = (s, k) => {
    const [y, m, d] = s.split('-').map(Number), t = y * 12 + m - 1 + k, Y = Math.floor(t / 12), M = t % 12;
    return ds(Date.UTC(Y, M, Math.min(d, new Date(Date.UTC(Y, M + 1, 0)).getUTCDate())) / 864e5);
  };
  // "1,50,000.50" -> 15000050. null when it is not a valid amount.
  const paise = v => {
    const s = String(v ?? '').replace(/[,\s₹]/g, '');
    if (!/^\d{1,11}(\.\d{0,2})?$/.test(s)) return null;
    const [a, b = ''] = s.split('.'); return Number(a) * 100 + Number(b.padEnd(2, '0'));
  };
  const rate4 = v => {
    const s = String(v ?? '').trim(); if (!/^\d{1,4}(\.\d{0,4})?$/.test(s)) return null;
    const [a, b = ''] = s.split('.'); return BigInt(a) * RS + BigInt(b.padEnd(4, '0'));
  };
  const divR = (a, b) => (2n * a + b) / (2n * b); // nearest, for non-negative a
  const roundI = (i, mode) => {
    if (i <= 0n) return -divR(-i, SC) * SC;
    if (mode === 'rupee') return divR(i, 100n * SC) * 100n * SC;
    if (mode === 'rupeeUp') { const p = divR(i, SC); return (p + 99n) / 100n * 100n * SC; }
    if (mode === 'ten') return divR(i, 1000n * SC) * 1000n * SC;
    return divR(i, SC) * SC;
  };
  const DEFAULT = { method: 'simple', rate: '2', per: 'month', customDays: 30, count: 'full', start: 'next',
    minDays: 0, graceDays: 0, overdueExtra: '0', round: 'rupee', compEvery: 1 };

  /* loan {date, principal, due, policy}; events [{date, interest, principal, waiveI, waiveP}] in order. */
  function run(loan, events, asOf) {
    const p = { ...DEFAULT, ...loan.policy }, S = dn(loan.date), r = rate4(p.rate) ?? 0n, xr = rate4(p.overdueExtra) ?? 0n;
    const N = Math.max(1, Number(p.customDays) || 30), every = Math.max(1, Number(p.compEvery) || 1);
    const unit = p.per === 'day' ? 'day' : p.count === 'days' ? 'day' : p.per === 'custom' ? 'custom' : p.count === 'half' ? 'half' : 'month';
    const incl = p.start === 'pledge' ? 1 : 0, minEnd = S + (Number(p.minDays) || 0);
    const od = loan.due ? dn(loan.due) + 1 + (Number(p.graceDays) || 0) : Infinity;
    const uStart = k => unit === 'month' ? dn(addMonths(loan.date, k)) : unit === 'custom' ? S + N * k
      : k % 2 ? dn(addMonths(loan.date, (k - 1) / 2)) + 15 : dn(addMonths(loan.date, k / 2));
    // length of one unit as a fraction of the period the rate is quoted for
    const [un, ud] = unit === 'day' ? [1n, p.per === 'day' ? 1n : p.per === 'month' ? 30n : p.per === 'year' ? 365n : BigInt(N)]
      : unit === 'custom' ? [1n, 1n] : [1n, (p.per === 'year' ? 12n : 1n) * (unit === 'half' ? 2n : 1n)];
    const comp = c => p.per === 'custom' ? S + N * every * c : dn(addMonths(loan.date, every * c));
    let P = BigInt(loan.principal) * SC, I = 0n, C = 0n, cur = S, k = 0, c = 1, charged = 0n;
    const lines = [];
    const charge = (from, to, n) => {
      const base = P + C, rr = from >= od ? r + xr : r;
      if (base <= 0n || rr === 0n) return;
      const amt = divR(base * rr * un * BigInt(n), ud * 100n * RS);
      I += amt; charged += amt;
      const L = lines[lines.length - 1];
      if (L && L.t === 'int' && L.base === base && L.rr === rr && L.end === from) { L.n += n; L.end = to; L.amt += amt; }
      else lines.push({ t: 'int', base, rr, from, end: to, n, unit, amt });
    };
    const accrue = E => {
      while (cur < E) {
        if (p.method === 'compound') while (comp(c) <= cur) { if (I > C) { lines.push({ t: 'comp', at: comp(c), amt: I - C }); C = I; } c++; }
        if (unit === 'day') {
          let e = E; if (cur < od && od < e) e = od;
          if (p.method === 'compound' && comp(c) < e) e = comp(c);
          charge(cur, e, e - cur); cur = e;
        } else { const e = uStart(k + 1); charge(cur, e, 1); cur = e; k++; }
      }
    };
    const end = dn(asOf);
    for (const ev of events) {
      const d = dn(ev.date); if (d > end) break;
      accrue(Math.max(d + incl, minEnd));
      I = roundI(I, p.round);
      const i = BigInt((ev.interest || 0) + (ev.waiveI || 0)) * SC, q = BigInt((ev.principal || 0) + (ev.waiveP || 0)) * SC;
      I -= i; P -= q; if (C > I) C = I > 0n ? I : 0n;
      lines.push({ t: 'pay', at: d, i: ev.interest || 0, p: ev.principal || 0, w: (ev.waiveI || 0) + (ev.waiveP || 0) });
    }
    accrue(Math.max(end + incl, minEnd));
    const R = roundI(I, p.round), num = x => Number(divR(x < 0n ? -x : x, SC)) * (x < 0n ? -1 : 1);
    return { principal: num(P), interest: num(R), total: num(P) + num(R), charged: num(charged), rounding: num(R) - num(I),
      lines: lines.map(l => l.t === 'int' ? { t: 'int', from: ds(l.from), to: ds(l.end - 1), n: l.n, unit: l.unit, base: num(l.base), rate: Number(l.rr) / 1e4, amt: num(l.amt) }
        : l.t === 'comp' ? { t: 'comp', date: ds(l.at), amt: num(l.amt) } : { t: 'pay', date: ds(l.at), i: l.i, p: l.p, w: l.w }) };
  }
  // Split an amount over items in proportion to their loan, exact to the paisa.
  const split = (amt, weights) => {
    const W = weights.reduce((a, b) => a + b, 0); if (!W) return weights.map(() => 0);
    let used = 0; return weights.map((w, i) => { const v = i === weights.length - 1 ? amt - used : Number(BigInt(amt) * BigInt(w) / BigInt(W)); used += v; return v; });
  };
  return { run, paise, rate4, dn, ds, addMonths, split, DEFAULT };
})();
if (typeof module !== 'undefined') module.exports = Engine;
