/* Tijori for Windows: shows the same app page in its own window and keeps itself up to date. */
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session, shell } = require('electron');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');

// Shop records live in this folder, under this address. Changing either one would hide existing records.
// Only the tests pass --user-data-dir, so that they never open the real records.
app.setPath('userData', app.commandLine.getSwitchValue('user-data-dir') || path.join(app.getPath('appData'), 'Tijori'));
const HOME = 'tijori://app/index.html';
const DOWNLOADS = 'https://github.com/Shivanshsingh143/tijori/releases/latest';
protocol.registerSchemesAsPrivileged([{ scheme: 'tijori', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let win = null;
const hindi = () => app.getLocale().startsWith('hi');
const say = (en, hi) => hindi() ? hi : en;

/* ---------- updates: fetched quietly, then offered. Records are never touched. ---------- */
let updater = null, ready = null, checking = false;
function startUpdates() {
  if (!app.isPackaged) return;
  updater = require('electron-updater').autoUpdater;
  updater.autoDownload = true; updater.autoInstallOnAppQuit = true;
  updater.on('error', e => console.warn('update:', e.message));
  updater.on('update-downloaded', i => { ready = i.version.replace(/\.0$/, ''); offer(); });
  const look = () => { if (!ready) updater.checkForUpdates().catch(() => { }); }; // no internet: try again later
  setTimeout(look, 5000); setInterval(look, 4 * 36e5);
}
const offer = () => { if (ready) win?.webContents.send('update-ready', ready); };
ipcMain.on('update-install', e => { if (ready && e.sender === win?.webContents) updater.quitAndInstall(true, true); });

async function checkNow() {
  const show = (message, detail) => dialog.showMessageBox(win, { type: 'info', title: 'Tijori', message, detail, buttons: ['OK'] });
  if (ready) return offer();
  if (!updater || checking) return;
  checking = true;
  try {
    const r = await updater.checkForUpdates();
    if (r?.isUpdateAvailable) show(say(`Tijori ${r.updateInfo.version.replace(/\.0$/, '')} is downloading.`, `Tijori ${r.updateInfo.version.replace(/\.0$/, '')} डाउनलोड हो रहा है।`), say('You can keep working. Tijori will tell you when it is ready.', 'आप काम करते रहिए। तैयार होने पर Tijori बता देगा।'));
    else show(say('You have the newest Tijori.', 'आपके पास सबसे नया Tijori है।'), say('Version ', 'वर्ज़न ') + app.getVersion().replace(/\.0$/, ''));
  } catch { show(say('Could not check for updates.', 'अपडेट की जाँच नहीं हो सकी।'), say('Check the internet and try again. Tijori keeps working without it.', 'इंटरनेट देखकर फिर कोशिश करें। Tijori इंटरनेट के बिना भी चलता है।')); }
  finally { checking = false; }
}

/* ---------- window ---------- */
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
const readState = () => { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return { max: true }; } };
const openOutside = url => { if (/^(https:|mailto:|tel:)/.test(url)) shell.openExternal(url).catch(() => { }); };

function openWindow() {
  const s = readState();
  win = new BrowserWindow({
    width: s.width || 1280, height: s.height || 800, minWidth: 380, minHeight: 500, show: false, title: 'Tijori', backgroundColor: '#0a3329',
    icon: path.join(__dirname, 'app/icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  if (s.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => { const b = win.getNormalBounds(); try { fs.writeFileSync(stateFile(), JSON.stringify({ width: b.width, height: b.height, max: win.isMaximized() })); } catch { } });
  win.on('closed', () => { win = null; });
  win.webContents.on('did-finish-load', offer);
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; }); // WhatsApp links open outside
  win.webContents.on('will-navigate', (e, url) => { if (url !== HOME) { e.preventDefault(); openOutside(url); } });
  win.loadURL(HOME);
}

function makeMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Tijori', submenu: [{ role: 'quit', label: say('Close Tijori', 'Tijori बंद करें') }] },
    { label: say('Edit', 'बदलाव'), submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: say('View', 'देखें'), submenu: [{ role: 'zoomIn', label: say('Bigger', 'बड़ा'), accelerator: 'CmdOrCtrl+=' }, { role: 'zoomOut', label: say('Smaller', 'छोटा') }, { role: 'resetZoom', label: say('Normal size', 'सामान्य आकार') }, { role: 'togglefullscreen', label: say('Full screen', 'पूरी स्क्रीन') }] },
    { label: say('Help', 'मदद'), submenu: [
      { id: 'check', label: say('Check for updates', 'नया वर्ज़न देखें'), click: checkNow },
      { label: say('Download page', 'डाउनलोड पेज'), click: () => openOutside(DOWNLOADS) },
      { type: 'separator' }, { label: say('Version ', 'वर्ज़न ') + app.getVersion().replace(/\.0$/, ''), enabled: false }
    ] }
  ]));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    const root = path.join(__dirname, 'app'), files = new Set(fs.readdirSync(root));
    protocol.handle('tijori', q => {
      const u = new URL(q.url), name = u.pathname.slice(1);
      return u.host === 'app' && files.has(name) ? net.fetch(pathToFileURL(path.join(root, name)).href) : new Response('', { status: 404 });
    });
    session.defaultSession.setSpellCheckerEnabled(false); // it would fetch word lists from the internet
    session.defaultSession.setPermissionRequestHandler((_, what, done) => done(['persistent-storage', 'clipboard-sanitized-write'].includes(what)));
    makeMenu(); openWindow(); startUpdates();
  });
}
