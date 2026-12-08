# CommonGround Database Architecture

## Tables (15)

1. `profiles` — User profile linked 1:1 to `auth.users`.
2. `organizations` — Tenant roots with unique URL `slug`, `status` (`active`/`archived`), and atomic `issue_seq`/`task_seq` counters.
3. `organization_members` — Multi-tenant membership and role (`owner`, `admin`, `manager`, `member`). Partial unique index `uq_org_single_active_owner` enforces exactly one active owner per organization.
4. `organization_invitations` — Stores SHA-256 `token_hash` (never raw tokens), 7-day `expires_at`, single-use `status`, and recipient email.
5. `organization_settings` — Per-organization operational policies and timezone.
6. `issue_categories` — Organization-scoped issue categories with composite unique key `(id, organization_id)`.
7. `issues` — Organization-scoped issues (`ISS-###`) with composite FKs to `issue_categories` and `organization_members`.
8. `initiatives` — Community drives/events with coordinator, date checks, and self-join settings.
9. `tasks` — Organization-scoped tasks (`TASK-###`) with composite FKs ensuring linked `issue_id` or `initiative_id` belongs strictly to the same organization.
10. `announcements` — Draft, published, and archived notices with pin flag.
11. `initiative_members` — Participant roster scoped via composite FKs to both `initiatives` and `organization_members`.
12. `comments` — Belongs to exactly one of `issue_id`, `task_id`, or `initiative_id` (`CHECK (num_nonnulls(...) = 1)`).
13. `attachments` — Belongs to exactly one of `issue_id`, `task_id`, or `announcement_id`, enforcing MIME and size constraints (`5 MB` images, `10 MB` PDFs).
14. `notifications` — User-targeted, organization-scoped operational notifications.
15. `activity_logs` — Immutable organization audit trail generated inside transactional RPCs.

## Concurrency & Integrity Highlights

- Reference numbers (`ISS-001`, `TASK-001`) are generated inside `create_issue` and `create_task` RPCs using an atomic `UPDATE public.organizations SET issue_seq = issue_seq + 1 ... RETURNING` row lock.
- Removed members retain their `(organization_id, user_id)` row with `status = 'removed'` so historical `reported_by` and `created_by` foreign keys remain intact while `is_org_member()` immediately revokes access and `verify_active_assignee()` blocks new assignments to removed members.
