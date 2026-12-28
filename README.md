# Tijori

An offline girvi (pawn loan) register for Indian jewellery shops, in English and Hindi. Version 1.8. Earlier called GirviPro.

A shop owner can add customers and pledged jewellery, work out simple or compound interest, take payments, release items, and produce receipts and reports. Records are encrypted and stay on the shop's own device.

![Dashboard of the sample shop, with made-up data](docs/dashboard.png)

<img src="docs/mobile.png" alt="The same dashboard on a phone" width="280">

## What it does

- **Customers:** contact, ID, photo, signature and duplicate warnings
- **Girvi:** one loan against one or more items, with weight, rate, value, photos and storage place
- **Interest:** simple or compound; daily, monthly, yearly or custom periods; full-month, half-month or actual-day counting
- **Payments:** interest first, principal first or a custom split; wrong entries are reversed, not deleted
- **Release:** part or full release with settlement checks
- **Receipts:** A4 or 80 mm, as PDF or print, with a ready WhatsApp message
- **Reports:** 13 reports in Excel, CSV or PDF
- **Staff:** owner, employee and accountant roles, separate PINs and an activity log
- **Voice entry:** suggests fields from Hindi, Hinglish or English speech
- **Backup:** one password-protected file, checked when it is made

## Skills and technology

| Area | Used in Tijori |
| --- | --- |
| Front end | JavaScript, HTML and CSS, with no framework or outside libraries in the app |
| Offline use | Progressive web app: service worker and web manifest |
| Storage and security | IndexedDB, Web Crypto API, AES-256-GCM, PBKDF2 |
| Files | Excel, CSV and PDF written by the app itself |
| Build and tests | Python, Node.js, Playwright |
| Product | Product requirements document (PRD), use cases, acceptance tests |

## Try it

1. Download this repository (**Code > Download ZIP**) and unzip it.
2. Open `app/index.html` in Chrome.
3. Choose **See a sample shop**.

## Install it on a phone or computer

1. Put the `app` folder on any HTTPS website host. The host only gives out the app; shop records never go to it.
2. Open that address in Chrome (Android, Windows) or Safari (iPhone).
3. Android: menu > Add to Home screen or Install app. iPhone: Share > Add to Home Screen. Windows: install icon in the address bar.
4. After the first opening it works without internet.

Use one fixed address for real work: records belong to the address and browser where they were entered. To move, use Backup and Restore.

**To update:** take a backup, replace the files in the host's `app` folder and keep the same address. The app then shows an **Update now** button. When updating from version 1.0, close and reopen the app twice first.

## Project layout

| Path | Contents |
| --- | --- |
| `app/` | The finished app, ready to open or host |
| `src/engine.js`, `src/ops.js` | Interest rules; business rules and permissions |
| `src/store.js` | Encryption, storage and backup |
| `src/ui.js`, `src/actions.js`, `src/style.css` | Screens |
| `src/paper.js`, `src/files.js` | Receipts; Excel, CSV and PDF files |
| `src/hi.js`, `src/lessons.js`, `src/voice.js` | Hindi wording, Learn page, voice sentence reader |
| `docs/PRD.md` | Product requirements, written for version 1.3 |
| `test/` | Tests |

## Build and test

```sh
python3 build.py                  # joins src/ into dist/app (needs Pillow)
node test/engine.test.js          # interest rules
node test/voice.test.js           # voice sentence reader
node test/strings.js --missing    # lists text without a Hindi version
```

For the full test in a real browser (needs Playwright and openpyxl), build first, then:

```sh
mkdir -p /tmp/shots
python3 -m http.server 8123 -d dist/app &
python3 test/e2e.py
```

## Limits

- One device per shop: there is no cloud sync. Without a backup, a lost device means lost records.
- Backups are reminded, not automatic. Reminders show only inside the app.
- WhatsApp messages are not sent automatically; the user presses send.
- One interest rule per girvi, not per item.
- Role limits are enforced inside the app, not by a server.
- PIN protection depends on a strong device lock too: someone who copies the browser's files could try all 6-digit PINs.
- Not reviewed by an outside security auditor.
- Moneylending rules differ by state. Get legal advice before using this in a real shop.

Storage, folder and backup-file names inside the app still say `girvipro` on purpose: changing them would hide existing records.
