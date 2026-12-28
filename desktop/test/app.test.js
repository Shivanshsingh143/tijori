/* Opens the real desktop app and checks it. TIJORI_EXE=path tests an installed copy instead of the source.
   Uses a throwaway profile folder, never the real records. */
const { _electron } = require('playwright-core'), path = require('path'), fs = require('fs'), os = require('os'), assert = require('assert');
const OLD = path.join(__dirname, 'fixtures/sample-shop-1.3.girvi'); // made by version 1.3 from the made-up sample shop; password below
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tijori-test-')), shots = process.env.SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); console.log('ok  ', m); };
const start = async () => {
  const exe = process.env.TIJORI_EXE, extra = ['--user-data-dir=' + tmp, ...process.platform === 'linux' ? ['--no-sandbox'] : []];
  const a = await _electron.launch({ ...(exe ? { executablePath: exe, args: extra } : { args: [...extra, path.join(__dirname, '..')] }), colorScheme: null });
  const g = await a.firstWindow(); g.errs = []; g.on('pageerror', e => g.errs.push(String(e))); await g.waitForSelector('.gate'); return [a, g];
};
const shot = async (g, name) => { if (shots) { await g.waitForTimeout(400); await g.screenshot({ path: path.join(shots, name + '.png') }); } };
const hero = async g => { await g.waitForSelector('.hero', { timeout: 30000 }); return (await g.innerText('.hero')).replace(/\s+/g, ' '); };

(async () => {
  let [a, g] = await start();
  ok(await a.evaluate(({ app }) => app.getPath('userData')) === tmp, 'test uses its own throwaway folder');
  ok(g.url() === 'tijori://app/index.html' && await g.evaluate(() => isSecureContext), 'opens at its own fixed address');
  ok(await g.evaluate(() => typeof require === 'undefined' && !window.webkitSpeechRecognition && !window.SpeechRecognition), 'page has no system access; Chrome-only listening is hidden');
  await shot(g, '1-welcome');
  // old backup from version 1.3
  await g.click('[data-act=restore]'); await g.setInputFiles('#bfile', OLD); await g.fill('#f-1-pw', 'purana-2026'); await g.click('[data-act=readB]'); await g.click('[data-act=doRestore]');
  await g.waitForSelector('#f-0-pin'); ok(true, 'backup from version 1.3 restores');
  const PIN = process.env.SAMPLE_PIN || '123456', signIn = async () => { await g.fill('#f-0-pin', PIN); if (await g.locator('[data-act=login]').count()) await g.click('[data-act=login]').catch(() => { }); return hero(g); };
  const before = await signIn(); ok(/₹/.test(before), 'signs in with the old PIN: ' + before.slice(0, 80)); await shot(g, '2-light');
  // file saving and WhatsApp
  const dl = a.evaluate(({ session }, to) => new Promise(r => session.defaultSession.once('will-download', (_, i) => { i.setSavePath(to); i.once('done', (_, s) => r(s)); })), path.join(tmp, 'out.girvi'));
  await g.click('.side [data-arg=settings]'); await g.click('[data-act=nav][data-arg=backup] >> visible=true >> nth=-1'); await g.fill('#f-0-p1', 'naya-2026'); await g.fill('#f-0-p2', 'naya-2026'); await g.click('[data-act=backupNow] >> visible=true >> nth=-1');
  ok(await dl === 'completed' && JSON.parse(fs.readFileSync(path.join(tmp, 'out.girvi'), 'utf8')).app === 'GirviPro', 'a new backup is saved and stays readable by older versions');
  await a.evaluate(({ shell }) => { global.opened = []; shell.openExternal = async u => { global.opened.push(u); }; });
  await g.evaluate(() => { open('https://wa.me/919000000000'); open('file:///C:/Windows'); });
  await g.waitForTimeout(300); ok(JSON.stringify(await a.evaluate(() => global.opened)) === '["https://wa.me/919000000000"]' && a.windows().length === 1, 'WhatsApp opens outside; other kinds of links do not');
  // looks
  await g.click('.side [data-arg=dashboard]');
  await a.evaluate(({ nativeTheme }) => { nativeTheme.themeSource = 'dark'; }); await shot(g, '3-dark');
  ok(await g.evaluate(() => matchMedia('(prefers-color-scheme:dark)').matches), 'follows dark mode');
  for (const s of ['dark', 'light']) {
    await a.evaluate(({ nativeTheme, BrowserWindow }, s) => { nativeTheme.themeSource = s; const w = BrowserWindow.getAllWindows()[0]; w.unmaximize(); w.setSize(390, 760); }, s); await g.waitForTimeout(400);
    ok(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `fits a small window (${s})`); await shot(g, '4-small-' + s);
  }
  await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 800));
  // update bar
  await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('update-ready', '9.9')); await g.waitForSelector('#updgo');
  ok(/9\.9 (is ready|तैयार)/.test(await g.innerText('#upd')), 'new-version bar shows'); await shot(g, '5-update'); await g.click('#updno'); ok(!await g.locator('#upd').isVisible(), 'Later hides it');
  ok(!g.errs.length, 'no script errors ' + g.errs.slice(0, 3)); await a.close();
  // closed and opened again, with no internet
  [a, g] = await start(); await g.context().setOffline(true); ok(await signIn() === before, 'same totals after closing and opening, without internet');
  await a.close(); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); console.log(n, 'checks passed');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
