# Sunbird Medical Management System – prototype

Working prototype of the in-house Medical Management System proposed by **Dividend Group** to **Sunbird Tourism Plc**, prepared for Workshop 3 (Prototype Demo and Validation).

**Live demo:** https://ekbn79.github.io/sunbird/

All names, IDs and amounts are fictional demo data. Data is kept in the browser (localStorage), so each visitor gets their own copy; use *Administration → Reset demo data* to start over.

## What it covers

| EOI module | Where in the prototype |
|---|---|
| Employee and beneficiary register | Members & Beneficiaries: joiners, dependants (spouse, children under 21), category limits, status changes, QR-coded member cards |
| Patient identification | Patient Identification: eligibility check before treatment, returns a verification reference |
| Provider portal | Sign in as *Hospital / Clinic*: verify, submit bills with documents, follow status |
| Billing and approval workflow | Medical Bills: HR / Medical Officer → Accounts, rejection with reasons, automatic flags (duplicates, over limit, no verification, above approval limit) |
| Payment processing | Payments: payment batches, EFT reference, remittance by provider, CSV export for the accounting system |
| Employee self-service | Sign in as *Employee*, or use the mobile app, USSD or chatbot |
| Reports and dashboards | Reports: spend by hotel, department, provider, month and service; outstanding bills (ageing); exceptions; CSV and print/PDF |
| Notifications and alerts | 🔔 bell on every page and *Needs your action* on the dashboard: each person sees what is waiting on them (HR reviews, Accounts approvals and payment batches, overdue bills over 3 days, provider rejections, low family balance), plus event notifications when a bill is submitted, approved, rejected, scheduled or paid |
| Announcements | Announcements: HR, Accounts and Admin post notices by category (general, health and wellness, scheme rules, payments, provider notices, maintenance, training, emergency) to everyone or chosen groups, pin them, and copy them by SMS/email |
| Administration and security | Administration: business rules, role-based access matrix, audit trail, backup and restore |

## Self-service channels

| Channel | Path | Demo login |
|---|---|---|
| Mobile app (installable PWA) | `#/app` | Member ID `SBT-0002`, PIN `1234` |
| USSD simulator | `#/ussd` | Dial `*384*77#`, Member ID `SBT-0002`, PIN `1234` |
| WhatsApp-style chatbot | `#/chat` | Type `SBT-0002`, then ask about balance, bills, family, clinics |

Notifications and announcements reach every channel: the mobile app has a bell and a News tab, USSD has *6. Announcements* and *7. My alerts*, and the chatbot answers "my alerts" and "announcements". The USSD short code is a placeholder. The chatbot is rule-based so the demo runs without any external service.

## Demo script (about 10 minutes)

1. **Hospital / Clinic** → Patient Identification → verify `SBT-0002-02` → *Submit bill for this visit*.
2. **HR / Medical Officer** → Medical Bills → open the new bill → Approve. Also look at the flagged bill above the approval limit.
3. **Accounts** → approve → Payments → tick the bill → *Create payment batch* → enter an EFT reference → *Mark as paid*.
4. **Employee**, mobile app, USSD or chatbot → see the bill marked Paid and the balance reduced.
5. **Administrator** → audit trail shows every step.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Pushes to `main` build and publish to GitHub Pages through `.github/workflows/deploy.yml`.

## Prototype vs production

This is a front-end prototype (Vue 3 + Vite) so it can be demonstrated from any browser without a server. The production system proposed in the EOI uses **Laravel/PHP + MySQL** with a **Vue.js** front end: the screens carry over, and `src/store.js` is replaced by the Laravel REST API with real authentication, server-side rules, encrypted storage, the USSD gateway callback and the WhatsApp Business API.

## Android app (APK)

`.github/workflows/android.yml` wraps the mobile app with Capacitor and builds an APK on every push to `main`. Download it from the [apk-latest release](https://github.com/ekbn79/sunbird/releases/tag/apk-latest). It is a debug-signed demo build: Android asks to allow installs from unknown sources. A Play Store release needs a signing key and store listing at go-live.
