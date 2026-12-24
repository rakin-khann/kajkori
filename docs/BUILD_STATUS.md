# KajKori — Build status

_Last updated: 2026-12-24 (Part 1 ✅ · Part 2 ✅ · Part 2 correction pass ✅)_

## Part 1 — completed ✅

### Branding & design system
- Custom geometric **K lettermark** (stem + action arm + check-stroke leg): primary logo, icon-only mark, horizontal wordmark, favicon (`apps/web/app/icon.svg`), PWA manifest, Android app icon / adaptive icon / splash (`apps/web/public/logo` source geometry shared with `apps/web/components/logo.tsx` and `apps/mobile/components/Brand.tsx`).
- Shared design tokens in `packages/shared/src/constants.ts` (`tokens`) mirrored by `apps/web/app/globals.css` and `apps/mobile/constants/theme.ts` — premium blue `#2B54F6`, restrained indigo accents, soft neutrals, subtle borders, Bengali-first typography (Hind Siliguri + Manrope/Inter).

### Website (Next.js App Router, 16 static routes — production build passes)
- Facebook-style three-column shell: left sidebar (Home, কাজ খুঁজুন, মানুষ খুঁজুন, আমার কাজ, Messages + badge, Notifications + badge, Saved Posts, My Profile, Settings, Help & Support + "Grow Together" card), top bar (search with `Ctrl+K` overlay, people/messages/notifications icons, avatar dropdown), right rail (Trending Jobs, People Online, Suggested People, Popular Categories, reserved ad slots), mobile bottom navigation.
- Central social feed: hero banner (3 slides), professional post composer with full job fields (title, description, budget min/max/note, category, location, deadline, job type, remote, image attach affordance), feed tabs (সব পোস্ট / কাজ / মানুষ / ফলোয়িং + sort), social job post cards with the primary action **কাজটি করতে চাই (Contact Request)**, like/comment/save/share.
- Pages: `/`, `/find-work`, `/find-people`, `/my-jobs`, `/messages` (two-pane), `/notifications`, `/saved`, `/profile`, `/settings` (account/notifications/privacy/language), `/help` (FAQ + security notes), `/login`, `/signup`.
- Full-screen search overlay (Jobs / People / Skills tabs).
- **Honest states everywhere:** feed carries a visible "নমুনা ডেটা" notice; composer/auth gates never fake success — they explain exactly what is missing.
- Accessibility: skip link, semantic landmarks, `aria-*` on tabs/dialogs/switches, focus-visible styles, `prefers-reduced-motion`, keyboard shortcuts.

### Android (Expo Router + React Native, TypeScript — typecheck passes)
- Bottom tabs: হোম (feed), খুঁজুন (discover), পোস্ট (create job form with shared validation), মেসেজ, প্রোফাইল; plus `/notifications` and `/login` routes.
- Native components (no WebView): `JobCard`, `Avatar`, `AdSlot`, `Brand` (react-native-svg K mark), inline SVG icon set.
- Safe-area support, touch-friendly targets, Bengali typography, monorepo Metro config consuming `@kajkori/shared`.

### Shared package (`packages/shared`)
- `types.ts` (full schema DTOs), `constants.ts` (categories, nav, feed tabs, design tokens), `validation.ts` (job post + profile validation), `utils.ts` (Bengali numerals, ৳ formatting, relative time, initials, deterministic avatar colors), `demo.ts` (clearly-labelled sample feed data).

### Backend — Supabase (live, free tier)
- Project `iykgnxnczistcalgexmn` inspected and **schema applied via migration `kajkori_part1_schema`**: 18 tables (profiles, user_skills, jobs, job_categories, job_attachments, job_applications, contact_requests, conversations, conversation_members, messages, notifications, saved_jobs, user_verifications, verification_documents, reviews, sponsored_ads, reports, admin_roles), 48 table RLS policies + 9 storage policies, 10 seeded categories, signup→profile trigger, `updated_at` triggers, contact-count trigger, `is_admin()` helper.
- Storage buckets: `profile-media` (public read), `job-attachments` (public read), **`verification-docs` (private — owner/admin only, never anon)**.
- Publishable API key created for clients (RLS-protected); placed in uncommitted `.env.local` / `.env` files only. **No secrets committed.**
- Repo copy of the SQL: `supabase/migrations/0001_kajkori_part1_schema.sql`.

