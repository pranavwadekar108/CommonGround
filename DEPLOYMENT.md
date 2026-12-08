# CommonGround Deployment Guide (GitHub & Vercel)

## 1. Supabase Setup

1. Create a new Supabase project.
2. In the Supabase SQL Editor, execute the consolidated setup scripts in order (or use `supabase/migrations/0001` through `0005` via `supabase db push`):
   - `supabase/01_complete_database_setup.sql`
   - `supabase/02_storage_setup.sql`
   - `supabase/03_analytics_setup.sql`
   - Optional: `supabase/04_demo_data.sql` and `supabase/05_verify_database.sql`
3. In **Authentication -> URL Configuration**, add:
   - Site URL: `https://your-vercel-domain.vercel.app`
   - Redirect URLs:
     - `https://your-vercel-domain.vercel.app/auth/callback`
     - `https://your-vercel-domain.vercel.app/reset-password`
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/reset-password`
4. Optional: Run `scripts/seed.ts` locally against your Supabase project to provision `GreenView Residency` and `Innovate College Club`.

## 2. Vercel Deployment

1. Push this repository to GitHub.
2. Import the repository in Vercel (`Framework Preset: Vite`).
3. Configure Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_APP_URL` (your production `https://...vercel.app` URL)
4. `vercel.json` is pre-configured with SPA rewrites (`/(.*) -> /index.html`) and security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
5. Deploy.
