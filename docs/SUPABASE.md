# KajKori — Supabase integration

Project: `iykgnxnczistcalgexmn` (free tier, region eu-west-1)
Repo copies of schema:
- `supabase/migrations/0001_kajkori_part1_schema.sql` (Part 1)
- `supabase/migrations/0002_kajkori_part2_marketplace.sql` (Part 2 core: 22 tables / 61 policies / 9 storage policies / 51 functions / 1 view)
- `supabase/migrations/0003_kajkori_part2_conversation_rls_fix.sql` (post-apply fixes)
- `supabase/migrations/0004_kajkori_part2_storage_limits_account_deletion.sql` (bucket size/MIME limits + `delete_my_account()`)

All four were applied to the live project (0002 via migration `kajkori_part2_marketplace`, 0003/0004 applied as follow-up SQL and mirrored here).

## What is already applied
The migration `kajkori_part1_schema` was executed against the project and contains:

| Area | Details |
| --- | --- |
| Tables | 18 — `profiles`, `user_skills`, `jobs`, `job_categories`, `job_attachments`, `job_applications`, `contact_requests`, `conversations`, `conversation_members`, `messages`, `notifications`, `saved_jobs`, `user_verifications`, `verification_documents`, `reviews`, `sponsored_ads`, `reports`, `admin_roles` |
| RLS | Enabled on every table; 48 table policies + 9 storage policies. Public reads only for non-sensitive data; writes are owner-scoped; `is_admin()` (security definer) gates moderation. |
| Triggers | `handle_new_user` (auth signup → profile row), `set_updated_at` on 4 tables, `bump_job_contact_count` on contact requests. |
| Indexes | Feed (`status, created_at desc`), publisher, category, location, message/notification/saved lookups, partial unique pending contact request. |
| Storage | `profile-media` (public read, owner write), `job-attachments` (public read, owner write), **`verification-docs` (private — no public policies; owner/admin only)**. |
| Seed | 10 Bengali/English job categories. |

### Part 2 (applied)
| Area | Details |
| --- | --- |
| Tables | +4 marketplace tables in 0001 extended to 22 total incl. `job_likes`, `job_comments`, `follows`, `contact_requests` extras, `message_reads`, `account_restrictions`, `ad_impressions`/`ad_clicks`, etc. (see 0002 for the full list) |
| RLS | 61 table policies — owner-scoped writes, `is_admin()` gates moderation, conversation-member scoping, admin_roles self-read (`profile_id = auth.uid() OR is_admin()`) so clients can detect their own admin role without metadata tricks. |
| Triggers | Verification workflow + `verification_status` sync + notifications, contact/message notifications, like/comment/review counters, rating recompute, profile privilege protection (depth > 1 guards), signup→profile (Part 1). |
| Functions/RPC | `respond_contact_request(uuid,boolean)` (idempotent, closed-job guard, opens conversation + 2 members), `admin_set_suspension(uuid,boolean,text)` (admin-only, no self, reason ≥ 3), `track_ad_impression/click(uuid)` (silent no-op off-window), `delete_my_account()` (self only, cascades), `is_admin()/is_suspended()/is_verified_user()/is_conversation_member()`. |
| View | `job_feed` (security_invoker) — jobs + author + category for the feed. |
| Enums | `doc_type`, `verification_status`, `report_status`, `ad_status`, `ad_placement`, `report_target`, `notification_type`. |
| Realtime | `messages`, `notifications`, `contact_requests`, `conversations` broadcast enabled. |
| Storage limits | `job-attachments` 2 MB + jpeg/png/webp (public read); `profile-media` 2 MB same (public read); `verification-docs` 5 MB + pdf (**private**, owner/admin SELECT only). |
| Tests | SQL harness via connector: **144/144 PASS** (batches B–M incl. account deletion). Temp tables (`_test_results`, `_debug_log`, `_p1`, `_p3`) dropped afterwards. |

## Environment
- Web: `apps/web/.env.local` → `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Mobile: `apps/mobile/.env` → `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- Both are gitignored. The publishable key is safe for clients; RLS protects the data.
- Never commit a service-role key or database password.

