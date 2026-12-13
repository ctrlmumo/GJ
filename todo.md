# G&J Launch Checklist

All backend API routes, frontend service clients, auth callbacks, partner polling, and Vercel/dev configs are wired up. Complete the steps below to go live.

---

## 1. Create the Supabase Storage Bucket (`status-avatars`)
1. Open your **Supabase Dashboard** → **Storage** → **New bucket**.
2. Name the bucket exactly: `status-avatars`.
3. Toggle **Public bucket** **ON** (so `getPublicUrl()` works for the `421×421` PNG status avatars).
4. Click **Create bucket**.

---

## 2. Create the Google OAuth App (for Google Sign-In) & Wire to Supabase
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and select/create a project.
2. **Configure OAuth Consent Screen:**
   - Go to **APIs & Services → OAuth consent screen**.
   - Choose **External** → click **Create**.
   - Fill in **App name** (`G&J`), **User support email**, and **Developer contact email**.
   - Under **Scopes**, add `email`, `profile`, and `openid`.
   - Under **Test users**, add your own and your partner's Gmail addresses (required while the app is in Testing mode).
3. **Create OAuth Credentials:**
   - Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**.
   - **Authorized JavaScript origins:**
     - `http://localhost:5173`
     - *(Add your `https://<your-app>.vercel.app` URL when deploying)*
   - **Authorized redirect URIs:**
     - `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
   - Click **Create** and copy the **Client ID** and **Client Secret**.
4. **Enable Google in Supabase:**
   - In **Supabase Dashboard → Authentication → Providers → Google**, toggle it **On**.
   - Paste the **Client ID** and **Client Secret** → click **Save**.
5. **Configure Supabase Redirect URLs:**
   - Go to **Authentication → URL Configuration**.
   - Set **Site URL** to `http://localhost:5173` (update to your Vercel URL for prod).
   - Under **Redirect URLs**, add:
     - `http://localhost:5173/**`
     - *(Add `https://<your-app>.vercel.app/**` when deploying)*
6. **Add to `.env`:**
   - `VITE_GOOGLE_CLIENT_ID=<your-client-id>`
   - `GOOGLE_CLIENT_ID=<your-client-id>`
   - `GOOGLE_CLIENT_SECRET=<your-client-secret>`

---

## 3. Set Up Gmail / SMTP Credentials (for Nodemailer Magic-Link Emails)
*(Note: You do **not** need a separate Google Cloud app for SMTP emails—a Gmail App Password or any custom SMTP provider works directly with Nodemailer.)*

### Option A: Using Gmail (App Password)
1. Go to your **Google Account** → **Security** (https://myaccount.google.com/security).
2. Make sure **2-Step Verification** is turned **ON**.
3. Search for **App passwords** in the Google Account search bar (or go to `Security → 2-Step Verification → App passwords`).
4. Enter an app name (e.g., `G&J Mailer`) and click **Create**.
5. Copy the 16-character password (remove spaces if any).
6. **Add to `.env`:**
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-16-char-app-password
   SMTP_FROM="G&J App <your-email@gmail.com>"
   ```

### Option B: Using a Custom Domain / SMTP Provider (Resend, Brevo, Zoho, etc.)
1. Copy the SMTP host, port (`465` with `SMTP_SECURE=true`, or `587` with `SMTP_SECURE=false`), username, and password/API key from your provider.
2. Fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `.env`.

---

## 4. Final `.env` Check & Local End-to-End Test
1. Confirm `.env` has `VITE_USE_MOCK_API=false`, `VITE_API_BASE_URL=http://localhost:8000`, `CLIENT_URL=http://localhost:5173`, and all Supabase/Google/SMTP keys filled in.
2. Run from the repo root:
   ```bash
   npm run install:all
   npm run dev
   ```
3. Test the full flow across **two browser windows** (normal + incognito):
   - [ ] Sign up / log in with **Magic Link** (verify email arrives via Nodemailer and redirects back signed in)
   - [ ] Sign up / log in with **Google**
   - [ ] Create a Space (`GJ-XXXX`) in Window 1 and join it in Window 2
   - [ ] Complete Profile Setup & upload a `421×421` PNG status avatar (verify it appears in Supabase Storage `status-avatars`)
   - [ ] Update Live Status, Calendar availability & day plans, Countdowns (pin/unpin), and Bookmarks (shared & private folders)
