# Tijori

Earlier called GirviPro. Storage, folder and backup-file names inside the app still say girvipro on purpose: changing them would hide existing records.

Offline jewellery girvi (pawn loan) register. English and Hindi.

## Install on a phone or computer
1. Put the `app` folder on any HTTPS website host. The host only gives out the app; shop records never go to it.
2. Open that address in Chrome (Android, Windows) or Safari (iPhone).
3. Android: menu > Add to Home screen / Install app. iPhone: Share > Add to Home Screen. Windows: install icon in the address bar.
4. After the first opening it works without internet.

To try it on a computer without a host: open `app/index.html` in Chrome. Use one fixed address for real work: records belong to the address and browser where they were entered. To move, use Backup and Restore.

## Update
Replace the files in the host's `app` folder and keep the same address. Take a backup first. The first time (from version 1.0), close and reopen the app twice. After that the app shows an Update now button.

## Source
- `src/engine.js` interest rules; `src/ops.js` business rules and permissions; `src/store.js` encryption, storage, backup
- `src/ui.js`, `src/actions.js`, `src/style.css` screens; `src/paper.js` receipts; `src/files.js` Excel, CSV, PDF
- `src/hi.js` Hindi wording; `src/lessons.js` Learn page; `src/voice.js` sentence reader

Build: `python3 build.py` (needs Pillow). Tests: `node test/engine.test.js`, `node test/voice.test.js`, `node test/strings.js --missing`; serve `dist/app` on port 8123 and run `python3 test/e2e.py` (needs Playwright, openpyxl).

## Limits of this version
- One device per shop: no cloud sync. No fingerprint unlock. No automatic WhatsApp sending; the user presses send.
- Backups are reminded, not automatic. Reminders show only inside the app.
- One interest rule per girvi, not per item; interest is shown split by item.
- PIN protection depends on a strong device lock too: someone who copies the browser's files could try all 6-digit PINs.
- Not reviewed by an outside security auditor. Check state moneylending rules with a lawyer or CA.