## Re-applying from scratch (new project)
1. Create a free Supabase project.
2. Run `supabase/migrations/0001_kajkori_part1_schema.sql` in the SQL editor (or `supabase db push`).
3. Settings → API Keys → create a **publishable** key; put it in the two env files above.
4. Auth → Providers: enable Email (confirmed by default on free tier).

## Security invariants (do not weaken)
- Verification documents live only in the private `verification-docs` bucket; paths are stored, never public URLs, never document numbers in other tables.
- Client code only ever receives the publishable key.
- `sponsored_ads` are readable by the public **only** when `status='active'` within their schedule; all writes are admin-only.
- Notifications are selectable/updatable only by their owner; inserts happen via triggers (definer) — no client can forge them.
- `delete_my_account()` is SECURITY DEFINER but checks `auth.uid()`; it can only remove the caller's own auth row.
- Never grant admin by writing user-editable metadata; admin comes only from `admin_roles` (admin-managed).

---

## Part 2 correction pass (2026-12-24) — reconciliation, hardening, fixtures

### Migration reconciliation (repo vs live history)

Live `supabase_migrations.schema_migrations` originally had **3** entries while
the repo had **4** files — 0003/0004 had been applied as manual follow-up SQL
before being committed. Resolution (no resets, no blind re-runs):

| Repo file | Live migration name | Status |
| --- | --- | --- |
| `0001_kajkori_part1_schema.sql` | `kajkori_part1_schema` | registered at apply time |
| `0002_kajkori_part2_marketplace.sql` | `kajkori_part2_marketplace` | registered at apply time |
| `0003_kajkori_part2_conversation_rls_fix.sql` | `kajkori_part2_conversation_rls_fix` | **registered retroactively** (idempotent content re-applied as proof) |
| `0004_kajkori_part2_storage_limits_account_deletion.sql` | `kajkori_part2_delete_my_account` (fn) + `kajkori_part2_storage_limits_account_deletion` (buckets + fn, registered retroactively) | registered retroactively |
| `0005_kajkori_part2_security_hardening.sql` | `kajkori_part2_security_hardening` | registered at apply time |
| `0006_kajkori_part2_respond_reuse_conversation.sql` | `kajkori_part2_respond_reuse_conversation` | registered at apply time |

- Every registered content is idempotent (`drop policy if exists`/`create`,
  `create or replace`, `add value if not exists`, guarded `update`s) — the
  retroactive registrations doubled as re-runnability proofs.
- Fresh-DB replay order `0001 → 0006` produces the same final state as live
  (the only difference is that live applied 0003/0004 before they were
  registered; every later step is order-independent w.r.t. those two).

### SECURITY DEFINER audit (all 53 public functions)

- Every function has `SET search_path TO 'public'` (pg_catalog is implicitly
  searched first — **do not append `pg_catalog` after `public`**, that would
  invert shadowing order).
- Grant hardening applied (repo `0005`): PUBLIC EXECUTE revoked from
  `delete_my_account`, `track_ad_impression/click`, `bump_job_contact_count`,
  `handle_new_user`, `set_updated_at`, `is_admin`, `is_suspended`,
  `is_verified_user`, `is_conversation_member`. Least-privilege grants:
  - `delete_my_account` → authenticated (+service_role)
  - `track_ad_*` → anon + authenticated (+service_role) — logged-out visitors see ads
  - `bump_job_contact_count`, `set_updated_at` → system roles only (trigger-fired; DML regression-tested)
  - `handle_new_user` → postgres/service_role + `supabase_auth_admin` (GoTrue signup)
  - policy helpers (`is_*`) → anon + authenticated (RLS evaluates as caller)
  - `respond_contact_request`, `admin_set_suspension` → authenticated (+service_role), admin fn self-verifies
- Verified by harness: anon cannot call delete/respond/suspend RPCs; needed
  grants present; authenticated DML still fires all triggers; `not_authorized`,
  `job_closed`, `reason` validation, no-self-suspend all enforced.

### Other fixes this pass
- `respond_contact_request` now **reuses** the existing 1:1 conversation
  between the pair (was: new conversation per accept — 3 duplicates existed).
- Test advertisement `স্পন্সরড: কোর্স সেন্টার` → `status='draft'` (row kept).
- Admin doc viewer (`/admin/verification-doc/[id]`) uses 300 s signed URLs;
  storage paths are no longer rendered in the admin queue.

