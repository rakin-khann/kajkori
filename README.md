# KajKori (কাজকরি)

**Tagline:** কাজ হোক সহজে

KajKori is a Bangladesh-first **social job marketplace**: people post jobs, find workers, offer services and connect directly — Facebook-familiar, not a traditional job board. One account can both post jobs and apply for work.

## Status
**Part 1 ✅ · Part 2 ✅ · Part 2 correction pass ✅** — branding, full web UI/UX, Android app, live Supabase schema, security hardening, native verification/contact/profile workflows, realtime messaging. See [docs/BUILD_STATUS.md](docs/BUILD_STATUS.md) for details, honest NOT-RUN items and pending owner actions.

## Product principles
- Bangladesh-first, international-ready architecture; Bengali-first UX with an English foundation.
- Browse-only access until a user is verified; no fake auth, payments or verification.
- Private identity documents — NID/passport files never leave the private bucket.
- Website and Android share one backend, one design system, one data model.
- **Strictly zero cost** — free tiers only, no domain, no paid deploy.

## Monorepo
| Path | What |
| --- | --- |
| `apps/web` | Next.js 15 + TypeScript social feed website (19 routes incl. `/admin` + admin doc viewer, production build passes) |
| `apps/mobile` | Expo 54 + React Native Android app (bottom tabs, native screens incl. verification/contact/profile editing — no WebView) |
| `packages/shared` | Shared types, validation (Part 2 validators included), Bengali formatting utils, design tokens, labelled demo data |
| `supabase/migrations` | Part 1 + Part 2 marketplace schema/RLS/RPCs + correction-pass hardening (0001–0006), reconciled with project `iykgnxnczistcalgexmn` |
| `docs/` | Build status, Supabase integration & security notes |

## Getting started
```bash
pnpm install
cp .env.example apps/web/.env.local   # then fill Supabase URL + publishable key
pnpm dev:web        # website on :3000
pnpm dev:mobile     # Expo Android
pnpm typecheck      # all workspace packages
pnpm build:web      # production build
```

## Design highlights
- Custom geometric **K lettermark** with a check-stroke leg (work → task done → progress).
- Three-column social layout: sidebar navigation with counters, `Ctrl+K` search, feed composer, job posts with **কাজটি করতে চাই** one-tap contact request, right rail (trending, online people, categories).
- Four **reserved sponsored placements** (sidebar card, in-feed, banner, mobile) — clearly labelled স্পন্সরড, inert until admins enable campaigns.

## Part 2 status (2026-12-24)
- **DB: 144/144 SQL tests PASS** (RLS, workflows, counters, storage limits, RPCs incl. account deletion) + **correction pass 44/44 PASS** (grant hardening, triggers, messaging isolation, RPC authorization, fixtures).
- **Web + mobile app code: wired to live Supabase** (auth, feed, contact, messaging with realtime subscriptions, notifications, native verification workflow, contact accept/reject, native profile edit, reports/admin with signed-URL doc viewer, sponsored ads). `pnpm typecheck` ✅ ×3, `pnpm build:web` ✅, `expo export --platform android` ✅.
- Migration history reconciled (repo 0001–0006 ↔ live registrations); SECURITY DEFINER grants hardened; test ad deactivated; duplicate-conversation bug fixed.
- Honest gaps: browser/GoTrue/Realtime E2E not runnable from this sandbox (no egress) — see `docs/BUILD_STATUS.md` "NOT RUN". Owner admin + auth dashboard settings are manual (see `docs/SUPABASE.md`).

## Development rules
- Never commit API secrets, service-role keys or DB passwords.
- Do not buy a domain, upgrade Supabase, or deploy to production without explicit owner approval.
- Verification, payment and messaging are security-sensitive — read [docs/SUPABASE.md](docs/SUPABASE.md) before changing policies.
