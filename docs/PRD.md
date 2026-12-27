# Tijori (GirviPro) PRD

> This document was written for version 1.3. The app in this repository is version 1.6.

Dec 23, 2026 · @Shivansh Singh

Tijori is an offline girvi (pawn loan) register for Indian jewellery shops, in English and Hindi. It was earlier called GirviPro; this document describes version 1.3.

## Problem and users

A girvi shop lends money against jewellery, and one deal can run for months with part payments, part releases and its own interest custom. On paper, each of those steps is a manual calculation and a chance for a dispute.

These problems are assumptions until they are checked with shop owners:

- Interest is worked out by hand, and shops count part-months differently.
- Finding an old entry, or the packet a necklace is stored in, means searching a register.
- Overdue loans are noticed late.
- One lost or damaged register can wipe out the shop’s records.
- Customer and loan details are open to anyone who picks up the book.

| User | What they need |
| --- | --- |
| Shop owner | Correct dues, control over staff, safe records, a view of money lent and received |
| Employee | Fast entry at the counter for customers, girvi, payments and releases |
| Accountant (munim) | Payments, registers and exports |
| Customer (does not use the app) | A clear receipt, a fair calculation and their own jewellery back |

## Goals and success measures

The goal is a register a shop can trust more than its paper book. No usage data exists yet, so the targets below are proposals for a first pilot.

| Goal | Measure | Proposed pilot target |
| --- | --- | --- |
| Correct dues | Balances that match the owner’s own calculation | 100% of a 50-girvi sample |
| Fast entry | Time to record a one-item girvi for an existing customer | Under 2 minutes |
| Daily use | New girvi entered in the app, not only on paper | 90% by week 4 |
| Safe records | Shops with a backup less than 7 days old | 80% |
| Easy start | Shops that finish setup without help | 80% |

**Out of scope for version 1.3**

- Cloud sync, or two devices sharing one live register
- Live gold and silver rates (the user types the rate)
- Automatic WhatsApp sending (the user presses send)
- Taking online payments, credit scoring, auctions and tax filing

## Use cases

Version 1.3 covers 22 jobs. “Who” shows the default access; the owner can do everything and can change what the other two roles may do.

| ID | Use case | Who | Result |
| --- | --- | --- | --- |
| U1 | Set up the shop in three steps | Owner | Shop details, interest rule and PIN saved; recovery code shown once |
| U2 | Try a sample shop | Anyone | Made-up records to explore, replaced when real setup starts |
| U3 | Add a customer | Owner, employee | Profile with contact, ID, photo and signature |
| U4 | Create a girvi | Owner, employee | One loan against one or more items, with a receipt |
| U5 | Fill a girvi by speaking | Owner, employee | Fields suggested from Hindi, Hinglish or English for checking |
| U6 | Copy an old register entry | Owner, employee | Old date and number kept; interest worked out to today |
| U7 | Check today’s dues | All roles | Principal, interest and the working behind them |
| U8 | Receive a payment | All roles | Money split between interest and principal, with a receipt |
| U9 | Release some items | Owner, employee | Chosen items returned; the loan stays covered by the rest |
| U10 | Release everything | Owner, employee | Final settlement, closed girvi and closure receipt |
| U11 | Accept less than the due | Owner | Exception saved with a reason |
| U12 | Correct a wrong payment | Owner | Reversal entry; both entries stay visible |
| U13 | Cancel a wrong girvi | Owner | Marked cancelled, never deleted |
| U14 | Find any record | All roles | Search by name, mobile, ID, date, item or old number |
| U15 | Find stored jewellery | All roles | Item, customer and storage place |
| U16 | Follow up on dues | All roles | Reminder list and a ready WhatsApp message |
| U17 | Issue a receipt | All roles | A4 or 80 mm; PDF, print or share |
| U18 | Review the business | All roles | Dashboard of money lent, received and overdue |
| U19 | Run and export reports | Owner, accountant | 13 reports in Excel, CSV or PDF |
| U20 | Manage staff | Owner | Own PIN for each person, permissions and an activity log |
| U21 | Back up and restore | Owner | One encrypted file, checked after it is made |
| U22 | Learn and calculate | All roles | 13 short lessons and an interest calculator |

## Core flow

![A girvi stays active until every item is released](core-flow.png)

Payments can repeat any number of times. A part release returns the girvi to active with fewer items; releasing the last item closes it.

## Functional requirements

Every rule below is present in the version 1.3 code.

