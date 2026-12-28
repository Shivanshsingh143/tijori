/* Windows build machine only: installs Tijori, adds a shop, then lets it update itself from a pretend release.
   Usage: node test/update.test.js <old setup.exe> <folder with the newer Tijori-Setup.exe and latest.yml> <newer version>
   It uses the real records folder, so it refuses to run outside GitHub Actions. */
const { _electron } = require('playwright-core'), { execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
if (!process.env.GITHUB_ACTIONS || process.platform !== 'win32') { console.error('Only for the Windows build machine.'); process.exit(1); }
const [setup, feed, newer] = process.argv.slice(2), wait = ms => new Promise(r => setTimeout(r, ms));
const dir = path.join(process.env.LOCALAPPDATA, 'Programs', 'tijori'), exe = path.join(dir, 'Tijori.exe');
const launch = async () => { const a = await _electron.launch({ executablePath: exe }), g = await a.firstWindow(); await g.waitForSelector('.gate'); return [a, g]; };
const signIn = async g => { await g.fill('#f-0-pin', '123456'); await g.click('[data-act=login]').catch(() => { }); await g.waitForSelector('.hero'); return (await g.innerText('.hero')).replace(/\s+/g, ' '); };
(async () => {
  execFileSync(setup, ['/S']); assert.ok(fs.existsSync(exe), 'not installed at ' + exe); console.log('ok   installs without questions or administrator rights');
  const desk = execFileSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetFolderPath('Desktop')"]).toString().trim();
  assert.ok(fs.existsSync(path.join(desk, 'Tijori.lnk')), 'no desktop icon'); console.log('ok   puts a Tijori icon on the desktop');
  const srv = http.createServer((q, r) => { const f = path.join(feed, path.basename(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': fs.statSync(f).size }); fs.createReadStream(f).pipe(r); }).listen(8199);
  fs.writeFileSync(path.join(dir, 'resources/app-update.yml'), 'provider: generic\nurl: http://127.0.0.1:8199\nupdaterCacheDirName: tijori-updater\n');
  let [a, g] = await launch(); const old = await a.evaluate(({ app }) => app.getVersion());
  assert.equal(await a.evaluate(({ app }) => app.getPath('userData')), path.join(process.env.APPDATA, 'Tijori'));
  await g.click('[data-act=demo]'); await g.waitForSelector('.hero', { timeout: 30000 }); const before = (await g.innerText('.hero')).replace(/\s+/g, ' ');
  await g.waitForSelector('#updgo', { timeout: 90000 }); console.log('ok   finds and downloads the new version by itself, and offers it');
  const gone = a.waitForEvent('close', { timeout: 60000 }); await g.click('#updgo'); await gone;
  const has = () => { try { return execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Item '${exe}').VersionInfo.ProductVersion`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };
  for (let i = 0; i < 60 && !has().startsWith(newer); i++) await wait(1000);
  assert.ok(has().startsWith(newer), `still ${has()}`); await wait(5000);
  const running = () => execFileSync('tasklist', ['/FI', 'IMAGENAME eq Tijori.exe']).toString().includes('Tijori.exe');
  for (let i = 0; i < 20 && !running(); i++) await wait(1000);
  assert.ok(running(), 'did not reopen'); console.log('ok   Update now installs it and opens Tijori again');
  execFileSync('taskkill', ['/IM', 'Tijori.exe', '/F', '/T']); await wait(2000);
  [a, g] = await launch(); assert.equal(await a.evaluate(({ app }) => app.getVersion()), newer); assert.notEqual(old, newer);
  assert.equal(await signIn(g), before); console.log(`ok   ${old} became ${newer} and every total is the same: ${before.slice(0, 40)}`);
  await a.close();
  execFileSync(setup, ['/S']); [a, g] = await launch(); assert.equal(await signIn(g), before); console.log('ok   running a setup file by hand also keeps the records'); await a.close();
  process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
