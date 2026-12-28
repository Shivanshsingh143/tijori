// Copies the finished app from ../app and takes the version number from ../build.py.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const v = /^VERSION='(\d+(?:\.\d+){1,2})'/m.exec(fs.readFileSync(path.join(root, 'build.py'), 'utf8'))[1];
const page = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
if (!page.includes(`const VERSION = '${v}'`)) throw new Error(`app/index.html is not version ${v}. Run build.py and copy dist/app to app first.`);
fs.rmSync(path.join(__dirname, 'app'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'app'), path.join(__dirname, 'app'), { recursive: true });
fs.rmSync(path.join(__dirname, 'app/sw.js')); // web version only: the desktop app updates itself
const full = v.split('.').length === 2 ? v + '.0' : v;
for (const f of ['package.json', 'package-lock.json']) {
  const p = path.join(__dirname, f), j = JSON.parse(fs.readFileSync(p, 'utf8'));
  j.version = full; if (j.packages) j.packages[''].version = full;
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
}
console.log('Tijori desktop', full);
