# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## Important: Next.js version

This project uses **Next.js 16** with **React 19**. APIs and conventions differ from older versions (`params`/`searchParams` are Promises; `useSearchParams` needs a `<Suspense>` boundary). Read `node_modules/next/dist/docs/` before writing Next.js-specific code.

## Product direction

The product plan lives in `NewPlan/` (00–04). In one line: **"From idea to launch, one step at a time."** A free public guide (4 stages, 20 tasks), a private founder workspace per startup, and moderated public milestones and updates. `NewPlan/IMPLEMENTATION-NOTES.md` records where the code differs from the plan. The Ideas, Match and B2B modules were removed in Dec 2026; their URLs redirect (see `next.config.ts`).

## Commands

Run from `pakstartups/`.

```bash
npm run dev                      # http://localhost:3000
npm run build                    # production build + type-check
npm run lint                     # ESLint (React Compiler rules are on)
npm run test:journey             # guide/progress maths
npm run test:startup-validation  # listing validation
npm run test:startup-rules       # string checks on firestore.rules
npm run test:migrations          # migration registry, legacy upgrader, rules guards
npm run test:event-detail
npm run test:event-announcement
npm run migrate:status           # show applied/pending Firestore DB migrations
npm run migrate:dry-run          # preview pending DB migrations without writing
npm run migrate:up               # apply pending DB migrations (requires Admin creds)
```

Never run `db:clear` or seed scripts against production.

### Database & Rules Migration Process
Whenever a change alters Firestore document schemas, required fields, or `firestore.rules`:
1. Keep read-time hydration backwards-compatible (`lib/migrations/`), so existing documents never crash before or during a rollout.
2. Add a new versioned, idempotent migration in `scripts/migrations/NNNN_<name>.ts` and register it in `scripts/migrations/index.ts`.
3. Update `firestore.rules` (ensuring `allow get` handles `resource == null` when probing non-existent docs, and `valid*` allowlists permit `schemaVersion`).
4. Run `npm run test:migrations` and `npm run test:startup-rules`, back up Firestore, deploy rules, run `npm run migrate:dry-run` then `npm run migrate:up`, and deploy the app.

## Architecture

### Routes
- `app/guide/**`: public guide, statically generated from `lib/journey/tasks.ts`.
- `app/dashboard/**`: private workspace (noindex). `/dashboard/startups/[id]` overview, `/tasks/[taskId]` editor, `/updates`, `/listing`.
- `app/startups/**`: server-rendered directory (filters in the URL, applied in memory) and public profile.
- `app/updates`: public feed of approved updates.
- `app/admin/**`: everything inside `<AdminGuard>` (the admin layout does this). `/admin/requests` is the moderation queue.
- API routes: only `/api/upload` (requires a Firebase ID token, verified with `lib/server/verifyToken.ts`) and `/api/contact` (Discord webhook).

### Data and security
Security is enforced in `firestore.rules`; there is no privileged server API. Key collections:
- `users/{uid}`: private (owner/admin). Public fields are projected to `publicProfiles/{uid}` by `AuthContext` via `syncPublicProfile`.
- `startups/{id}`: public only when `status == "approved"`. Owner edits use an allowlist.
- `startupWorkspaces/{id}` (+ `tasks`, `activity`, `updates`): owner only. Workspace id = startup id.
- `publicationRequests`: founder requests (milestone, update, claim). Admins approve in `/admin/requests`, which writes `startupMilestones` / `startupUpdates` and a `notifications` doc.
- `startupSlugs/{slug}`: create-only slug reservation.
- Task IDs and never-public tasks are mirrored in `firestore.rules` (`taskIds()`, `neverPublicTaskIds()`). Change both together.

Firestore index rule: avoid `where` + multi-field `orderBy` combinations that need new composite indexes. Filter and sort in memory instead.

### Services
Business logic is in `lib/services/` and talks to Firestore directly: `workspace.ts`, `updates.ts`, `moderation.ts`, `publicProfiles.ts`, `account.ts`, `startups.ts`, `events.ts`, `blog.ts`, `knowledge.ts`, `siteConfig.ts`. Pure journey logic is in `lib/journey/` and is unit-tested.

### Auth
`useAuth()` from `lib/context/AuthContext.tsx` gives `{ user, profile, loading }`. Sign-in is Google only. For pages that need a user, wrap content in `<RequireAuth>` (inside `<Suspense>`).

### Analytics
`lib/analytics.ts` `track()` only sends after cookie consent. Never send user-written text; send ids, stage and status only.

## Design system ("warm community")

- Tokens are in `app/globals.css` under `@theme`: `paper`, `sand`, `surface`, `ink`, `ink-soft`, `muted`, `line`, `line-strong`, `emerald` (the single accent), `emerald-hover`, `emerald-deep`, `mint`, `mint-soft`, `amber(-soft)`, `danger(-soft)`, `--radius-card`. Use token classes (`bg-paper`, `text-ink-soft`), never raw hex.
- Fonts: Bricolage Grotesque (`font-display`) for headings, Plus Jakarta Sans for body, both via `next/font`.
- Icons: `lucide-react` only. `components/ui/Icon.tsx` maps legacy Material names stored in Firestore.
- Shared UI: `components/ui/` (Button/LinkButton, Badge/StatusBadge, Field/Input/Textarea/Select, Modal, EmptyState/ErrorState/Skeleton/Notice, PageHeader/Container). Journey pieces are in `components/journey/`.
- No gradients, glow blobs, emoji, invented numbers or testimonials. Motion is limited to short CSS transitions with `motion-reduce` respected. Touch targets are at least 44px.

## Conventions

Branches `feat/…`, `fix/…`, `docs/…`; commits `feat: …`, `fix: …`, `docs: …`. Run `npm run lint` and `npm run build` before committing. `@/` maps to this folder.
