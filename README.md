# Tijori (GirviPro)

An offline girvi (pawn loan) register for Indian jewellery shops, in English and Hindi. Version 1.3.

A shop owner can add customers and pledged jewellery, work out simple or compound interest, take payments, release items, and produce receipts and reports. Records are encrypted and stay on the shop's own device.

![Dashboard with made-up sample data](docs/dashboard.png)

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

The full list of use cases and requirements is in [docs/PRD.md](docs/PRD.md).

## Run it

Open `index.html` in Chrome and choose **See a sample shop**. There is nothing to install or build.

To serve it locally: `python3 -m http.server 8000`, then open `http://localhost:8000`.

## Test it

`node tests/engine.test.js` checks the interest engine and the voice parser directly from `index.html`.

## How it is built

One HTML file in plain JavaScript, with no outside libraries. Records are stored in IndexedDB and encrypted with AES-256-GCM through the Web Crypto API. Excel, CSV and PDF files are written by the app itself.

## Limits

- Records live on one device. Without a backup, a lost device means lost records.
- Role limits are enforced inside the app, not by a server.
- `index.html` looks for a service worker, `sw.js`, which gives installation-style offline loading and update notices on a hosted site. It is not in this folder. Without it, the hosted page needs internet to load; the file opened from the device does not.
- Moneylending rules differ by state. Get legal advice before using this in a real shop.
