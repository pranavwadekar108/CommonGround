# CommonGround Frontend & Service Architecture

## Directory Structure

- `src/app/` — Route definitions (`AppRouter.tsx`) separating public routes, auth routes, protected `/app/o/:slug/*` tenant routes, and separately labelled `/preview/o/:slug/*` illustrative preview routes.
- `src/components/ui/` — Design-system primitives (`Logo`, `Button`, `Card`, `Modal`, `Avatar`, `StatusIndicator`, `States`).
- `src/components/layout/` — `WorkspaceLayout.tsx` (sidebar, organization switcher, breadcrumbs, quick-search, notification dropdown, profile menu, mobile drawer).
- `src/features/` — Modular domain slices: `landing`, `auth`, `organizations`, `dashboard`, `issues`, `tasks`, `announcements`, `initiatives`, `members`, `notifications`, `activity`, `settings`, `comments`, `attachments`.
- `src/lib/` — Supabase client (`supabase.ts`), typed RPC/storage service (`api.ts`), TanStack Query keys (`queryKeys.ts`), pure RBAC rules (`permissions.ts`), pure domain calculations (`domain.ts`), and unit tests (`*.test.ts`).
- `supabase/` — Executable SQL migrations (`migrations/`) and RLS authorization test suite (`tests/`).
- `scripts/` — CLI database seed script (`seed.ts`).
