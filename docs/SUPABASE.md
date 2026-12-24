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
