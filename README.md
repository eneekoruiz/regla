# Aura - Menstrual Cycle & Wellness

Offline-first cycle tracking progressive web application and hybrid mobile app with local data privacy.

Live demo: [ayudandonos.vercel.app](https://ayudandonos.vercel.app)

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Hybrid Mobile:** Capacitor (`@capacitor/core`, Android, iOS)
- **Local Persistence & PWA:** IndexedDB, Vite Plugin PWA
- **Optional Backend:** Express, PostgreSQL (`pg`), bcrypt, jsonwebtoken, jsPDF
- **Quality & Testing:** Playwright, Oxlint

## Architecture & Key Decisions

- **Client-Side Cycle Predictions:** Calculates cycle phases, estimated ovulation, and period windows locally using statistical averages of previous recorded cycles without transmitting sensitive health data.
- **Hybrid Native Compilation:** Uses Capacitor to build native Android and iOS packages from the shared web codebase.
- **Offline Health Diary:** Stores symptoms, mood logs, and notes in IndexedDB, with optional encrypted PDF report generation (jsPDF) for medical consultations.

## Local Setup

### Prerequisites

- Node.js 18+

### Installation & Run

```bash
git clone https://github.com/eneekoruiz/regla.git
cd regla
npm install

# Start frontend development server
npm run dev

# Run linter
npm run lint

# Run automated tests
npm test

# Sync Capacitor native assets (Android/iOS)
npm run native:sync
```