### Checks run
- `pnpm typecheck` → shared ✅ web ✅ mobile ✅
- `pnpm build:web` → Next.js production build, 16 routes, no type errors ✅
- Security review of client code: no service-role keys, no fake auth/payments/verification, verification documents never exposed publicly.

## Part 2 — completed ✅ (marketplace)

_Last updated: 2026-12-24 (Part 2 complete: DB + app code)_

### Database (live, free tier) — applied & tested
- Migration `kajkori_part2_marketplace` (repo `supabase/migrations/0002_…`): **22 tables, 61 RLS policies, 9 storage policies, 51 functions, 1 view** — likes/comments/reviews/follows, verification workflow, conversations/notifications, reports/admin moderation, sponsored ads (4 placements), `job_feed` view, realtime on messages/notifications/contact_requests/conversations.
- `0003_…conversation_rls_fix.sql` — every post-apply security/behavior fix (conversation member join fix, verification status guards, report reason length, trigger depth guards, `reviews_unique_pair_job`, notification_type enum).
- `0004_…storage_limits_account_deletion.sql` — live-synced storage bucket limits (job-attachments 2 MB, profile-media 2 MB, verification-docs 5 MB + pdf, private) + `delete_my_account()` SECURITY DEFINER RPC.
- Enums: `doc_type`, `verification_status`, `report_status`, `ad_status`, `ad_placement`, `report_target`, `notification_type`.
- Key RPCs: `respond_contact_request(uuid,boolean)` (idempotent, closed-guard, opens conversation+members), `admin_set_suspension`, `track_ad_impression/click`, `delete_my_account`.
- **Test harness (execute_query, project `iykgnxnczistcalgexmn`): 144/144 PASS** — batches B(11) C(13) D(18) E(10) F(4) G(21) H(16) I(11) J(8) K(12) L(12) + M(8, account deletion). still_failing=0. Temp test tables dropped after the run.

### Web app (Next.js) — 16+ routes, production build passes
- Real auth (`lib/auth.tsx`): session, profile, isAdmin (from `admin_roles` own-row read — never metadata), sign-in/up/out, password reset, email-confirmation-aware signup.
- Full data layer `lib/api.ts`: feed/jobs (job_feed), contact requests + RPC respond, conversations/messages (poll + mark-read), notifications, people/profiles/skills/reviews/follows, verification + storage upload, saved/likes, reports, sponsored ads + impression/click tracking, admin (overview, verification queue, reports, moderation, jobs, ads), home stats.
- Pages wired to real data: home (hero + stats + composer + feed + right rail), find-work (filters/search/sort/pagination/infinite scroll), job detail, my-jobs (accept/reject), messages list + thread, notifications (mark read), saved, my profile (edit/skills/verification upload+submit), public profile (skills/reviews/follow/report), find-people, settings (password change + account deletion), login/signup (validation + honest confirm states), `/admin` (6 tabs), help.
- Components: app-shell (session + real unread badges, 30 s poll), feed browser, job-post-card (real like/save/contact), search overlay (Ctrl+K, real queries), 3 modals (publish/contact/report with full validation), ad-slot (live ads only, honest empty), skeletons/empty/error-retry, verify-badge.
- `middleware.ts` gates `/admin` on the session cookie + client `is_admin()` check (RLS still enforces server-side).
- Checks: `pnpm typecheck` ✅ (shared/web/mobile), `pnpm build:web` ✅ (17 routes + middleware).

### Android (Expo) — typecheck passes
- `@supabase/supabase-js@2.121.0` + `@react-native-async-storage/async-storage@3.2.1` (pinned, lockfile committed); `lib/supabase.ts` (publishable key only), `lib/auth.tsx` (real session/profile), `lib/api.ts` data layer.
- All 5 tabs wired: home (live feed tabs + real unread badges + pull-to-refresh), discover (debounced real search + follow toggle), create (validated insert with login/verification gates), messages (real threads → `thread/[id]` with send + poll), profile (real stats/skills/verification status + logout).
- Plus `/login` (real sign-in **and** sign-up modes), `/notifications` (real list + mark-all-read), `/contact/[id]` (contact-request composer).

### Honest-state audit
- No fake auth/sessions/badges/online-status/counts: demo data only in `packages/shared/src/demo.ts` (clearly labelled, web/mobile no longer render it as real).
- No secrets in git: `.env.local`/`.env` gitignored; only URL + publishable key.
- Verification documents: private bucket, owner/admin only; never rendered in public UI.

## Part 2 correction pass — completed ✅ (2026-12-24)

