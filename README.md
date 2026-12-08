# CommonGround

**Tagline:** Better Communities. Together.

CommonGround is a multi-tenant Community Collaboration and Operations Management SaaS platform built with React, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts, and Supabase (Authentication, PostgreSQL, Row Level Security, and Private Storage).

## Features

- **Multi-Tenant Organizations**: Belong to multiple organizations with distinct per-organization roles (`Owner`, `Admin`, `Manager`, `Member`) enforced in PostgreSQL RLS.
- **Issue Management**: Sequential `ISS-###` references, categories, priorities, assignments, private attachments, comments, resolution notes, activity timeline, and reporter reopen requests.
- **Task Execution & Verification**: Sequential `TASK-###` references, List and Kanban views, My Tasks, overdue indicators, and manager approval gating (members cannot approve their own work).
- **Announcements**: Draft, preview, publish, pin, archive, attach documents, and notify active members automatically.
- **Initiatives**: Community campaigns with coordinator assignment, participant limits, join/withdraw controls, and task-derived progress tracking.
- **Secure Invitations & Member Directory**: SHA-256 hashed single-use 7-day invitation tokens, verified-email matching, role management, member removal preserving historical attribution, and atomic ownership transfer.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase project details:
   ```env
   VITE_SUPABASE_URL=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   VITE_APP_URL=http://localhost:3000
   ```
3. Run `supabase/01_complete_database_setup.sql`, `02_storage_setup.sql`, and `03_analytics_setup.sql` (or `supabase/migrations/0001` through `0005`) in your Supabase SQL Editor.
4. Optionally seed demo organizations (`GreenView Residency` and `Innovate College Club`) via `supabase/04_demo_data.sql` or:
   ```bash
   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite dev server on port 3000
- `npm run build` — Production Vite bundle
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm test` — Run pure domain & permission unit tests (`tsx --test src/lib/*.test.ts`)
- `npm run seed` — Seed demo Supabase Auth users and multi-tenant records
