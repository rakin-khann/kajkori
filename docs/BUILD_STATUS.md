# KajKori — Build status

_Last updated: 2026-12-24 (Part 1 complete)_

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

## NOT RUN (blockers, stated honestly)
- **Browser/REST/GoTrue end-to-end tests:** sandbox has no egress to `*.supabase.co` (curl exit 000) — auth flows (login, signup email, password reset), storage uploads from the browser, and Realtime subscriptions were **not executed** here. All DB behavior was verified via SQL harness (144/144); the app code typechecks and builds. First deploy: add the deploy URL to Supabase Auth allow-list (site_url/redirect) and verify the flows once.
- **Android emulator/device run:** no emulator in this environment — Metro/typecheck verified only.

## Part 3 — remaining
- Deploy-time verification (auth allow-list, storage uploads, realtime), image optimization, performance/accessibility audit, Android release build/signing.

## Blocked / pending owner action
- **Deployment:** deliberately not deployed (zero-cost policy — no production deploy without explicit owner approval).
- **Linear:** connect the Linear integration to sync issues when ready.
- **Domain:** none purchased, per policy.

## Not production-ready yet
Payments/dispute handling, Android release build/signing, email deliverability tuning.
