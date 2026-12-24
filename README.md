# KajKori (কাজকরি)

**Tagline:** কাজ হোক সহজে

KajKori is a Bangladesh-first **social job marketplace**: people post jobs, find workers, offer services and connect directly — Facebook-familiar, not a traditional job board. One account can both post jobs and apply for work.

## Status
**Part 1 complete** — branding, full web UI/UX, Android foundation and live Supabase schema. See [docs/BUILD_STATUS.md](docs/BUILD_STATUS.md) for what is done vs. Part 2/3.

## Product principles
- Bangladesh-first, international-ready architecture; Bengali-first UX with an English foundation.
- Browse-only access until a user is verified; no fake auth, payments or verification.
- Private identity documents — NID/passport files never leave the private bucket.
- Website and Android share one backend, one design system, one data model.
- **Strictly zero cost** — free tiers only, no domain, no paid deploy.

## Monorepo
| Path | What |
| --- | --- |
| `apps/web` | Next.js 15 + TypeScript social feed website (17 routes + admin, production build passes) |
| `apps/mobile` | Expo 54 + React Native Android app (bottom tabs, native screens — no WebView) |
| `packages/shared` | Shared types, validation (Part 2 validators included), Bengali formatting utils, design tokens, labelled demo data |
| `supabase/migrations` | Part 1 + Part 2 marketplace schema/RLS/RPCs (0001–0004), applied to project `iykgnxnczistcalgexmn` |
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
- **DB: 144/144 SQL tests PASS** (RLS, workflows, counters, storage limits, RPCs incl. account deletion).
- **Web + mobile app code: wired to live Supabase** (auth, feed, contact, messaging, notifications, verification upload, reports/admin, sponsored ads). `pnpm typecheck` ✅ ×3, `pnpm build:web` ✅.
- Honest gaps: browser/GoTrue/Realtime E2E not runnable from this sandbox (no egress) — see `docs/BUILD_STATUS.md` "NOT RUN".

## Development rules
- Never commit API secrets, service-role keys or DB passwords.
- Do not buy a domain, upgrade Supabase, or deploy to production without explicit owner approval.
- Verification, payment and messaging are security-sensitive — read [docs/SUPABASE.md](docs/SUPABASE.md) before changing policies.
