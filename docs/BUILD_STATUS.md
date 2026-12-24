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

## Part 2 — remaining
- Live feed from `jobs`/`profiles` (infinite scroll, FTS search), working composer insert.
- Contact request accept/reject flows + notifications table writes.
- Messaging with Supabase Realtime; notification writes + read state.
- Verification workflow (document upload to private bucket, admin review UI).
- Applications, reviews/ratings, reports & admin moderation console.
- Sponsored ads admin CRUD + rendering live ads into the four reserved placements.
- Full Supabase Auth session wiring in web/mobile (foundation + env in place).

## Part 3 — remaining
- End-to-end testing, RLS policy tests, performance/accessibility audit, image optimization, error boundaries, final documentation.

## Blocked / pending owner action
- **Deployment:** deliberately not deployed (zero-cost policy — no production deploy without explicit owner approval).
- **Linear:** connect the Linear integration to sync issues when ready.
- **Domain:** none purchased, per policy.

## Not production-ready yet
Payments/dispute handling, Android release build/signing, email deliverability tuning, and the Part 2/3 features listed above.
