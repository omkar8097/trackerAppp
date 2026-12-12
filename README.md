# ExpenseFlow

A responsive Progressive Web Application (PWA) for personal expense tracking, category budgets, multi-tag analytics, and real-time Firebase sync.

## Features

- **Firebase Auth & Cloud Firestore Sync**: Email/Password & Google OAuth with per-user Firestore rules, plus automatic Offline/Demo Mode via `localStorage`.
- **Dashboard & Analytics**: Income, expense, net balance, and savings rate cards, category donut charts, monthly trend bar charts, and tag/payment-method analytics.
- **Custom Categories & Multi-Tags**: Inline custom categories (with deletion), `#tag` chips with autocomplete suggestions, and search/filter by type, category, tag, and date range.
- **Monthly Budgets**: Per-category monthly limits with warning (`>=80%`) and overspend indicators.
- **CSV Export**: UTF-8 BOM CSV export (filtered or full history) with formula-injection protection.
- **PWA & Notifications**: Offline app-shell caching (`public/sw.js`), mobile bottom navigation, install prompt, and 9:00 PM IST daily reminder scheduler (while app is open).
- **App Lock**: 4-digit PIN passcode lock, auto-lock timeout, and optional WebAuthn biometric unlock.

## Commands

```bash
npm run dev     # Start Vite development server
npm run lint    # Run oxlint
npm test        # Run unit tests (Node built-in test runner)
npm run build   # Typecheck (tsc -b) and build production bundle
```

## Environment Setup

Copy `.env.example` to `.env` and fill in your Firebase web app config (`VITE_FIREBASE_*`). Never commit `.env` files to Git.
