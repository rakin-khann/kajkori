# KajKori — Supabase integration

Project: `iykgnxnczistcalgexmn` (free tier, region eu-west-1)
Repo copy of schema: `supabase/migrations/0001_kajkori_part1_schema.sql`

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
- Notifications are selectable/updatable only by their owner; inserts happen server-side (service role) in Part 2.
