# G&J — Shared Space Web Application (Frontend Handoff)

**G&J** is a private, two-person coordination web application built with **React**, **Vite**, and **Tailwind CSS**. It is designed for long-distance partners or close pairs to share live availability statuses, dual-timezone clocks, daily schedule overlap timelines, multi-day trip itineraries, pinned event countdowns, and shared/private bookmark folders inside a paired `Space`.

> **Status:** The frontend UI (`GJ/`), Express API backend (`server/`), Supabase SQL schema (`GJ/supabase/`), Nodemailer SMTP mailer, and Vercel serverless entry (`api/index.js` + `vercel.json`) are wired up and ready for environment credentials.
>
> **Note on Top Flow Banner:** `GJ/src/components/layout/AppShell.jsx` currently includes a temporary `Flow` switcher capsule (`1. Sign Up` → `5. App`) at the top of the screen for rapid previewing across onboarding and authenticated states. This banner is intentionally left in place for dev testing and will be removed prior to production deployment.

---

## 1. Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS + `lucide-react` in `GJ/`
- **Backend API:** Node.js + Express in `server/` (with Vercel serverless adapter in `api/index.js`)
- **Database, Auth & Storage:** Supabase (PostgreSQL + RLS + Google OAuth + Magic Link + Storage)
- **Email Delivery:** Nodemailer (custom SMTP)
- **Frontend Service Layer:** `GJ/src/services/` switches between mock localStorage (`VITE_USE_MOCK_API=true`) and live API calls (`VITE_USE_MOCK_API=false`)

---

## 2. Current Project File Structure

```text
.
├── package.json                                  # Root scripts (npm run dev, install:all, build)
├── vercel.json                                   # Vercel build & /api/* rewrite configuration
├── .env.example                                  # Environment variable template (copy to .env)
├── scripts/
│   └── dev.mjs                                   # Runs client & server concurrently from root
├── api/
│   └── index.js                                  # Vercel serverless entry exporting server/src/app.js
├── server/                                       # Express backend API
│   ├── package.json
│   └── src/
│       ├── app.js                                # Express app & middleware setup
│       ├── index.js                              # Local HTTP server entry
│       ├── config/env.js                         # Loads root .env
│       ├── lib/
│       │   ├── supabase.js                       # Supabase admin & public clients
│       │   ├── mailer.js                         # Nodemailer custom SMTP transporter
│       │   └── sessionHelper.js                  # Session & profile hydration helper
│       ├── middleware/auth.js                    # Bearer token & space membership checks
│       └── routes/
│           ├── authRoutes.js                     # Google OAuth, Magic Link (Nodemailer), Session
│           ├── spaceRoutes.js                    # Space creation/joining & profile/avatar upload
│           ├── statusRoutes.js                   # Live status & custom expiration
│           ├── calendarRoutes.js                 # Availability, overlap & multi-day itineraries
│           ├── countdownRoutes.js                # Shared/personal countdown CRUD & pinning
│           └── bookmarkRoutes.js                 # Shared & private/surprise bookmark folders
└── GJ/                                           # React + Vite frontend
    ├── index.html
    ├── package.json
    ├── vite.config.js                            # Configured with envDir: '..' to read root .env
    ├── supabase/
    │   ├── schema.sql                            # PostgreSQL tables
    │   └── helperFunctions.sql                   # RLS policies & atomic join_space RPC
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── context/SpaceContext.jsx
        ├── data/seedData.js
        ├── services/                             # Frontend API clients (reads VITE_USE_MOCK_API)
        │   ├── index.js
        │   ├── httpClient.js
        │   ├── storageAdapter.js
        │   ├── authService.js
        │   ├── statusService.js
        │   ├── calendarService.js
        │   ├── countdownService.js
        │   └── bookmarkService.js
        ├── components/
        │   ├── layout/ (AppShell.jsx, LiquidGlassNav.jsx)
        │   ├── modals/ (StatusModal.jsx, CountdownModal.jsx, FolderModal.jsx)
        │   └── ui/ (StatusFace.jsx)
        └── features/
            ├── auth/ (SignUpView.jsx, LoginView.jsx)
            ├── onboarding/ (ConnectSpaceView.jsx, ProfileSetupView.jsx)
            ├── home/ (HomeView.jsx)
            ├── calendar/ (CalendarView.jsx, DayScheduleView.jsx)
            ├── countdowns/ (CountdownsView.jsx)
            └── bookmarks/ (BookmarksView.jsx, FolderDetailView.jsx)
```

---

## 3. What Has Been Done So Far

### Authentication & Onboarding Flows
- **Dual Auth UI (`SignUpView.jsx`, `LoginView.jsx`):** Supports **Continue with Google** (pre-populating profile name/email from Google OAuth claims) and **Manual Email Magic Link** (client-side email validation + verification token flow).
- **Space Pairing (`ConnectSpaceView.jsx`):** Users can create a new 2-person `Space` (generating a shareable `GJ-XXXX` invite code) or redeem a partner's invite code.
- **Profile & Custom Status Avatars (`ProfileSetupView.jsx`):** Configures display name, IANA timezone (e.g., `Africa/Nairobi`, `Europe/Oslo`), avatar style preset, and up to **5 custom `421×421` PNG status avatars** (`free`, `busy`, `meeting`, `asleep`, `call_now`).

