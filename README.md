# KajKori (কাজকরি)

**Tagline:** কাজ হোক সহজে

KajKori is a Bangladesh-first social job marketplace connecting people who need work done with people ready to do it. One account can both post jobs and apply for work.

## Product principles
- Bangladesh-first, international-ready architecture.
- Bengali-first UX with English support planned.
- Browse-only access until a user is verified.
- Cash and online payment options; no payment custody/escrow until a compliant payment partner and legal review are in place.
- Private identity documents; never expose NID/passport data publicly.
- Website and Android share one backend and data model.

## Monorepo
- `apps/web`: responsive web application (Next.js).
- `apps/mobile`: Android application (Expo / React Native).
- `packages/shared`: shared types, validation and domain rules.
- Supabase: Postgres, Auth, Storage and Realtime.
- Cloudflare: web deployment target (preview first; production requires explicit owner approval).
- Linear: planning and issue tracking (connect workspace before syncing tasks).

## Current MVP scope
1. Auth and profile foundation.
2. Job feed, job creation, job details and applications.
3. Basic conversation and notifications foundation.
4. Verification request workflow with private document storage to be implemented only with strict access policies.
5. Admin moderation foundation.
6. Android app foundation sharing the same Supabase backend.

## Development rules
- Do not buy/register a domain.
- Do not use paid services or incur charges without explicit approval.
- Do not deploy to production without explicit approval.
- Use environment variables; never commit secrets or service-role keys.
- Treat verification, payment and messaging as security-sensitive features.
- Mark incomplete integrations honestly; never present a mock as a live payment or identity verification service.

## Getting started
This repository is being scaffolded. See each app's README and setup notes as they are added.
