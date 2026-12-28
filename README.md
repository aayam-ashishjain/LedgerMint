# LedgerMint — Full-Stack Billing & Reconciliation for CAs & CSs

Deployable on **Neon DB (PostgreSQL)** + **Render (Node.js API)** + **Cloudflare Pages (Angular 18)**.

## 1. Database Setup (Neon DB)
1. Create a free project at [neon.tech](https://neon.tech).
2. Open the **SQL Editor** and run `database/schema.sql`.
3. Copy your pooled `DATABASE_URL` connection string.

## 2. Backend Deployment (Render)
1. Push this repository to GitHub.
2. On Render, click **New + -> Web Service** (or use `render.yaml`), set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start`.
3. Set Environment Variables:
   - `DATABASE_URL` (from Neon)
   - `JWT_SECRET` (random 64-char string)
   - `GOOGLE_CLIENT_ID` (from Google Cloud Console)
   - `FRONTEND_URL` (your Cloudflare Pages URL, e.g., `https://ledgermint.pages.dev`)
   - `ADMIN_EMAIL` (your email — registering with this email automatically grants Admin + PAID access)

## 3. Frontend Deployment (Cloudflare Pages)
1. Update `frontend/src/environments/environment.prod.ts` with your Render API URL and Google Client ID.
2. On Cloudflare Pages, connect your GitHub repo:
   - Root directory: `frontend`
   - Build command: `npm install && npm run build`
   - Build output directory: `dist/ledgermint/browser`
3. `frontend/public/_redirects` is already included for Angular SPA routing.
