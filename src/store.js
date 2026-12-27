/* Encrypted local store. Every record is AES-256-GCM encrypted before it reaches IndexedDB.
   One random shop key encrypts the data; each user's PIN (and the recovery code) unlocks a wrapped copy of it. */
const Store = (() => {
  const ITER = 310000, te = new TextEncoder(), td = new TextDecoder(), sub = crypto.subtle;
  let idb, raw = null, key = null, DB = {}, meta = null;
  const TABLES = ['settings', 'customers', 'items', 'girvis', 'payments', 'releases', 'receipts', 'audit', 'backups'];
  const b64 = b => { let s = ''; b = new Uint8Array(b); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const done = tx => new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error || new Error('Storage write failed')); });
  const derive = async (secret, salt, iter = ITER) => sub.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    await sub.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const seal = async (k, bytes) => { const iv = rnd(12); return { iv, ct: await sub.encrypt({ name: 'AES-GCM', iv }, k, bytes) }; };
  const open = (k, o) => sub.decrypt({ name: 'AES-GCM', iv: o.iv }, k, o.ct);
  const impKey = r => sub.importKey('raw', r, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function wrap(secret) { const salt = rnd(16), s = await seal(await derive(secret, salt), raw); return { salt: b64(salt), iv: b64(s.iv), ct: b64(s.ct), iter: ITER }; }
  const unwrap = async (secret, w) => open(await derive(secret, un64(w.salt), w.iter), { iv: un64(w.iv), ct: un64(w.ct) });

  async function init() {
    const r = indexedDB.open('girvipro', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('rec'); r.result.createObjectStore('meta'); };
    idb = await req(r);
    meta = await req(idb.transaction('meta').objectStore('meta').get('meta')) || null;
    return meta;
  }
  async function saveMeta(m) { const tx = idb.transaction('meta', 'readwrite'); tx.objectStore('meta').put(m, 'meta'); await done(tx); meta = m; }
  const empty = () => { DB = {}; for (const t of TABLES) DB[t] = new Map(); };
  async function load() {
    empty(); const os = idb.transaction('rec').objectStore('rec');
    const [ks, vs] = await Promise.all([req(os.getAllKeys()), req(os.getAll())]);
    await Promise.all(ks.map(async (k, i) => { const j = k.indexOf(':'), t = k.slice(0, j); if (DB[t]) DB[t].set(k.slice(j + 1), JSON.parse(td.decode(await open(key, vs[i])))); }));
  }
  // All changes of one business action are written in one transaction: all or nothing.
  async function commit(changes) {
    if (!key) throw new Error('Locked');
    const now = new Date().toISOString(), out = [];
    for (const [t, id, v] of changes) {
      const rec = t === 'photos' ? v : { ...v, createdAt: v.createdAt || now, updatedAt: now };
      out.push([t, id, rec, await seal(key, te.encode(JSON.stringify(rec)))]);
    }
    const m = { ...meta, lastChange: now }, tx = idb.transaction(['rec', 'meta'], 'readwrite');
    for (const [t, id, , e] of out) tx.objectStore('rec').put(e, t + ':' + id);
    tx.objectStore('meta').put(m, 'meta'); await done(tx); meta = m;
    for (const [t, id, v] of out) if (DB[t]) DB[t].set(id, v);
  }
  async function create(users, recovery) { // users [{id,name,role,pin}]
    raw = rnd(32); key = await impKey(raw); empty();
    const m = { v: 1, users: [], recovery: await wrap(recovery), lastChange: null };
    for (const u of users) m.users.push({ id: u.id, name: u.name, role: u.role, active: true, wrap: await wrap(u.pin) });
    const tx = idb.transaction(['rec', 'meta'], 'readwrite'); tx.objectStore('rec').clear(); tx.objectStore('meta').put(m, 'meta'); await done(tx); meta = m;
  }
  async function unlockWith(secret, w) { const r = new Uint8Array(await unwrap(secret, w)); raw = r; key = await impKey(r); await load(); }
  async function login(id, pin) {
    const u = meta.users.find(x => x.id === id && x.active); if (!u) throw new Error('No user');
    if (u.until && Date.now() < u.until) { const e = new Error('wait'); e.wait = Math.ceil((u.until - Date.now()) / 1000); throw e; }
    try { await unlockWith(pin, u.wrap); } catch (e) {
      const f = (u.fails || 0) + 1; await setUser(id, { fails: f, until: f >= 5 ? Date.now() + Math.min(3600, 30 * 2 ** (f - 5)) * 1000 : 0 }); throw new Error('pin');
    }
    const f = u.fails || 0; if (f) await setUser(id, { fails: 0, until: 0 }); return f;
  }
  const setUser = (id, patch) => saveMeta({ ...meta, users: meta.users.map(u => u.id === id ? { ...u, ...patch } : u) });
  const lock = () => { raw = key = null; empty(); };
  async function photo(id) { const e = await req(idb.transaction('rec').objectStore('rec').get('photos:' + id)); return e ? JSON.parse(td.decode(await open(key, e))).data : null; }

  async function backup(pw, info) {
    const os = idb.transaction('rec').objectStore('rec'), [ks, vs] = await Promise.all([req(os.getAllKeys()), req(os.getAll())]);
    const records = []; for (let i = 0; i < ks.length; i++) records.push([ks[i], td.decode(await open(key, vs[i]))]);
    const salt = rnd(16), body = te.encode(JSON.stringify({ info, key: b64(raw), meta, records }));
    const s = await seal(await derive(pw, salt), body);
    const text = JSON.stringify({ app: 'GirviPro', v: 1, iter: ITER, salt: b64(salt), iv: b64(s.iv), ct: b64(s.ct) });
    const chk = await readBackup(text, pw); // verify by really opening it again
    if (chk.records.length !== records.length) throw new Error('Backup check failed');
    return new Blob([text], { type: 'application/json' });
  }
  async function readBackup(text, pw) {
    let f; try { f = JSON.parse(text); } catch { throw new Error('file'); }
    if (f.app !== 'GirviPro' || f.v !== 1) throw new Error('file');
    let b; try { b = await open(await derive(pw, un64(f.salt), f.iter), { iv: un64(f.iv), ct: un64(f.ct) }); } catch { throw new Error('password'); }
    return JSON.parse(td.decode(b));
  }
  async function restore(p) {
    const k = await impKey(un64(p.key)), out = [];
    for (const [id, v] of p.records) out.push([id, await seal(k, te.encode(v))]);
    const tx = idb.transaction(['rec', 'meta'], 'readwrite'), os = tx.objectStore('rec');
    os.clear(); for (const [id, e] of out) os.put(e, id);
    tx.objectStore('meta').put(p.meta, 'meta'); await done(tx); meta = p.meta; lock();
  }
  async function wipe() { const tx = idb.transaction(['rec', 'meta'], 'readwrite'); tx.objectStore('rec').clear(); tx.objectStore('meta').clear(); await done(tx); meta = null; lock(); }
  return { init, commit, create, login, lock, photo, backup, readBackup, restore, wipe, wrap, saveMeta, setUser, unlockWith, reload: load, get meta() { return meta; }, get db() { return DB; }, get isOpen() { return !!key; } };
})();