| ID | Area | Requirement |
| --- | --- | --- |
| F1 | Customer | Name is required. A mobile number, if given, must be a valid 10-digit Indian number |
| F2 | Customer | Warn when the mobile, or the name and father’s or husband’s name, matches an existing customer |
| F3 | Jewellery | Net weight cannot exceed gross weight. Gold and silver items need a rate per gram |
| F4 | Jewellery | Record agreed value, loan, photos, hallmark or HUID, marks and storage place |
| F5 | Girvi | At least one item. The date cannot be in the future, and the due date must follow it |
| F6 | Girvi | Warn when the loan passes the shop’s limit (75% of value by default) |
| F7 | Girvi | Customer signature is required by default; back-dated entries are exempt |
| F8 | Girvi | Amount, items and interest rule are fixed after saving. Only the due date and notes can change |
| F9 | Payment | Interest first, principal first, interest only, principal only, or a custom split |
| F10 | Payment | Reject more than the total due. Ask again if the same amount is entered twice for one date |
| F11 | Payment | Only the latest entry can be reversed, and a reason is required |
| F12 | Release | A part release needs all interest, and principal left no higher than the loan on the items that stay |
| F13 | Release | Staff must confirm the items were matched and handed over |
| F14 | Release | Only the owner can accept less, with a reason. On a full release the difference becomes a discount |
| F15 | Receipt | Each receipt keeps a copy of the details as issued. Cancelled receipts are marked |
| F16 | WhatsApp | Prepare a message only after the customer’s consent is recorded; greetings need separate consent |
| F17 | Reports | 13 reports with date and customer filters, and totals |
| F18 | Reminders | Due soon, overdue, paid but not collected, and backup due |
| F19 | Language | All screens and receipts in English and Hindi |
| F20 | History | Log who did what and when; no delete option for customers, girvi or payments |

## Interest rules and acceptance tests

The shop sets one default rule and can change it for a single girvi. An existing girvi keeps the rule it was made with.

- **Rate:** per day, month, year or a custom number of days
- **Method:** simple or compound
- **Part of a month:** full month, half month up to 15 days, or actual days
- **Extras:** minimum days, grace days, extra rate when overdue, and four rounding choices

Balances are always worked out again from the girvi and its payments, never stored. The cases below use ₹1,00,000 lent on 1 January 2026 at 2% per month. All eight passed when run against the version 1.3 engine.

| Case | Checked on | Expected interest |
| --- | --- | --- |
| Simple, full months | 1 April 2026 | ₹6,000 |
| Compound monthly, paise kept | 1 April 2026 | ₹6,120.80 |
| 10 days, full-month rule | 11 January 2026 | ₹2,000 |
| 10 days, half-month rule | 11 January 2026 | ₹1,000 |
| 10 days, actual days | 11 January 2026 | ₹667 |
| ₹2,000 interest and ₹50,000 principal paid on 1 February | 1 April 2026 | ₹2,000 still due |
| Extra 1% when overdue, due date 31 January | 1 April 2026 | ₹8,000 |
| Actual days, 30-day minimum | 6 January 2026 | ₹2,000 |

## Quality requirements

| Area | Requirement |
| --- | --- |
| Offline | Core records, interest, receipts, reports and backup work without internet. WhatsApp needs it, and speech may |
| Privacy | Records stay on the shop’s device; the app has no server |
| Encryption | Records and photos are encrypted (AES-256-GCM) before they are saved |
| Access | A 6-digit PIN for each person, with increasing waits after five wrong tries |
| Auto-lock | Locks after 5 idle minutes by default, adjustable from 1 to 60 |
| Data safety | Each action saves fully or not at all; only one open window can work at a time |
| Backup | Password-protected, and reopened to check it before it is saved |
| Accuracy | Money is held in whole paise and calculated without decimal rounding drift |
| Devices | Phone and computer layouts, light and dark mode |

## Risks

| Risk | Effect | Response |
| --- | --- | --- |
| Device lost, or browser data cleared | All records gone | Weekly backup reminder; test a restore during the pilot |
| Owner PIN and recovery code both lost | Records cannot be opened | Code shown at setup and must be confirmed as written down |
| A 6-digit PIN can be guessed by someone who copies the device’s data | Encryption weakened | Device lock advised; consider longer PINs |
| Role limits are enforced only inside the app | A technical insider could bypass them | State this limit clearly; review before multi-device use |
| Lending rules differ by state | Shop may break local law | Legal review before launch; licence number and terms can be printed on receipts |

## Release plan

1. **Pilot:** a few shops run the app beside their paper register and compare dues.
2. **Fix:** correct what the pilot finds, starting with calculation or data-loss issues.
3. **Launch:** publish the installable version with a short Hindi and English guide.
4. **Later, if the pilot shows demand:** cloud backup, then several devices on one register.

## Open questions

- [ ] Which shops will join the pilot, and when does it start?
- [ ] Which name goes to market: Tijori or GirviPro?
- [ ] Is the app free, a one-time purchase or a subscription?
- [ ] Who gives legal advice on moneylending and personal data?
