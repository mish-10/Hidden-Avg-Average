# KHELSETU — Connecting India's Grassroots Sports Community

KHELSETU is an editorial-first community platform built to connect talented young athletes from India's smaller towns with nearby sports academies, coaching mentorship, and transparent trial opportunities.

## Key Features
- **Editorial Homepage**: Magazine-style discovery of grassroots sports categories, featured academies, upcoming trials, athlete portraits, and stories from smaller Indian cities.
- **Athlete Registration & Profile**: Google Sign-In via Firebase Auth, rich athlete profile management, guardian consent workflow for minors (`age < 18`), profile photo & certificate upload via Firebase Storage, and public/private visibility controls.
- **Academy Discovery**: Searchable directory by city, sport, and state, with detailed academy views, coaching info, contact details, published trials, and bookmarking.
- **Sports Trials & Application Tracking**: Academies publish open selection trials with eligibility and document checklists. Athletes apply and track status (`Applied`, `Under Review`, `Shortlisted`, `Not Selected`).
- **Gemini AI Academy Matching**: Server-side Express integration (`/api/recommendations`) powered by `@google/genai` (`gemini-helium`) that evaluates actual athlete inputs against available academy records and explains why each academy fits.
- **Role-Based Dashboards**:
  - **Athlete Dashboard**: Profile summary, saved academies, applied trials, upcoming opportunities, and recent activity.
  - **Academy Dashboard**: Manage academy profile, publish selection trials, review incoming applications, and update candidate statuses.
  - **Scout View**: Browse and filter public athlete profiles by sport and location, and save promising prospects.

## Tech Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4
- **Backend**: Node.js, Express, `@google/genai` (Interactions API)
- **Persistence & Auth**: Firebase Authentication (Google Sign-In), Cloud Firestore (Enterprise), Firebase Storage
- **Security**: Hardened `firestore.rules` validated against `@firebase/eslint-plugin-security-rules`

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env`):
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   APP_URL="http://localhost:3000"
   ```
3. Ensure `firebase-applet-config.json` contains your Firebase project configuration (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `appId`).
4. Start the full-stack dev server:
   ```bash
   npm run dev
   ```
   The app runs at `http://localhost:3000`.
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Security Rules
Firestore rules live in `firestore.rules` and enforce strict PII isolation (`/users/{userId}`), owner-only mutations, guardian approval for minor athlete profiles, and validated trial application transitions. Review and test `firestore.rules` before broad production deployment.