Corrective hardening pass on branch `arena/307da9d2-kajkori` — no new product
features; live fixes, security hardening, native workflows, realtime.

### Database (live) — fixes applied & regression-tested
- **Test ad deactivated:** `স্পন্সরড: কোর্স সেন্টার` (right_sidebar, fixture-admin-created) set to `status='draft'` — row preserved, only the active flag changed. The other two ads untouched (one already draft; one active-but-expired window, therefore invisible).
- **SECURITY DEFINER grant hardening** (migration `kajkori_part2_security_hardening` = repo `0005_…`): PUBLIC EXECUTE revoked from `delete_my_account`, `track_ad_impression/click`, `bump_job_contact_count`, `handle_new_user`, `set_updated_at`, `is_admin`, `is_suspended`, `is_verified_user`, `is_conversation_member`; explicit least-privilege grants (anon+authenticated where RLS/ads need them; postgres+service_role for trigger-only fns; `supabase_auth_admin` on `handle_new_user` for signup). All functions keep `SET search_path TO 'public'` (pg_catalog implicitly first — deliberately unchanged). Trigger/RPC regression: authenticated DML still fires every trigger (batch N2a/N2b).
- **Duplicate-conversation fix** (migration `kajkori_part2_respond_reuse_conversation` = repo `0006_…`): `respond_contact_request` now reuses the existing 1:1 conversation between publisher+requester instead of creating a new one on every accept (the fixture held 3 duplicate a2↔a4 conversations — proof of the old bug; left in place, never deleted). Raise contract and JSON returns unchanged; grants tightened to authenticated+service_role.
- **Migration reconciliation:** live history had 3 entries while the repo had 4 files. Repo `0003` content registered retroactively as `kajkori_part2_conversation_rls_fix` and repo `0004` as `kajkori_part2_storage_limits_account_deletion` — both idempotent (re-applied as proof). Fresh-DB replay order `0001→0006` now equals the live application order semantically; the only ordering difference (live applied 0003/0004 manually before registration) is documented in `docs/SUPABASE.md`.
- **Fixture hygiene:** all 4 auth users are `@kajkori.test` fixtures; sole admin is a fixture — kept (never delete the only admin). All related fixture rows (jobs 7, conversations 3, notifications 15, ads 3, verification 1, …) preserved and documented; only the named test ad was deactivated.

### Android (Expo) — real workflows added/fixed
- **Conversation query fixes:** `conversation_members` uses `user_id` (was `profile_id` in 4 places) and `conversations` has no `job_id` (was selected anyway) — `fetchConversations` + `unreadCounts` rewritten; unread now counts *all* unseen messages (was max 1).
- **Native verification workflow** (`app/verify.tsx`): status → start → upload (image via expo-image-picker, PDF via expo-document-picker — both pinned to the SDK 54 bundled versions) with shared size/MIME validation (≤5 MB, JPEG/PNG/WebP/PDF) **plus** bucket policy enforcement → submit → pending/approved/rejected with rejection reason → resubmit. Document URLs are never rendered (private bucket, no public links).
- **Contact-request management** (`app/requests.tsx`): incoming list for my jobs, accept/reject through the existing `respond_contact_request` RPC (server-guarded, idempotent), accepted → navigates to the correct conversation (reused, never duplicated), processed requests keep a "open conversation" link; accept/reject notifications are DB-triggered and appear in `/notifications`.
- **Native profile edit** (`app/edit-profile.tsx`): full name, username, bio, location, website, avatar upload (2 MB image cap, shared validators) — whitelisted fields only (`role`/`is_verified`/`rating`/`verification_status` can never be sent; DB privilege trigger is the backstop). The old "profile edit (web)" button that only showed a login alert even when logged in now opens the real screen; the dead "Help (web)" login-alert row was removed; new menu rows for verification status and incoming requests.
- **Realtime messaging:** thread subscribes only to its own conversation (`postgres_changes` filtered by `conversation_id`, RLS-authorized), de-duplicates by id, marks incoming as read, unsubscribes on unmount/id change; messages list subscribes to visible new messages with debounced reload + unsubscribe on unmount/user change. Fallback: 5 s polling while realtime is not `SUBSCRIBED` (30 s when live).

