# Implementation notes: R0–R3 (Dec 2026, branch `feat/revival`)

How the code implements docs 00–04, and where it deliberately differs. Read this before changing the data model or rules.

## What shipped

| Release | Where |
| --- | --- |
| R0 security | `firestore.rules` rewritten (deny by default; private `users`, public `publicProfiles` projection; approved-only `startups`; owner-only workspaces). Stub API routes deleted. `/api/upload` requires a verified Firebase ID token, checks magic bytes and a 5 MB cap, and picks the folder server-side. Analytics only after consent, no autocapture or session recording. |
| R1 guide + home | `lib/journey/tasks.ts` (20 stable IDs, `GUIDE_VERSION = "v1"`), `lib/journey/progress.ts` (pure, tested by `npm run test:journey`), `/guide`, `/guide/[stage]`, new home page with real data only. |
| R2 workspace | Two-step onboarding (`/startups/submit`), `/dashboard`, `/dashboard/startups/[id]` (+ `tasks/[taskId]`, `listing`). Directory and startup page rebuilt. Claims. |
| R3 updates | Composer and drafts (`/dashboard/startups/[id]/updates`), public feed `/updates`, reports, `/admin/requests` moderation queue, weekly in-app nudge on the dashboard. |

Ideas, Match and B2B were removed. Old URLs redirect (`next.config.ts`); their collections are read/delete-only in the rules so data can still be exported.

## Deliberate differences from doc 03

1. **No privileged write API.** Doc 03 §4 asks for Admin-SDK route handlers for every sensitive mutation. This deployment has no service-account credentials on the host, so writes go through the client SDK and **the rules are the enforcement layer**:
   - Task IDs and never-public tasks are mirrored in the rules (`taskIds()`, `neverPublicTaskIds()`). Change them together with `tasks.ts`.
   - Workspace counters and the opt-in `progressSnapshot` are computed on the client. The rules bound them (`done ≤ applicable ≤ 20`, ints, guide version string), so a founder can misreport their own progress but nothing else. That's why the public number is always labelled **"Founder-reported"**, and doc 01's "self-reported" wording applies.
   - Public projections (`startupMilestones`, `startupUpdates`) can only be written by admins. Founders can only *request* them through `publicationRequests` and can delete (withdraw) their own.
   - Revisions: `saveTask` runs a transaction with an expected `rev` and throws `ConflictError` on a mismatch (the 409 case).
   - **If a host with Admin credentials becomes available**, move `approveRequest`, claim transfer and counter computation into route handlers, and switch admin checks to custom claims (doc 03 §5). Today admin is `users/{uid}.role == "admin"`, which the rules stop users from setting on themselves.
2. **Collections were simplified.**
   - `startupPublicMilestones/{id}/items/{taskId}` became a flat `startupMilestones/{id}` with `startupId`, `taskId` and `ownerUid` fields.
   - `startupClaims` and `startupModeration` were merged into `publicationRequests` (`kind: milestone | update | claim`) plus `contentReports`.
   - Workspace id equals the startup id.
3. **No rate limiting.** There is no durable shared store. Abuse is limited by sign-in, rule size caps and moderation before anything is public. Add App Check and a limiter before opening anonymous writes.
4. **Evidence is text only.** There are no workspace file uploads, so there are no private media to protect. Avatar and logo uploads are public images.
5. **Versioned DB migrations + lazy fallback.**
   - Versioned Firestore migrations live in `scripts/migrations/` with a CLI runner (`scripts/migrate.ts`) that records applied migrations in `_migrations/{id}` (Admin SDK only).
   - `0001_canonical_regions`, `0002_backfill_public_profiles`, and `0003_revival_startup_workspaces_and_slugs` backfill canonical locations, `publicProfiles`, `startupSlugs`, and missing `startupWorkspaces` for existing pre-revival listings (`schemaVersion: 2` on `startups`, `schemaVersion: 1` on `startupWorkspaces`).
   - Read-time hydration (`lib/migrations/legacyStartup.ts`) and lazy `openWorkspaceForStartup` remain as a zero-downtime safety net if a listing is opened before `migrate:up` runs.
   - Legacy stages: `MVP` is mapped to "Building MVP"; `Growth` and `Scaling` stay as they are, and the listing form asks the founder to choose.
   - There is no feature flag or canary. The branch replaces the old UI wholesale.
6. **Notifications are in-app only.** Moderation decisions write a `notifications` doc. There is no email; settings say so plainly.
7. **The knowledge hub is folded into `/resources`.** `/knowledge/*` redirects there. Official links come from `tasks.ts`; community entries come from `knowledgeResources`.

## Known gaps and follow-ups

- **Rules emulator tests are not written.** `npm run test:startup-rules` only checks strings in the rules file. Add `@firebase/rules-unit-testing` tests for doc 03 §7's negative cases before relying on the rules in production.
- **Claim transfer leaves the workspace behind.** Approving a claim changes `startups/{id}.ownerId`, but `startupWorkspaces/{id}` still belongs to the previous owner (and holds their private notes). The new owner can't open a workspace for that listing until an admin deletes the old one. Decide the policy (delete vs. hand over) before claims become common.
- **Account deletion** (`lib/services/account.ts`) removes workspaces, listings, published posts, the public profile, the user doc and the Auth user. It does not remove `publicationRequests` (admin-only history) or Cloudinary images.
- **Legal review.** The guide content, `/privacy` and `/terms` are plain-language drafts. Get them reviewed and keep `links` in `tasks.ts` current.
- **Remaining lint warnings** are unused imports in older files, plus `<img>` in the blog (Sanity image URLs).

## Deploy checklist (not done by this branch)

1. Back up Firestore. Deploy `firestore.rules` and `firestore.indexes.json` to staging, click through as guest, owner and admin, then deploy to production.
2. Run `scripts/backfill-public-profiles.ts --dry-run`, then for real.
3. Set `NEXT_PUBLIC_SITE_URL=https://pakstartups.org` and the optional variables in the README.
4. Confirm the WhatsApp, Discord, Reddit and LinkedIn links in `components/layout/Footer.tsx` and `/contact` are current.
