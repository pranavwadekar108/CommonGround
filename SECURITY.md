# CommonGround Security Architecture

## Multi-Tenant Isolation & RBAC

- **Row Level Security (RLS)** is enabled on every application table (`0002_rls_and_helpers.sql`).
- Authorization helpers (`is_org_member`, `get_org_role`, `has_org_role`, `is_org_active`) are `SECURITY DEFINER` functions with `SET search_path = public, pg_temp`.
- Direct writes to protected tables (`issues`, `tasks`, `announcements`, `organization_members`, `organization_invitations`, `notifications`, `activity_logs`) are blocked by RLS; mutations execute exclusively through audited `SECURITY DEFINER` RPCs (`0003_rpc_workflows.sql`).

## Threat Mitigations

- **Cross-Organization Access**: Every table row is scoped by `organization_id` and verified via `is_org_member(organization_id)` and composite foreign keys.
- **Role Escalation / Self-Promotion**: `change_member_role` rejects self-modification, protects the `owner` role, and blocks `admin` users from inviting, promoting, or removing other `admin` users.
- **Task Self-Approval**: `update_task_status` restricts `member` callers to `in_progress` and `in_review` on tasks assigned to them; only `manager`, `admin`, or `owner` roles can approve `completed` or cancel tasks.
- **Invitation Security**: Cryptographically random 32-byte tokens are generated client-side; only the SHA-256 hex digest (`token_hash`) is persisted. Acceptance verifies `auth.users.email_confirmed_at IS NOT NULL`, email match, `expires_at > now()`, and single-use `status = 'pending'`.
- **Private Storage**: `avatars`, `organization-logos`, and `organization-files` are non-public buckets accessed via short-lived signed URLs and path-scoped storage RLS policies.
- **No Exposed Secrets**: Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are exposed to the browser bundle. Service-role keys are used solely in the offline CLI seed script (`scripts/seed.ts`).