### Responsive Navigation & Branding
- **Browser Tab Branding (`index.html`):** Configured **G&J** tab title and favicon.
- **Cross-Breakpoint Navigation (`LiquidGlassNav.jsx`, `AppShell.jsx`):**
  - **Desktop/Tablet (`md+`):** Sticky full-height liquid-glass sidebar with primary tabs (`Home`, `Calendar`, `Countdowns`, `Bookmark`) and a bottom user profile/settings pill.
  - **Mobile (`< 768px`):** 5-item floating bottom dock (`Home`, `Calendar`, `Countdowns`, `Bookmark`, `Profile`) so profile settings remain accessible across all screen sizes.

### Core Views & Waiting / Empty States
- **Home (`HomeView.jsx`):**
  - Displays a styled **Waiting for partner to join** card (`1 of 2 joined`) with the `GJ-XXXX` invite code and one-click **Copy** button when `session.partner` is `null`.
  - Automatically switches to the live Partner card (status avatar, local clock in partner's timezone, and status note) once paired.
  - Displays the **Today** overlap card, **Your status** quick-change card (`StatusModal`), and high-contrast **Pinned countdown** card.
- **Calendar & Day Schedule (`CalendarView.jsx`, `DayScheduleView.jsx`):**
  - Day availability selector (`Free`, `Partly free` with `Free from` / `Until` time inputs, `Busy`).
  - **3-row timeline (`You`, `Partner`, `Both`):** Gracefully renders a muted pending card when waiting for a partner (`!session?.partner`), and computes mutual overlap windows once paired.
  - Inline **Day plans** CRUD for multi-day trips/itineraries.
- **Countdowns (`CountdownsView.jsx`):**
  - Live ticking `Days / Hours / Min / Sec` pinned hero card with unpin toggle, `Other events` list, and a first-time empty state when zero countdowns exist.
- **Bookmarks (`BookmarksView.jsx`, `FolderDetailView.jsx`):**
  - Folder grid supporting shared folders and **Private (surprise)** folders, plus a zero-folders empty state.

---

## 4. Backend, Supabase & API Reference

### Supabase Setup
1. Run `server/supabase/schema.sql` and `server/supabase/helperFunctions.sql` in the **Supabase SQL Editor** to create all tables, Row Level Security (RLS) policies, and the atomic `join_space` RPC.
   For an existing project, add the columns used by recent features before deploying:
   `alter table public.user_live_status add column if not exists previous_status text;`
   `alter table public.countdowns add column if not exists is_revealed boolean not null default false;`
2. Create a public **Storage bucket** named `status-avatars` for `421×421` PNG status avatars.
3. Under **Authentication → Providers → Google**, enable Google OAuth and paste your `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. Under **Authentication → URL Configuration**, add `http://localhost:5173` (and your production Vercel URL) to **Redirect URLs**.
5. In **Google Cloud Console → Credentials**, add `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback` as an **Authorized redirect URI**.

### Implemented API Endpoints (`server/src/routes/`)
- **Health:** `GET /api/health`
- **Auth:** `GET /api/auth/session`, `POST /api/auth/magic-link` (sends via Nodemailer SMTP), `POST /api/auth/magic-link/verify`, `POST /api/auth/signup`, `POST /api/auth/google`, `POST /api/auth/logout`
- **Spaces & Profile:** `POST /api/spaces`, `POST /api/spaces/join`, `PATCH /api/profile`
- **Status:** `GET /api/status/me`, `PATCH /api/status/me`
- **Calendar & Itineraries:** `GET /api/calendar/availability`, `PUT /api/calendar/availability/:dayKey`, `GET/POST /api/itineraries`, `POST/PATCH/DELETE /api/itineraries/:tripId/days/:dayKey/plans/:planId?`
- **Countdowns:** `GET/POST /api/countdowns`, `PATCH/DELETE /api/countdowns/:id`, `POST /api/countdowns/:id/pin`
- **Bookmarks:** `GET/POST /api/bookmarks/folders`, `POST /api/bookmarks/folders/:folderId/items`, `PATCH /api/bookmarks/items/:itemId/toggle-in`, `PATCH /api/bookmarks/items/:itemId`

---

## 5. How to Run Locally & Deploy

### Prerequisites
- **Node.js** `v18+` (recommended `v20+`)
- **npm** `v9+`

### Installation & Local Development

1. **Clone the repository and navigate to the project root:**
   ```bash
   git clone <repository-url>
   cd GJ
   ```

2. **Install dependencies for both frontend and backend:**
   ```bash
   npm run install:all
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` at the project root and fill in your Supabase, Google OAuth, and SMTP credentials:
   ```bash
   cp .env.example .env
   ```
   *(To run the frontend offline with mock data instead, set `VITE_USE_MOCK_API=true` in `.env`.)*

4. **Start both client and server from the root:**
   ```bash
   npm run dev
   ```
   - Frontend (Vite): `http://localhost:5173`
   - Backend (Express): `http://localhost:8000`

### Deploying to Vercel
The repo includes `vercel.json` and `api/index.js` for single-project full-stack deployment on Vercel:
1. Import the repository root in Vercel.
2. Add all variables from `.env.example` in **Vercel → Project Settings → Environment Variables** (set `VITE_API_BASE_URL` and `CLIENT_URL` to your `https://<your-app>.vercel.app` URL).
3. Deploy — Vercel builds `GJ/dist` and routes `/api/*` requests to `api/index.js`.
## legal links
Privacy Policy link: https://gj-pi.vercel.app/privacy
Terms of Service link: https://gj-pi.vercel.app/terms