### Web (Next.js)
- **Admin verification doc viewer** at `/admin/verification-doc/[id]`: middleware session gate + client `is_admin()` gate + RLS/storage policies server-side; **short-lived signed URLs (300 s)** generated on demand from the private `verification-docs` bucket; image and PDF preview; expiry countdown with re-sign button; the raw storage path is no longer rendered anywhere (removed a `data-doc` path leak and a dead link from the admin queue).
- **Realtime messaging:** same subscription pattern as Android on `/messages` and `/messages/[id]` (subscribe only the open conversation in the thread; visible-message events on the list; channel cleanup; polling fallback).

### Security audit (this pass)
- Reviewed every SECURITY DEFINER function body + full grant list (53 public functions): `admin_set_suspension` self-verifies admin/no-self/reason; `respond_contact_request` verifies publisher + idempotency; `track_ad_*` window-guarded; all have `SET search_path`. Findings fixed: PUBLIC EXECUTE on 10 functions (hardened above), duplicate conversations (fixed), admin doc-viewer path leak (removed).
- RLS spot-checks this pass: conversation/message isolation (member vs non-member vs admin non-member), read-status row ownership, notification ownership, contact-request insert (verified-only, open-only, dup-blocked), verification update policy (self-approve impossible; rejected→pending resubmit allowed), storage `verification-docs` (anon=0, non-admin user=0, owner=admin visible), ads (draft/expired excluded for anon), profile privilege trigger, signup→profile trigger.
- Security Advisor: definer/RLS/search_path reviewed per above; **no warning was silenced by weakening security**. `password_hibp_enabled=false` and `password_min_length=6` (client enforces 8) are dashboard-only settings — no API parameter exists; documented as manual owner actions (see `docs/SUPABASE.md`).

### Checks run (this pass)
- `pnpm typecheck` → shared ✅ web ✅ mobile ✅ (0 errors).
- `pnpm --filter web build` → ✅ production build, now **19 routes** (incl. `/admin/verification-doc/[id]`).
- `npx expo export --platform android` → ✅ Metro bundle (1157 modules, Hermes bytecode).
- DB regression harness (execute_query, all rolled back): **44/44 PASS** across batches N (grants/triggers/ad) 10, O (messaging/read/RPC/visibility/admin/deletion) 30, P (signup trigger, deletion isolation, dup request, doc access, is_admin) 6 — plus earlier Part 2 harness **144/144**.
- New deps pinned: `expo-image-picker@17.0.11`, `expo-document-picker@14.0.8` (exactly the SDK 54 bundled versions); lockfile committed.

## NOT RUN (blockers, stated honestly)
- **Browser/REST/GoTrue end-to-end tests:** sandbox has no egress to `*.supabase.co` (curl exit 000) — auth flows (login, signup email, password reset), storage uploads from the browser, and **Realtime subscriptions were not executed** here. Realtime publication membership was verified via SQL (`supabase_realtime` publication covers `messages`, `notifications`, `contact_requests`, `conversations`); the subscription code typechecks and builds, but live event delivery is NOT RUN. First deploy: add the deploy URL to Supabase Auth allow-list (site_url/redirect) and verify flows once.
- **`set role supabase_auth_admin` in SQL:** the connector's session cannot set that role (42501), so GoTrue's exact signup path was not simulated; the signup→profile trigger itself was verified by inserting `auth.users` as postgres (batch P1b ✅) and `handle_new_user` has an explicit grant.
- **Android emulator/device run:** no emulator in this environment — typecheck + Metro export verified only.

## Remaining (outside this corrective scope)
- Deploy-time verification (auth allow-list, storage uploads, realtime), image optimization, performance/accessibility audit, Android release build/signing.

## Blocked / pending owner action
- **Real owner as admin:** the connected GitHub account's verified e-mail has **no** matching `auth.users` row (all 4 live accounts are `@kajkori.test` fixtures), so ownership could not be assigned without guessing — and e-mails are never committed to this repo. Manual steps (see `docs/SUPABASE.md` → "Owner admin setup"): sign up once with the owner account, then run the staged `admin_roles` SQL with that user's UUID. The fixture admin is the **only** admin meanwhile — do not delete it before the owner admin exists.
- **Auth dashboard settings (no API parameter):** enable leaked-password protection (`password_hibp_enabled`) and raise `password_min_length` to 8 (client already enforces 8) in Supabase Auth → Settings; review `site_url`/redirect URLs for the future deploy domain.
- **Deployment:** deliberately not deployed (zero-cost policy — no production deploy without explicit owner approval).
- **Linear:** connect the Linear integration to sync issues when ready.
- **Domain:** none purchased, per policy.

## Not production-ready yet
Payments/dispute handling, Android release build/signing, email deliverability tuning.