### Fixture inventory (kept — all data is test fixtures, never deleted)

| Table | Rows | Notes |
| --- | --- | --- |
| `auth.users` / `profiles` | 4 | all `@kajkori.test` (a0000001–4); **a0000001 is the only admin** (`admin_roles` 1 row) |
| `jobs` | 7 | fixture jobs (statuses open/closed/completed) |
| `contact_requests` | 5 | 3 accepted, 1 rejected, 1 pending (all a4 → a2 jobs) |
| `conversations` / `conversation_members` | 3 / 6 | all a2↔a4 — duplicates from the old accept bug (documented, kept) |
| `messages` | 1 | in newest conversation |
| `notifications` | 15 | mixed read/unread |
| `user_verifications` / `verification_documents` | 1 / 1 | a4, unsubmitted-era doc |
| `account_restrictions` | 1 | a4 row with `suspended_at = null` (= not suspended) |
| `admin_roles` | 1 | fixture admin — **do not delete before a real owner admin exists** |
| `sponsored_ads` | 3 | test ad now draft; one draft; one active with expired window (invisible) |
| `reports` / `reviews` | 1 / 1 | kept for audit |
| `follows` / `job_likes` / `saved_jobs` | 0 | — |

### Owner admin setup (manual — never guessed, never metadata-based)

The connected GitHub account's verified e-mail has **no** `auth.users` row
(all live accounts are fixtures), so ownership cannot be assigned from here,
and e-mail addresses are intentionally **not** written into this repo.

1. In the Supabase dashboard, sign up once with the owner's real e-mail
   (confirm the email), or use the existing real account.
2. Get that user's UUID: `select id, email from auth.users order by created_at;`
3. Grant admin (only after step 1 exists — substitute the real UUID):
   ```sql
   insert into public.admin_roles (profile_id, role, granted_by)
   values ('<OWNER_PROFILE_UUID>', 'admin', null)
   on conflict (profile_id) do nothing;
   ```
4. Only then consider removing the fixture admin:
   ```sql
   -- DELETE FROM public.admin_roles WHERE profile_id = 'a0000001-0000-0000-0000-000000000001';
   -- DELETE FROM auth.users WHERE id = 'a0000001-0000-0000-0000-000000000001'; -- cascades profiles
   ```
   Never run step 4 before step 3 succeeds.

### Auth dashboard actions (no API parameter exists — cannot be scripted here)

- Auth → Settings: enable **leaked-password protection** (`password_hibp_enabled` is `false`).
- Auth → Settings: raise **password min length to 8** (server is 6; the app client already enforces 8).
- Auth → URL Configuration: review `site_url` + redirect allow-list before any deploy (currently localhost dev values).
- Refresh-token rotation is on; `mailer_autoconfirm` is off (email confirmation required) — keep.

### Deployment checklist (not executed — zero-cost, no deploys)

1. Create/choose the production URL; add it to Supabase Auth allow-list (site_url + redirects).
2. Set env files (`apps/web/.env.local`, `apps/mobile/.env`) with the publishable key only.
3. Run the owner-admin setup above; verify an owner session sees `/admin`.
4. Smoke-test once from a real browser/device: signup/confirm/login, job post (verified account), contact request → accept → thread + realtime message, verification upload (≤5 MB) → admin signed-URL review → approve/reject, notification badges, ad impression/click.
5. Verify realtime: two browser tabs exchange thread messages without polling (fallback polling still works if realtime is blocked).
6. Only after explicit owner approval: deploy (never part of this repo's automated flow).

### Test results (this pass)

- DB regression harness (execute_query, every batch rolled back): **44/44 PASS**
  — N(10) grants/triggers/ad · O(30) messaging/read/RPC/visibility/admin/deletion · P(6) signup trigger, deletion isolation, duplicate request, doc access, is_admin.
  Plus Part 2 harness **144/144** (batches B–M).
- `pnpm typecheck` 3/3 ✅ · `pnpm --filter web build` ✅ (19 routes) ·
  `npx expo export --platform android` ✅ (1157 modules).
- NOT RUN: browser/REST/GoTrue E2E and live Realtime delivery (no sandbox
  egress to `*.supabase.co`); emulator run; `set role supabase_auth_admin`
  simulation (42501 in connector session — trigger verified via postgres path).
