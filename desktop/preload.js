/* Shows the app's own "new version" bar when an update has been downloaded.
   Also hides direct listening, which only works inside Chrome; the app then offers typing instead. */
const { ipcRenderer, webFrame } = require('electron');
webFrame.executeJavaScript('delete window.SpeechRecognition; delete window.webkitSpeechRecognition; 0');
ipcRenderer.on('update-ready', (_, version) => {
  const bar = document.getElementById('upd'), nav = document.querySelector('.side [data-act=nav]');
  if (!bar) return;
  const hi = nav ? /[\u0900-\u097F]/.test(nav.textContent) : navigator.language.startsWith('hi');
  const make = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text }, props);
  const span = make('span', ''), yes = make('button', hi ? 'अभी अपडेट करें' : 'Update now', { type: 'button', className: 'pri', id: 'updgo' }), no = make('button', hi ? 'बाद में' : 'Later', { type: 'button', id: 'updno' });
  span.append(make('b', hi ? `Tijori ${version} तैयार है।` : `Tijori ${version} is ready.`), hi ? ' पहले अपना काम सेव करें। आपके रिकॉर्ड वैसे ही रहेंगे।' : ' Save your work first. Your records stay as they are.');
  yes.addEventListener('click', () => { yes.disabled = true; ipcRenderer.send('update-install'); });
  no.addEventListener('click', () => { bar.hidden = true; }); // installs by itself when Tijori is closed
  bar.replaceChildren(span, yes, no); bar.hidden = false;
});
